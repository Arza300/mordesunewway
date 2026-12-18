// 七条透明水晶纸带。位置用短插值跟着指针，不再用拖慢的 CSS 过渡。
(() => {
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  if (!fine.matches || reduce.matches) return;

  const style = document.createElement('style');
  style.textContent = `
    html.mordesu-glow, html.mordesu-glow * { cursor: none !important; }
    html.mordesu-glow input, html.mordesu-glow textarea, html.mordesu-glow select,
    html.mordesu-glow option, html.mordesu-glow [contenteditable="true"] { cursor: text !important; }
    .cur-confetti {
      position: fixed;
      inset: 0;
      z-index: 80;
      pointer-events: none;
      opacity: 0;
    }
    .cur-confetti.is-active { opacity: 1; }
    .cur-confetti .cursor {
      position: absolute;
      left: 0;
      top: 0;
      width: 6px;
      height: 15px;
      border-radius: 2px;
      pointer-events: none;
      opacity: calc(0.78 - var(--i) * 0.07);
      background: linear-gradient(165deg, rgba(255,255,255,0.78) 0%, rgba(214,236,255,0.28) 46%, rgba(255,255,255,0.06) 100%);
      border: 1px solid rgba(255,255,255,0.62);
      box-shadow: inset 0 0 5px rgba(255,255,255,0.72), 0 0 8px rgba(186,222,255,0.28);
      will-change: transform;
    }
  `;
  document.head.appendChild(style);
  document.documentElement.classList.add('mordesu-glow');

  const box = document.createElement('div');
  box.className = 'cur cur-confetti';
  box.setAttribute('aria-hidden', 'true');
  const bits = [];
  for (let i = 0; i < 7; i++) {
    const el = document.createElement('i');
    el.className = 'cursor';
    el.style.setProperty('--i', String(i));
    box.appendChild(el);
    bits.push({ el, i, x: 0, y: 0 });
  }

  let tx = 0, ty = 0, lx = 0, ly = 0, angle = 0, speed = 0, gather = 0;
  let inside = false, ready = false, running = false, raf = 0, last = 0, middle = false;

  function typingTarget(target) {
    return !!(target && target.closest && target.closest('input, textarea, select, [contenteditable="true"]'));
  }
  function mount() {
    if (!box.isConnected && document.body) document.body.appendChild(box);
  }
  function frame(now) {
    raf = 0;
    if (document.hidden) { running = false; return; }
    const dt = Math.min(32, now - last || 16);
    last = now;
    if (!ready) {
      for (const bit of bits) { bit.x = tx; bit.y = ty; }
      ready = true;
    }
    gather += ((middle ? 1 : 0) - gather) * (1 - Math.exp(-dt / 70));
    const open = 1 - gather;
    speed += (0 - speed) * (1 - Math.exp(-dt / 160));
    let lagging = false;
    for (const bit of bits) {
      const follow = 1 - Math.exp(-dt / (14 + (12 + bit.i * 16) * open));
      bit.x += (tx - bit.x) * follow;
      bit.y += (ty - bit.y) * follow;
      if (Math.hypot(tx - bit.x, ty - bit.y) > 0.4) lagging = true;
      const spread = (bit.i - 3) * 12 * Math.PI / 180 * open;
      const trail = (10 + bit.i * 8 + speed * bit.i * 11) * open;
      bit.el.style.transform = `translate3d(${bit.x.toFixed(2)}px,${bit.y.toFixed(2)}px,0) translate(-50%,-50%) rotate(${(angle + Math.PI / 2 + spread).toFixed(4)}rad) translateY(${trail.toFixed(2)}px)`;
    }
    if (inside || lagging || speed > 0.03 || Math.abs((middle ? 1 : 0) - gather) > 0.015) {
      running = true;
      raf = requestAnimationFrame(frame);
    } else running = false;
  }
  function wake() {
    mount();
    if (document.hidden || running) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || !fine.matches || reduce.matches) return;
    const typing = typingTarget(event.target);
    document.documentElement.classList.toggle('mordesu-glow', !typing);
    box.classList.toggle('is-active', !typing);
    inside = !typing;
    if (typing) return;
    const x = event.clientX, y = event.clientY;
    if (ready) {
      const dx = x - lx, dy = y - ly, distance = Math.hypot(dx, dy);
      if (distance > 0.5) angle = Math.atan2(dy, dx);
      speed = Math.min(1, distance / 28);
    }
    tx = x;
    ty = y;
    lx = x;
    ly = y;
    wake();
  }, { passive: true });
  addEventListener('pointerdown', event => {
    if (event.button !== 1 || event.pointerType === 'touch') return;
    middle = !middle;
    wake();
  }, { passive: true });
  addEventListener('pointerleave', event => {
    if (event.pointerType === 'touch') return;
    inside = false;
    box.classList.remove('is-active');
    wake();
  }, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  });
  const shutdown = () => {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    box.remove();
    style.remove();
    document.documentElement.classList.remove('mordesu-glow');
  };
  fine.addEventListener('change', () => { if (!fine.matches) shutdown(); });
  reduce.addEventListener('change', () => { if (reduce.matches) shutdown(); });
  if (document.body) mount();
  else document.addEventListener('DOMContentLoaded', mount, { once: true });
})();
