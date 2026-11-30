(() => {
    const dialog = document.getElementById('life-viewer');
    if (!dialog || typeof dialog.showModal !== 'function') return;
    const photo = document.getElementById('life-full-photo');
    const counter = document.getElementById('life-viewer-count');
    const previous = document.getElementById('life-prev');
    const next = document.getElementById('life-next');
    const close = document.getElementById('life-close');
    const stage = dialog.querySelector('.life-stage');
    let links = [];
    let index = 0;
    let invoker = null;
    let swipe = null;

    function show(i) {
        if (i < 0 || i >= links.length) return;
        index = i;
        const link = links[i];
        photo.alt = link.querySelector('img').alt;
        photo.src = link.href;
        counter.textContent = `第 ${i + 1} 张，共 ${links.length} 张`;
        previous.setAttribute('aria-disabled', String(i === 0));
        next.setAttribute('aria-disabled', String(i === links.length - 1));
    }

    document.querySelector('.life-wrap').addEventListener('click', event => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const link = event.target.closest('a.life-photo');
        if (!link) return;
        links = Array.from(link.closest('.life-gallery').querySelectorAll('a.life-photo'));
        try {
            dialog.showModal();
        } catch {
            return; // Leave the full-photo link usable if the browser cannot open the dialog.
        }
        event.preventDefault();
        invoker = link;
        show(links.indexOf(link));
        document.documentElement.classList.add('life-viewer-open');
        close.focus();
    });
    close.addEventListener('click', () => dialog.close());
    previous.addEventListener('click', () => show(index - 1));
    next.addEventListener('click', () => show(index + 1));
    dialog.addEventListener('close', () => {
        document.documentElement.classList.remove('life-viewer-open');
        photo.removeAttribute('src');
        swipe = null;
        if (invoker?.isConnected) invoker.focus({ preventScroll: true });
        invoker = null;
    });
    dialog.addEventListener('keydown', event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            show(index + (event.key === 'ArrowLeft' ? -1 : 1));
        }
    });
    stage.addEventListener('pointerdown', event => {
        if (event.pointerType !== 'touch' || !event.isPrimary) { swipe = null; return; }
        swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
    });
    stage.addEventListener('pointerup', event => {
        if (swipe?.id !== event.pointerId) return;
        const dx = event.clientX - swipe.x;
        const dy = event.clientY - swipe.y;
        swipe = null;
        if (Math.abs(dx) >= 45 && Math.abs(dx) > 1.4 * Math.abs(dy)) show(index + (dx < 0 ? 1 : -1));
    });
    stage.addEventListener('pointercancel', () => { swipe = null; });
})();
