import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Window } from 'happy-dom';
const read = name => fs.readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const site = 'https://example.test';
const fixture = `
    <div class="life-gallery">
        <a class="life-photo" href="1.webp"><img alt="照片一"></a>
        <a class="life-photo" href="2.webp"><img alt="照片二"></a>
        <a class="life-photo" href="3.webp"><img alt="照片三"></a>
    </div>
    <div class="life-gallery"><a class="life-photo" href="4.webp"><img alt="照片四"></a></div>`;
const w = new Window({ url: site + '/life/', settings: {
    disableJavaScriptFileLoading: true, disableCSSFileLoading: true, disableJavaScriptEvaluation: true
}});
const d = w.document;
d.write(read('life/index.html'));
// Isolate the gallery fixture from the real timeline, which may already contain posts.
const main = d.querySelector('main.life-wrap');
assert.ok(main);
for (const child of [...main.children]) {
    if (!child.matches('header.life-intro')) child.remove();
}
main.insertAdjacentHTML('beforeend', fixture);
const id = name => d.getElementById(name);
const dialog = id('life-viewer');
// Deterministic DOM event model, not layout or browser modality QA.
dialog.showModal = () => dialog.setAttribute('open', '');
dialog.close = () => {
    dialog.removeAttribute('open');
    dialog.dispatchEvent(new w.Event('close'));
};
w.eval(read('life/life.js'));
const links = [...d.querySelectorAll('.life-photo')];
const stage = dialog.querySelector('.life-stage');
function click(node, mods = {}) {
    const e = new w.MouseEvent('click', {bubbles:true, cancelable:true, button:0, ...mods});
    node.dispatchEvent(e);
    return e;
}
function swipe(dx, dy) {
    const gesture = (name, x, y) => stage.dispatchEvent(new w.PointerEvent(name, {
        pointerType:'touch', pointerId:7, isPrimary:true, clientX:x, clientY:y
    }));
    gesture('pointerdown', 150, 100);
    gesture('pointerup', 150 + dx, 100 + dy);
}
const photo = () => id('life-full-photo');
click(links[1], {ctrlKey:true});
assert.ok(!dialog.open, 'modified native link unaffected');
const result = click(links[1].firstElementChild);
assert.ok(result.defaultPrevented && dialog.open);
assert.equal(d.activeElement, id('life-close'));
assert.equal(id('life-viewer-count').textContent, '第 2 张，共 3 张');
assert.equal(photo().src, site + '/life/2.webp');
assert.equal(photo().alt, '照片二');
const old = photo();
assert.ok(old.hidden && !id('life-photo-feedback').hidden);
assert.equal(id('life-photo-status').textContent, '正在加载照片…');
swipe(-85, 18);
assert.equal(photo().src, site + '/life/3.webp');
old.dispatchEvent(new w.Event('load'));
assert.ok(photo().hidden, 'stale load does not reveal a newer image');
photo().dispatchEvent(new w.Event('error'));
assert.ok(!id('life-photo-retry').hidden);
assert.equal(id('life-photo-status').textContent, '照片加载失败，请重试。');
const failed = photo();
click(id('life-photo-retry'));
assert.notEqual(photo(), failed);
assert.equal(new URL(photo().src).pathname, '/life/3.webp');
assert.ok(new URL(photo().src).searchParams.has('retry'));
failed.dispatchEvent(new w.Event('load'));
assert.ok(photo().hidden);
photo().dispatchEvent(new w.Event('load'));
assert.ok(!photo().hidden && id('life-photo-feedback').hidden);
swipe(35, 84);
assert.equal(new URL(photo().src).pathname, '/life/3.webp', 'vertical scroll does not switch');
assert.equal(id('life-next').getAttribute('aria-disabled'), 'true');
click(id('life-next'));
assert.equal(new URL(photo().src).pathname, '/life/3.webp', 'no wrap at end');
dialog.dispatchEvent(new w.KeyboardEvent('keydown', {key:'ArrowLeft', bubbles:true, cancelable:true}));
assert.equal(photo().src, site + '/life/2.webp', 'keyboard changes photo');
const pending = photo();
click(id('life-close'));
pending.dispatchEvent(new w.Event('load'));
assert.ok(photo().hidden && id('life-photo-feedback').hidden);
assert.ok(!dialog.open && !photo().hasAttribute('src'));
assert.equal(d.activeElement, links[1], 'focus returns to invoker');
click(links[3]);
assert.equal(id('life-viewer-count').textContent, '第 1 张，共 1 张');
assert.equal(id('life-next').getAttribute('aria-disabled'), 'true');
click(id('life-close'));
w.eval(read('js/site-chrome.js'));
w.SeriesChrome.mount({root:'../', active:'life'});
assert.equal(d.querySelector('header nav a[href="../life/"]').textContent, '生活动态');
assert.equal(id('mobile-menu').querySelector('a[href="../life/"]').textContent, '生活动态');
assert.match(read('index.html'), /href="life\/"[^>]*>生活动态/, 'static home entry survives unavailable JavaScript');
await w.happyDOM.close();
console.log('Life timeline: static navigation, focus, buttons, keyboard, and touch event model passed.');
