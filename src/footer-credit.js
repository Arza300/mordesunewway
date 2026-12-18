// نهاية الموقع: © 2027 Mordesu Studio + الرقم الضريبي، بخط Bodoni italic زي كلمة MORDESU في الأول.
(() => {
  const style = document.createElement('style');
  style.textContent = `
    @font-face {
      font-family: "mordesu-bodoni";
      src: url("assets/daily/bodoni-moda-italic.ttf") format("truetype");
      font-style: italic;
      font-weight: 400;
      font-display: swap;
    }
    #footer-credit {
      position: fixed;
      left: 50%;
      bottom: 5.5vh;
      transform: translateX(-50%);
      z-index: 5;
      margin: 0;
      padding: 0;
      pointer-events: none;
      opacity: 0;
      transition: opacity .45s ease;
      color: #fff;
      text-align: center;
      font-family: "mordesu-bodoni", "Bodoni Moda", "Didot", "Times New Roman", serif;
      font-style: italic;
      font-weight: 400;
      letter-spacing: 0.04em;
      line-height: 1.35;
      text-shadow: 0 0 12px rgba(255,255,255,.18);
      white-space: nowrap;
    }
    #footer-credit .line1 {
      display: block;
      font-size: clamp(18px, 2.4vw, 30px);
    }
    #footer-credit .line2 {
      display: block;
      margin-top: 0.35em;
      font-size: clamp(12px, 1.45vw, 17px);
      opacity: 0.92;
      letter-spacing: 0.06em;
    }
    @media (max-width: 768px) {
      #footer-credit {
        bottom: max(3.2vh, calc(18px + env(safe-area-inset-bottom, 0px)));
        width: calc(100% - 40px);
        max-width: 360px;
        box-sizing: border-box;
        white-space: normal;
        line-height: 1.4;
      }
      #footer-credit .line1 {
        font-size: clamp(18px, 5.4vw, 24px);
        letter-spacing: 0.03em;
      }
      #footer-credit .line2 {
        margin-top: 0.45em;
        font-size: clamp(11px, 3.3vw, 14px);
        letter-spacing: 0.03em;
        word-break: break-word;
      }
    }
  `;
  document.head.appendChild(style);

  const el = document.createElement('div');
  el.id = 'footer-credit';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<span class="line1">© 2027 Mordesu Studio</span><span class="line2">Tax Registration Number: 101439954</span>';

  function mount() {
    if (!el.isConnected && document.body) document.body.appendChild(el);
  }

  function footer() {
    return window.AppState?.get?.('ViewController/scroll')?.views?.find(view => view.fragName === 'Footer') || null;
  }

  function phoneLayout() {
    return !!(window.Stage && Stage.width > 0 && Stage.height > Stage.width && Stage.width <= 768);
  }

  function visible() {
    const scene = footer();
    if (!scene || scene._invisible || scene.active === false || scene.visible === false) return false;
    const progress = scene.scrollProgress;
    if (progress == null) return !!scene.visible;
    // الكمبيوتر: قرب نهاية Footer فقط.
    if (!phoneLayout()) return progress > 0.72;
    // الهاتف: مشهد Footer ظاهر مبكرًا، والتمرير نادرًا يوصل 0.72 قبل ما الشكل يخلص.
    if (progress > 0.22) return true;
    const global = window.AppState?.get?.('ViewController/scroll')?.progress;
    return global != null && global > 0.82;
  }

  let syncTick = 0;
  function sync() {
    syncTick += 1;
    const onPhone = phoneLayout();
    if (!onPhone || syncTick % 3 === 0) {
      mount();
      el.style.opacity = visible() ? '1' : '0';
    }
    requestAnimationFrame(sync);
  }

  if (document.fonts?.load) document.fonts.load('italic 24px mordesu-bodoni');
  sync();
})();
