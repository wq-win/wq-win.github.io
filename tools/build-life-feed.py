"""Build the public life timeline from final, explicitly approved post data."""
import json
import re
from datetime import date
from html import escape
from itertools import groupby
from pathlib import Path

FEED = Path(__file__).resolve().parents[1] / "life"

TEMPLATE = """<!doctype html>
<html lang="zh-CN">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>生活动态｜MyLog</title>
    <meta name="description" content="MyLog 的日常照片和随手记，按日期翻看。">
    <script>try { if (localStorage.getItem('mylog-theme') === 'dark') document.documentElement.classList.add('dark'); } catch (e) {}</script>
    <script src="../js/vendor/tailwind.js"></script>
    <link rel="stylesheet" href="../css/font-awesome.min.css">
    <link rel="stylesheet" href="../css/style.css">
    <link rel="stylesheet" href="life.css?v=2">
</head>
<body class="bg-gray-50 text-gray-800">
    <div id="site-header"></div>
    <main class="life-wrap">
        <header class="life-intro">
            <a class="life-back" href="../index.html">← MyLog 首页</a>
            <h1>生活动态</h1>
            <p>随手拍，随手记。按日期翻看日常。</p>
        </header>
        <!-- TIMELINE -->
    </main>
    <dialog id="life-viewer" class="life-viewer" aria-label="照片浏览">
        <div class="life-viewer-bar">
            <p id="life-viewer-count" role="status" aria-live="polite"></p>
            <button type="button" id="life-close" autofocus>关闭</button>
        </div>
        <div class="life-stage">
            <img id="life-full-photo" alt="" hidden>
            <div id="life-photo-feedback" class="life-photo-feedback" hidden>
                <p id="life-photo-status" role="status" aria-live="polite"></p>
                <button type="button" id="life-photo-retry" hidden>重新加载</button>
            </div>
        </div>
        <div class="life-viewer-bar life-viewer-controls">
            <button type="button" id="life-prev">上一张</button>
            <button type="button" id="life-next">下一张</button>
        </div>
    </dialog>
    <div id="site-footer"></div>
    <script src="../js/site-config.js"></script>
    <script src="../js/site-chrome.js?v=20261130-life"></script>
    <script>if (window.SeriesChrome) SeriesChrome.mount({ root: '../', active: 'life' });</script>
    <script src="life.js?v=2" defer></script>
</body>
</html>
"""


def image_path(post_id, index, size):
    return f"images/{post_id}/{index}-{size}.webp"


def valid_webp(path):
    data = path.read_bytes()
    if data[:4] != b"RIFF" or data[8:12] != b"WEBP" or int.from_bytes(data[4:8], "little") + 8 != len(data):
        return False
    pos, tags = 12, []
    while pos + 8 <= len(data):
        tag = data[pos:pos + 4]
        tags.append(tag)
        count = int.from_bytes(data[pos + 4:pos + 8], "little")
        pos += 8 + count + (count % 2)
    return (pos == len(data) and set(tags) <= {b"VP8 ", b"VP8L", b"VP8X", b"ALPH"}
            and tags.count(b"VP8 ") + tags.count(b"VP8L") == 1)


