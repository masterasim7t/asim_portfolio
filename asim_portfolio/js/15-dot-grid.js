/* Springy "jelly" dot grid — cursor flicks/drags the dots, click or tap sends a ring wave (limited radius) */
(() => {
  const canvas = document.getElementById("dotGridCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  /* ---------- settings (tweak these) ---------- */
  const CFG = {
    spacing: 30,          // distance between dots (px)
    baseRadius: 1.5,      // resting dot size
    glowRadius: 110,      // how far the cursor reaches while moving
    flick: 0.14,          // how strongly cursor movement drags dots
    spring: 0.06,         // pull back to home (higher = snappier)
    damping: 0.88,        // lower = more jelly wobble
    stretch: 1.5,         // pill length while moving
    waveRadius: 300,      // MAX radius the tap wave reaches (px)  <-- change this
    waveSpeed: 0.6,       // how fast the ring expands (px per ms)
    waveWidth: 80,        // ring thickness (px)
    wavePower: 1.4,       // wave strength
    dark:  { rest: [205, 205, 225], active: [255, 255, 255], restAlpha: 0.3 },
    light: { rest: [168, 85, 247],  active: [192, 132, 252], restAlpha: 0.32 }
  };

  const COARSE = window.matchMedia("(pointer: coarse)").matches;
  if (COARSE) CFG.spacing = 36;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let width = 0, height = 0, dpr = 1;
  let ox, oy, px, py, vx, vy, count = 0;
  let rafId = 0, running = false, lastTime = 0, lastActivity = 0;
  const waves = [];
  const pointer = { x: -9999, y: -9999, dx: 0, dy: 0, seen: false };

  function build() {
    dpr = Math.min(window.devicePixelRatio || 1, COARSE ? 1.25 : 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const s = CFG.spacing;
    const cols = Math.ceil(width / s) + 2;
    const rows = Math.ceil(height / s) + 2;
    const offX = (width - (cols - 1) * s) / 2;
    const offY = (height - (rows - 1) * s) / 2;
    count = cols * rows;
    ox = new Float32Array(count); oy = new Float32Array(count);
    px = new Float32Array(count); py = new Float32Array(count);
    vx = new Float32Array(count); vy = new Float32Array(count);
    let i = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++, i++) {
        ox[i] = px[i] = offX + c * s;
        oy[i] = py[i] = offY + r * s;
      }
    }
    wake();
  }

  function isDark() { return document.body.classList.contains("dark"); }

  function step(dt) {
    const R = CFG.glowRadius, R2 = R * R;

    // pointer movement this frame (px/frame); naturally zero when the mouse stops
    let pvx = pointer.dx, pvy = pointer.dy;
    pointer.dx = 0; pointer.dy = 0;
    const sp = Math.hypot(pvx, pvy);
    if (sp > 70) { pvx *= 70 / sp; pvy *= 70 / sp; }
    const flicking = pointer.seen && sp > 0.05;

    const now = performance.now();
    const waveLife = CFG.waveRadius / CFG.waveSpeed;   // wave dies exactly at max radius
    for (let w = waves.length - 1; w >= 0; w--) {
      if (now - waves[w].t0 > waveLife) waves.splice(w, 1);
    }

    const k = CFG.spring, damp = Math.pow(CFG.damping, dt);
    let energy = 0;

    for (let i = 0; i < count; i++) {
      let ax = -(px[i] - ox[i]) * k;
      let ay = -(py[i] - oy[i]) * k;

      if (flicking) {
        const dx = ox[i] - pointer.x, dy = oy[i] - pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < R2) {
          const f = 1 - Math.sqrt(d2) / R;
          const w = f * f;
          ax += pvx * w * CFG.flick;
          ay += pvy * w * CFG.flick;
        }
      }

      for (let w = 0; w < waves.length; w++) {
        const wv = waves[w];
        const age = now - wv.t0;
        const radius = age * CFG.waveSpeed;
        const dx = ox[i] - wv.x, dy = oy[i] - wv.y;
        const d = Math.sqrt(dx * dx + dy * dy) || 0.001;
        const off = Math.abs(d - radius);
        if (off < CFG.waveWidth) {
          const t = 1 - off / CFG.waveWidth;
          const fade = 1 - age / waveLife;
          const push = t * t * fade * CFG.wavePower;
          ax += (dx / d) * push;
          ay += (dy / d) * push;
        }
      }

      vx[i] = (vx[i] + ax * dt) * damp;
      vy[i] = (vy[i] + ay * dt) * damp;
      px[i] += vx[i] * dt;
      py[i] += vy[i] * dt;

      energy += Math.abs(vx[i]) + Math.abs(vy[i]) + Math.abs(px[i] - ox[i]) + Math.abs(py[i] - oy[i]);
    }
    return energy;
  }

  function draw() {
  ctx.clearRect(0, 0, width, height);

  // Exclude the Contact section from the old DotGrid drawing
  const contact = document.getElementById("contact");
  ctx.save();

  if (contact) {
    const rect = contact.getBoundingClientRect();

    ctx.beginPath();
    ctx.rect(0, 0, width, height);
    ctx.rect(rect.left, rect.top, rect.width, rect.height);
    ctx.clip("evenodd");
  }

  const pal = isDark() ? CFG.dark : CFG.light;
    const [rr, rg, rb] = pal.rest, [ar, ag, ab] = pal.active;
    const base = CFG.baseRadius;

    // 1) all calm dots in one batched path
    ctx.fillStyle = `rgba(${rr},${rg},${rb},${pal.restAlpha})`;
    ctx.beginPath();
    const active = [];
    for (let i = 0; i < count; i++) {
      const disp = Math.hypot(px[i] - ox[i], py[i] - oy[i]);
      const speed = Math.hypot(vx[i], vy[i]);
      const e = Math.min(1, disp * 0.045 + speed * 0.13);
      if (e < 0.02) {
        ctx.moveTo(px[i] + base, py[i]);
        ctx.arc(px[i], py[i], base, 0, 6.2832);
      } else {
        active.push(i, e, speed);
      }
    }
    ctx.fill();

    // 2) moving dots: glowing pills stretched along their motion
    ctx.lineCap = "round";
    for (let n = 0; n < active.length; n += 3) {
      const i = active[n], e = active[n + 1], speed = active[n + 2];
      const ang = speed > 0.02
        ? Math.atan2(vy[i], vx[i])
        : Math.atan2(py[i] - oy[i], px[i] - ox[i]);
      const len = Math.min(speed * CFG.stretch, 9);
      const r = base + e * 1.2;
      const hx = Math.cos(ang) * len * 0.5, hy = Math.sin(ang) * len * 0.5;
      const a = pal.restAlpha + e * (0.6 - pal.restAlpha);

      // soft glow
      ctx.strokeStyle = `rgba(${ar},${ag},${ab},${(a * 0.22).toFixed(3)})`;
      ctx.lineWidth = r * 2 + 5 * e;
      ctx.beginPath();
      ctx.moveTo(px[i] - hx, py[i] - hy);
      ctx.lineTo(px[i] + hx, py[i] + hy);
      ctx.stroke();

      // solid pill
      const mix = Math.min(1, e * 1.4);
      const cr = Math.round(rr + (ar - rr) * mix);
      const cg = Math.round(rg + (ag - rg) * mix);
      const cb = Math.round(rb + (ab - rb) * mix);
      ctx.strokeStyle = `rgba(${cr},${cg},${cb},${a.toFixed(3)})`;
      ctx.lineWidth = r * 2;
      ctx.beginPath();
      ctx.moveTo(px[i] - hx, py[i] - hy);
      ctx.lineTo(px[i] + hx, py[i] + hy);
      ctx.stroke();
    }
  }

  function frame(time) {
    const dt = Math.min((time - lastTime) / 16.667 || 1, 2.5);
    lastTime = time;
    const energy = step(dt);
    draw();

    const idle = time - lastActivity > 400 && waves.length === 0 && energy < count * 0.02;
    if (idle) { running = false; return; }
    rafId = requestAnimationFrame(frame);
  }

  function wake() {
    lastActivity = performance.now();
    if (reducedMotion) { draw(); return; }
    if (running) return;
    running = true;
    lastTime = performance.now();
    rafId = requestAnimationFrame(frame);
  }

  /* ---------- input: hover + touch drag + click/tap ---------- */
  let touchStart = null;
  window.addEventListener("pointermove", e => {
    if (e.pointerType === "touch") return;   // finger scrolling must never wake the grid
    if (pointer.seen) {
      pointer.dx += e.clientX - pointer.x;
      pointer.dy += e.clientY - pointer.y;
    }
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.seen = true;
    wake();
  }, { passive: true });

  window.addEventListener("pointerdown", e => {
    if (e.pointerType === "touch") {
      touchStart = { x: e.clientX, y: e.clientY, t: performance.now() };
      return;
    }
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.seen = true;
    if (!reducedMotion) waves.push({ x: e.clientX, y: e.clientY, t0: performance.now() });
    if (waves.length > 3) waves.shift();
    wake();
  }, { passive: true });

  // On touch screens a wave is only made by a real tap, not by the start of a scroll
  window.addEventListener("pointerup", e => {
    if (e.pointerType !== "touch" || !touchStart) return;
    const tap = Math.hypot(e.clientX - touchStart.x, e.clientY - touchStart.y) < 10 && performance.now() - touchStart.t < 350;
    touchStart = null;
    if (!tap || reducedMotion) return;
    waves.push({ x: e.clientX, y: e.clientY, t0: performance.now() });
    if (waves.length > 3) waves.shift();
    wake();
  }, { passive: true });
  window.addEventListener("pointercancel", () => { touchStart = null; }, { passive: true });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { running = false; cancelAnimationFrame(rafId); }
    else wake();
  });

  // recolor when the theme toggles
  new MutationObserver(wake).observe(document.body, { attributes: true, attributeFilter: ["class"] });

  let resizeTimer;
  window.addEventListener("resize", () => {
    if (window.innerWidth === width && Math.abs(window.innerHeight - height) < 160) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(build, 120);
  });

  build();
})();
  ctx.restore();
