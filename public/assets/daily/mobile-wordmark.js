// على الهاتف فقط: صغّر كلمة MORDESU عشان تدخل عرض الشاشة بهامش، من غير ما تغيّر مقياس الكمبيوتر.
(() => {
  const BASE = { x: 5.64, y: 5.64, z: 7 };
  const PHONE_MAX = 768;
  const SIDE_MARGIN = 0.1;

  function phoneLayout() {
    return !!(window.Stage && Stage.width > 0 && Stage.height > Stage.width && Stage.width <= PHONE_MAX);
  }

  function home() {
    return window.AppState?.get?.('ViewController/scroll')?.views?.find(view => view.fragName === 'Home') || null;
  }

  function logoMesh() {
    return home()?.layers?.particles?.layers?.logo || null;
  }

  function camera() {
    return home()?.layers?.camera?.camera || null;
  }

  function fitFactor(logo, cam) {
    logo.geometry?.computeBoundingBox?.();
    const box = logo.geometry?.boundingBox;
    if (!box || typeof Vector3 === 'undefined') return 1;
    logo.updateMatrixWorld?.(true);
    cam.updateMatrixWorld?.(true);

    const worldWidth = (box.max.x - box.min.x) * BASE.x;
    const center = new Vector3().setFromMatrixPosition(logo.matrixWorld);
    const camPos = new Vector3().setFromMatrixPosition(cam.matrixWorld);
    const dist = Math.max(0.001, camPos.distanceTo(center));
    const visibleH = 2 * Math.tan((cam.fov * Math.PI) / 360) * dist;
    const visibleW = visibleH * cam.aspect;
    const target = visibleW * (1 - SIDE_MARGIN * 2);
    return Math.min(1, Math.max(0.52, target / worldWidth));
  }

  function apply() {
    const logo = logoMesh();
    const cam = camera();
    if (!logo?.scale || !cam) return false;

    if (!phoneLayout()) {
      if (logo.__mobileWordmark) {
        logo.scale.set(BASE.x, BASE.y, BASE.z);
        logo.__mobileWordmark = 0;
      }
      return true;
    }

    const fit = fitFactor(logo, cam);
    const nextX = BASE.x * fit;
    const nextY = BASE.y * fit;
    const nextZ = BASE.z * fit;
    if (
      Math.abs(logo.scale.x - nextX) > 0.01 ||
      Math.abs(logo.scale.y - nextY) > 0.01 ||
      Math.abs(logo.scale.z - nextZ) > 0.01
    ) {
      logo.scale.set(nextX, nextY, nextZ);
    }
    logo.__mobileWordmark = fit;
    return true;
  }

  function arm(tries) {
    if (!apply()) {
      if (tries < 320) setTimeout(() => arm(tries + 1), 100);
      return;
    }
    let tick = 0;
    const loop = () => {
      tick += 1;
      // على الموبايل حدّث المقياس كل كام فريم بدل كل فريم.
      if (!phoneLayout() || tick % 4 === 0) apply();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    window.addEventListener('resize', apply);
  }

  arm(0);
})();
