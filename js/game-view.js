(function () {
    'use strict';
    // Fullscreen is presentation only: never reload the level or replace selected cards.
    Array.from(document.querySelectorAll('[data-game-view]')).concat(Array.from(document.querySelectorAll('[data-game-page-screen]'))).forEach(function (table) {
        var pageView = table === document.body;
        var target = pageView ? document.documentElement : table;
        var button = table.querySelector('[data-game-fullscreen]');
        var announcement = table.querySelector('[data-game-view-status]');
        if (!button || !announcement) return;
        var expanded = false;
        var nativeEntered = false;
        var pending = false;
        var restoreFocusPending = false;
        var lastExpanded = null;
        var lastNative = null;
        var orientationRequested = false;
        var hintTimer = null;
        function coarseTouch() {
            return typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
        }
        function portraitTouch() {
            return coarseTouch() && window.matchMedia('(orientation: portrait)').matches;
        }
        function clearHint() {
            if (hintTimer !== null) clearTimeout(hintTimer);
            hintTimer = null;
            if (announcement.classList) announcement.classList.remove('game-view-landscape-hint');
        }
        function hintLandscape() {
            if (!expanded || !portraitTouch()) return;
            clearHint();
            announcement.textContent = '可旋转手机横屏游玩；若无法旋转，请关闭系统竖屏锁定。';
            announcement.classList.add('game-view-landscape-hint');
            hintTimer = setTimeout(clearHint, 5500);
        }
        function lockLandscape() {
            if (!coarseTouch() || orientationRequested) return;
            if (typeof screen === 'undefined' || !screen.orientation || typeof screen.orientation.lock !== 'function') {
                hintLandscape();
                return;
            }
            orientationRequested = true;
            try {
                var result = screen.orientation.lock('landscape');
                if (result && typeof result.then === 'function') result.then(function () {
                    if (!expanded || document.fullscreenElement !== target) unlockLandscape();
                }, function () { hintLandscape(); });
            } catch (error) { hintLandscape(); }
        }
        function unlockLandscape() {
            if (!orientationRequested) return;
            orientationRequested = false;
            if (typeof screen !== 'undefined' && screen.orientation && typeof screen.orientation.unlock === 'function') {
                try { screen.orientation.unlock(); } catch (error) { /* Browser owns any lock. */ }
            }
        }

        function update(message) {
            table.classList.toggle('is-expanded', expanded);
            if (!pageView) document.body.classList.toggle('game-view-open', expanded);
            button.setAttribute('aria-pressed', expanded ? 'true' : 'false');
            var native = document.fullscreenElement === target;
            button.textContent = pageView ? (expanded ? '×' : '⛶') : (expanded ? (native ? '退出全屏 ⛶' : '退出铺满 ⛶') : '全屏游戏 ⛶');
            if (pageView) button.setAttribute('aria-label', expanded ? (native ? '退出全屏游戏' : '退出沉浸模式') : '全屏游戏');
            button.title = expanded ? '退出放大游戏，也可以按 Esc' : '放大游戏；不支持系统全屏时铺满网页';
            button.disabled = pending;
            // A canceled request may settle after Escape; disabled controls
            // cannot receive focus, so restore it only once exit is complete.
            if (restoreFocusPending && !pending && !expanded && !native) {
                restoreFocusPending = false;
                button.focus();
            }
            if (message && !(announcement.classList && announcement.classList.contains('game-view-landscape-hint'))) announcement.textContent = message;
            if (expanded !== lastExpanded || native !== lastNative) {
                lastExpanded = expanded;
                lastNative = native;
                table.dispatchEvent(new CustomEvent('gameviewchange', { bubbles: true, detail: { expanded: expanded, native: native } }));
            }
        }

        function collapse() {
            expanded = false;
            clearHint();
            unlockLandscape();
            restoreFocusPending = true;
            update('已恢复普通视图。');
        }

        function finishRequest() {
            pending = false;
            update(expanded ? (document.fullscreenElement === target ? '已进入全屏游戏。' : '游戏已铺满网页；可点退出或按 Esc 返回。') : '已恢复普通视图。');
            if (expanded && document.fullscreenElement !== target) hintLandscape();
        }

        function leaveNative() {
            pending = true;
            update();
            try {
                var result = document.exitFullscreen();
                if (result && typeof result.then === 'function') result.then(function () {
                    pending = false;
                    if (document.fullscreenElement !== target) collapse();
                    else update();
                }, function () {
                    pending = false;
                    update('暂时未能退出全屏，请按 Esc 或使用浏览器的退出全屏按钮。');
                });
                else { pending = false; update(); }
            } catch (error) {
                pending = false;
                update('暂时未能退出全屏，请按 Esc 或使用浏览器的退出全屏按钮。');
            }
        }

        button.addEventListener('click', function () {
            if (pending) return;
            if (expanded) {
                if (document.fullscreenElement === target) leaveNative();
                else collapse();
                return;
            }
            expanded = true;
            update('游戏已铺满网页。');
            if (typeof target.requestFullscreen !== 'function' || document.fullscreenEnabled === false) { hintLandscape(); return; }
            pending = true;
            update();
            try {
                var result = target.requestFullscreen();
                if (result && typeof result.then === 'function') result.then(finishRequest, finishRequest);
                else finishRequest();
            } catch (error) { finishRequest(); }
        });
        document.addEventListener('fullscreenchange', function () {
            if (document.fullscreenElement === target) {
                nativeEntered = true;
                // Escape can cancel the in-page view while a native request is pending.
                if (!expanded) { leaveNative(); return; }
                update();
                lockLandscape();
            } else if (nativeEntered) {
                nativeEntered = false;
                collapse();
            }
        });
        document.addEventListener('keydown', function (event) {
            if (event.key !== 'Escape' || !expanded || document.fullscreenElement === target || table.querySelector('dialog[open]')) return;
            event.preventDefault();
            if (pageView && typeof event.stopImmediatePropagation === 'function') event.stopImmediatePropagation();
            collapse();
        }, pageView);
        update();
    });
}());
