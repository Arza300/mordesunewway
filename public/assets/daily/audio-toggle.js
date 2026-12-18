// زر سماعه زجاجي أسفل الشمال: يوقف ويرجع موسيقى الخلفية عبر Global/audioEnabled.
(() => {
  const style = document.createElement('style');
  style.textContent = `
    #audio-toggle {
      position: fixed;
      left: max(18px, calc(14px + env(safe-area-inset-left, 0px)));
      bottom: max(18px, calc(14px + env(safe-area-inset-bottom, 0px)));
      z-index: 40;
      width: 46px;
      height: 46px;
      margin: 0;
      padding: 0;
      border: 0;
      border-radius: 999px;
      cursor: pointer;
      -webkit-tap-highlight-color: transparent;
      appearance: none;
      color: #eef7ff;
      background:
        radial-gradient(120% 90% at 28% 18%, rgba(255,255,255,0.55) 0%, rgba(255,255,255,0.12) 34%, rgba(255,255,255,0.02) 58%, transparent 72%),
        linear-gradient(160deg, rgba(214,236,255,0.22) 0%, rgba(255,255,255,0.06) 42%, rgba(120,170,210,0.08) 100%);
      border: 1px solid rgba(255,255,255,0.42);
      box-shadow:
        inset 0 1px 0 rgba(255,255,255,0.55),
        inset 0 -8px 14px rgba(8,20,36,0.28),
        0 0 0 1px rgba(186,222,255,0.12),
        0 8px 22px rgba(0,0,0,0.28),
        0 0 18px rgba(170,210,255,0.16);
      backdrop-filter: blur(14px) saturate(1.35);
      -webkit-backdrop-filter: blur(14px) saturate(1.35);
      opacity: 0;
      transform: translateY(8px) scale(0.96);
      transition: opacity 1s ease, transform 1s ease, box-shadow .35s ease, background .35s ease;
      pointer-events: none;
    }
    #audio-toggle.is-visible {
      opacity: 1;
      transform: translateY(0) scale(1);
      pointer-events: auto;
    }
    #audio-toggle::before {
      content: "";
      position: absolute;
      inset: 5px;
      border-radius: inherit;
      pointer-events: none;
      background: linear-gradient(145deg, rgba(255,255,255,0.28), transparent 42%, rgba(140,190,230,0.08));
      box-shadow: inset 0 0 10px rgba(255,255,255,0.18);
    }
    #audio-toggle::after {
      content: "";
      position: absolute;
      top: 7px;
      left: 11px;
      width: 14px;
      height: 7px;
      border-radius: 50%;
      pointer-events: none;
      background: linear-gradient(180deg, rgba(255,255,255,0.85), rgba(255,255,255,0));
      opacity: 0.7;
      filter: blur(0.2px);
    }
    #audio-toggle:hover {
      box-shadow:
        inset 0 1px 0 rgba(255,255,255,0.7),
        inset 0 -8px 14px rgba(8,20,36,0.22),
        0 0 0 1px rgba(210,235,255,0.28),
        0 10px 26px rgba(0,0,0,0.32),
        0 0 24px rgba(180,220,255,0.28);
    }
    #audio-toggle:active {
      transform: scale(0.96);
    }
    #audio-toggle svg {
      position: relative;
      z-index: 1;
      display: block;
      width: 22px;
      height: 22px;
      margin: 0 auto;
      overflow: visible;
      filter: drop-shadow(0 0 4px rgba(186,222,255,0.35));
    }
    #audio-toggle .wave {
      transform-origin: 9px 12px;
      transition: opacity .25s ease, transform .25s ease;
    }
    #audio-toggle.is-muted .wave {
      opacity: 0;
      transform: scale(0.7);
    }
    #audio-toggle .slash {
      opacity: 0;
      stroke-dasharray: 28;
      stroke-dashoffset: 28;
      transition: opacity .25s ease, stroke-dashoffset .3s ease;
    }
    #audio-toggle.is-muted .slash {
      opacity: 1;
      stroke-dashoffset: 0;
    }
    #audio-toggle.is-muted {
      background:
        radial-gradient(120% 90% at 28% 18%, rgba(255,255,255,0.32) 0%, rgba(255,255,255,0.08) 34%, rgba(255,255,255,0.02) 58%, transparent 72%),
        linear-gradient(160deg, rgba(180,200,220,0.14) 0%, rgba(255,255,255,0.04) 42%, rgba(90,120,150,0.08) 100%);
      box-shadow:
        inset 0 1px 0 rgba(255,255,255,0.35),
        inset 0 -8px 14px rgba(8,20,36,0.34),
        0 0 0 1px rgba(186,222,255,0.08),
        0 8px 22px rgba(0,0,0,0.3);
    }
    #audio-toggle.is-phone-hidden {
      display: none !important;
      opacity: 0 !important;
      pointer-events: none !important;
    }
    @media (prefers-reduced-motion: reduce) {
      #audio-toggle,
      #audio-toggle .wave,
      #audio-toggle .slash {
        transition: none;
      }
    }
  `;
  document.head.appendChild(style);

  const button = document.createElement('button');
  button.id = 'audio-toggle';
  button.type = 'button';
  button.setAttribute('aria-label', 'Toggle background music');
  button.setAttribute('aria-pressed', 'false');
  button.innerHTML = `
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="audioGlassStroke" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="rgba(255,255,255,0.95)"/>
          <stop offset="45%" stop-color="rgba(210,235,255,0.88)"/>
          <stop offset="100%" stop-color="rgba(150,190,230,0.7)"/>
        </linearGradient>
      </defs>
      <path
        fill="none"
        stroke="url(#audioGlassStroke)"
        stroke-width="1.35"
        stroke-linecap="round"
        stroke-linejoin="round"
        d="M4.6 9.2h2.7l4.1-3.4v12.4l-4.1-3.4H4.6z"
      />
      <path
        class="wave"
        fill="none"
        stroke="url(#audioGlassStroke)"
        stroke-width="1.25"
        stroke-linecap="round"
        d="M14.4 9.1c1.1 1 1.1 4.8 0 5.8"
      />
      <path
        class="wave"
        fill="none"
        stroke="url(#audioGlassStroke)"
        stroke-width="1.25"
        stroke-linecap="round"
        d="M16.7 7c2 1.8 2 8.2 0 10"
      />
      <path
        class="slash"
        fill="none"
        stroke="url(#audioGlassStroke)"
        stroke-width="1.35"
        stroke-linecap="round"
        d="M6.2 5.4L17.8 18.6"
      />
    </svg>
  `;

  function phoneLayout() {
    return (window.Stage?.width > 0
      ? Stage.height > Stage.width && Stage.width <= 768
      : innerWidth <= 768 && innerHeight > innerWidth) || !!window.Device?.mobile?.phone;
  }

  function mount() {
    if (!button.isConnected && document.body) document.body.appendChild(button);
  }

  function enabled() {
    return !!window.AppState?.get?.('Global/audioEnabled');
  }

  function storedMuted() {
    try {
      return window.Storage?.get?.('muted') === true;
    } catch (_) {
      return false;
    }
  }

  // NavUI الأصلي بيقفل الصوت افتراضيًا. على الديسكتوب نشغّل موسيقى الخلفية للزائر
  // ما لم يكن كتمها قبل كده، ونفتح AudioContext مع أول تفاعل عشان المتصفح ما يمنعهاش.
  let wantMusic = !storedMuted();
  let unlocked = false;

  function resumeAudio() {
    try {
      const ctx = window.GlobalAudio3D?.context || window.GlobalAudio3D?._context;
      if (ctx?.state === 'suspended') ctx.resume?.();
    } catch (_) {}
    unlocked = true;
  }

  const SONG = 'BXRDVJA - Ghost Cities';
  let setupArmed = false;
  let gestured = false;

  function songPlaying() {
    try {
      return !!(window.SFXController?.instance?.()?.activeSounds?.[SONG]?.length);
    } catch (_) {
      return false;
    }
  }

  function armAudioEngine() {
    if (setupArmed || typeof window.GlobalAudio3D?.setup !== 'function') return;
    try {
      // مشغّل الأغنية الأصلي بيتأخر؛ نجهّز المحرك بدري عشان أول كليك ما يضيعش.
      GlobalAudio3D.setup();
      setupArmed = true;
    } catch (_) {}
  }

  function unlockEngine() {
    if (phoneLayout() || !wantMusic) return;
    armAudioEngine();
    if (!window.GlobalAudio3D?.initialized) {
      // Hydra بيفتح الصوت على mouseup فقط.
      document.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, view: window }));
    }
    try {
      const sfx = window.SFXController?.instance?.();
      if (sfx?.initialized && !songPlaying()) sfx.play?.(SONG);
    } catch (_) {}
  }

  function ensureDesktopMusic() {
    if (phoneLayout() || !wantMusic) return;
    const state = window.AppState;
    if (!state?.set) return;
    if (!enabled()) state.set('Global/audioEnabled', true);
    if (window.GlobalAudio3D) {
      GlobalAudio3D.muted = false;
      if (typeof GlobalAudio3D.volume === 'number' && GlobalAudio3D.volume < 0.02) {
        GlobalAudio3D.volume = 0.06;
      }
    }
    if (gestured || unlocked) {
      resumeAudio();
      unlockEngine();
    }
    paint(true);
  }

  function paint(on) {
    button.classList.toggle('is-muted', !on);
    button.setAttribute('aria-pressed', on ? 'true' : 'false');
    button.setAttribute('aria-label', on ? 'Mute background music' : 'Unmute background music');
    button.title = on ? 'Mute' : 'Play';
  }

  function silencePhone() {
    const state = window.AppState;
    if (state?.get?.('Global/audioEnabled')) state.set('Global/audioEnabled', false);
    if (window.GlobalAudio3D) {
      GlobalAudio3D.volume = 0;
      GlobalAudio3D.muted = true;
    }
    paint(false);
  }

  function toggle() {
    if (phoneLayout()) return;
    const state = window.AppState;
    if (!state?.set) return;
    resumeAudio();
    const next = !enabled();
    wantMusic = next;
    state.set('Global/audioEnabled', next);
    if (window.GlobalAudio3D) GlobalAudio3D.muted = !next;
    paint(next);
  }

  function ready() {
    return !!(window.AppState && (window.GlobalAudio3D || window.SFXController));
  }

  let bound = false;
  function bindState() {
    if (bound || !window.AppState?.bind) return;
    bound = true;
    window.AppState.bind('Global/audioEnabled', value => {
      if (phoneLayout()) {
        if (value) silencePhone();
        else paint(false);
        return;
      }
      // NavUI بيحط false بعد التحميل؛ رجّع التشغيل طالما الزائر ما كتمش.
      if (!value && wantMusic) {
        ensureDesktopMusic();
        return;
      }
      paint(!!value);
    });
  }

  button.addEventListener('click', event => {
    event.preventDefault();
    event.stopPropagation();
    toggle();
  });

  const SHOW_DELAY_MS = 4000;
  let shown = false;
  let revealTimer = 0;
  let tries = 0;
  let onPhone = false;

  function hideForPhone() {
    shown = false;
    button.classList.remove('is-visible');
    button.classList.add('is-phone-hidden');
    button.setAttribute('aria-hidden', 'true');
    button.tabIndex = -1;
    silencePhone();
  }

  function allowDesktop() {
    button.classList.remove('is-phone-hidden');
    button.removeAttribute('aria-hidden');
    button.tabIndex = 0;
    paint(enabled());
  }

  function reveal() {
    if (shown || phoneLayout()) return;
    shown = true;
    // force a style flush so the fade always runs from opacity 0
    void button.offsetWidth;
    button.classList.add('is-visible');
  }

  function scheduleReveal() {
    clearTimeout(revealTimer);
    if (phoneLayout() || shown) return;
    revealTimer = setTimeout(reveal, SHOW_DELAY_MS);
  }

  function applyLayout() {
    const phone = phoneLayout();
    if (phone) {
      if (!onPhone) {
        onPhone = true;
        clearTimeout(revealTimer);
        hideForPhone();
      } else {
        silencePhone();
      }
      return;
    }
    if (onPhone || !button.classList.contains('is-visible') && !shown) {
      onPhone = false;
      allowDesktop();
      scheduleReveal();
      return;
    }
    onPhone = false;
  }

  function sync() {
    mount();
    applyLayout();
    if (ready()) {
      bindState();
      armAudioEngine();
      if (phoneLayout()) silencePhone();
      else {
        ensureDesktopMusic();
        paint(enabled());
      }
      return;
    }
    if (++tries > 600) {
      if (phoneLayout()) silencePhone();
      else paint(false);
      return;
    }
    requestAnimationFrame(sync);
  }

  let muteTick = 0;
  function keepPhoneSilent() {
    muteTick += 1;
    if (phoneLayout()) {
      if (muteTick % 2 === 0) silencePhone();
    }
    requestAnimationFrame(keepPhoneSilent);
  }

  function onGesture() {
    if (phoneLayout()) return;
    gestured = true;
    resumeAudio();
    unlockEngine();
    ensureDesktopMusic();
    let tries = 0;
    const retry = () => {
      if (!wantMusic || phoneLayout() || songPlaying() || ++tries > 40) return;
      unlockEngine();
      ensureDesktopMusic();
      setTimeout(retry, 150);
    };
    setTimeout(retry, 150);
  }

  function start() {
    mount();
    paint(false);
    applyLayout();
    sync();
    keepPhoneSilent();
    addEventListener('resize', applyLayout, { passive: true });
    addEventListener('orientationchange', applyLayout, { passive: true });
    for (const event of ['pointerdown', 'keydown', 'touchstart', 'wheel']) {
      addEventListener(event, onGesture, { passive: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();
