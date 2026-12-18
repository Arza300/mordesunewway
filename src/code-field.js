// 首页那团绿色粒子换成缓慢下落、像在逐字写出来的代码。
// 在主内容（字标等）之前就开始渐显，离开首页再淡出；不挡住点击。
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const DELAY_MS = 3000;
  const INTRO_MS = 1600;
  const LINES = [
    'const frame = motion.frame()',
    'glass.transmission = 0.92',
    'camera.position.z = 8',
    'if (scroll > scene.end) return',
    'mix(blue, orange, 0.18)',
    'await scene.ready()',
    'helix.rotation.y += dt',
    'material.roughness = 0.04',
    'return brand.wordmark',
    'light.intensity = 1.4',
    'function tick(now) {',
    '  uTime.value = now',
    '}',
    'type Face = "glass"',
    'export const studio = "Mordesu"',
    'ease: "power3.out"',
    'opacity = clamp(t, 0, 1)',
    'nav.open("work")',
    'shader.compile()',
    'pointer.x = clientX'
  ];
  const WARM = new Set('{}()=>;'.split(''));

  const phone = () => (window.Stage?.width > 0
    ? Stage.height > Stage.width && Stage.width <= 768
    : innerWidth <= 768 && innerHeight > innerWidth) || !!window.Device?.mobile?.phone;
  const canvas = document.createElement('canvas');
  canvas.id = 'code-field';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:4;opacity:0;';
  const ctx = canvas.getContext('2d', { alpha: true, desynchronized: true });
  let columns = [], width = 0, height = 0, dpr = 1, raf = 0, last = 0, running = false;
  let born = -1, frameSkip = 0;
  let parallax = 0, drift = 0;

  function homeView() {
    const scroll = window.AppState?.get?.('ViewController/scroll');
    return scroll?.views?.find(view => view.fragName === 'Home') || null;
  }
  function dust() {
    return homeView()?.layers?.particles?.layers?.particles || null;
  }
  function hideDust() {
    const field = dust();
    if (!field) return;
    field.visible = false;
    if (field.group) field.group.visible = false;
    if (field.mesh) field.mesh.visible = false;
    field.preventUpdate = true;
  }
  // زي النجوم: السكرول يحرّك طبقة الكود بعمق مختلف قبل ما تفوت الهوم.
  function scrollMotion() {
    const home = homeView();
    const progress = home?.scrollProgress ?? 0;
    const delta = Number(window.AppState?.get?.('ViewController/scrollDeltaV') || 0);
    const onPhone = phone();
    const travel = progress * height * (onPhone ? 0.48 : 0.72);
    return { progress, delta, travel };
  }
  // 主内容出现前就允许显示；滚离首页时再按进度淡出。
  function sceneAmount() {
    const home = homeView();
    if (!home) return 1;
    if (home._invisible) return 0;
    const progress = home.scrollProgress ?? 0;
    if (progress < 0.55) return 1;
    if (home.active === false) return 0;
    return Math.max(0, 1 - (progress - 0.55) / 0.4);
  }
  function introAmount(now) {
    if (born < 0) born = now;
    const elapsed = now - born;
    if (elapsed < DELAY_MS) return 0;
    if (reduce.matches) return 1;
    const t = (elapsed - DELAY_MS) / INTRO_MS;
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    // ease-out：先慢后稳，看起来是自然渐显。
    return 1 - Math.pow(1 - t, 2);
  }
  function amountGate(now) {
    return sceneAmount() * introAmount(now);
  }
  function layout() {
    dpr = phone() ? 1 : Math.min(devicePixelRatio || 1, 1.75);
    width = innerWidth;
    height = innerHeight;
    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = phone()
      ? Math.max(4, Math.round(width / 220))
      : Math.max(7, Math.round(width / 150));
    columns = Array.from({ length: count }, (_, index) => {
      const line = LINES[index % LINES.length];
      const advance = 7.4;
      const maxX = Math.max(24, width - line.length * advance - 28);
      // depth أقرب = يتحرك أسرع مع السكرول زي النجوم القريبة.
      const depth = 0.35 + Math.random() * 0.65;
      return {
        x: 24 + Math.random() * maxX,
        y: Math.random() * height,
        speed: (8 + Math.random() * 14) * (0.7 + depth * 0.5),
        depth,
        sway: (Math.random() - 0.5) * 0.14,
        line,
        typed: 0,
        rate: 8 + Math.random() * 6,
        pause: index * 90 + Math.random() * 220
      };
    });
  }
  function mount() {
    if (!canvas.isConnected && document.body) document.body.appendChild(canvas);
  }
  function frame(now) {
    raf = 0;
    hideDust();
    if (document.hidden) { running = false; return; }
    const onPhone = phone();
    // على الموبايل ارسم كل فريمين عشان السكرول يفضل سلس.
    if (onPhone && amountGate(now) > 0.01) {
      frameSkip ^= 1;
      if (frameSkip) {
        running = true;
        raf = requestAnimationFrame(frame);
        return;
      }
    }
    const dt = Math.min(34, now - last || 16);
    last = now;
    const amount = sceneAmount() * introAmount(now);
    const motion = scrollMotion();
    const ease = 1 - Math.exp(-(onPhone ? 0.008 : 0.011) * dt);
    parallax += (motion.travel - parallax) * ease;
    drift += (motion.delta * (onPhone ? 18 : 28) - drift) * Math.min(1, dt * 0.05);
    drift *= Math.pow(0.92, dt / 16);
    canvas.style.opacity = amount > 0.01 ? '1' : '0';
    ctx.clearRect(0, 0, width, height);
    if (amount > 0.01 && !reduce.matches) {
      ctx.font = '300 13px nbarchitekt, sans-serif';
      ctx.textBaseline = 'top';
      const scrollLift = parallax + drift;
      for (const column of columns) {
        column.y += column.speed * dt / 1000;
        if (column.pause > 0) {
          column.pause -= dt;
          if (column.pause <= 0) {
            column.line = LINES[Math.floor(Math.random() * LINES.length)];
            column.typed = 0;
          }
        } else {
          column.typed += column.rate * dt / 1000;
          if (column.typed >= column.line.length) {
            column.typed = column.line.length;
            column.pause = 640 + Math.random() * 820;
          }
        }
        const depth = column.depth;
        const drawY = column.y + scrollLift * depth;
        const drawX = column.x + scrollLift * column.sway * depth;
        if (column.y > height + 20 || drawY > height + 48) {
          column.y = -28 - Math.random() * height * 0.45 - scrollLift * depth;
          column.line = LINES[Math.floor(Math.random() * LINES.length)];
          column.typed = 0;
          column.pause = Math.random() * 180;
          column.depth = 0.35 + Math.random() * 0.65;
          column.sway = (Math.random() - 0.5) * 0.14;
          column.x = 24 + Math.random() * Math.max(24, width - column.line.length * 7.4 - 28);
        }
        const count = Math.min(column.line.length, Math.floor(column.typed));
        const band = Math.min(1, Math.abs(drawY - height * 0.46) / (height * 0.42));
        const depthVeil = 0.55 + 0.45 * depth;
        const veil = (0.34 + 0.66 * band) * depthVeil;
        const scrollFade = 1 - Math.min(0.35, motion.progress * 0.45);
        for (let i = 0; i < count; i++) {
          const char = column.line[i];
          const newest = i === count - 1;
          const alpha = amount * veil * scrollFade * (newest ? 0.9 : 0.5);
          if (alpha < 0.02) continue;
          const warm = WARM.has(char);
          ctx.fillStyle = newest
            ? `rgba(236,246,255,${alpha})`
            : warm
              ? `rgba(255,154,92,${alpha})`
              : `rgba(132,190,255,${alpha})`;
          ctx.fillText(char, drawX + i * 7.4, drawY);
        }
        if (count > 0 && count < column.line.length && amount > 0.2) {
          ctx.fillStyle = `rgba(186,220,255,${amount * veil * scrollFade * 0.7})`;
          ctx.fillRect(drawX + count * 7.4, drawY + 2, 1.2, 11);
        }
      }
    }
    if (!reduce.matches || dust()) {
      running = true;
      raf = requestAnimationFrame(frame);
    } else running = false;
  }
  function wake() {
    mount();
    if (running || document.hidden) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      return;
    }
    wake();
  });
  addEventListener('resize', () => { layout(); wake(); });
  reduce.addEventListener('change', () => { if (!reduce.matches) wake(); });
  layout();
  if (document.fonts?.load) document.fonts.load('300 13px nbarchitekt');
  if (document.body) wake();
  else document.addEventListener('DOMContentLoaded', wake, { once: true });
})();
