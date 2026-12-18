// قفص المشهد الشجري: حرف الـ A يختفي، ومكانه شارة فيسبوك زرقا بحرف أبيض.
// LET'S CONNECT ستيكر ملزوق على الإطار المعدني فوق اللوجو (يتبع الآلة بالكاميرا).
(() => {
  const DATA = 'assets/geometry/daily/cage-logo.json?v=2';
  const WORLD = 5.5;
  const PAGE = 'https://www.facebook.com/profile.php?id=61562686209159';
  // إزاحة محلية فوق لوحة الـ F لتثبت على الطوق المعدني العلوي.
  const STICKER = { x: 0, y: 1.58, z: 0.12 };

  const label = document.createElement('div');
  label.id = 'cage-connect';
  label.setAttribute('aria-hidden', 'true');
  label.textContent = "LET'S CONNECT";
  label.style.cssText = [
    'position:fixed',
    'left:0',
    'top:0',
    'z-index:5',
    'margin:0',
    'padding:0',
    'pointer-events:none',
    'opacity:0',
    'color:#fff',
    'font:600 15px/1 nbarchitekt,sans-serif',
    'letter-spacing:.18em',
    'text-align:center',
    'white-space:nowrap',
    'text-shadow:0 0 4px rgba(255,255,255,.95),0 0 12px rgba(255,255,255,.85),0 0 28px rgba(220,240,255,.75),0 0 48px rgba(180,220,255,.45)',
    'will-change:transform,opacity',
    'transition:opacity .35s ease'
  ].join(';');

  function mountLabel() {
    if (!label.isConnected && document.body) document.body.appendChild(label);
  }

  function machineVisible(scene) {
    if (!scene || scene._invisible) return false;
    if (scene.active === false) return false;
    if (scene.visible === false) return false;
    const progress = scene.scrollProgress;
    if (progress == null) return true;
    // تظهر فقط وأحنا جوه مشهد الآلة.
    return progress > 0.12 && progress < 0.88;
  }

  function projectSticker(mesh, camera) {
    if (!mesh?.matrixWorld || !camera?.matrixWorld || typeof Vector3 !== 'function' || typeof Stage === 'undefined') return null;
    mesh.updateMatrixWorld?.(true);
    camera.updateMatrixWorld?.(true);
    const e = mesh.matrixWorld.elements;
    // موضع العالم لنقطة الستيكر فوق اللوجو.
    const wx = e[0] * STICKER.x + e[4] * STICKER.y + e[8] * STICKER.z + e[12];
    const wy = e[1] * STICKER.x + e[5] * STICKER.y + e[9] * STICKER.z + e[13];
    const wz = e[2] * STICKER.x + e[6] * STICKER.y + e[10] * STICKER.z + e[14];
    const point = new Vector3(wx, wy, wz);
    if (typeof point.project !== 'function') return null;
    point.project(camera);
    if (point.z < -1 || point.z > 1) return null;
    // برّه الشاشة = الآلة مش قدامنا.
    if (point.x < -1.15 || point.x > 1.15 || point.y < -1.15 || point.y > 1.15) return null;
    const canvas = window.World?.ELEMENT?.div;
    const box = canvas?.getBoundingClientRect?.();
    const width = box?.width || Stage.width;
    const height = box?.height || Stage.height;
    if (!width || !height) return null;
    const left = (box?.left || 0) + (point.x * 0.5 + 0.5) * width;
    const top = (box?.top || 0) + (-point.y * 0.5 + 0.5) * height;
    const cam = world(camera);
    const dist = Math.hypot(wx - cam[0], wy - cam[1], wz - cam[2]) || 1;
    const size = Math.max(24, Math.min(48, 440 / dist));
    return { left, top, size };
  }

  function syncLabel() {
    mountLabel();
    const scene = tree();
    if (!machineVisible(scene)) {
      label.style.opacity = '0';
      requestAnimationFrame(syncLabel);
      return;
    }
    const mesh = logoMesh(scene);
    const cameraNode = scene?.layers?.camera;
    const camera = cameraNode?.camera || cameraNode;
    const placed = mesh && camera ? projectSticker(mesh, camera) : null;
    if (!placed) {
      label.style.opacity = '0';
    } else {
      label.style.opacity = '1';
      label.style.fontSize = `${placed.size}px`;
      label.style.transform = `translate(${placed.left}px, ${placed.top}px) translate(-50%, -50%)`;
    }
    requestAnimationFrame(syncLabel);
  }

  function eachNode(root, visit) {
    const stack = [root];
    const seen = new Set();
    while (stack.length) {
      const node = stack.pop();
      if (!node || seen.has(node)) continue;
      seen.add(node);
      visit(node);
      const kids = node.children;
      if (kids) for (let i = 0; i < kids.length; i++) stack.push(kids[i]);
      if (node.group && node.group !== node) stack.push(node.group);
      if (node.layers) for (const key in node.layers) stack.push(node.layers[key]);
    }
  }

  function tree() {
    return window.AppState?.get?.('ViewController/scroll')?.views?.find(view => view.fragName === 'TreeScene') || null;
  }

  function hideParticles(root) {
    if (!root) return;
    eachNode(root, node => {
      if (node.__cageLogo) return;
      const name = node.shader?.fsName || '';
      if (name.indexOf('LogoParticleShader') !== 0) return;
      node.visible = false;
      if (node.shader) node.shader.visible = false;
    });
  }

  function pointsMesh(root) {
    let found = null;
    eachNode(root, node => {
      if (found || node.__cageLogo) return;
      if ((node.shader?.fsName || '').indexOf('LogoParticleShader') === 0 && node.geometry) found = node;
    });
    return found;
  }

  function mountParent(points, scene) {
    const wrapper = scene.layers?.wrapper;
    let node = points._parent || points.parent;
    let placed = node;
    for (let i = 0; i < 10 && node; i++) {
      const up = node._parent || node.parent;
      if (!up) break;
      if (wrapper && (up === wrapper || up === wrapper.group)) return node;
      if (Math.abs(node.position?.y || 0) > 1) placed = node;
      node = up;
    }
    return placed;
  }

  function litShader(source) {
    const shader = new Shader(source.vsName || 'TreeFBR', source.fsName || 'TreeFBR', {
      customCompile: 'cage-facebook'
    }, (code, type) => {
      if (type !== 'fs') return code;
      const at = code.lastIndexOf('void main()');
      if (at < 0) return code;
      return `${code.slice(0, at)}void main() {
    vec3 n = normalize(vWorldNormal);
    vec3 eye = normalize(cameraPosition - vMPos);
    vec3 light = normalize(vec3(0.25, 0.86, 0.45));
    float shade = clamp(dot(n, light), 0.0, 1.0);
    float rim = pow(1.0 - clamp(abs(dot(n, eye)), 0.0, 1.0), 2.0);
    float mark = step(0.5, vUv.x);
    vec3 plate = vec3(0.094, 0.467, 0.949);
    vec3 glyph = vec3(0.96, 0.98, 1.0);
    vec3 color = mix(plate, glyph, mark) * (1.08 + shade * 0.42);
    color += vec3(0.45, 0.82, 1.0) * rim * (1.0 - mark) * 0.55;
    gl_FragColor = vec4(color, 1.0);
}`;
    });
    source.copyUniformsTo?.(shader);
    if (typeof Shader !== 'undefined' && Shader.DOUBLE_SIDE != null) shader.side = Shader.DOUBLE_SIDE;
    shader.transparent = false;
    shader.depthWrite = true;
    shader.visible = true;
    return shader;
  }

  function world(node) {
    node.updateMatrixWorld?.(true);
    const e = node.matrixWorld.elements;
    return [e[12], e[13], e[14]];
  }

  function place(mesh, parent) {
    parent.updateMatrixWorld?.(true);
    const e = parent.matrixWorld?.elements;
    const parentScale = e ? Math.hypot(e[0], e[1], e[2]) : 0;
    if (parentScale < 0.01) return;
    const fit = WORLD / (1.6 * parentScale);
    if (Math.abs(mesh.scale.x - fit) > 0.02) mesh.scale.set(fit, fit, fit);
  }

  function faceCamera(mesh, camera) {
    const parent = mesh._parent || mesh.parent;
    if (!parent?.matrixWorld || !camera?.matrixWorld) return;
    parent.updateMatrixWorld(true);
    const e = parent.matrixWorld.elements;
    const sx = Math.hypot(e[0], e[1], e[2]) || 1;
    const from = world(mesh);
    const to = world(camera);
    const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2];
    const lx = (dx * e[0] + dy * e[1] + dz * e[2]) / sx;
    const lz = (dx * e[8] + dy * e[9] + dz * e[10]) / sx;
    mesh.rotation.set(0, Math.atan2(lx, lz), 0);
  }

  function buildMesh(data, source) {
    const geometry = new Geometry();
    geometry.addAttribute('position', new GeometryAttribute(new Float32Array(data.position), 3));
    geometry.addAttribute('normal', new GeometryAttribute(new Float32Array(data.normal), 3));
    const uv = data.uv?.length === (data.position.length / 3) * 2 ? data.uv : new Array((data.position.length / 3) * 2).fill(0);
    geometry.addAttribute('uv', new GeometryAttribute(new Float32Array(uv), 2));
    const mesh = new Mesh(geometry, litShader(source));
    mesh.__cageLogo = true;
    mesh.frustumCulled = false;
    mesh.position.set(0, 0, 0);
    return mesh;
  }

  function logoMesh(scene) {
    if (!scene) return null;
    let found = null;
    eachNode(scene, node => {
      if (found) return;
      if (node.__cageLogo === true && node.geometry) found = node;
      else if (node.__cageLogo?.geometry) found = node.__cageLogo;
    });
    return found;
  }

  function plainTarget(event) {
    const node = event.target;
    return !(node && node.closest && node.closest('a, button, input, textarea, select, label'));
  }

  function overLogo(event) {
    const scene = tree();
    // فيسبوك بس جوه مشهد القفص الظاهر؛ مش وأنت على فيديو الهوم أو أقسام تانية.
    if (!machineVisible(scene)) return false;
    const mesh = logoMesh(scene);
    const camera = scene?.layers?.camera?.camera;
    if (!mesh?.visible || typeof mesh.raycast !== 'function' || !camera?.matrixWorld || typeof Vector3 !== 'function' || typeof RayManager !== 'function' || typeof Stage === 'undefined') return false;
    const canvas = window.World?.ELEMENT?.div;
    const box = canvas?.getBoundingClientRect?.();
    const width = box?.width || Stage.width;
    const height = box?.height || Stage.height;
    if (!width || !height) return false;
    const x = ((event.clientX - (box?.left || 0)) / width) * Stage.width;
    const y = ((event.clientY - (box?.top || 0)) / height) * Stage.height;
    camera.updateMatrixWorld(true);
    mesh.updateMatrixWorld?.(true);
    const origin = new Vector3(camera.matrixWorld.elements[12], camera.matrixWorld.elements[13], camera.matrixWorld.elements[14]);
    const ndc = new Vector3(x / Stage.width * 2 - 1, -(y / Stage.height) * 2 + 1, 0.5);
    if (typeof ndc.unproject !== 'function') return false;
    ndc.unproject(camera);
    const dir = new Vector3(ndc.x - origin.x, ndc.y - origin.y, ndc.z - origin.z);
    if (!dir.length || !dir.length()) return false;
    dir.normalize();
    const ray = new RayManager();
    ray.set(origin, dir);
    const hits = [];
    mesh.raycast(ray, hits);
    return hits.some(hit => hit.distance > 0 && Number.isFinite(hit.distance));
  }

  function watchClicks() {
    const style = document.createElement('style');
    style.textContent = 'html.cage-facebook-link .cur-confetti .cursor{background:linear-gradient(165deg,rgba(232,244,255,.95),rgba(120,190,255,.45));border-color:rgba(186,230,255,.9)}';
    document.head.appendChild(style);
    let down = null;
    let pointer = null;
    let hoverFrame = 0;
    addEventListener('pointerdown', event => {
      if (event.button !== 0 || !plainTarget(event)) {
        down = null;
        return;
      }
      down = { x: event.clientX, y: event.clientY, onLogo: overLogo(event) };
    }, true);
    addEventListener('pointerup', event => {
      if (!down || event.button !== 0) return;
      const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y);
      const startedOnLogo = down.onLogo;
      down = null;
      if (moved > 8 || !startedOnLogo || !plainTarget(event) || !overLogo(event)) return;
      window.open(PAGE, '_blank', 'noopener,noreferrer');
    }, true);
    addEventListener('pointermove', event => {
      pointer = event;
      if (hoverFrame) return;
      hoverFrame = requestAnimationFrame(() => {
        hoverFrame = 0;
        document.documentElement.classList.toggle('cage-facebook-link', !!(pointer && plainTarget(pointer) && overLogo(pointer)));
      });
    });
  }

  function mount(tries) {
    const scene = tree();
    const holder = scene?.layers?.logo_particle;
    const points = holder ? pointsMesh(holder) : null;
    const parent = points ? mountParent(points, scene) : null;
    const source = scene?.layers?.structure?.shader;
    if (!scene || !points || !parent || typeof parent.add !== 'function' || !source || typeof Geometry !== 'function') {
      if (tries < 400) setTimeout(() => mount(tries + 1), 100);
      return;
    }
    if (parent.__cageLogo) {
      hideParticles(scene);
      return;
    }
    fetch(DATA).then(response => response.json()).then(data => {
      if (parent.__cageLogo) return;
      const mesh = buildMesh(data, source);
      parent.add(mesh);
      parent.__cageLogo = mesh;
      hideParticles(scene);
      const turn = () => {
        const current = tree();
        hideParticles(current);
        place(mesh, parent);
        const cameraNode = current?.layers?.camera;
        const camera = cameraNode?.camera || cameraNode;
        if (camera) faceCamera(mesh, camera);
        requestAnimationFrame(turn);
      };
      turn();
    }).catch(error => console.warn('cage logo', error));
  }

  watchClicks();
  mount(0);
  syncLabel();
})();
