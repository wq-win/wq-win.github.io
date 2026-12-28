import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
let dependency = process.env.HAPPY_DOM_PATH || require.resolve('happy-dom');
if (fs.statSync(dependency).isDirectory()) dependency = path.join(dependency, 'lib/index.js');
const { Window } = await import(pathToFileURL(path.resolve(dependency)).href);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const script = fs.readFileSync(path.join(root, 'js/site-chrome.js'), 'utf8');
let checks = 0;
function equal(actual, expected, label) { assert.equal(actual, expected, label); checks++; }

for (const initial of ['light', 'dark']) {
    const w = new Window({ url: 'https://example.test/', settings: { disableJavaScriptFileLoading: true, disableCSSFileLoading: true } });
    w.localStorage.setItem('mylog-theme', initial);
    w.SiteBackground = { getState: () => ({mode: 'static'}), sync() {}, init() {} };
    w.document.write(`<style>${fs.readFileSync(path.join(root, 'css/style.css'), 'utf8')}</style><div id="site-header"></div><div id="site-footer"></div>`);
    w.eval(script);
    w.SeriesChrome.mount({root: ''});
    const doc = w.document;
    const toggle = doc.getElementById('theme-toggle');
    const searchInput = doc.getElementById('site-search-input');
    const searchClose = doc.getElementById('site-search-close');
    equal(searchInput.getAttribute('aria-label'), '搜索全站', 'search input named independently of the placeholder');
    equal(searchClose.getAttribute('aria-label'), '关闭搜索', 'search close button named');
    equal(searchClose.type, 'button', 'search closer is not a submit button');
    equal(searchClose.hidden, true, 'search closer is hidden until its handler is bound');
    equal(searchClose.textContent.trim(), '关闭', 'search closer is visible text');
    equal(w.getComputedStyle(searchClose).minHeight, '44px', 'search closer has a touch-sized height');
    const assertTheme = (dark) => {
        const label = dark ? '切换浅色模式' : '切换深色模式';
        equal(doc.documentElement.classList.contains('dark'), dark, 'theme applied');
        equal(toggle.getAttribute('aria-label'), label, 'theme name describes next action');
        equal(toggle.title, label, 'theme tooltip describes next action');
        equal(toggle.querySelector('i').className, dark ? 'fa fa-sun-o' : 'fa fa-moon-o', 'theme icon matches next action');
    };
    assertTheme(initial === 'dark');
    toggle.click(); assertTheme(initial !== 'dark');
    toggle.click(); assertTheme(initial === 'dark');
    const desktop = [...doc.querySelectorAll('[data-desktop-disclosure]')];
    equal(desktop.length, 2, 'both desktop navigation disclosures');
    for (const group of desktop) {
        const trigger = group.querySelector('button');
        const panel = doc.getElementById(trigger.getAttribute('aria-controls'));
        const link = panel.querySelector('a');
        const assertDisclosure = open => {
            equal(trigger.getAttribute('aria-expanded'), String(open), 'desktop disclosure announces visibility');
            equal(panel.hidden, !open, 'desktop closed links are not tabbable');
        };
        assertDisclosure(false);
        trigger.focus();
        trigger.click();
        assertDisclosure(true);
        link.focus();
        link.dispatchEvent(new w.KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true}));
        assertDisclosure(false);
        equal(doc.activeElement, trigger, 'desktop Escape restores focus');
        trigger.click(); assertDisclosure(true);
        toggle.focus(); assertDisclosure(false);
        group.dispatchEvent(new w.PointerEvent('pointerenter', {pointerType:'mouse'}));
        assertDisclosure(true);
        group.dispatchEvent(new w.PointerEvent('pointerleave', {pointerType:'mouse'}));
        assertDisclosure(false);
        group.dispatchEvent(new w.PointerEvent('pointerenter', {pointerType:'touch'}));
        assertDisclosure(false);
        trigger.click(); assertDisclosure(true);
        doc.body.click(); assertDisclosure(false);
        trigger.click(); assertDisclosure(true);
        trigger.click(); assertDisclosure(false);
    }
    const open = doc.getElementById('mobile-menu-button');
    const close = doc.getElementById('close-menu-button');
    const menu = doc.getElementById('mobile-menu');
    equal(open.getAttribute('aria-label'), '打开菜单', 'menu opener named');
    equal(close.getAttribute('aria-label'), '关闭菜单', 'menu closer named');
    equal(doc.getElementById('back-to-top').getAttribute('aria-label'), '返回顶部', 'back to top named');
    equal(open.getAttribute('aria-controls'), menu.id, 'opener controls menu');
    const assertMenu = (expanded) => {
        equal(menu.classList.contains('open'), expanded, 'menu visibility');
        equal(open.getAttribute('aria-expanded'), String(expanded), 'expanded state matches visibility');
        equal(menu.getAttribute('aria-hidden'), String(!expanded), 'closed menu hidden from assistive technology');
        equal(menu.hasAttribute('inert'), !expanded, 'closed menu excluded from keyboard interaction');
        equal(w.getComputedStyle(menu).visibility, expanded ? 'visible' : 'hidden', 'closed menu hidden without inert support');
    };
    assertMenu(false);
    equal(w.getComputedStyle(menu).overflowY, 'auto', 'long mobile menu can scroll');
    open.focus();
    open.click(); assertMenu(true);
    equal(doc.activeElement, close, 'opening moves keyboard focus into menu');
    open.click(); assertMenu(true);
    close.click(); assertMenu(false);
    equal(doc.activeElement, open, 'close returns focus to opener');
    open.click(); assertMenu(true);
    close.dispatchEvent(new w.KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true}));
    assertMenu(false);
    equal(doc.activeElement, open, 'Escape returns focus to opener');
    open.click(); assertMenu(true);
    const link = menu.querySelector('a');
    link.addEventListener('click', e => e.preventDefault());
    link.focus();
    link.click(); assertMenu(false);
    equal(doc.activeElement, open, 'link dismissal does not leave focus in hidden menu');
    open.click(); assertMenu(true);
    link.focus();
    assertMenu(true);
    toggle.focus();
    assertMenu(false);
    equal(doc.activeElement, toggle, 'leaving a non-modal menu keeps the chosen outside focus');
    toggle.dispatchEvent(new w.KeyboardEvent('keydown', {key: 'Escape', bubbles: true}));
    equal(doc.activeElement, toggle, 'Escape on a closed menu does not steal focus');
    await w.happyDOM.close();
}
const config = fs.readFileSync(path.join(root, 'js/site-config.js'), 'utf8');
for (const [pathname, pageRoot, active, configured] of [
    ['/index.html', '', '', true],
    ['/life/', '../', 'life', true],
    ['/world/index.html', '../', 'world', true],
    ['/english/junior-g7a-02.html', '../', 'english', true],
    ['/game/net.html', '../', '', false],
]) {
    const browser = new Window({url: 'https://example.test' + pathname, width: 390, height: 600,
        settings: { disableJavaScriptFileLoading: true, disableCSSFileLoading: true }});
    const doc = browser.document;
    doc.write('<div id="site-header"></div><div id="site-footer"></div>');
    if (configured) browser.eval(config);
    browser.eval(script);
    browser.SeriesChrome.mount({root: pageRoot, active});
    const drawer = doc.getElementById('mobile-menu');
    const links = [...drawer.querySelectorAll('a')];
    const lifeLinks = links.filter(link => link.href === 'https://example.test/life/');
    equal(lifeLinks.length, 1, 'Life has exactly one correctly resolved mobile link');
    const life = lifeLinks[0];
    equal(links[0].href, 'https://example.test/index.html', 'Home retains first position');
    equal(links.indexOf(life), 1, 'Life immediately follows Home in the mobile drawer');
    equal(life.classList.contains('text-primary'), active === 'life', 'Life active styling retained');
    const world = links.filter(link => link.href === 'https://example.test/world/index.html');
    equal(world.length, 1, 'World has one mobile link');
    equal(links.indexOf(world[0]), 2, 'World follows Life');
    equal(world[0].classList.contains('text-primary'), active === 'world', 'World active styling retained');
    equal(doc.querySelectorAll('header nav a[href$="world/index.html"]').length, 1, 'Desktop World navigation');

    const open = doc.getElementById('mobile-menu-button');
    open.click();
    equal(doc.activeElement, doc.getElementById('close-menu-button'), 'drawer still opens at top');
    life.addEventListener('click', event => event.preventDefault());
    life.focus();
    life.click();
    equal(open.getAttribute('aria-expanded'), 'false', 'Life activation closes drawer');
    equal(doc.activeElement, open, 'closing does not strand focus inside drawer');
    await browser.happyDOM.close();
}
const w = new Window({settings: {disableJavaScriptFileLoading: true, disableCSSFileLoading: true, disableJavaScriptEvaluation: true}});
w.document.write(fs.readFileSync(path.join(root, 'index.html'), 'utf8'));
equal(w.document.querySelector('#about a[href="https://github.com/wq-win"]').getAttribute('aria-label'), 'GitHub 主页', 'About GitHub named');
equal(w.document.querySelector('#about a[href^="mailto:"]').getAttribute('aria-label'), '发送邮件', 'About mail named');
await w.happyDOM.close();
console.log(`Chrome accessibility: ${checks} checks passed`);
