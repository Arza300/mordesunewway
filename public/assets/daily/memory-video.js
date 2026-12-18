// مكان حرف D: نفس اللوحة، والفيديو يبان خافت زي ذكرى. الحرف نفسه ما يرجعش.
(() => {
  const GHOST = 0.24;
  const STORY = 'https://nabd-elwatan.com/mordesu-studio-%d8%a7%d8%b3%d8%aa%d9%88%d8%af%d9%8a%d9%88-%d8%aa%d9%82%d9%86%d9%8a-%d9%85%d8%b5%d8%b1%d9%8a-%d9%8a%d8%b1%d8%b3%d8%ae-%d8%ad%d8%b6%d9%88%d8%b1%d9%87-%d9%81%d9%8a-%d8%aa%d8%b7/';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const needle = 'color.rgb *= smoothstep(0.5, 0.05, length(uv-0.5));';
  const plates = [];
  const logos = [];
  let video = null;
  let blobUrl = null;

  function patch(code) {
    if (!code || code.includes('memoryLuma') || !code.includes(needle)) return code;
    return code.replace(
      needle,
      `${needle}
    float memoryLuma = dot(color.rgb, vec3(0.30, 0.59, 0.11));
    color.rgb = mix(color.rgb, vec3(memoryLuma), 0.4);
    color.rgb = mix(color.rgb, vec3(0.62, 0.7, 0.8), 0.06);`
    );
  }

  function grade(shader) {
    if (!shader || shader.__memoryVideo) return;
    shader.__memoryVideo = 1;
    const previous = shader.onBeforeBuild;
    shader.onBeforeBuild = (code, type) => {
      if (typeof previous === 'function') {
        const next = previous(code, type);
        if (typeof next === 'string') code = next;
      }
      return type === 'fs' ? patch(code) : code;
    };
    shader.customCompile = `${shader.customCompile || ''}|memory-video`;
    shader.restoreFS = null;
    shader.restoreVS = null;
    shader.resetProgram?.();
  }

  function collect() {
    const views = window.AppState?.get?.('ViewController/scroll')?.views;
    if (!views) return;
    const seenPlate = new Set(plates);
    const seenLogo = new Set(logos);
    function walk(node) {
      if (!node) return;
      const name = node.shader?.fsName || '';
      if (name === 'HomeVideoShader' && !seenPlate.has(node)) {
        seenPlate.add(node);
        plates.push(node);
      }
      // Glass M samples tVideo from ViewController/video — must receive ved.mp4 too.
      if (node.shader?.uniforms?.tVideo && (name === 'HomeLogoShader' || name === 'AboutLogoShader') && !seenLogo.has(node)) {
        seenLogo.add(node);
        logos.push(node);
      }
      for (const child of node.children || []) walk(child);
    }
    for (const view of views) {
      if (view.fragName === 'Home' || view.fragName === 'Footer' || view.fragName === 'About') walk(view.scene);
    }
  }

  function elementOf(clip) {
    const candidates = [
      clip?.video?.video,
      clip?.video?.element?.div,
      clip?.__videoEl,
      clip?.texture?.image,
      clip?.uniform?.value?.image
    ];
    return candidates.find(node => node && node.tagName === 'VIDEO') || null;
  }

  // Vercel/CDN: <video> plays, but WebGL often samples it as black. Copy frames
  // through a canvas so the plate texture stays readable without changing look.
  let bridge = null;
  function paintBridge(element) {
    if (!element || element.readyState < 2 || !element.videoWidth) return null;
    if (!bridge) {
      bridge = document.createElement('canvas');
      bridge.width = element.videoWidth;
      bridge.height = element.videoHeight;
    } else if (bridge.width !== element.videoWidth || bridge.height !== element.videoHeight) {
      bridge.width = element.videoWidth;
      bridge.height = element.videoHeight;
    }
    bridge.getContext('2d').drawImage(element, 0, 0, bridge.width, bridge.height);
    return bridge;
  }

  function makeBridgeTexture(frame) {
    const tex = new Texture(frame);
    tex.format = Texture.RGBAFormat;
    tex.generateMipmaps = false;
    tex.minFilter = Texture.LINEAR;
    tex.magFilter = Texture.LINEAR;
    tex.dynamic = true;
    tex.loaded = true;
    tex.flipY = true;
    tex.width = frame.width;
    tex.height = frame.height;
    return tex;
  }

  // Push canvas pixels straight into the GL texture. Hydra's video path stays
  // black on some Vercel/Chrome WebGL2 setups even when <video> plays fine.
  function pushToGpu(tex, frame) {
    const gl = typeof Renderer !== 'undefined' ? Renderer.context : null;
    if (!gl || !tex || !frame) return;
    if (!tex._gl) {
      tex.image = frame;
      tex.needsUpdate = true;
      tex.needsReupload = true;
      tex.upload?.();
      return;
    }
    gl.bindTexture(gl.TEXTURE_2D, tex._gl);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, frame);
    } catch (_) {}
    tex.needsUpdate = false;
  }

  function pump(clip) {
    const element = elementOf(clip);
    if (!element || reduce.matches) return;
    element.loop = true;
    element.muted = true;
    element.playsInline = true;
    if (element.ended || (element.readyState >= 2 && element.paused)) {
      if (element.ended) element.currentTime = 0;
      element.play?.().catch(() => {});
    }
    if (element.readyState < 2) return;
    // Stop Hydra's VideoTexture from rebinding the live <video> (black on Vercel WebGL2).
    clip.canUpdate = false;
    const frame = paintBridge(element);
    if (!frame || typeof Texture !== 'function') return;
    let tex = clip.__bridgeTex;
    if (!tex) {
      tex = clip.__bridgeTex = makeBridgeTexture(frame);
      pushToGpu(tex, frame);
    } else {
      tex.image = frame;
      tex.width = frame.width;
      tex.height = frame.height;
      tex.loaded = true;
      pushToGpu(tex, frame);
    }
    if (clip.texture && clip.texture !== tex) clip.texture = tex;
    if (clip.uniform) clip.uniform.value = tex;
  }

  function pathOfVed() {
    return typeof Assets !== 'undefined' && Assets.getPath
      ? Assets.getPath('assets/video/ved.mp4')
      : 'assets/video/ved.mp4';
  }

  // Blob + own <video> avoids Hydra Video's crossOrigin=anonymous (black WebGL on Vercel).
  function ensureClip() {
    if (video && video !== false) return video;
    if (video === false) return null;
    if (typeof VideoTexture !== 'function' || typeof Stage === 'undefined') return null;
    video = false;
    const boot = async () => {
      let src = pathOfVed();
      try {
        const res = await fetch(src);
        if (res.ok) {
          const blob = await res.blob();
          if (blobUrl) URL.revokeObjectURL(blobUrl);
          blobUrl = URL.createObjectURL(blob);
          src = blobUrl;
        }
      } catch (_) {}
      const el = document.createElement('video');
      el.muted = true;
      el.defaultMuted = true;
      el.loop = true;
      el.playsInline = true;
      el.setAttribute('playsinline', '');
      el.setAttribute('webkit-playsinline', '');
      el.preload = 'auto';
      el.src = src;
      try { await el.play(); } catch (_) {}
      const clip = new VideoTexture(el, {
        loop: true,
        autoplay: true,
        muted: true,
        firstFrame: false
      });
      clip.__videoEl = el;
      clip.start?.();
      el.addEventListener('ended', () => pump(clip));
      video = clip;
      const arm = () => {
        if (video !== clip) return;
        if (el.readyState < 2 || !(clip.texture || clip.uniform?.value)) {
          requestAnimationFrame(arm);
          return;
        }
        pump(clip);
      };
      requestAnimationFrame(arm);
    };
    boot();
    return null;
  }

  function bindShared(clip) {
    if (!clip?.uniform?.value) return;
    const shared = window.AppState?.get?.('ViewController/video');
    if (shared) {
      shared.canUpdate = false;
      if (shared.uniform) shared.uniform.value = clip.uniform.value;
      if (shared.texture && shared.texture !== clip.uniform.value) shared.texture = clip.uniform.value;
    }
    for (const logo of logos) {
      const uniforms = logo.shader?.uniforms;
      if (!uniforms?.tVideo) continue;
      if (uniforms.tVideo !== clip.uniform) uniforms.tVideo = clip.uniform;
      else if (uniforms.tVideo.value !== clip.uniform.value) uniforms.tVideo.value = clip.uniform.value;
    }
  }

  function plainTarget(event) {
    const node = event.target;
    return !(node && node.closest && node.closest('a, button, input, textarea, select, label'));
  }

  function plateAlpha(plate) {
    const value = plate?.shader?.uniforms?.uAlpha?.value;
    return typeof value === 'number' ? value : 0;
  }

  // المشهد الحالي اللي فعلاً عليه السكرول؛ مش أي Home/Footer لسه marked visible في الخلفية.
  function focusedMemoryView() {
    const views = window.AppState?.get?.('ViewController/scroll')?.views || [];
    for (const view of views) {
      if (view.fragName === 'Home' || view.fragName === 'Footer') continue;
      if (!view.visible || view._invisible || view.active === false) continue;
      const p = view.scrollProgress;
      // قسم تاني ماسك الشاشة دلوقتي → ممنوع فتح لينك الفيديو.
      if (typeof p === 'number' && p > 0.12 && p < 0.88) return null;
    }
    let best = null;
    let bestScore = -1;
    for (const view of views) {
      if (view.fragName !== 'Home' && view.fragName !== 'Footer') continue;
      if (!view.visible || view._invisible || view.active === false) continue;
      const p = view.scrollProgress;
      if (typeof p !== 'number' || p < 0.08 || p > 0.92) continue;
      const score = 1 - Math.abs(p - 0.45);
      if (score > bestScore) {
        bestScore = score;
        best = view;
      }
    }
    return best;
  }

  function overVideo(event) {
    const view = focusedMemoryView();
    if (!view || typeof Vector3 !== 'function' || typeof RayManager !== 'function' || typeof Stage === 'undefined') return false;
    const canvas = window.World?.ELEMENT?.div;
    const box = canvas?.getBoundingClientRect?.();
    const width = box?.width || Stage.width;
    const height = box?.height || Stage.height;
    if (!width || !height) return false;
    const x = ((event.clientX - (box?.left || 0)) / width) * Stage.width;
    const y = ((event.clientY - (box?.top || 0)) / height) * Stage.height;
    const camera = view.layers?.camera?.camera;
    if (!camera?.matrixWorld || typeof camera.updateMatrixWorld !== 'function') return false;
    camera.updateMatrixWorld(true);
    const origin = new Vector3(camera.matrixWorld.elements[12], camera.matrixWorld.elements[13], camera.matrixWorld.elements[14]);
    const ndc = new Vector3(x / Stage.width * 2 - 1, -(y / Stage.height) * 2 + 1, 0.5);
    if (typeof ndc.unproject !== 'function') return false;
    ndc.unproject(camera);
    const dir = new Vector3(ndc.x - origin.x, ndc.y - origin.y, ndc.z - origin.z);
    if (!dir.length || !dir.length()) return false;
    dir.normalize();
    const ray = new RayManager();
    ray.set(origin, dir);
    const viewPlates = [];
    function walk(node) {
      if (!node) return;
      if ((node.shader?.fsName || '') === 'HomeVideoShader') viewPlates.push(node);
      for (const child of node.children || []) walk(child);
    }
    walk(view.scene);
    for (const plate of viewPlates) {
      if (!plate.visible || plateAlpha(plate) < 0.05 || typeof plate.raycast !== 'function') continue;
      const hits = [];
      plate.raycast(ray, hits);
      for (const hit of hits) {
        if (!(hit.distance > 0) || !Number.isFinite(hit.distance)) continue;
        const u = hit.uv;
        // دايرة المحتوى المرئي فقط، مش حواف اللوحة الشفافة.
        if (u && Math.hypot(u.x - 0.5, u.y - 0.5) < 0.42) return true;
      }
    }
    return false;
  }

  function watchClicks() {
    const style = document.createElement('style');
    style.textContent = 'html.memory-link .cur-confetti .cursor{background:linear-gradient(165deg,rgba(255,244,232,.92),rgba(255,214,186,.4));border-color:rgba(255,228,206,.85)}';
    document.head.appendChild(style);
    let down = null;
    let pointer = null;
    let hoverFrame = 0;
    addEventListener('pointerdown', event => {
      if (event.button !== 0 || !plainTarget(event)) {
        down = null;
        return;
      }
      // لازم الضغط يبدأ على الفيديو نفسه، مش في حتة تانية وبعدين يتحسب بالغلط.
      down = { x: event.clientX, y: event.clientY, onVideo: overVideo(event) };
    });
    addEventListener('pointerup', event => {
      if (!down || event.button !== 0) return;
      const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y);
      const startedOnVideo = down.onVideo;
      down = null;
      if (moved > 8 || !startedOnVideo || !plainTarget(event) || !overVideo(event)) return;
      window.open(STORY, '_blank', 'noopener,noreferrer');
    });
    addEventListener('pointermove', event => {
      pointer = event;
      if (hoverFrame) return;
      hoverFrame = requestAnimationFrame(() => {
        hoverFrame = 0;
        document.documentElement.classList.toggle('memory-link', !!(pointer && plainTarget(pointer) && overVideo(pointer)));
      });
    });
  }

  function phoneLayout() {
    return !!(window.Stage && Stage.width > 0 && Stage.height > Stage.width && Stage.width <= 768);
  }

  function memoryNeeded() {
    const views = window.AppState?.get?.('ViewController/scroll')?.views || [];
    return views.some(view =>
      (view.fragName === 'Home' || view.fragName === 'Footer') &&
      view.visible && !view._invisible && (view.scrollProgress == null || view.scrollProgress < 0.98)
    );
  }

  let applyTick = 0;
  function apply() {
    applyTick += 1;
    const onPhone = phoneLayout();
    if (onPhone && applyTick % 3 !== 0) {
      requestAnimationFrame(apply);
      return;
    }
    if (plates.length < 2 || logos.length < 1) collect();
    const needed = !onPhone || memoryNeeded();
    if (needed) ensureClip();
    const clip = video && video !== false ? video : null;
    if (clip && needed) pump(clip);
    if (clip && needed) bindShared(clip);
    const element = elementOf(clip);
    if (onPhone && element && !needed && !element.paused) element.pause?.();
    const ready = !!(needed && element && element.readyState >= 2 && clip?.uniform?.value);
    const views = window.AppState?.get?.('ViewController/scroll')?.views || [];
    for (const plate of plates) {
      const shader = plate.shader;
      if (!shader) continue;
      grade(shader);
      const owner = views.find(view => {
        if (view.fragName !== 'Home' && view.fragName !== 'Footer') return false;
        let found = false;
        (function walk(node) {
          if (!node || found) return;
          if (node === plate) found = true;
          for (const child of node.children || []) walk(child);
        })(view.scene);
        return found;
      });
      const ownerLive = !!(
        owner &&
        owner.visible &&
        !owner._invisible &&
        owner.active !== false &&
        typeof owner.scrollProgress === 'number' &&
        owner.scrollProgress > 0.02 &&
        owner.scrollProgress < 0.98
      );
      const show = ready && ownerLive;
      plate.visible = show;
      if (shader.uniforms?.uAlpha) shader.uniforms.uAlpha.value = show ? GHOST : 0;
      if (show && shader.uniforms && shader.uniforms.tMap !== clip.uniform) shader.uniforms.tMap = clip.uniform;
    }
    requestAnimationFrame(apply);
  }

  watchClicks();
  apply();
})();
