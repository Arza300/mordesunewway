// خلفية قسم الأعمال ورا العمود الزجاجي تبقى نجوم صغيرة كتير. الكاميرا والبطاقات والعمود وملف الشيدر الأصلي يفضلوا زي ما هم.
(() => {
  const phone = (innerWidth <= 768 && innerHeight > innerWidth) || !!window.Device?.mobile?.phone;
  const COUNT = phone ? 1600 : 7800;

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

  function shaderName(node) {
    const shader = node && node.shader;
    return (shader && (shader.fsName || shader.vsName)) || '';
  }

  function workRoots() {
    const views = window.AppState?.get?.('ViewController/scroll')?.views;
    const work = views?.find(view => view.fragName === 'Work');
    if (!work) return [];
    return [work.scene, work.group, work].filter(Boolean);
  }

  function findParent(roots) {
    let found = null;
    for (const root of roots) {
      eachNode(root, node => {
        if (found || node.__workStars) return;
        if (node.isMeshBatch && shaderName(node).indexOf('SpineShader') === 0) found = node;
      });
    }
    return found;
  }

  function rand(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function starGeometry() {
    const positions = new Float32Array(COUNT * 3);
    const normals = new Float32Array(COUNT * 3);
    const uvs = new Float32Array(COUNT * 2);
    for (let i = 0; i < COUNT; i++) {
      const behind = rand(i + 8) > 0.08;
      const y = 16 - rand(i + 3) * 52;
      let x;
      let z;
      if (behind) {
        x = -2 - rand(i + 1) * 24;
        z = -8 + rand(i + 2) * 20;
      } else {
        const angle = rand(i + 1) * Math.PI * 2;
        const radius = 9 + rand(i + 2) * 12;
        x = Math.cos(angle) * radius;
        z = Math.sin(angle) * radius;
      }
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      normals[i * 3 + 1] = 1;
      uvs[i * 2] = rand(i + 4) > 0.97 ? 1 : 0.45 + rand(i + 5) * 0.55;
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
      if (code.includes('starDist') || !code.includes(needle)) return code;
      return code.replace(needle, `vUv = uv;
    vec4 starView = modelViewMatrix * vec4(position, 1.0);
    float starDist = length(starView.xyz);
    gl_PointSize = starDist < 7.0 ? 0.0 : (1.8 + uv.x * 2.2);
    gl_Position = starDist < 7.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * starView;`);
    }
    const needle = 'gl_FragColor = texture2D(tMap, vUv);';
    if (code.includes('starCore') || !code.includes(needle)) return code;
    return code.replace(needle, `vec2 starUv = gl_PointCoord - vec2(0.5);
    float starFalloff = length(starUv);
    if (starFalloff > 0.5) discard;
    float starCore = smoothstep(0.5, 0.16, starFalloff);
    float starTwinkle = 0.72 + 0.28 * sin(time * (0.45 + vUv.x * 0.8) + vUv.y * 6.28318);
    vec3 starCool = vec3(0.78, 0.86, 1.0);
    vec3 starWarm = vec3(1.0, 0.96, 0.88);
    vec3 starColor = mix(starCool, starWarm, smoothstep(0.78, 0.98, vUv.y));
    gl_FragColor = vec4(starColor * starCore * starTwinkle * (1.25 + vUv.x * 0.95), 1.0);`);
  }

  function starShader() {
    const shader = new Shader('TextureMaterial', 'TextureMaterial', {
      customCompile: 'work-stars5'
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
    const roots = workRoots();
    const batch = roots.length ? findParent(roots) : null;
    const parent = batch && (batch._parent || batch.parent);
    if (!batch || !parent || typeof parent.add !== 'function') {
      if (tries < 400) setTimeout(() => mount(tries + 1), 100);
      return;
    }
    if (parent.__starsMounted) return;
    try {
      const points = new Points(starGeometry(), starShader());
      points.__workStars = true;
      points.frustumCulled = false;
      points.renderOrder = (batch.renderOrder || 0) - 2;
      parent.add(points);
      parent.__starsMounted = true;
    } catch (error) {
      console.warn('work stars', error);
    }
  }

  mount(0);
})();
