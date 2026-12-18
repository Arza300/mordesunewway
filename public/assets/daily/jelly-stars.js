// قناديل البحر اللي بتطلع من تحت لفوق في الهوم والفوتر تتشال، ومكانها نجوم صغيرة على النص والجوانب. الكاميرا والكلمة واللولب يفضلوا زي ما هم.
(() => {
  const phone = (innerWidth <= 768 && innerHeight > innerWidth) || !!window.Device?.mobile?.phone;
  const COUNT = phone ? 720 : 2400;
  const SCENES = ['Home', 'Footer'];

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
    }
  }

  function view(name) {
    const views = window.AppState?.get?.('ViewController/scroll')?.views;
    return views?.find(item => item.fragName === name) || null;
  }

  function shaderName(node) {
    const shader = node && node.shader;
    return (shader && (shader.fsName || shader.vsName)) || '';
  }

  function findBatch(script) {
    let found = null;
    eachNode(script?.group, node => {
      if (!found && node.isMeshBatch && shaderName(node).indexOf('JellyShader') === 0) found = node;
    });
    return found;
  }

  function silence(name) {
    const jelly = view(name)?.layers?.jellyfish;
    const script = jelly?.scriptClass;
    if (!jelly || !script?.group) return null;
    jelly.visible = false;
    const batch = findBatch(script);
    if (!batch) return null;
    batch.visible = false;
    if (batch.group && batch.group !== script.group) batch.group.visible = false;
    script.stopRender?.();
    return script;
  }

  function rand(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function cameraFrame() {
    const home = view('Home');
    const cam = home?.scene?.camera || home?.layers?.camera?.camera;
    let distance = 34;
    if (cam && typeof Vector3 === 'function' && cam.getWorldPosition) {
      const eye = cam.getWorldPosition(new Vector3());
      if (eye && eye.z > 12) distance = eye.z;
    }
    const fov = ((cam?.fov || 30) * Math.PI) / 180;
    const aspect = Math.max(0.55, (innerWidth || 1440) / (innerHeight || 900));
    return { distance, halfX: Math.tan(fov / 2) * aspect };
  }

  function starGeometry() {
    const { distance, halfX } = cameraFrame();
    const positions = new Float32Array(COUNT * 3);
    const normals = new Float32Array(COUNT * 3);
    const uvs = new Float32Array(COUNT * 2);
    for (let i = 0; i < COUNT; i++) {
      const y = -6 + rand(i + 3) * 68;
      const z = (rand(i + 2) - 0.5) * 12;
      const edge = Math.max(8, distance - z) * halfX;
      const side = rand(i + 8) > 0.5;
      const x = side
        ? (rand(i + 1) > 0.5 ? 1 : -1) * edge * (0.56 + rand(i + 7) * 0.4)
        : (rand(i + 1) - 0.5) * 2 * edge * 0.74;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      normals[i * 3 + 1] = 1;
      uvs[i * 2] = rand(i + 4) > 0.94 ? 1 : 0.35 + rand(i + 5) * 0.5;
      uvs[i * 2 + 1] = rand(i + 6);
    }
    const geometry = new Geometry();
    geometry.addAttribute('position', new GeometryAttribute(positions, 3));
    geometry.addAttribute('normal', new GeometryAttribute(normals, 3));
    geometry.addAttribute('uv', new GeometryAttribute(uvs, 2));
    geometry.computeBoundingBox?.();
    geometry.computeBoundingSphere?.();
    return geometry;
  }

  function patch(code, type) {
    if (!code) return code;
    if (type === 'vs') {
      const needle = 'vUv = uv;\n    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);';
      if (code.includes('jellyStarDist') || !code.includes(needle)) return code;
      return code.replace(needle, `vUv = uv;
    vec4 jellyStarView = modelViewMatrix * vec4(position, 1.0);
    float jellyStarDist = length(jellyStarView.xyz);
    float jellyStarSize = clamp(180.0 / jellyStarDist, 2.2, 6.5) * (0.7 + vUv.x * 0.8);
    gl_PointSize = jellyStarDist < 6.0 ? 0.0 : jellyStarSize;
    gl_Position = jellyStarDist < 6.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * jellyStarView;`);
    }
    const needle = 'gl_FragColor = texture2D(tMap, vUv);';
    if (code.includes('jellyStarCore') || !code.includes(needle)) return code;
    return code.replace(needle, `vec2 jellyStarUv = gl_PointCoord - vec2(0.5);
    float jellyStarFalloff = length(jellyStarUv);
    float jellyStarArm = max(
      smoothstep(0.09, 0.0, abs(jellyStarUv.x)) * smoothstep(0.48, 0.12, abs(jellyStarUv.y)),
      smoothstep(0.09, 0.0, abs(jellyStarUv.y)) * smoothstep(0.48, 0.12, abs(jellyStarUv.x))
    );
    float jellyStarCore = max(smoothstep(0.5, 0.12, jellyStarFalloff), jellyStarArm * step(0.9, vUv.x));
    if (jellyStarCore < 0.04) discard;
    float jellyStarTwinkle = 0.68 + 0.32 * sin(time * (0.4 + vUv.x * 0.7) + vUv.y * 6.28318);
    vec3 jellyStarCool = vec3(0.8, 0.9, 1.0);
    vec3 jellyStarWarm = vec3(1.0, 0.95, 0.84);
    vec3 jellyStarColor = mix(jellyStarCool, jellyStarWarm, smoothstep(0.8, 1.0, vUv.y));
    gl_FragColor = vec4(jellyStarColor * jellyStarCore * jellyStarTwinkle * (1.35 + vUv.x), 1.0);`);
  }

  function starShader() {
    const shader = new Shader('TextureMaterial', 'TextureMaterial', {
      customCompile: 'jelly-stars3'
    }, patch);
    shader.transparent = false;
    shader.depthWrite = true;
    shader.depthTest = true;
    shader.resetProgram?.();
    return shader;
  }

  function mount(tries) {
    if (typeof Geometry !== 'function' || typeof Points !== 'function' || typeof Shader !== 'function') {
      if (tries < 400) setTimeout(() => mount(tries + 1), 100);
      return;
    }
    let pending = false;
    for (const name of SCENES) {
      const script = silence(name);
      if (!script || script.group.__jellyStars) {
        if (!script) pending = true;
        continue;
      }
      try {
        const points = new Points(starGeometry(), starShader());
        points.__jellyStars = true;
        points.frustumCulled = false;
        const parent = script.group;
        if (typeof parent.add !== 'function') throw new Error('missing parent');
        parent.add(points);
        parent.__jellyStars = true;
      } catch (error) {
        console.warn('jelly stars', error);
        pending = true;
      }
    }
    if (pending && tries < 400) setTimeout(() => mount(tries + 1), 100);
    else if (!pending) {
      let ticks = 0;
      const watch = () => {
        for (const name of SCENES) silence(name);
        if (++ticks < 60) setTimeout(watch, 250);
      };
      watch();
    }
  }

  mount(0);
})();
