// على الهاتف فقط: خفّض DPR والطبقات الثقيلة عشان التصفح يبقى أسلس، من غير ما تغيّر الكمبيوتر.
(() => {
  const PHONE_MAX = 768;

  function phoneLayout() {
    if (window.Stage?.width > 0) return Stage.height > Stage.width && Stage.width <= PHONE_MAX;
    return (innerWidth <= PHONE_MAX && innerHeight > innerWidth) || !!window.Device?.mobile?.phone;
  }

  function targetDpr() {
    return Math.min(window.devicePixelRatio || 1, 1.15);
  }

  function applyDpr() {
    if (!phoneLayout()) return;
    const dpr = targetDpr();
    try {
      const nuke = window.RenderManager?.nuke || window.World?.NUKE || window.World?.nuke;
      if (!nuke) return;
      nuke.dpr = dpr;
      const renderer = nuke.renderer;
      if (renderer && typeof renderer.setPixelRatio === 'function') renderer.setPixelRatio(dpr);
      if (typeof nuke.setSize === 'function' && window.Stage?.width) nuke.setSize(Stage.width, Stage.height);
      else if (typeof window.RenderManager?.setSize === 'function' && window.Stage?.width) {
        RenderManager.setSize(Stage.width, Stage.height);
      }
    } catch (_) {}
  }

  function easeFluid() {
    if (!phoneLayout()) return false;
    // استنى جاهزية المشهد؛ إنشاء MouseFluid بدري بيكسر تهيئة Fluid.
    if (!window.AppState?.get?.('ViewController/scroll')?.views?.length) return false;
    try {
      if (typeof MouseFluid === 'undefined' || typeof MouseFluid.instance !== 'function') return false;
      const fluid = MouseFluid.instance();
      if (!fluid || fluid.__mobileSmooth) return !!fluid;
      fluid.__mobileSmooth = 1;
      // على اللمس: وقف تحديث سائل المؤشر عشان ما ياكلش الفريم وقت السكرول.
      if (typeof fluid.disable === 'function') fluid.disable();
      else if ('enabled' in fluid) fluid.enabled = false;
      else if (fluid.mesh) fluid.mesh.visible = false;
      return true;
    } catch (_) {
      return false;
    }
  }

  function arm(tries) {
    applyDpr();
    const fluidReady = easeFluid();
    if (tries < 120 && !fluidReady) setTimeout(() => arm(tries + 1), 250);
    else if (tries < 40) setTimeout(() => arm(tries + 1), 250);
  }

  window.addEventListener('resize', applyDpr);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) applyDpr();
  });
  arm(0);
})();
