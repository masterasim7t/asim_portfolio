/* Venom button (WebGL goo CTA) — plain-JS port of the Originkit "Venom Button" component.
   Usage: <div data-venom data-label="Send me an email ↗" data-href="mailto:you@example.com"></div>
   Optional attributes: data-height (space under the button for the animation, px), data-size (button height px, default 64).
   The goo and glove are drawn on canvases that cover the whole section, behind its text, so they are never clipped by a box. */
(function () {
  "use strict";

  /* ---------- artwork ---------- */
  const GLOVE = "M9 14V3.6a2.5 2.5 0 0 1 5 0V12.2a2.2 2.2 0 0 1 4.4 0.4a2.2 2.2 0 0 1 4.4 0.8a2.2 2.2 0 0 1 4.2 1.6V22c0 4-2.6 7-6 7H14.6c-3 0-5.4-1.8-6.6-4.4L4.1 18.6a2.3 2.3 0 0 1 3.6-2.8L9 17.4Z";
  const GLOVE_LINES = "M18.4 12.6V17.2M22.8 13.4V17.6M14 12.2V16.6";
  const CUFF = "M12.6 28.6h12.2a1.6 1.6 0 0 1 1.6 1.6v3.4a1.6 1.6 0 0 1-1.6 1.6H12.6a1.6 1.6 0 0 1-1.6-1.6v-3.4a1.6 1.6 0 0 1 1.6-1.6Z";
  const CUFF_LINES = "M15.4 29.2v5.4M18.7 29.2v5.4M22 29.2v5.4";
  const HOT_X = 11.5, HOT_Y = 1;
  const GRIPS = [[11.5, 3.6], [16.2, 13.2], [20.6, 14], [24.9, 15.8], [5.6, 18], [11.5, 10], [18.5, 22], [18.7, 31.6]];

  /* ---------- shader limits ---------- */
  const MS = 7, NP = 12, MSPK = 8;

  const VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";

  const FRAG = `precision highp float;
uniform vec2 uRes;
uniform float uDpr;
uniform vec4 uPill;
uniform vec4 uPts[${MS * NP}];
uniform vec4 uBox[${MS}];
uniform float uCount;
uniform vec4 uSpk[${MSPK}];
uniform vec4 uSpkR[${MSPK}];
uniform vec4 uMound;
uniform vec2 uMoundR;
uniform float uLean;
uniform vec3 uBase;
uniform vec3 uShine;
uniform float uRim;
uniform float uGlint;
uniform float uShadow;

vec2 smin(vec2 a, vec2 b, float k){
  float h = clamp(0.5 + 0.5 * (b.x - a.x) / k, 0.0, 1.0);
  return vec2(mix(b.x, a.x, h) - k * h * (1.0 - h), mix(b.y, a.y, h));
}
float cone(vec2 p, vec2 a, vec2 b, float ra, float rb, out float r){
  vec2 pb = b - a;
  p -= a;
  float h = dot(pb, pb);
  float t = clamp(dot(p, pb) / (h + 1e-4), 0.0, 1.0);
  r = mix(ra, rb, t);
  float bb = ra - rb;
  if (h <= bb * bb + 1e-3) {
    return ra > rb ? length(p) - ra : length(p - pb) - rb;
  }
  vec2 q = vec2(dot(p, vec2(pb.y, -pb.x)), dot(p, pb)) / h;
  q.x = abs(q.x);
  vec2 c = vec2(sqrt(h - bb * bb), bb);
  float k = c.x * q.y - c.y * q.x;
  float m = dot(c, q);
  float n = dot(q, q);
  if (k < 0.0) return sqrt(h * n) - ra;
  if (k > c.x) return sqrt(h * (n + 1.0 - 2.0 * q.y)) - rb;
  return m - ra;
}
vec2 field(vec2 p){
  float rr = uPill.w * 0.5;
  vec2 c = vec2(uPill.x + uPill.z * 0.5, uPill.y + rr);
  float a = max(0.0, uPill.z * 0.5 - rr);
  vec2 q = p - c;
  vec2 body = vec2(length(q - vec2(clamp(q.x, -a, a), 0.0)) - rr, rr);
  float r;
  if (uMoundR.x > 0.01) {
    float dm = cone(p, uMound.xy, uMound.zw, uMoundR.x, uMoundR.y, r);
    body = smin(body, vec2(dm, rr), 14.0);
  }
  vec2 st = vec2(1e5, 2.0);
  for (int s = 0; s < ${MS}; s++) {
    if (float(s) >= uCount) break;
    vec4 bx = uBox[s];
    vec2 ob = max(max(bx.xy - p, p - bx.zw), 0.0);
    if (dot(ob, ob) > 400.0) continue;
    vec2 one = vec2(1e5, 2.0);
    for (int i = 0; i < ${NP - 1}; i++) {
      vec4 A = uPts[s * ${NP} + i];
      vec4 B = uPts[s * ${NP} + i + 1];
      if (length(p - (A.xy + B.xy) * 0.5) - 0.5 * length(B.xy - A.xy) - max(A.z, B.z) > one.x) continue;
      float d = cone(p, A.xy, B.xy, A.z, B.z, r);
      if (d < one.x) one = vec2(d, r + 0.3);
    }
    st = smin(st, one, 3.5);
  }
  for (int k = 0; k < ${MSPK}; k++) {
    if (uSpkR[k].y < 0.5) continue;
    float d = cone(p, uSpk[k].xy, uSpk[k].zw, uSpkR[k].x, 0.35, r);
    st = smin(st, vec2(d, r + 1.0), 3.0);
  }
  vec2 res = smin(body, st, 11.0);
  res.y = max(res.y, body.y * clamp(-body.x / 6.0, 0.0, 1.0));
  return res;
}
float dist(vec2 p){ return field(p).x; }

float env(vec3 R){
  R.x += uLean * 0.18;
  float up = -R.y;
  float e = 0.015;
  e += smoothstep(0.3, 0.5, up) * smoothstep(0.75, 0.55, up) * smoothstep(0.8, 0.5, abs(R.x)) * 2.6;
  e += smoothstep(0.8, 0.95, up) * 0.6;
  e += smoothstep(-0.5, -0.7, R.x) * smoothstep(0.5, 0.25, abs(R.y)) * 1.1;
  e += smoothstep(0.6, 0.85, R.x) * smoothstep(0.6, 0.2, abs(R.y)) * 0.5;
  e += smoothstep(0.25, 0.7, R.y) * 1.25;
  return e;
}

void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uDpr;
  vec2 f = field(p);
  float d = f.x;
  float aa = clamp(0.5 - d * uDpr, 0.0, 1.0);
  float sh = 0.0;
  if (aa < 1.0 && uShadow > 0.0 && d < 30.0) {
    float ds = dist(p - vec2(2.0, 9.0));
    sh = (1.0 - smoothstep(-4.0, 16.0, ds)) * uShadow;
  }
  vec3 col = vec3(0.0);
  if (aa > 0.0) {
    float B = max(f.y, 0.8);
    float s = clamp(-d, 0.0, B);
    float z = sqrt(max(1e-3, s * (2.0 * B - s)));
    float slope = min((B - s) / z, 6.0);
    float e = 0.5;
    vec2 g = vec2(dist(p + vec2(e, 0.0)) - d, dist(p + vec2(0.0, e)) - d);
    g = length(g) > 1e-6 ? normalize(g) : vec2(0.0);
    vec3 n = normalize(vec3(g * slope, 1.0));
    vec3 R = reflect(vec3(0.0, 0.0, -1.0), n);
    float fres = 0.05 + 0.95 * pow(1.0 - max(n.z, 0.0), 3.0);
    col = uBase + min(env(R) * fres * uRim, 1.0) * uShine;
    col += pow(max(dot(R, normalize(vec3(-0.35, -0.75, 0.56))), 0.0), 70.0) * 1.2 * uGlint;
    col += pow(max(dot(R, normalize(vec3(0.55, -0.35, 0.76))), 0.0), 140.0) * 0.55 * uGlint;
  }
  float alpha = aa + (1.0 - aa) * sh;
  gl_FragColor = vec4(col * aa, alpha);
}`;

  /* ---------- tuning (the values from the original preset) ---------- */
  const A = {
    hover: 50, sense: 290, release: 215, shine: "#EDF0F7", rim: 100, glint: 100, shadow: 20,
    gloveScale: 115, pressScale: 96, strandWidth: 100, pulse: 24, stretchThin: 50, gravity: 260,
    damping: 92, snapDamping: 86, sway: 14, dart: 28, lungeMs: 300, coil: 13, coilAngle: 468,
    mound: 100, recoil: 90, spikes: 100, skinInMs: 2000, skinOutMs: 700, lingerMs: 1700,
    fingerLift: 52, ghostDelayMs: 2500,
  };
  const CFG = { strands: 7, reach: 140 };

  /* ---------- helpers ---------- */
  function parseRgb(raw) {
    const s = String(raw).trim();
    const hex = /^#([0-9a-f]{3,8})$/i.exec(s);
    if (hex) {
      let h = hex[1];
      if (h.length === 3 || h.length === 4) h = h.slice(0, 3).split("").map((c) => c + c).join("");
      if (h.length < 6) return null;
      return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
    }
    return null;
  }
  const mixRgb = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const cssRgb = (c, a) => `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a === undefined ? 1 : a})`;
  const num = (v, fallback, lo, hi) => {
    const n = typeof v === "number" && Number.isFinite(v) ? v : fallback;
    return Math.max(lo, Math.min(hi, n));
  };
  // light theme: black goo, white glove. dark theme (body.dark): white goo, dark glove.
  const THEMES = {
    light: { goo: parseRgb("#020203"), shine: parseRgb(A.shine), text: "#FFFFFF", textShadow: "0 1px 0 rgba(0,0,0,.75), 0 -0.5px 0 rgba(255,255,255,.25)", handFill: "#ffffff", handLine: "#0b0b0b" },
    dark: { goo: [0.8, 0.81, 0.85], shine: [0.2, 0.2, 0.2], text: "#0b0b0b", textShadow: "0 1px 0 rgba(255,255,255,.6)", handFill: "#161616", handLine: "#f2f2f2" },
  };

  function mount(host) {
    const label = host.dataset.label || "Send me an email ↗";
    const href = host.dataset.href || "";
    const size = num(parseFloat(host.dataset.size), 64, 24, 240);
    const stageH = num(parseFloat(host.dataset.height), 420, 200, 1200);

    /* ---------- DOM ---------- */
    const stage = document.createElement("div");
    Object.assign(stage.style, {
      position: "relative", display: "flex", alignItems: "flex-start", justifyContent: "flex-start",
      width: "100%", height: stageH + "px", touchAction: "pan-y",
    });
    // the section the button lives in: the canvases cover all of it and sit behind its text
    const sec = host.closest("section") || host.parentElement;
    if (getComputedStyle(sec).position === "static") sec.style.position = "relative";
    const mk = () => {
      const c = document.createElement("canvas");
      c.setAttribute("aria-hidden", "true");
      Object.assign(c.style, { position: "absolute", left: "0", top: "0", width: "100%", height: "100%", pointerEvents: "none", zIndex: 1 });
      return c;
    };
    const glc = mk(), hc = mk();
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "venom-pill";
    btn.textContent = label;
    Object.assign(btn.style, {
      position: "relative", zIndex: 20, height: size + "px", padding: `0 ${Math.round(size * 0.5625)}px`,
      borderRadius: "9999px", border: "0", margin: "14px 0 0 6px",
      fontFamily: "var(--font-head), -apple-system, 'Helvetica Neue', system-ui, sans-serif",
      fontSize: Math.round(size * 0.3) + "px", fontWeight: "700", letterSpacing: "-0.02em", lineHeight: "1", whiteSpace: "nowrap",
      transformOrigin: "50% 50%", background: "transparent", boxShadow: "none",
    });
    btn.style.setProperty("-webkit-tap-highlight-color", "transparent");
    btn.addEventListener("click", () => { if (href) window.open(href, "_blank", "noopener"); });
    const st = document.createElement("style");
    st.textContent = ".venom-pill{outline:none}.venom-pill:focus-visible{outline:3px solid rgba(255,255,255,.35);outline-offset:5px}";
    stage.append(st, btn);
    host.replaceChildren(stage);
    sec.prepend(glc, hc);

    let goo, shine, handFill, handLine, dark = null;
    const applyTheme = () => {
      const isDark = document.body.classList.contains("dark");
      if (isDark === dark) return;
      dark = isDark;
      const T = THEMES[isDark ? "dark" : "light"];
      goo = T.goo; shine = T.shine; handFill = T.handFill; handLine = T.handLine;
      btn.style.color = T.text;
      btn.style.textShadow = T.textShadow;
    };
    applyTheme();
    const setFallback = () => {
      btn.style.background = `linear-gradient(180deg,${cssRgb(mixRgb(goo, [1, 1, 1], 0.1))} 0%,${cssRgb(goo)} 42%,${cssRgb(mixRgb(goo, [0, 0, 0], 0.7))} 100%)`;
      btn.style.boxShadow = "inset 0 1px 0 rgba(255,255,255,.14), inset 0 -1.5px 0 rgba(255,255,255,.22), 0 18px 28px -14px rgba(0,0,0,.55)";
      btn.style.cursor = "pointer";
    };

    const hx = hc.getContext("2d");
    const reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const gl = glc.getContext("webgl", { premultipliedAlpha: true, antialias: false, alpha: true });
    const shaders = [];
    let prog = null;
    if (gl && hx) {
      const sh = (t, src) => {
        const s = gl.createShader(t);
        if (!s) return null;
        shaders.push(s);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
      };
      const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
      const p = gl.createProgram();
      if (p) {
        if (vs && fs) { gl.attachShader(p, vs); gl.attachShader(p, fs); gl.linkProgram(p); }
        if (vs && fs && gl.getProgramParameter(p, gl.LINK_STATUS)) prog = p; else gl.deleteProgram(p);
      }
    }
    if (!gl || !hx || !prog) { setFallback(); return; }   // plain glossy pill, still clickable
    glc.addEventListener("webglcontextlost", (e) => { e.preventDefault(); setFallback(); });
    gl.useProgram(prog);
    const uni = (n) => gl.getUniformLocation(prog, n);
    const U = {};
    ["uRes", "uDpr", "uPill", "uPts", "uBox", "uCount", "uSpk", "uSpkR", "uMound", "uMoundR", "uLean", "uBase", "uShine", "uRim", "uGlint", "uShadow"]
      .forEach((n) => { U[n] = uni(n); });
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    const aLoc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(aLoc);
    gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);
    const quadData = new Float32Array(8);
    const pts = new Float32Array(MS * NP * 4), box = new Float32Array(MS * 4);
    const spk = new Float32Array(MSPK * 4), spkR = new Float32Array(MSPK * 4);

    let w = 0, h = 0, dpr = 1, glScale = 1, slow = 16, slowN = 0, lastGlKey = "", ovDirty = true;
    const gloveP = new Path2D(GLOVE), gloveL = new Path2D(GLOVE_LINES), cuffP = new Path2D(CUFF), cuffL = new Path2D(CUFF_LINES);
    const handClip = new Path2D();
    handClip.addPath(gloveP); handClip.addPath(cuffP);
    const stroke = [[cuffP, 1.9], [cuffL, 1.1], [gloveP, 1.9], [gloveL, 1.1]];
    const MID = [16, 18], CREEP = [17, 20];

    let pressed = false, press = 1, pressV = 0;
    const pill = { x: 0, y: 0, w: 0, h: 0, r: 0, ls: 0, P: 1 };
    let secR = { left: 0, top: 0 };
    const measure = () => {
      const br = btn.getBoundingClientRect();
      secR = sec.getBoundingClientRect();
      pill.w = br.width; pill.h = br.height;
      pill.x = br.left - secR.left; pill.y = br.top - secR.top;
      pill.r = pill.h / 2;
      pill.ls = Math.max(0, pill.w - pill.h);
      pill.P = 2 * pill.ls + 2 * Math.PI * pill.r || 1;
    };
    const at = (s) => {
      const { x, y, w: W, h: H, r, ls, P } = pill;
      s = ((s % P) + P) % P;
      if (s < ls) return { x: x + r + s, y, nx: 0, ny: -1 };
      s -= ls;
      if (s < Math.PI * r) {
        const a = -Math.PI / 2 + s / r;
        return { x: x + W - r + Math.cos(a) * r, y: y + r + Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a) };
      }
      s -= Math.PI * r;
      if (s < ls) return { x: x + W - r - s, y: y + H, nx: 0, ny: 1 };
      s -= ls;
      const a = Math.PI / 2 + s / r;
      return { x: x + r + Math.cos(a) * r, y: y + r + Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a) };
    };
    const nearest = (qx, qy) => {
      const { x, w: W, r, ls } = pill;
      const cy = pill.y + r;
      const cx = Math.max(x + r, Math.min(x + W - r, qx));
      const dist = Math.hypot(qx - cx, qy - cy) - r;
      let s;
      if (qx > x + W - r) s = ls + (Math.atan2(qy - cy, qx - cx) + Math.PI / 2) * r;
      else if (qx < x + r) {
        let a = Math.atan2(qy - cy, qx - cx);
        if (a < -Math.PI / 2) a += Math.PI * 2;
        s = 2 * ls + Math.PI * r + (a - Math.PI / 2) * r;
      } else s = qy < cy ? qx - (x + r) : ls + Math.PI * r + (x + W - r - qx);
      return { s, dist };
    };
    const loopDiff = (a, b) => {
      const P = pill.P;
      let d = (b - a) % P;
      if (d > P / 2) d -= P;
      if (d < -P / 2) d += P;
      return d;
    };
    const fit = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = sec.offsetWidth; h = sec.offsetHeight;
      hc.width = Math.max(1, Math.round(w * dpr)); hc.height = Math.max(1, Math.round(h * dpr));
      glc.width = Math.max(1, Math.round(w * dpr * glScale)); glc.height = Math.max(1, Math.round(h * dpr * glScale));
      gl.viewport(0, 0, glc.width, glc.height);
      lastGlKey = "";
      measure();
    };

    /* ---------- pointer ---------- */
    const touchOnly = !!(window.matchMedia && window.matchMedia("(hover: none) and (pointer: coarse)").matches);
    // cx/cy: where the pointer is on the screen; x/y: the same point in the section (worked out every frame, so scrolling keeps it right)
    const ptr = { cx: -999, cy: -999, x: -999, y: -999, over: false, inside: false, last: 0, touch: false, down: false, upAt: 0 };
    let touched = false;
    const place = (e) => {
      if (e.pointerType === "touch" && !stage.contains(e.target)) return;   // a finger only counts on the button's own area
      ptr.cx = e.clientX; ptr.cy = e.clientY; ptr.over = true;
      touched = true; ptr.last = performance.now();
    };
    const onMove = (e) => {
      if (e.pointerType === "touch") { if (!ptr.down || !e.isPrimary) return; ptr.touch = true; } else ptr.touch = false;
      place(e);
    };
    const onDown = (e) => {
      if (e.target === btn && !reduced) pressed = true;
      if (e.pointerType !== "touch" || !e.isPrimary || !stage.contains(e.target)) return;
      ptr.touch = true; ptr.down = true; place(e);
    };
    const onUp = (e) => {
      pressed = false;
      if (e.pointerType !== "touch" || !e.isPrimary || !ptr.down) return;
      ptr.down = false; ptr.upAt = performance.now();
      if (e.type === "pointercancel") { ptr.over = false; ptr.inside = false; ptr.last = ptr.upAt; }
    };
    const onLeave = () => { if (!ptr.touch) { ptr.over = false; ptr.inside = false; } };
    sec.addEventListener("pointermove", onMove, { passive: true });
    sec.addEventListener("pointerdown", onDown, { passive: true });
    sec.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerup", onUp, { passive: true });
    window.addEventListener("pointercancel", onUp, { passive: true });
    btn.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !reduced) pressed = true; });
    btn.addEventListener("keyup", () => { pressed = false; });
    btn.addEventListener("blur", () => { pressed = false; });

    /* ---------- ghost pointer ---------- */
    const GHOST = [
      [0.5, 0.8, 1.1], [0.36, 0.74, 1.0], [0.6, 0.82, 0.9], [0.8, 0.64, 0.55], [0.98, 0.97, 1.4],
      [0.86, 0.28, 1.1], [0.7, 0.18, 1.0], [0.5, 0.12, 1.0], [0.3, 0.2, 0.55], [0.03, 0.04, 1.4],
      [0.16, 0.58, 1.1], [0.32, 0.86, 1.0],
    ];
    const ghostTotal = GHOST.reduce((a, p) => a + p[2], 0);
    const ghostAt = (t) => {
      let u = t % ghostTotal, i = 0;
      while (u > GHOST[i][2]) { u -= GHOST[i][2]; i++; }
      const f = u / GHOST[i][2];
      const p = (k) => GHOST[(k + GHOST.length) % GHOST.length];
      const p0 = p(i - 1), p1 = p(i), p2 = p(i + 1), p3 = p(i + 2);
      const e = f * f * (3 - 2 * f);
      const cr = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * e + (2 * a - 5 * b + 4 * c - d) * e * e + (-a + 3 * b - 3 * c + d) * e * e * e);
      // keep the whole glove inside the stage, or its edge is cut off and shows as a white sliver
      const tr = stage.getBoundingClientRect();
      const sw = tr.width, sh = tr.height, ox = tr.left - secR.left, oy = tr.top - secR.top;
      const gw = Math.min(sw - 58, 840), gh = Math.min(sh - 62, 420);
      const k01 = (v) => Math.max(0, Math.min(1, v));
      return { x: ox + 22 + (sw - 58 - gw) / 2 + k01(cr(p0[0], p1[0], p2[0], p3[0])) * gw, y: oy + 4 + (sh - 62 - gh) / 2 + k01(cr(p0[1], p1[1], p2[1], p3[1])) * gh };
    };

    /* ---------- goo state ---------- */
    let mode = "idle", violentSnap = false, grow = 0, seekF = 0;
    let list = [], webs = [];
    const spikes = [];
    let near = { s: 0, dist: 999 }, hand = { x: -999, y: -999 }, anchor = { x: 0, y: 0 };
    let stretch = 0, mound = 0, moundV = 0, moundS = 0, moundDir = { x: 0, y: 1 }, lean = 0;
    let sc = 1.55;
    const drawn = !reduced;   // reduced motion keeps the system pointer
    const coat = new Float32Array(GRIPS.length);
    const gripAt = (g) => ({ x: hand.x + (g[0] - HOT_X) * sc, y: hand.y + (g[1] - HOT_Y) * sc });

    const spawn = () => {
      list = [];
      const main = Math.max(2, Math.min(MS, Math.round(num(CFG.strands, 7, 2, MS))));
      const total = main * 2 - 1;
      const root = at(near.s);
      for (let k = 0; k < total; k++) {
        const hair = k % 2 === 1;
        const mi = Math.floor(k / 2);
        const g = hair
          ? [(GRIPS[mi % GRIPS.length][0] + GRIPS[(mi + 1) % GRIPS.length][0]) / 2, (GRIPS[mi % GRIPS.length][1] + GRIPS[(mi + 1) % GRIPS.length][1]) / 2]
          : GRIPS[mi % GRIPS.length];
        list.push({
          x: new Float32Array(NP).fill(root.x), y: new Float32Array(NP).fill(root.y),
          px: new Float32Array(NP).fill(root.x), py: new Float32Array(NP).fill(root.y),
          spread: (k / (total - 1)) * 2 - 1 + (Math.random() - 0.5) * 0.15,
          s: near.s, slack: 1.02 + Math.random() * (hair ? 0.2 : 0.12),
          width: hair ? 0.5 : 0.8 + Math.random() * 0.45,
          grip: g, gi: hair ? -1 : mi % GRIPS.length,
          reachK: hair ? 0.35 : 0.55 + Math.random() * 0.4,
          ex: root.x, ey: root.y, follow: 9 + Math.random() * 8, seg: 0, phase: Math.random() * 10, hair,
        });
      }
      webs = [];
      for (let k = 0; k < list.length - 1; k++) {
        const count = 1 + Math.floor(Math.random() * 2);
        for (let c = 0; c < count; c++) {
          const i = 3 + Math.floor(Math.random() * (NP - 5));
          const j = Math.max(2, Math.min(NP - 2, i + Math.round((Math.random() - 0.5) * 3)));
          webs.push([k, k + 1, i, j, (Math.random() - 0.5) * 5]);
        }
      }
      grow = 0; mode = "seek";
    };

    const snap = (violent) => {
      if (mode === "idle" || mode === "snap") return;
      mode = "snap"; violentSnap = violent;
      if (!violent) return;
      moundV -= num(A.recoil, 90, 0, 400);
      const spikeK = num(A.spikes, 100, 0, 300) / 100;
      const seen = new Set();
      for (const s of list) {
        if (s.hair) continue;
        const key = Math.round(s.s / 8);
        if (seen.has(key) || spikes.length >= MSPK) continue;
        seen.add(key);
        if (spikeK > 0) spikes.push({ s: s.s, tilt: (Math.random() - 0.5) * 0.8, len: (10 + Math.random() * 16) * spikeK, age: 0, life: 1.1 + Math.random() * 0.6 });
      }
    };

    /* ---------- frame ---------- */
    let raf = 0, prev = -1, t0 = -1, visible = true;
    const draw = (now) => {
      const dt = prev < 0 ? 0 : Math.min(0.033, (now - prev) / 1000);
      const frameMs = prev < 0 ? 16 : now - prev;
      prev = now;
      if (t0 < 0) t0 = now;
      if (!w || !h) return;
      applyTheme();
      sc = num(A.gloveScale, 155, 50, 400) / 100;
      const hk = num(A.hover, 50, 0, 100) / 50;
      const thinK = num(A.stretchThin, 50, 0, 90) / 100;
      const widthK = num(A.strandWidth, 100, 20, 300) / 100;

      const pressTo = pressed ? num(A.pressScale, 96, 50, 100) / 100 : 1;
      for (let i = 0; i < 4; i++) {
        const q = dt / 4;
        pressV += (420 * (pressTo - press) - 18 * pressV) * q;
        press += pressV * q;
      }
      if (Math.abs(press - 1) < 1e-4 && Math.abs(pressV) < 1e-3) { press = 1; pressV = 0; }
      const transform = press === 1 ? "" : `scale(${press})`;
      if (btn.style.transform !== transform) btn.style.transform = transform;
      measure();
      ptr.x = ptr.cx - secR.left; ptr.y = ptr.cy - secR.top;
      // the glove and goo wake up when the pointer is near the button, wherever it is in the section, text or not
      const zx = Math.max(pill.x - ptr.x, 0, ptr.x - (pill.x + pill.w)), zy = Math.max(pill.y - ptr.y, 0, ptr.y - (pill.y + pill.h));
      ptr.inside = ptr.over && Math.hypot(zx, zy) < num(A.sense, 290, 0, 2000) + 50;
      const time = (now - t0) / 1000;

      if (ptr.touch && !ptr.down && ptr.inside && now - ptr.upAt > num(A.lingerMs, 1700, 0, 10000)) { ptr.over = false; ptr.inside = false; ptr.last = now; }
      const ghost = !reduced && !ptr.down && (!touched || (!ptr.inside && now - ptr.last > num(A.ghostDelayMs, 2500, 0, 30000)));
      let present = ptr.inside;
      if (ghost) { hand = ghostAt(time); present = true; } else hand = { x: ptr.x, y: ptr.touch ? ptr.y - num(A.fingerLift, 52, 0, 200) : ptr.y };
      const secCursor = drawn && !ghost && present ? "none" : "";
      if (sec.style.cursor !== secCursor) sec.style.cursor = secCursor;
      const btnCursor = drawn ? "none" : "pointer";
      if (btn.style.cursor !== btnCursor) btn.style.cursor = btnCursor;

      anchor = drawn ? { x: hand.x + (MID[0] - HOT_X) * sc, y: hand.y + (MID[1] - HOT_Y) * sc } : { x: hand.x, y: hand.y };
      near = nearest(anchor.x, anchor.y);
      const D = Math.max(0, near.dist);
      const dk = ptr.touch || (touchOnly && ghost) ? Math.max(0.55, Math.min(1, w / 560)) : 1;
      const sn = num(A.sense, 290, 0, 2000) * dk * hk, rc = num(CFG.reach, 140, 0, 2000) * hk, rl = num(A.release, 215, 0, 2000) * hk;
      const cx = pill.x + pill.w / 2;
      lean += ((present ? Math.max(-1, Math.min(1, (hand.x - cx) / (pill.w * 1.5))) * Math.min(1, hk) : 0) - lean) * Math.min(1, dt * 4);

      if (!reduced) {
        if (mode === "idle" && present && D < sn) spawn();
        else if (mode === "snap" && !violentSnap && present && D < sn) mode = "seek";
        else if (mode === "seek" && (!present || D > sn + 25)) snap(false);
        else if (mode === "seek" && D < rc) { mode = "grow"; grow = 0; }
        else if ((mode === "grow" || mode === "hold") && (!present || D > rl)) snap(true);
      }
      const holding = mode === "hold" || mode === "grow";
      const seeking = mode === "seek";
      const fT = seeking ? Math.max(0, Math.min(1, (sn - D) / Math.max(1, sn - rc))) : holding ? 1 : 0;
      seekF += (fT - seekF) * Math.min(1, dt * 5);
      stretch = holding ? Math.min(1, D / Math.max(1, rl)) : 0;
      if (mode === "grow") {
        grow = Math.min(1, grow + dt / (num(A.lungeMs, 300, 50, 3000) / 1000));
        if (grow >= 1) mode = "hold";
      }

      /* simulate */
      const gravity = num(A.gravity, 260, 0, 2000);
      const swayAmp = num(A.sway, 14, 0, 100);
      const dartK = num(A.dart, 28, 0, 100) / 100;
      const coilPx = num(A.coil, 13, 0, 60);
      const coilRad = (num(A.coilAngle, 468, 0, 1440) * Math.PI) / 180;
      const spreadPx = Math.max(14, Math.min(pill.w * 0.3, D * 0.4 + 14)) * (seeking ? 0.65 : 1);
      let alive = 0;
      for (const s of list) {
        const target = near.s + s.spread * spreadPx;
        s.s += loopDiff(s.s, target) * Math.min(1, dt * (mode === "snap" ? 1.5 : 6));
        const root = at(s.s);
        const rx = root.x - root.nx * 3, ry = root.y - root.ny * 3;
        let pinTip = false;
        const gp = gripAt(s.grip);
        if (seeking) {
          const vx = gp.x - rx, vy = gp.y - ry;
          const vl = Math.hypot(vx, vy) || 1;
          const ease = seekF * seekF * (3 - 2 * seekF);
          const dart = Math.pow(Math.max(0, Math.sin(time * 1.9 + s.phase * 3.1)), 10) * dartK;
          const len = Math.max(3, vl * s.reachK * 0.85 * ease * (1 + dart));
          const sway = Math.sin(time * 2.7 + s.phase) * (3 + 9 * ease) + Math.sin(time * 5.3 + s.phase * 2) * 2 * ease;
          const tx = rx + (vx / vl) * len - (vy / vl) * sway;
          const ty = ry + (vy / vl) * len + (vx / vl) * sway;
          const k = 1 - Math.exp(-dt * 6);
          s.ex += (tx - s.ex) * k; s.ey += (ty - s.ey) * k;
          pinTip = true;
          s.seg = (Math.hypot(s.ex - rx, s.ey - ry) * (s.slack + 0.06)) / (NP - 1);
        } else if (holding) {
          let gx = gp.x, gy = gp.y;
          if (mode === "grow") {
            const coil = Math.pow(1 - grow, 1.6) * (s.hair ? coilPx * 0.54 : coilPx);
            const a = s.phase + grow * coilRad;
            gx += Math.cos(a) * coil; gy += Math.sin(a) * coil * 0.8;
          }
          const k = 1 - Math.exp(-dt * (mode === "grow" ? 20 + s.follow : s.follow * 1.4));
          s.ex += (gx - s.ex) * k; s.ey += (gy - s.ey) * k;
          pinTip = true;
          s.seg = (Math.hypot(s.ex - rx, s.ey - ry) * s.slack) / (NP - 1);
        } else {
          s.seg *= Math.exp(-dt * 5.5);
          if (s.seg * (NP - 1) > 1.5) alive++;
        }
        const damp = mode === "snap" ? num(A.snapDamping, 86, 0, 99) / 100 : num(A.damping, 92, 0, 99) / 100;
        for (let i = 1; i < NP; i++) {
          const vx = (s.x[i] - s.px[i]) * damp, vy = (s.y[i] - s.py[i]) * damp;
          s.px[i] = s.x[i]; s.py[i] = s.y[i];
          const mid = Math.sin((i / (NP - 1)) * Math.PI);
          const wx = Math.sin(time * 1.6 + s.phase + i * 0.55) * swayAmp * mid;
          const wy = Math.cos(time * 1.3 + s.phase * 1.3 + i * 0.45) * swayAmp * mid;
          s.x[i] += vx + wx * dt * dt;
          s.y[i] += vy + (gravity + wy) * dt * dt;
        }
        s.x[0] = s.px[0] = rx; s.y[0] = s.py[0] = ry;
        if (pinTip) { s.x[NP - 1] = s.ex; s.y[NP - 1] = s.ey; }
        const len = Math.max(0.01, s.seg);
        for (let it = 0; it < 14; it++) {
          for (let i = 0; i < NP - 1; i++) {
            const dx = s.x[i + 1] - s.x[i], dy = s.y[i + 1] - s.y[i];
            const d = Math.hypot(dx, dy) || 0.0001;
            const diff = (d - len) / d;
            const a = i === 0 ? 0 : 0.5, b = pinTip && i + 1 === NP - 1 ? 0 : i === 0 ? 1 : 0.5;
            const m = a + b || 1;
            s.x[i] += dx * diff * (a / m); s.y[i] += dy * diff * (a / m);
            s.x[i + 1] -= dx * diff * (b / m); s.y[i + 1] -= dy * diff * (b / m);
          }
        }
        for (let pass = 0; pass < 2; pass++) {
          for (let i = 1; i < NP - 1; i++) {
            s.x[i] += ((s.x[i - 1] + s.x[i + 1]) / 2 - s.x[i]) * 0.22;
            s.y[i] += ((s.y[i - 1] + s.y[i + 1]) / 2 - s.y[i]) * 0.22;
          }
        }
        if (!Number.isFinite(s.x[NP - 1])) { s.x.fill(rx); s.y.fill(ry); s.px.fill(rx); s.py.fill(ry); }
      }
      if (mode === "snap" && alive === 0) { mode = "idle"; list = []; webs = []; }

      const moundK = num(A.mound, 100, 0, 300) / 100;
      const moundTarget = (holding ? 5 + 16 * stretch : seeking ? 3 + 9 * seekF : 0) * moundK;
      moundV += ((moundTarget - mound) * 150 - moundV * 9) * dt;
      mound += moundV * dt;
      if (holding || seeking) {
        moundS += loopDiff(moundS, near.s) * Math.min(1, dt * 6);
        const e = at(moundS);
        const tx = anchor.x - e.x, ty = anchor.y - e.y, tl = Math.hypot(tx, ty) || 1;
        moundDir = { x: e.nx * 0.55 + (tx / tl) * 0.45, y: e.ny * 0.55 + (ty / tl) * 0.45 };
      }

      for (let k = spikes.length - 1; k >= 0; k--) { spikes[k].age += dt; if (spikes[k].age > spikes[k].life) spikes.splice(k, 1); }

      /* upload to shader */
      const thin = 1 - thinK * stretch;
      const pulseK = num(A.pulse, 24, 0, 100) / 100;
      const mains = list.filter((s) => !s.hair).slice(0, MS);
      let minX = pill.x, minY = pill.y, maxX = pill.x + pill.w, maxY = pill.y + pill.h;
      const grow2 = seeking ? 0.55 + 0.45 * seekF : 1;
      mains.forEach((s, si) => {
        let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
        for (let i = 0; i < NP; i++) {
          const f = i / (NP - 1);
          let r = s.width * (3.0 - 1.9 * f) * thin * grow2 * widthK;
          if (holding) r *= 1 + pulseK * Math.sin(f * 9 - time * 6 + s.phase) * Math.sin(f * Math.PI);
          if (mode === "snap") r *= 1.15;
          const o = (si * NP + i) * 4;
          const rr = Math.max(0.55, r);
          pts[o] = s.x[i]; pts[o + 1] = s.y[i]; pts[o + 2] = rr; pts[o + 3] = 1;
          bx0 = Math.min(bx0, s.x[i] - rr); bx1 = Math.max(bx1, s.x[i] + rr);
          by0 = Math.min(by0, s.y[i] - rr); by1 = Math.max(by1, s.y[i] + rr);
        }
        box[si * 4] = bx0; box[si * 4 + 1] = by0; box[si * 4 + 2] = bx1; box[si * 4 + 3] = by1;
        minX = Math.min(minX, bx0); maxX = Math.max(maxX, bx1);
        minY = Math.min(minY, by0); maxY = Math.max(maxY, by1);
      });
      spk.fill(0); spkR.fill(0);
      spikes.forEach((sp, k) => {
        const p = sp.age / sp.life;
        const up = p < 0.15 ? 1 - Math.pow(1 - p / 0.15, 3) : p > 0.45 ? Math.max(0, 1 - (p - 0.45) / 0.55) : 1;
        const len = sp.len * (p > 0.45 ? up * up * (3 - 2 * up) : up);
        const b = at(sp.s);
        const sway = Math.sin(sp.age * 14) * Math.exp(-sp.age * 3) * 0.35;
        const ang = Math.atan2(b.ny, b.nx) + sp.tilt + sway;
        const tx = b.x + Math.cos(ang) * len, ty = b.y + Math.sin(ang) * len;
        spk[k * 4] = b.x - b.nx * 2; spk[k * 4 + 1] = b.y - b.ny * 2; spk[k * 4 + 2] = tx; spk[k * 4 + 3] = ty;
        spkR[k * 4] = 2.6 * Math.min(1, up + 0.2); spkR[k * 4 + 1] = len > 0.6 ? 1 : 0;
        minX = Math.min(minX, tx); maxX = Math.max(maxX, tx); minY = Math.min(minY, ty); maxY = Math.max(maxY, ty);
      });
      const me = at(moundS);
      const mlen = Math.max(0, mound);
      const mr = mlen > 0.3 ? (9 + spreadPx * 0.32) * Math.min(1, mound / 6) : 0;
      const mtx = me.x + moundDir.x * mlen, mty = me.y + moundDir.y * mlen;

      const rim = num(A.rim, 100, 0, 300) / 100, glint = num(A.glint, 100, 0, 300) / 100;
      const shadowK = num(A.shadow, 20, 0, 100) / 100;
      const still = mode === "idle" && spikes.length === 0 && mr === 0;
      if (!still && frameMs < 250) {
        slow += (frameMs - slow) * 0.08;
        if (++slowN > 45 && slow > 38 && dpr * glScale * 0.75 >= 0.8) {
          glScale *= 0.75; slow = 16; slowN = 0; fit();
        }
      }
      const glKey = still ? [w, h, glScale, pill.x, pill.y, pill.w, pill.h, lean.toFixed(3), shadowK, dark].join("|") : "";
      if (!still || glKey !== lastGlKey) {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(U.uRes, glc.width, glc.height);
        gl.uniform1f(U.uDpr, dpr * glScale);
        gl.uniform4f(U.uPill, pill.x, pill.y, pill.w, pill.h);
        gl.uniform4fv(U.uPts, pts);
        gl.uniform4fv(U.uBox, box);
        gl.uniform1f(U.uCount, mains.length);
        gl.uniform4fv(U.uSpk, spk);
        gl.uniform4fv(U.uSpkR, spkR);
        gl.uniform4f(U.uMound, me.x - me.nx * 6, me.y - me.ny * 6, mtx, mty);
        gl.uniform2f(U.uMoundR, mr, mr * 0.45);
        gl.uniform1f(U.uLean, lean);
        gl.uniform3f(U.uBase, goo[0], goo[1], goo[2]);
        gl.uniform3f(U.uShine, shine[0], shine[1], shine[2]);
        gl.uniform1f(U.uRim, rim);
        gl.uniform1f(U.uGlint, glint);
        gl.uniform1f(U.uShadow, shadowK);
        const pad = 34;
        const x0 = Math.max(0, minX - pad), x1 = Math.min(w, maxX + pad), y0 = Math.max(0, minY - pad), y1 = Math.min(h, maxY + pad + 10);
        const X = (v) => (v / w) * 2 - 1, Y = (v) => 1 - (v / h) * 2;
        quadData.set([X(x0), Y(y0), X(x1), Y(y0), X(x0), Y(y1), X(x1), Y(y1)]);
        gl.bufferData(gl.ARRAY_BUFFER, quadData, gl.DYNAMIC_DRAW);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      lastGlKey = glKey;

      /* goo creeping over the glove */
      const skinIn = 1000 / num(A.skinInMs, 2000, 100, 20000);
      const skinOut = 1000 / num(A.skinOutMs, 700, 50, 20000);
      for (let g = 0; g < coat.length; g++) {
        const caught = holding && list.some((s) => s.gi === g && Math.hypot(s.ex - gripAt(s.grip).x, s.ey - gripAt(s.grip).y) < 6);
        coat[g] = caught ? Math.min(1, coat[g] + dt * skinIn) : Math.max(0, coat[g] - dt * skinOut);
      }

      /* overlay: hairs, webs, pointer */
      const ovDraw = list.length > 0 || (drawn && present);
      if (ovDraw || ovDirty) { hx.setTransform(dpr, 0, 0, dpr, 0, 0); hx.clearRect(0, 0, w, h); }
      ovDirty = ovDraw;
      hx.lineCap = "round"; hx.lineJoin = "round";
      if (list.length && (holding || mode === "snap")) {
        hx.strokeStyle = cssRgb(mixRgb(goo, shine, 0.01), 0.9);
        for (const s of list) {
          if (!s.hair) continue;
          hx.lineWidth = 0.7 * thin * widthK;
          hx.beginPath();
          hx.moveTo(s.x[0], s.y[0]);
          for (let i = 1; i < NP - 1; i++) hx.quadraticCurveTo(s.x[i], s.y[i], (s.x[i] + s.x[i + 1]) / 2, (s.y[i] + s.y[i + 1]) / 2);
          hx.lineTo(s.x[NP - 1], s.y[NP - 1]);
          hx.stroke();
        }
        if (mode === "hold") {
          hx.strokeStyle = cssRgb(mixRgb(goo, shine, 0.03), 0.6);
          hx.lineWidth = 0.5;
          for (const [a, b, i, j, kink] of webs) {
            const As = list[a], Bs = list[b];
            if (!As || !Bs) continue;
            hx.beginPath();
            hx.moveTo(As.x[i], As.y[i]);
            hx.lineTo((As.x[i] + Bs.x[j]) / 2 + kink, (As.y[i] + Bs.y[j]) / 2 - Math.abs(kink) * 0.4);
            hx.lineTo(Bs.x[j], Bs.y[j]);
            hx.stroke();
          }
        }
      }

      if (drawn && present) {
        hx.save();
        hx.translate(hand.x - HOT_X * sc, hand.y - HOT_Y * sc);
        hx.scale(sc, sc);
        hx.save();
        hx.translate(2.5, 4.5);
        hx.fillStyle = "rgba(0,0,0,0.15)";
        for (const p of [gloveP, cuffP]) hx.fill(p);
        hx.restore();
        hx.fillStyle = handFill;
        for (const p of [cuffP, gloveP]) hx.fill(p);
        if (coat.some((c) => c > 0.01)) {
          const skinHi = cssRgb(mixRgb(goo, shine, 0.33)), skinMid = cssRgb(mixRgb(goo, shine, 0.06)), skinLo = cssRgb(goo);
          hx.save();
          hx.clip(handClip);
          for (let g = 0; g < coat.length; g++) {
            const c = coat[g];
            if (c < 0.01) continue;
            const e = c * c * (3 - 2 * c);
            const [gx0, gy0] = GRIPS[g];
            const cx0 = gx0 + (CREEP[0] - gx0) * e * 0.35, cy0 = gy0 + (CREEP[1] - gy0) * e * 0.35;
            const R = 2.4 + e * 7.5;
            hx.beginPath();
            for (let k = 0; k <= 28; k++) {
              const a = (k / 28) * Math.PI * 2;
              const rr = R * (1 + 0.17 * Math.sin(4 * a + g * 1.7 + time * 2.2) + 0.08 * Math.sin(7 * a - time * 3.1 + g));
              const x = cx0 + Math.cos(a) * rr, y = cy0 + Math.sin(a) * rr;
              if (k === 0) hx.moveTo(x, y); else hx.lineTo(x, y);
            }
            hx.closePath();
            const grad = hx.createRadialGradient(cx0 - R * 0.35, cy0 - R * 0.4, 0, cx0, cy0, R * 1.15);
            grad.addColorStop(0, skinHi); grad.addColorStop(0.28, skinMid); grad.addColorStop(1, skinLo);
            hx.fillStyle = grad;
            hx.fill();
          }
          hx.restore();
        }
        hx.strokeStyle = handLine;
        hx.lineJoin = "round";
        for (const [p, lw] of stroke) { hx.lineWidth = lw; hx.stroke(p); }
        hx.restore();
      }
      if (holding && list.length) {
        hx.lineCap = "round"; hx.lineJoin = "round";
        hx.strokeStyle = cssRgb(mixRgb(goo, shine, 0.005));
        for (const s of list) {
          const gp = gripAt(s.grip);
          const gap = Math.hypot(s.ex - gp.x, s.ey - gp.y);
          const on = Math.max(0, Math.min(1, 1 - gap / 14));
          if (on <= 0) continue;
          const from = NP - 4;
          hx.globalAlpha = on;
          for (let i = from; i < NP - 1; i++) {
            const f = i / (NP - 1);
            hx.lineWidth = Math.max(0.6, s.width * (3.0 - 1.9 * f) * thin * 2 * widthK) * (s.hair ? 0.45 : 1);
            const x0 = i === from ? s.x[i] : (s.x[i - 1] + s.x[i]) / 2, y0 = i === from ? s.y[i] : (s.y[i - 1] + s.y[i]) / 2;
            const last = i === NP - 2;
            hx.beginPath();
            hx.moveTo(x0, y0);
            hx.quadraticCurveTo(s.x[i], s.y[i], last ? s.x[NP - 1] : (s.x[i] + s.x[i + 1]) / 2, last ? s.y[NP - 1] : (s.y[i] + s.y[i + 1]) / 2);
            hx.stroke();
          }
          hx.globalAlpha = 1;
        }
      }
    };

    const frame = (now) => {
      if (!visible) { raf = 0; return; }
      raf = requestAnimationFrame(frame);
      draw(now);
    };
    // pause the loop while the button is scrolled out of view
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((es) => {
        visible = es[0].isIntersecting;
        if (visible && !raf) { prev = -1; raf = requestAnimationFrame(frame); }
      }).observe(stage);
    }
    const ro = new ResizeObserver(fit);
    ro.observe(sec);
    ro.observe(btn);
    fit();
    raf = requestAnimationFrame(frame);
  }

  function init() { document.querySelectorAll("[data-venom]").forEach(mount); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
