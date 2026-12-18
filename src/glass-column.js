// عمود الأعمال يتبدل بشريط زجاج لولبي يتكرر لفّة فوق لفّة. الكاميرا والبطاقات وملف الشيدر الأصلي يفضلوا زي ما هم.
(() => {
  const phone = (innerWidth <= 768 && innerHeight > innerWidth) || !!window.Device?.mobile?.phone;
  const GROUPS = phone ? 28 : 40;
  const STEP = 0.65;
  const TOP = 4;
  const TURNS = phone ? 16 : 24;
  const SEG_PER_TURN = phone ? 12 : 18;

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

  function findBatch(roots) {
    let found = null;
    for (const root of roots) {
      eachNode(root, node => {
        if (found || node.__glassColumn) return;
        if (node.isMeshBatch && shaderName(node).indexOf('SpineShader') === 0) found = node;
      });
    }
    return found;
  }

  function hideSpine(roots) {
    for (const root of roots) {
      eachNode(root, node => {
        if (node.__glassColumn) return;
        if (shaderName(node).indexOf('SpineShader') === 0) node.visible = false;
      });
    }
  }

  function hideNamed(roots, shaderPrefix) {
    for (const root of roots) {
      eachNode(root, node => {
        if (shaderName(node).indexOf(shaderPrefix) !== 0) return;
        node.visible = false;
        if (node.group && node.group !== node) node.group.visible = false;
        node.preventUpdate = true;
      });
    }
  }

  function hideChains(roots) {
    hideNamed(roots, 'ChainShader');
  }

  function hideFlowers(roots) {
    hideNamed(roots, 'FlowerParticle');
  }

  function cross(a, b, c) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  }

  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function mul(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross3(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }
  function norm(a) {
    const len = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / len, a[1] / len, a[2] / len];
  }
  function yaw(v, angle) {
    const c = Math.cos(angle), s = Math.sin(angle);
    return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
  }

  function emitOut(positions, normals, uvs, a, b, c, inside) {
    let n = cross(a, b, c);
    const mid = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
    if (dot(n, [mid[0] - inside[0], mid[1] - inside[1], mid[2] - inside[2]]) < 0) {
      const swap = b; b = c; c = swap;
      n = [-n[0], -n[1], -n[2]];
    }
    n = norm(n);
    const points = [a, b, c];
    for (let i = 0; i < 3; i++) {
      positions.push(points[i][0], points[i][1], points[i][2]);
      normals.push(n[0], n[1], n[2]);
      uvs.push(i === 0 ? 0 : 1, i === 2 ? 1 : 0);
    }
  }

  function ribbonFrame(theta, radius, pitch, top) {
    const c = Math.cos(theta), s = Math.sin(theta);
    const center = [radius * c, top - pitch * theta / (Math.PI * 2), radius * s];
    const tangent = norm([-radius * s, -pitch / (Math.PI * 2), radius * c]);
    const radial = [c, 0, s];
    const side = norm(cross3(tangent, radial));
    const twist = theta * 0.16;
    const widthDir = norm(add(mul(side, Math.cos(twist)), mul(radial, Math.sin(twist))));
    const thickDir = norm(cross3(tangent, widthDir));
    return { center, widthDir, thickDir };
  }

  function sectionRing(frame, halfWidth, halfThick, bevel) {
    const chamfer = Math.min(bevel, halfWidth * 0.16, halfThick * 0.78);
    const ring = [
      [halfWidth - chamfer, halfThick],
      [-halfWidth + chamfer, halfThick],
      [-halfWidth, halfThick - chamfer],
      [-halfWidth, -halfThick + chamfer],
      [-halfWidth + chamfer, -halfThick],
      [halfWidth - chamfer, -halfThick],
      [halfWidth, -halfThick + chamfer],
      [halfWidth, halfThick - chamfer]
    ];
    return ring.map(([u, v]) => add(frame.center, add(mul(frame.widthDir, u), mul(frame.thickDir, v))));
  }

  function emit(positions, normals, uvs, a, b, c, normal) {
    const n = norm(normal);
    const points = [a, b, c];
    for (let i = 0; i < 3; i++) {
      positions.push(points[i][0], points[i][1], points[i][2]);
      normals.push(n[0], n[1], n[2]);
      uvs.push(i === 0 ? 0 : 1, i === 2 ? 1 : 0);
    }
  }

  function columnGeometry(scale) {
    const positions = [];
    const normals = [];
    const uvs = [];
    const bottom = TOP - STEP * (GROUPS - 1);
    const span = TOP - bottom;
    const turns = TURNS;
    const segments = turns * SEG_PER_TURN;
    const pitch = span / turns;
    const radius = 0.21 * scale * 1.32;
    const halfWidth = 0.086 * scale * 1.32;
    const halfThick = 0.01 * scale * 1.32;
    const bevel = 0.008 * scale * 1.32;
    const frames = [];
    const rings = [];
    for (let i = 0; i <= segments; i++) {
      const theta = (i / segments) * turns * Math.PI * 2;
      const breathe = 1 + Math.sin(theta * 2) * 0.035;
      const frame = ribbonFrame(theta, radius * breathe, pitch, TOP);
      frames.push(frame);
      rings.push(sectionRing(frame, halfWidth, halfThick, bevel));
    }
    const sideNormals = [];
    for (let k = 0; k < 8; k++) {
      const row = [];
      const n = (k + 1) % 8;
      for (let i = 0; i < segments; i++) {
        const a = rings[i][k];
        const b = rings[i + 1][k];
        const c = rings[i + 1][n];
        let face = cross(a, b, c);
        const mid = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
        const inside = mul(add(frames[i].center, frames[i + 1].center), 0.5);
        if (dot(face, [mid[0] - inside[0], mid[1] - inside[1], mid[2] - inside[2]]) < 0) face = [-face[0], -face[1], -face[2]];
        row.push(norm(face));
      }
      sideNormals.push(row);
    }
    for (let k = 0; k < 8; k++) {
      const n = (k + 1) % 8;
      for (let i = 0; i < segments; i++) {
        const a = rings[i][k], b = rings[i + 1][k], c = rings[i + 1][n], d = rings[i][n];
        const prev = sideNormals[k][Math.max(0, i - 1)];
        const next = sideNormals[k][Math.min(segments - 1, i + 1)];
        const smooth = norm(add(add(prev, sideNormals[k][i]), next));
        const winding = dot(cross(a, b, c), smooth) < 0;
        if (winding) {
          emit(positions, normals, uvs, a, c, b, smooth);
          emit(positions, normals, uvs, a, d, c, smooth);
        } else {
          emit(positions, normals, uvs, a, b, c, smooth);
          emit(positions, normals, uvs, a, c, d, smooth);
        }
      }
    }
    for (const end of [0, segments]) {
      const frame = frames[end];
      const ring = rings[end];
      const inside = frames[end === 0 ? 1 : segments - 1].center;
      for (let k = 0; k < 8; k++) {
        emitOut(positions, normals, uvs, frame.center, ring[(k + 1) % 8], ring[k], inside);
      }
    }
    for (let i = 0; i < 48; i++) {
      const along = (i + 0.35) / 48;
      const theta = along * turns * Math.PI * 2 + i * 0.65;
      const y = TOP - along * span;
      const orbit = radius + halfWidth + (0.08 + (i % 5) * 0.025) * scale;
      const center = [Math.cos(theta * 1.4) * orbit, y, Math.sin(theta * 1.4) * orbit];
      const size = (0.016 + (i % 4) * 0.006) * scale;
      const axes = [
        yaw([size, 0, 0], i),
        yaw([-size, 0, 0], i),
        yaw([0, size * 1.45, 0], i * 1.3),
        yaw([0, -size * 0.7, 0], i * 1.3),
        yaw([0, 0, size * 0.7], i * 0.7),
        yaw([0, 0, -size * 0.7], i * 0.7)
      ];
      const verts = axes.map(axis => add(center, axis));
      const faces = [[0, 2, 4], [0, 4, 3], [0, 3, 5], [0, 5, 2], [1, 4, 2], [1, 3, 4], [1, 5, 3], [1, 2, 5]];
      for (const face of faces) emitOut(positions, normals, uvs, verts[face[0]], verts[face[1]], verts[face[2]], center);
    }
    const geometry = new Geometry();
    geometry.addAttribute('position', new GeometryAttribute(new Float32Array(positions), 3));
    geometry.addAttribute('normal', new GeometryAttribute(new Float32Array(normals), 3));
    geometry.addAttribute('uv', new GeometryAttribute(new Float32Array(uvs), 2));
    geometry.computeBoundingBox?.();
    geometry.computeBoundingSphere?.();
    return geometry;
  }

  function pixel(r, g, b, a) {
    const texture = new DataTexture(new Float32Array([r, g, b, a]), 1, 1, Texture.RGBAFormat, Texture.FLOAT);
    texture.needsUpdate = true;
    if (Texture.CLAMP_TO_EDGE) texture.wrapS = texture.wrapT = Texture.CLAMP_TO_EDGE;
    return texture;
  }

  function patch(code) {
    const needle = 'color += texture2D(tRefraction, screenuv).rgb * uReflection.y;';
    const colorOut = '#drawbuffer Color gl_FragColor = vec4(color, 1.0);';
    if (!code || code.includes('glassAlpha') || !code.includes(needle)) return code;
    code = code.replace(needle, `${needle}
    vec3 glassNormal = normalize(vNormal);
    vec3 glassEye = normalize(-vEyePos);
    float glassFacing = clamp(abs(dot(glassNormal, glassEye)), 0.0, 1.0);
    float glassEdge = pow(1.0 - glassFacing, 1.65);
    vec3 glassLight = normalize(vec3(0.28, 0.84, 0.42));
    float glassNdoth = clamp(dot(glassNormal, normalize(glassLight + glassEye)), 0.0, 1.0);
    float glassGlint = pow(glassNdoth, 12.0);
    float glassStreak = smoothstep(0.55, 1.0, sin(vWorldPos.y * 2.2 + vWorldPos.z * 1.4));
    float glassHue = fract(vWorldPos.y * 0.07 + vWorldPos.x * 0.05 + vWorldPos.z * 0.05);
    vec3 glassBody = mix(vec3(0.62, 0.88, 1.0), vec3(0.78, 0.96, 1.0), glassHue);
    vec3 glassRim = mix(vec3(0.58, 0.22, 1.0), vec3(1.0, 0.28, 0.8), fract(glassHue + 0.37));
    vec3 glassFilm = mix(glassBody, glassRim, smoothstep(0.08, 0.82, glassEdge));
    float glassAlpha = clamp(0.015 + glassEdge * 0.5 + glassGlint * 0.06, 0.0, 0.58);
    vec3 sceneBehind = texture2D(tRefraction, screenuv).rgb;
    color = mix(sceneBehind, glassFilm, glassAlpha);
    color += vec3(0.9, 0.97, 1.0) * glassGlint * glassStreak * 0.12;`);
    if (code.includes(colorOut)) code = code.replace(colorOut, '#drawbuffer Color gl_FragColor = vec4(color, glassAlpha);');
    return code;
  }

  function glassShader(source) {
    const shader = new Shader(source.vsName || 'SpineShader', source.fsName || 'SpineShader', {
      customCompile: 'glass-sheen3'
    }, (code, type) => (type === 'fs' ? patch(code) : code));
    source.copyUniformsTo?.(shader);
    shader.neverRender = false;
    shader.visible = true;
    if (typeof Shader !== 'undefined' && Shader.DOUBLE_SIDE != null) shader.side = Shader.DOUBLE_SIDE;
    shader.transparent = true;
    shader.depthWrite = false;
    if (typeof Shader !== 'undefined' && Shader.NORMAL_BLENDING != null) shader.blending = Shader.NORMAL_BLENDING;
    const uniforms = shader.uniforms || {};
    if (uniforms.tBaseColor) uniforms.tBaseColor.value = pixel(0.012, 0.016, 0.022, 1);
    if (uniforms.tNormal) uniforms.tNormal.value = pixel(0.5, 0.5, 1, 1);
    if (uniforms.tMRO) uniforms.tMRO.value = pixel(0.02, 0.045, 1, 1);
    if (uniforms.uNormalStrength) uniforms.uNormalStrength.value = 0;
    if (uniforms.uReflection && typeof Vector2 === 'function') {
      uniforms.uReflection = { type: uniforms.uReflection.type, value: new Vector2(1.15, 0.34) };
    }
    shader.customCompile = `${shader.customCompile || ''}|glass-film`;
    shader.restoreFS = null;
    shader.restoreVS = null;
    shader.resetProgram?.();
    return shader;
  }

  function mount(tries) {
    if (typeof Geometry !== 'function' || typeof Mesh !== 'function' || typeof DataTexture !== 'function') {
      if (tries < 400) setTimeout(() => mount(tries + 1), 100);
      return;
    }
    const roots = workRoots();
    hideChains(roots);
    hideFlowers(roots);
    const batch = roots.length ? findBatch(roots) : null;
    const scale = batch?.geometry?.attributes?.scale?.array?.[0];
    const parent = batch && (batch._parent || batch.parent);
    if (!batch || !scale || !parent || typeof parent.add !== 'function') {
      if (tries < 400) setTimeout(() => mount(tries + 1), 100);
      return;
    }
    try {
      const mesh = new Mesh(columnGeometry(scale), glassShader(batch.shader));
      mesh.__glassColumn = true;
      mesh.frustumCulled = false;
      mesh.renderOrder = batch.renderOrder || 0;
      parent.add(mesh);
      hideSpine(roots);
      hideChains(roots);
      hideFlowers(roots);
      let ticks = 0;
      const watch = () => {
        const next = workRoots();
        hideChains(next);
        hideFlowers(next);
        if (++ticks < 40) setTimeout(watch, 250);
      };
      watch();
    } catch (error) {
      console.warn('glass column', error);
    }
  }

  mount(0);
})();
