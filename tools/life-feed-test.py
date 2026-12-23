import base64
import copy
import runpy
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase, main

MODULE = runpy.run_path(str(Path(__file__).with_name("build-life-feed.py")))
root = Path(__file__).resolve().parents[1]
# 1 × 1 still-image WebP, synthetic and stripped.
WEBP = base64.b64decode("UklGRhwAAABXRUJQVlA4TA8AAAAvAAAAAAcQ/Y/+ByKi/wEA")


class LifeTimelineTest(TestCase):
    def setUp(self):
        self.directory = TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.feed = Path(self.directory.name)

    def fixture(self, ident, day, caption="", count=1):
        post = dict(id=ident, date=day, caption=caption, photos=[])
        for number in range(1, count + 1):
            for variant in ("thumb", "full"):
                path = self.feed / MODULE["image_path"](ident, number, variant)
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(WEBP)
            post["photos"].append(dict(alt='一张 "<测试>"', width=1, height=1))
        return post

    def render(self, posts):
        return MODULE["render"](posts, self.feed)

    def test_empty(self):
        html = self.render([])
        self.assertIn("还没有动态", html)
        self.assertNotIn('class="life-post"', html)
        self.assertIn("../index.html", html)

    def test_stable_anchors_and_backdates(self):
        a = self.fixture("aaaaaaaaaa", "2026-11-30", "<script> Never execute")
        b = self.fixture("bbbbbbbbbb", "2026-11-30", count=2)
        c = self.fixture("cccccccccc", "2026-10-02")
        html = self.render([a, b, c])
        self.assertLess(html.index('id="post-bbbbbbbbbb"'), html.index('id="post-aaaaaaaaaa"'))
        self.assertLess(html.index('id="post-aaaaaaaaaa"'), html.index('id="post-cccccccccc"'))
        self.assertEqual(html.count('datetime="2026-11-30"'), 1)
        self.assertIn('href="#month-2026-10"', html)
        self.assertIn("&lt;script&gt; Never execute", html)
        self.assertIn("&quot;&lt;测试&gt;&quot;", html)
        self.assertIn('href="images/bbbbbbbbbb/2-full.webp"', html)
        self.assertNotIn('src="images/bbbbbbbbbb/2-full.webp"', html)
        a["date"] = "2026-09-01"
        html = self.render([a, b, c])
        self.assertIn('id="post-aaaaaaaaaa"', html)
        self.assertLess(html.index('id="post-cccccccccc"'), html.index('id="post-aaaaaaaaaa"'))

    def test_text_only_post(self):
        text_post = self.fixture("textonly01", "2025-05-27", "端午 <纪念>", count=0)
        html = self.render([text_post])
        self.assertIn('id="post-textonly01"', html)
        self.assertIn("端午 &lt;纪念&gt;", html)
        self.assertNotIn('class="life-photo"', html)
        self.assertNotIn('class="life-gallery', html)
        self.assertIn('href="#post-textonly01"', html)
        self.assertFalse((self.feed / "images").exists())
        # No empty cards, and mixing text/photos preserves date ordering.
        with self.assertRaises(ValueError):
            self.render([dict(text_post, caption="  ")])
        picture = self.fixture("photofeed1", "2025-04-08")
        mixed = self.render([picture, text_post])
        self.assertLess(mixed.index('id="post-textonly01"'), mixed.index('id="post-photofeed1"'))
        self.assertEqual(mixed.count('class="life-photo"'), 1)

    def test_rejects_draft_source_fields_and_assets(self):
        a = self.fixture("aaaaaaaaaa", "2026-11-30")
        with self.assertRaises(ValueError):
            self.render([a, copy.deepcopy(a)])
        with self.assertRaises(ValueError):
            self.render([dict(a, source_message_id="cannot-leak")])
        webp = self.feed / MODULE["image_path"](a["id"], 1, "full")
        original = webp.with_suffix(".jpg")
        original.write_bytes(b"never publish")
        with self.assertRaises(ValueError):
            self.render([a])
        original.unlink()
        payload = WEBP[8:] + b"EXIF\x04\x00\x00\x00GPS!"
        webp.write_bytes(b"RIFF" + len(payload).to_bytes(4, "little") + payload)
        with self.assertRaises(ValueError):
            self.render([a])

    def test_route_not_mixed_into_learning_indexes(self):
        self.assertNotIn('<loc>https://wq-win.github.io/life/', (root / "sitemap.xml").read_text())
        self.assertNotIn('"url":"life/', (root / "data/search-index.json").read_text().replace(" ", ""))


if __name__ == "__main__":
    main()
