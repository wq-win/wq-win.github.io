/* Page-level player mode for games that manage their own app layout.
   Do not reparent the canvas, rerender apps, reload, or touch saved game state. */
(function () {
    'use strict';
    var body = document.body;
    var source = document.currentScript && document.currentScript.src;
    if (!body || !source || body.hasAttribute('data-game-page-screen') || document.querySelector('[data-game-view]')) return;
    var path = location.pathname.replace(/\/index\.html$/, '/');
    var root = document.querySelector('main') || document.getElementById('root');
    if (!root) return;
    body.setAttribute('data-game-page-screen', '');
    var button = document.createElement('button');
    button.type = 'button';
    button.className = 'mylog-screen-control';
    button.setAttribute('data-game-fullscreen', '');
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('aria-label', '全屏游戏');
    button.title = '全屏游戏';
    button.textContent = '⛶';
    var status = document.createElement('span');
    status.className = 'game-view-status';
    status.setAttribute('data-game-view-status', '');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    var existing = null;
    if (/\/snake-arena\.html$/.test(path)) existing = root.querySelector('.bar');
    else if (/\/sheep-triple\.html$/.test(path)) existing = root.querySelector('.masthead');
    else if (/\/pelvic-rhythm\.html$/.test(path)) existing = root.querySelector('.hero');
    if (existing) {
        if (!button.isConnected) existing.appendChild(button);
        existing.appendChild(status);
    } else {
        var toolbar = document.createElement('div');
        toolbar.className = 'mylog-screen-toolbar';
        toolbar.append(button, status);
        // Jianghu renders and replaces its #root contents. Keep our control outside it.
        if (root.id === 'root') {
            toolbar.classList.add('mylog-screen-jh-toolbar');
            body.insertBefore(toolbar, root);
        } else root.insertBefore(toolbar, root.firstChild);
    }
    var style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = new URL('../css/game-view.css?v=20261229-screen', source).href;
    document.head.appendChild(style);
    var script = document.createElement('script');
    script.src = new URL('./game-view.js?v=20261229-screen', source).href;
    document.body.appendChild(script);
})();
