// الشريط العلوي، مشغّل الموسيقى، ولوحة «What are you looking for?» يفضلوا مخفيين.
(() => {
  const style = document.createElement('style');
  style.textContent = '.ChatDOM{display:none !important;visibility:hidden !important}';
  document.head.appendChild(style);

  function hideMusic() {
    const previous = document.querySelector('button[aria-label="Previous Song"]');
    let wrap = previous?.parentElement;
    if (!wrap?.querySelector('button[aria-label="Next Song"]')) return;
    wrap.style.setProperty('display', 'none', 'important');
    wrap.setAttribute('aria-hidden', 'true');
  }

  function findNav() {
    const scroll = window.AppState?.get?.('ViewController/scroll');
    let node = scroll;
    const seen = new Set();
    while (node && !seen.has(node)) {
      seen.add(node);
      if (node.ref_NavUI317?.fragName === 'NavUI') return node.ref_NavUI317;
      if (node.fragName === 'NavUI') return node;
      node = node.parent;
    }
    return null;
  }

  function hideNav(nav) {
    const ui = nav.ui;
    if (!ui) return;
    ui.visible = false;
    ui.alpha = 0;
    if (ui.group) {
      ui.group.visible = false;
      if ('alpha' in ui.group) ui.group.alpha = 0;
    }
    if (ui.__mordesuHidden) return;
    ui.__mordesuHidden = 1;
    if (typeof ui.tween === 'function') {
      const tween = ui.tween.bind(ui);
      ui.tween = (props, ...rest) => {
        if (props && Object.prototype.hasOwnProperty.call(props, 'alpha')) props = { ...props, alpha: 0 };
        return tween(props, ...rest);
      };
    }
    nav.startRender?.(() => {
      ui.visible = false;
      ui.alpha = 0;
      if (ui.group) ui.group.visible = false;
    });
  }

  function hideSearch() {
    const chat = document.querySelector('.ChatDOM');
    if (chat) {
      chat.style.setProperty('display', 'none', 'important');
      chat.setAttribute('aria-hidden', 'true');
    }
    const views = window.AppState?.get?.('ViewController/scroll')?.views || [];
    const work = views.find(view => view.chat?.fragName === 'ChatDOM');
    const uniforms = window.AppState?.get?.('ViewController/uniforms');
    if (uniforms?.uChatOpen) uniforms.uChatOpen.value = 0;
    const panel = work?.chat;
    if (!panel || panel.__mordesuHidden) return;
    panel.__mordesuHidden = 1;
    panel.startRender?.(() => {
      if (panel.wrapper) panel.wrapper.progress = 0;
      const live = window.AppState?.get?.('ViewController/uniforms');
      if (live?.uChatOpen) live.uChatOpen.value = 0;
    });
  }

  let settled = 0;
  function apply() {
    hideMusic();
    hideSearch();
    const nav = findNav();
    if (nav) hideNav(nav);
    settled += 1;
    // بعد ما تتخبى العناصر، خفّف التكرار على الموبايل عشان ما ياكلش فريمات السكرول.
    const phone = (window.Stage?.width > 0
      ? Stage.height > Stage.width && Stage.width <= 768
      : innerWidth <= 768 && innerHeight > innerWidth) || !!window.Device?.mobile?.phone;
    if (phone && settled > 90) {
      setTimeout(apply, 500);
      return;
    }
    requestAnimationFrame(apply);
  }

  new MutationObserver(hideMusic).observe(document.documentElement, { childList: true, subtree: true });
  apply();
})();