def validate(posts, feed):
    if not isinstance(posts, list):
        raise ValueError("Expected a list of life posts")
    ids, assets = set(), set()
    for post in posts:
        if not isinstance(post, dict) or set(post) != {"id", "date", "caption", "photos"}:
            raise ValueError("Invalid life post fields")
        pid, day, caption, photos = (post[k] for k in ("id", "date", "caption", "photos"))
        if not isinstance(pid, str) or not re.fullmatch(r"[a-z0-9]{10,24}", pid) or pid in ids:
            raise ValueError("Invalid or duplicate stable life post ID")
        ids.add(pid)
        if not isinstance(day, str) or date.fromisoformat(day).isoformat() != day:
            raise ValueError("Use YYYY-MM-DD for the life display date")
        if not isinstance(caption, str) or len(caption) > 4000 or not isinstance(photos, list) or not 0 <= len(photos) <= 20:
            raise ValueError("Invalid life caption or photo count")
        if not photos and not caption.strip():
            raise ValueError("A text-only life post needs a nonempty caption")
        for index, photo in enumerate(photos, 1):
            if not isinstance(photo, dict) or set(photo) != {"alt", "width", "height"}:
                raise ValueError("Invalid life photo fields")
            if not isinstance(photo["alt"], str) or not photo["alt"].strip() or len(photo["alt"]) > 400:
                raise ValueError("Add a short photo description")
            if not all(type(photo[k]) is int and 1 <= photo[k] <= 2000 for k in ("width", "height")):
                raise ValueError("Invalid thumbnail dimensions")
            for size in ("thumb", "full"):
                path = feed / image_path(pid, index, size)
                if not path.is_file() or not valid_webp(path):
                    raise ValueError(f"Missing or unapproved WebP structure: {path.name}")
                assets.add(path)
    folder = feed / "images"
    if folder.exists() and {path for path in folder.rglob("*") if path.is_file()} != assets:
        raise ValueError("The life image folder contains unexpected files")


def month_label(month):
    return f"{month[:4]}年{int(month[5:7])}月"


def render_card(post):
    pid = post["id"]
    caption = escape(post["caption"])
    photos = post["photos"]
    gallery_class = "life-gallery life-single" if len(photos) == 1 else "life-gallery"
    pieces = [f'<article class="life-post" id="post-{pid}" aria-label="生活动态">']
    if caption.strip():
        pieces.append(f'<p class="life-caption">{caption}</p>')
    if photos:
        pieces.append(f'<div class="{gallery_class}">')
        for i, photo in enumerate(photos, 1):
            thumb, full = (image_path(pid, i, size) for size in ("thumb", "full"))
            alt = escape(photo["alt"], quote=True)
            pieces.append(f'<a class="life-photo" href="{full}" aria-label="查看第 {i} 张：{alt}">'
                          f'<img src="{thumb}" alt="{alt}" width="{photo["width"]}" height="{photo["height"]}" loading="lazy" decoding="async"></a>')
        pieces.append('</div>')
    pieces.append(f'<a class="life-permalink" href="#post-{pid}" aria-label="此条动态的链接">动态链接</a></article>')
    return "\n".join(pieces)


def timeline(posts):
    if not posts:
        return '<section class="life-empty"><h2>还没有动态</h2><p>第一条照片或文字动态会出现在这里。</p></section>'
    # Registry list is append ordered. Reversing first makes same-day ties newest first,
    # without exposing the private source timestamp or changing post links on backdate.
    ordered = sorted(reversed(posts), key=lambda p: p["date"], reverse=True)
    months = list(dict.fromkeys(p["date"][:7] for p in ordered))
    pieces = ['<nav class="life-months" aria-label="按月份查看"><h2>月份</h2><ul>']
    pieces += [f'<li><a href="#month-{month}">{month_label(month)}</a></li>' for month in months]
    pieces.append('</ul></nav>')
    for month, batch in groupby(ordered, key=lambda p: p["date"][:7]):
        pieces.append(f'<section class="life-month" id="month-{month}" aria-labelledby="heading-{month}">'
                      f'<h2 id="heading-{month}">{month_label(month)}</h2>')
        for day, entries in groupby(batch, key=lambda p: p["date"]):
            pieces.append(f'<div class="life-day"><h3><time datetime="{day}">{int(day[5:7])}月{int(day[8:])}日</time></h3>')
            pieces.extend(render_card(entry) for entry in entries)
            pieces.append('</div>')
        pieces.append('</section>')
    return "\n".join(pieces)


def render(posts, feed=FEED):
    validate(posts, feed)
    return TEMPLATE.replace("<!-- TIMELINE -->", timeline(posts))


if __name__ == "__main__":
    posts = json.loads((FEED / "posts.json").read_text(encoding="utf-8"))
    (FEED / "index.html").write_text(render(posts), encoding="utf-8")
    print(f"Life timeline: {len(posts)} public post(s).")
