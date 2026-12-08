/*
 * Particles (React Bits) — vanilla JS / WebGL2 port.
 * Page-wide fixed background behind every section EXCEPT the hero and contact
 * (those have their own solid backgrounds that cover it).
 *
 * Props are exactly the React Bits usage example:
 *   particleColors ['#ffffff'] · particleCount 200 · particleSpread 10 · speed 0.1
 *   particleBaseSize 100 · glow 0.5 · twinkle 0.3 · moveParticlesOnHover · hoverEffect "parallax"
 * Light theme only: particle colour becomes the site purple.
 */
(() => {
  const container = document.getElementById('particlesBg');
  if (!container) return;

  /* ---------------- settings (same as the usage example) ---------------- */
  const DARK_COLORS = ['#ffffff'];
  const LIGHT_COLORS = ['#a855f7']; // your purple, light theme only
  const S = {
    count: 200,
    spread: 10,
    speed: 0.1,
    colors: DARK_COLORS,
    mouse: true,
    hoverFactor: 1,
    soft: false,
    size: 100,
    randomness: 1,
    camera: 20,
    rotate: true,
    shape: 0,            // circle
    glow: 0.5,
    twinkle: 0.3,
    depthOfField: 0,
    connections: false,
    connectionDistance: 110,
    hoverEffect: 0,      // parallax
    hoverRadius: 140,
    clickBurst: true,
    drift: 0,
    driftSpeed: 1,
    variation: 0,
    intro: true,
    opacity: 1,
    lightMode: false,    // keep false so the colour stays purple (not "ink")
    paused: false
  };
  const isDark = () => document.body.classList.contains('dark');
  const applyTheme = () => { S.colors = isDark() ? DARK_COLORS : LIGHT_COLORS; };
  applyTheme();

  /* ---------------- engine ---------------- */
  const MAX_LINKED = 900;
  const MAX_LINES = 9000;
  const MAX_BURSTS = 4;
  const DEPTH = 10;
  const FOCAL = 1 / Math.tan((7.5 * Math.PI) / 180);
  const NEAR = 0.1;
  const FAR = 100;
  const INTRO_SECONDS = 1.8;
  const BURST_SECONDS = 1.5;
  const BURST_SPEED = 520;
  const BURST_WIDTH = 46;

  const PARTICLE_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec3 aPosition;
layout(location = 2) in vec4 aRandom;
layout(location = 3) in vec3 aColor;
uniform mat3 uRotation;
uniform vec3 uOffset;
uniform float uSpread;
uniform float uTime;
uniform float uCamera;
uniform float uAspect;
uniform vec2 uView;
uniform float uRatio;
uniform float uSize;
uniform float uRandomness;
uniform float uBlur;
uniform float uFocus;
uniform float uGlow;
uniform float uTwinkle;
uniform int uShape;
uniform int uDrift;
uniform float uTravel;
uniform vec4 uPointer;
uniform int uEffect;
uniform float uStrength;
uniform vec4 uBursts[${MAX_BURSTS}];
uniform int uBurstCount;
uniform float uReveal;
out vec2 vLocal;
out float vRadius;
out float vBlur;
out float vAlpha;
out float vHalo;
out float vSeed;
out vec3 vColor;

vec3 bob(vec4 r, float t) {
  return vec3(
    sin(t * r.z + 6.28 * r.w) * mix(0.1, 1.5, r.x),
    sin(t * r.y + 6.28 * r.x) * mix(0.1, 1.5, r.w),
    sin(t * r.w + 6.28 * r.y) * mix(0.1, 1.5, r.z)
  );
}

void main() {
  vec3 pos = aPosition * uSpread;
  pos.z *= ${DEPTH.toFixed(1)};
  vec3 wobble = bob(aRandom, uTime);
  vec3 world = uRotation * pos + uOffset + wobble;
  float edge = 1.0;
  if (uDrift == 1 || uDrift == 2) {
    float span = uSpread * 2.0 + 3.0;
    float k = mod(aRandom.w * span + uOffset.y + wobble.y + (uDrift == 1 ? uTravel : -uTravel), span);
    world.y = k - span * 0.5;
    edge = smoothstep(0.0, span * 0.12, k) * smoothstep(span, span * 0.88, k);
  } else if (uDrift == 3) {
    float span = uSpread * ${DEPTH.toFixed(1)} * 2.0 + 3.0;
    float k = mod(aRandom.y * span + uOffset.z + wobble.z + uTravel, span);
    world.z = k - span * 0.5;
    edge = smoothstep(0.0, span * 0.1, k);
  }
  vec3 view = world - vec3(0.0, 0.0, uCamera);
  float dist = length(view);
  float ahead = -view.z;
  if (ahead < ${NEAR.toFixed(2)} || ahead > ${FAR.toFixed(1)}) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  edge *= smoothstep(1.0, 4.0, ahead);
  vec2 ndc = vec2(view.x * ${FOCAL.toFixed(6)} / uAspect, view.y * ${FOCAL.toFixed(6)}) / ahead;
  vec2 screen = (ndc * 0.5 + 0.5) * uView;

  vec2 shift = vec2(0.0);
  float flash = 0.0;
  if (uEffect != 0 && uPointer.z > 0.001) {
    vec2 delta = screen - uPointer.xy;
    float reach = length(delta);
    float falloff = exp(-dot(delta, delta) / (uPointer.w * uPointer.w));
    vec2 away = reach > 0.001 ? delta / reach : vec2(0.0);
    shift += (uEffect == 1 ? away * uPointer.w * 0.5 : -delta * 0.6) * falloff * uStrength * uPointer.z;
  }
  for (int i = 0; i < ${MAX_BURSTS}; i++) {
    if (i >= uBurstCount) break;
    vec4 burst = uBursts[i];
    vec2 delta = screen - burst.xy;
    float reach = length(delta);
    float wave = exp(-pow((reach - burst.z * ${BURST_SPEED.toFixed(1)}) / ${BURST_WIDTH.toFixed(1)}, 2.0));
    vec2 away = reach > 0.001 ? delta / reach : vec2(0.0);
    float fade = (1.0 - burst.z) * (1.0 - burst.z) * burst.w;
    shift += away * wave * fade * 56.0 * smoothstep(0.0, 30.0, reach);
    flash += wave * fade;
  }
  screen += shift;

  float diameter = (uRandomness <= 0.0 ? uSize : uSize * (1.0 + uRandomness * (aRandom.x - 0.5)) / dist) * (1.0 + min(flash, 1.0) * 0.6);
  float device = diameter * uRatio;
  float radius = max(diameter, 1.0 / uRatio) * 0.5;
  float coverage = min(1.0, device * device);
  float blur = uBlur * max(uFocus - dist, 0.0) / max(dist, 1.0);
  float halo = uGlow > 0.0 ? radius * 2.5 + 2.0 : 0.0;
  float extent = radius * (uShape == 3 ? 1.6 : 1.0) + blur + halo + 1.5;

  float twinkle = 1.0 - uTwinkle * 0.6 * (0.5 + 0.5 * sin(uTime * (6.0 + aRandom.y * 14.0) + aRandom.w * 40.0));
  float far = smoothstep(${FAR.toFixed(1)}, ${(FAR * 0.9).toFixed(1)}, ahead);
  float focus = radius / (radius + blur);
  float reveal = clamp(uReveal * 1.6 - aRandom.z * 0.6, 0.0, 1.0);

  vLocal = aCorner * extent;
  vRadius = radius;
  vBlur = blur;
  vHalo = halo;
  vSeed = aRandom.y;
  vAlpha = min(1.0, coverage * twinkle * (1.0 + flash * 1.4)) * far * edge * max(focus, 0.35) * reveal * reveal;
  vColor = aColor;
  gl_Position = vec4((screen + aCorner * extent) / uView * 2.0 - 1.0, 0.0, 1.0);
}`;

  const PARTICLE_FRAGMENT = `#version 300 es
precision highp float;
precision highp int;
uniform int uShape;
uniform float uGlow;
uniform float uRatio;
uniform float uTime;
uniform float uSoft;
uniform float uShimmer;
uniform float uOpacity;
in vec2 vLocal;
in float vRadius;
in float vBlur;
in float vAlpha;
in float vHalo;
in float vSeed;
in vec3 vColor;
out vec4 outColor;

float ray(vec2 q, float aa) {
  float width = 0.14 * max(0.0, 1.0 - q.x);
  return (1.0 - smoothstep(width - aa, width + aa, q.y)) * step(q.x, 1.0);
}

void main() {
  float soft = vBlur + 0.7 / uRatio + vRadius * uSoft;
  float d = length(vLocal);
  float shape;
  if (uShape == 1) {
    float box = max(abs(vLocal.x), abs(vLocal.y));
    shape = 1.0 - smoothstep(vRadius * 0.86 - soft, vRadius * 0.86 + soft, box);
  } else if (uShape == 2) {
    float edge = max(vRadius * 0.22, 0.6 / uRatio);
    shape = 1.0 - smoothstep(edge - soft, edge + soft, abs(d - vRadius * 0.8));
  } else if (uShape == 3) {
    float reach = vRadius * 1.6;
    vec2 q = abs(vLocal) / max(reach, 0.0001);
    float aa = soft / max(reach, 0.0001);
    shape = max(max(ray(q, aa), ray(q.yx, aa)), 1.0 - smoothstep(vRadius * 0.32 - soft, vRadius * 0.32 + soft, d));
  } else {
    shape = 1.0 - smoothstep(vRadius - soft, vRadius + soft, d);
  }
  float halo = vHalo > 0.0 ? exp(-d / (vHalo * 0.35)) * uGlow * 0.4 : 0.0;
  float alpha = clamp(shape + halo * (1.0 - shape), 0.0, 1.0) * vAlpha * uOpacity * (1.0 - uSoft);
  if (alpha < 0.002) discard;
  vec2 uv = vLocal / max(vRadius * 2.0, 0.0001) + 0.5;
  vec3 color = clamp(vColor + uShimmer * 0.2 * sin(uv.yxx + uTime + vSeed * 6.28), 0.0, 1.0);
  outColor = vec4(color * alpha, alpha);
}`;

  const LINE_VERTEX = `#version 300 es
precision highp float;
layout(location = 0) in vec2 aCorner;
layout(location = 1) in vec4 aEnds;
layout(location = 2) in vec4 aTint;
uniform vec2 uView;
uniform float uRatio;
uniform float uWidth;
out float vAcross;
out float vHalf;
out vec4 vTint;

void main() {
  vec2 a = aEnds.xy;
  vec2 b = aEnds.zw;
  vec2 along = b - a;
  float span = max(length(along), 0.0001);
  vec2 normal = vec2(-along.y, along.x) / span;
  float reach = uWidth * 0.5 + 1.0 / uRatio;
  vec2 point = mix(a, b, aCorner.x * 0.5 + 0.5) + normal * aCorner.y * reach;
  vAcross = aCorner.y * reach;
  vHalf = uWidth * 0.5;
  vTint = aTint;
  gl_Position = vec4(point / uView * 2.0 - 1.0, 0.0, 1.0);
}`;

  const LINE_FRAGMENT = `#version 300 es
precision highp float;
uniform float uRatio;
uniform float uOpacity;
in float vAcross;
in float vHalf;
in vec4 vTint;
out vec4 outColor;

void main() {
  float edge = 0.6 / uRatio;
  float cover = 1.0 - smoothstep(vHalf - edge, vHalf + edge, abs(vAcross));
  float alpha = cover * vTint.a * uOpacity;
  outColor = vec4(vTint.rgb * alpha, alpha);
}`;

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const compile = (gl, type, source) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    console.warn('[particles] shader error:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  };
  const link = (gl, vs, fs) => {
    const vertex = compile(gl, gl.VERTEX_SHADER, vs);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, fs);
    const program = gl.createProgram();
    if (!vertex || !fragment || !program) return null;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { gl.deleteProgram(program); return null; }
    const uniforms = {};
    const n = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const info = gl.getActiveUniform(program, i);
      if (info) uniforms[info.name.replace('[0]', '')] = gl.getUniformLocation(program, info.name);
    }
    return { program, uniforms };
  };
  const seeded = seed => {
    let state = seed >>> 0;
    return () => {
      state = (state + 0x6d2b79f5) >>> 0;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const easeOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

  /* ---------------- setup ---------------- */
  const canvas = document.createElement('canvas');
  canvas.className = 'particles-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  container.appendChild(canvas);

  const gl = canvas.getContext('webgl2', {
    alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false
  });
  if (!gl) return;
  const dots = link(gl, PARTICLE_VERTEX, PARTICLE_FRAGMENT);
  const lines = link(gl, LINE_VERTEX, LINE_FRAGMENT);
  if (!dots || !lines) return;

  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  const positionBuffer = gl.createBuffer();
  const randomBuffer = gl.createBuffer();
  const colorBuffer = gl.createBuffer();
  const dotVao = gl.createVertexArray();
  gl.bindVertexArray(dotVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const attach = (buffer, location, width) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, width, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(location, 1);
  };
  attach(positionBuffer, 1, 3);
  attach(randomBuffer, 2, 4);
  attach(colorBuffer, 3, 3);
  gl.bindVertexArray(null);

  const lineBuffer = gl.createBuffer();
  const lineData = new Float32Array(MAX_LINES * 8);
  const lineVao = gl.createVertexArray();
  gl.bindVertexArray(lineVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, lineBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, lineData.byteLength, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 0);
  gl.vertexAttribDivisor(1, 1);
  gl.enableVertexAttribArray(2);
  gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 32, 16);
  gl.vertexAttribDivisor(2, 1);
  gl.bindVertexArray(null);

  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cache = new Map();
  const parse = value => {
    if (cache.has(value)) return cache.get(value);
    let rgb = [1, 1, 1];
    if (probe) {
      probe.clearRect(0, 0, 1, 1);
      probe.fillStyle = '#ffffff';
      probe.fillStyle = value;
      probe.fillRect(0, 0, 1, 1);
      const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
      rgb = [r / 255, g / 255, b / 255];
    }
    cache.set(value, rgb);
    return rgb;
  };

  const view = { width: 1, height: 1, ratio: 1 };
  const pointer = { x: 0, y: 0, sx: 0, sy: 0, nx: 0, ny: 0, inside: false, active: 0 };
  const state = {
    clock: 0, spin: 0, travel: 0, offsetX: 0, offsetY: 0,
    reveal: S.intro && !reduce ? 0 : 1
  };
  const bursts = [];
  const packedBursts = new Float32Array(MAX_BURSTS * 4);
  const cloud = { key: '', count: 0, positions: new Float32Array(0), randoms: new Float32Array(0), colors: new Float32Array(0) };
  const screen = { x: new Float32Array(0), y: new Float32Array(0), ahead: new Float32Array(0), alpha: new Float32Array(0) };
  let raf = 0;
  let last = 0;
  let visible = true;
  // The landing hero is opaque and fills the screen, so the particles behind it can't be seen:
  // don't spend GPU time on them until the hero scrolls away (they are fully revealed by then, as before).
  const heroEl = document.getElementById('home');
  let behindHero = !!heroEl;

  const rebuild = s => {
    const key = `${s.count}|${s.variation}|${s.colors.join(',')}|${s.lightMode ? 1 : 0}`;
    if (key === cloud.key) return;
    cloud.key = key;
    const next = seeded(s.variation * 7919 + 1);
    const total = s.count;
    const positions = new Float32Array(total * 3);
    const randoms = new Float32Array(total * 4);
    const tints = new Float32Array(total * 3);
    const swatches = s.colors.map(parse);
    for (let i = 0; i < total; i++) {
      let x, y, z, len;
      do {
        x = next() * 2 - 1; y = next() * 2 - 1; z = next() * 2 - 1;
        len = x * x + y * y + z * z;
      } while (len > 1 || len === 0);
      const r = Math.cbrt(next());
      positions.set([x * r, y * r, z * r], i * 3);
      randoms.set([next(), next(), next(), next()], i * 4);
      tints.set(swatches[Math.floor(next() * swatches.length)], i * 3);
    }
    cloud.count = total;
    cloud.positions = positions;
    cloud.randoms = randoms;
    cloud.colors = tints;
    const linked = Math.min(total, MAX_LINKED);
    screen.x = new Float32Array(linked);
    screen.y = new Float32Array(linked);
    screen.ahead = new Float32Array(linked);
    screen.alpha = new Float32Array(linked);
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, randomBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, randoms, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, tints, gl.STATIC_DRAW);
  };

  const rotationOf = s => {
    const elapsed = state.clock * 1000;
    const x = s.rotate ? Math.sin(elapsed * 0.0002) * 0.1 : 0;
    const y = s.rotate ? Math.cos(elapsed * 0.0005) * 0.15 : 0;
    const z = s.rotate ? state.spin : 0;
    const [sx, cx, sy, cy, sz, cz] = [Math.sin(x), Math.cos(x), Math.sin(y), Math.cos(y), Math.sin(z), Math.cos(z)];
    return [
      cy * cz + sy * sx * sz, cx * sz, -sy * cz + cy * sx * sz,
      -cy * sz + sy * sx * cz, cx * cz, sy * sz + cy * sx * cz,
      sy * cx, -sx, cy * cx
    ];
  };

  const offsetOf = () => [state.offsetX, state.offsetY, -(1 - easeOut(state.reveal)) * 70];

  const render = () => {
    const s = S;
    rebuild(s);
    const matrix = rotationOf(s);
    const [ox, oy, oz] = offsetOf();
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    const u = dots.uniforms;
    let burstCount = 0;
    for (let i = bursts.length - 1; i >= 0 && burstCount < MAX_BURSTS; i--) {
      packedBursts.set([bursts[i].x, bursts[i].y, bursts[i].age / BURST_SECONDS, 1], burstCount * 4);
      burstCount++;
    }
    gl.useProgram(dots.program);
    gl.bindVertexArray(dotVao);
    gl.uniformMatrix3fv(u.uRotation, false, matrix);
    gl.uniform3f(u.uOffset, ox, oy, oz);
    gl.uniform1f(u.uSpread, s.spread);
    gl.uniform1f(u.uTime, state.clock);
    gl.uniform1f(u.uCamera, s.camera);
    gl.uniform1f(u.uAspect, view.width / view.height);
    gl.uniform2f(u.uView, view.width, view.height);
    gl.uniform1f(u.uRatio, view.ratio);
    gl.uniform1f(u.uSize, s.size);
    gl.uniform1f(u.uRandomness, s.randomness);
    gl.uniform1f(u.uBlur, s.depthOfField * 14);
    gl.uniform1f(u.uFocus, s.camera + 14);
    gl.uniform1f(u.uGlow, s.lightMode ? s.glow * 0.3 : s.glow);
    gl.uniform1f(u.uTwinkle, s.twinkle);
    gl.uniform1i(u.uShape, s.shape);
    gl.uniform1i(u.uDrift, s.drift);
    gl.uniform1f(u.uTravel, state.travel);
    gl.uniform4f(u.uPointer, pointer.sx, pointer.sy, pointer.active, s.hoverRadius);
    gl.uniform1i(u.uEffect, s.hoverEffect);
    gl.uniform1f(u.uStrength, s.hoverFactor);
    gl.uniform4fv(u.uBursts, packedBursts);
    gl.uniform1i(u.uBurstCount, burstCount);
    gl.uniform1f(u.uReveal, state.reveal);
    gl.uniform1f(u.uSoft, s.soft ? 0.2 : 0);
    gl.uniform1f(u.uShimmer, s.lightMode ? 0 : 1);
    gl.uniform1f(u.uOpacity, s.opacity);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, cloud.count);
    gl.bindVertexArray(null);
  };

  const frame = now => {
    raf = 0;
    if (!visible || behindHero || document.hidden) return;
    const s = S;
    const dt = last ? clamp((now - last) / 1000, 0.0005, 0.05) : 1 / 60;
    last = now;
    const motion = reduce ? 0 : 1;
    const pace = dt * s.speed * motion;
    state.clock += pace;
    if (s.rotate) state.spin += pace * 0.6;
    state.travel += dt * s.driftSpeed * motion * (s.drift === 3 ? 6 : 0.9);

    const engaged = s.mouse && pointer.inside && !reduce;
    const follow = 1 - Math.exp(-dt / 0.35);
    const parallax = engaged && s.hoverEffect === 0 ? s.hoverFactor : 0;
    state.offsetX += (-pointer.nx * parallax - state.offsetX) * follow;
    state.offsetY += (-pointer.ny * parallax - state.offsetY) * follow;
    pointer.sx += (pointer.x - pointer.sx) * (1 - Math.exp(-dt / 0.06));
    pointer.sy += (pointer.y - pointer.sy) * (1 - Math.exp(-dt / 0.06));
    pointer.active += ((engaged ? 1 : 0) - pointer.active) * (1 - Math.exp(-dt / 0.2));

    for (let i = bursts.length - 1; i >= 0; i--) {
      bursts[i].age += dt;
      if (bursts[i].age >= BURST_SECONDS) bursts.splice(i, 1);
    }
    if (!s.intro || reduce) state.reveal = 1;
    else if (state.reveal < 1) state.reveal = Math.min(1, state.reveal + dt / INTRO_SECONDS);

    render();
    raf = requestAnimationFrame(frame);
  };

  const wake = () => {
    if (!raf && visible && !behindHero && !document.hidden) raf = requestAnimationFrame(frame);
  };

  const resize = () => {
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    view.width = width;
    view.height = height;
    canvas.width = Math.max(1, Math.round(width * ratio));
    canvas.height = Math.max(1, Math.round(height * ratio));
    view.ratio = canvas.width / width;
    render();
    wake();
  };

  const locate = event => {
    const rect = container.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const wasInside = pointer.inside;
    pointer.inside = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;
    pointer.x = x;
    pointer.y = rect.height - y;
    pointer.nx = (x / Math.max(1, rect.width)) * 2 - 1;
    pointer.ny = -((y / Math.max(1, rect.height)) * 2 - 1);
    if (pointer.inside && !wasInside) { pointer.sx = pointer.x; pointer.sy = pointer.y; }
  };

  const onPointerMove = event => { locate(event); wake(); };
  const onPointerDown = event => {
    locate(event);
    if (!pointer.inside || !S.clickBurst || reduce) return;
    bursts.push({ x: pointer.x, y: pointer.y, age: 0 });
    if (bursts.length > MAX_BURSTS) bursts.shift();
    wake();
  };
  const onPointerUp = event => { if (event.pointerType !== 'mouse') pointer.inside = false; };
  const onPointerLeave = () => { pointer.inside = false; };
  const onVisibility = () => { last = 0; wake(); };

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  const intersection = new IntersectionObserver(entries => {
    visible = entries.some(e => e.isIntersecting);
    if (visible) { last = 0; wake(); }
  });
  intersection.observe(container);

  if (heroEl) {
    const checkHero = () => {
      const covered = window.scrollY + window.innerHeight <= heroEl.offsetHeight + 1;
      if (covered === behindHero) return;
      behindHero = covered;
      if (covered) { state.reveal = 1; } else { last = 0; wake(); }
    };
    window.addEventListener('scroll', checkHero, { passive: true });
    window.addEventListener('resize', checkHero, { passive: true });
    checkHero();
    if (behindHero) state.reveal = 1;
  }

  // Light theme -> purple particles, dark theme -> white
  const themeObserver = new MutationObserver(() => { applyTheme(); render(); wake(); });
  themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });

  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  window.addEventListener('pointercancel', onPointerUp, { passive: true });
  document.documentElement.addEventListener('pointerleave', onPointerLeave);
  document.addEventListener('visibilitychange', onVisibility);
  resize();
})();
