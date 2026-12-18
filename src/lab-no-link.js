// CleanRoom: اللوحة الجولد كانت بتفتح atlab.io؛ نقفل الرابط ونسيّب الهوفَر.
(() => {
  function room() {
    return window.AppState?.get?.('ViewController/scroll')?.views?.find(view => view.fragName === 'CleanRoom') || null;
  }

  function disarm(hit) {
    if (!hit) return false;
    if (hit.__clickCallback) hit.__clickCallback = undefined;
    if (hit._divSelect) hit._divSelect = undefined;
    try { hit.seo?.unlink?.(); } catch (_) {}
    return true;
  }

  function apply() {
    const hit = room()?.layers?.hit;
    if (hit) disarm(hit);
    requestAnimationFrame(apply);
  }

  apply();
})();
