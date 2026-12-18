// سقف المشهد السداسي كان بيعرض حرف D الزجاجي. الحرف ده بس يبقى M، وباقي المشاهد تفضل على الصورة الأصلية.
(() => {
  const SRC = 'assets/daily/ceiling-m.jpg?v=2';

  function water() {
    return window.AppState?.get?.('ViewController/scroll')?.views?.find(view => view.fragName === 'CleanRoom')?.layers?.water;
  }

  function mount(tries) {
    const mesh = water();
    const uniforms = mesh?.shader?.uniforms;
    if (!uniforms?.tVideo || typeof Utils3D === 'undefined' || typeof Utils3D.getTexture !== 'function') {
      if (tries < 400) setTimeout(() => mount(tries + 1), 100);
      return;
    }
    const shared = window.AppState?.get?.('ViewController/video')?.uniform;
    if (uniforms.tVideo === shared || !mesh.__ceilingM) {
      const tex = mesh.__ceilingTex || Utils3D.getTexture(SRC);
      mesh.__ceilingTex = tex;
      const type = uniforms.tVideo.type;
      uniforms.tVideo = type ? { value: tex, type } : { value: tex };
      mesh.__ceilingM = true;
    }
    if (tries < 80) setTimeout(() => mount(tries + 1), 250);
  }

  mount(0);
})();
