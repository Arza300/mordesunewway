// 首页玻璃单词在深色背景上几乎看不见。等它转到正面后，加一层淡的正面反射和一次掠光，不改原着色器文件。
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const needle = 'gl_FragColor = vec4(color, uAlpha);';
  const body = `
    vec3 sheenN = normalize(vNormal);
    vec3 sheenV = normalize(vViewDir);
    vec3 sheenL = normalize(vec3(-0.28, 0.74, 0.6));
    float sheenFacing = pow(clamp(dot(sheenN, sheenV), 0.0, 1.0), 0.45);
    float sheenSpec = pow(clamp(dot(normalize(sheenL + sheenV), sheenN), 0.0, 1.0), 26.0);
    float sheenBand = smoothstep(0.14, 0.0, abs(vPos.x - mix(-1.05, 1.05, clamp(uSweep, 0.0, 1.0))));
    float sheenPass = step(0.02, uSweep) * step(uSweep, 0.98);
    vec3 sheen = vec3(0.62, 0.7, 0.8) * sheenFacing * 0.62;
    sheen += vec3(0.95, 0.97, 1.0) * sheenSpec * 1.05;
    sheen += vec3(1.0) * sheenBand * max(sheenFacing, 0.4) * 0.75 * sheenPass;
    color += sheen * uSettle;
`;

  function patch(code) {
    if (code.includes('uniform float uSettle;') || !code.includes(needle)) return code;
    return `uniform float uSettle;\nuniform float uSweep;\n${code.replace(needle, `${body}    ${needle}`)}`;
  }

  function logoShader() {
    const scroll = window.AppState?.get?.('ViewController/scroll');
    const home = scroll?.views?.find(view => view.fragName === 'Home');
    return home?.layers?.particles?.layers?.logo?.shader || null;
  }

  function arm(tries) {
    const shader = logoShader();
    if (!shader) {
      if (tries < 240) setTimeout(() => arm(tries + 1), 100);
      return;
    }
    if (shader.__wordmarkSheen) return;
    shader.__wordmarkSheen = 1;
    const previous = shader.onBeforeBuild;
    shader.onBeforeBuild = (code, type) => {
      if (typeof previous === 'function') {
        const next = previous(code, type);
        if (typeof next === 'string') code = next;
      }
      return type === 'fs' ? patch(code) : code;
    };
    const extra = { uSettle: { value: 0 }, uSweep: { value: 0 } };
    if (typeof shader.addUniforms === 'function') shader.addUniforms(extra);
    else Object.assign(shader.uniforms, extra);
    shader.customCompile = `${shader.customCompile || ''}|wordmark-sheen`;
    shader.restoreFS = null;
    shader.restoreVS = null;
    shader.resetProgram?.();

    let started = -1;
    const loop = () => {
      const uniforms = shader.uniforms;
      if (!uniforms?.uSettle || !uniforms?.uSweep || !uniforms?.uVisible) return;
      const visible = uniforms.uVisible.value || 0;
      const settle = visible <= 0.86 ? 0 : visible >= 1 ? 1 : (visible - 0.86) / 0.14;
      if (visible < 0.45) started = -1;
      else if (settle > 0.96 && started < 0) started = performance.now();
      let sweep = 0;
      if (started >= 0 && !reduce.matches) {
        const t = (performance.now() - started) / 1700;
        sweep = t <= 0 ? 0 : t >= 1 ? 1 : t;
      }
      shader.uniforms.uSettle.value = settle;
      shader.uniforms.uSweep.value = sweep;
      requestAnimationFrame(loop);
    };
    loop();
  }

  arm(0);
})();
