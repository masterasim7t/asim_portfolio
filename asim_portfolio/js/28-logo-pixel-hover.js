// Star-border hover effect on the experience logos only
(() => {
  const DURATION = 1.2, THICKNESS = 3, TRAIL = 0.35, GLOW = 0.8, STARS = 1, BLEED = 32, GAP = 5;
  const isDark = () => document.body.classList.contains('dark');
  const starColor = () => (isDark() ? '255,255,255' : '0,0,0');
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const wrap = (v, t) => ((v % t) + t) % t;
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);
  function outline(w, h, radius) {
    const r = Math.max(0, Math.min(radius, w / 2, h / 2));
    const arc = (Math.PI * r) / 2, across = Math.max(0, w - 2 * r), down = Math.max(0, h - 2 * r);
    const segments = [
      { length: across, x: r, y: 0, dx: 1, dy: 0, angle: null },
      { length: arc, x: w - r, y: r, angle: -Math.PI / 2 },
      { length: down, x: w, y: r, dx: 0, dy: 1, angle: null },
      { length: arc, x: w - r, y: h - r, angle: 0 },
      { length: across, x: w - r, y: h, dx: -1, dy: 0, angle: null },
      { length: arc, x: r, y: h - r, angle: Math.PI / 2 },
      { length: down, x: 0, y: h - r, dx: 0, dy: -1, angle: null },
      { length: arc, x: r, y: r, angle: Math.PI }
    ];
    return { r, segments, total: Math.max(1, segments.reduce((s, g) => s + g.length, 0)) };
  }
  function pointAt(shape, distance, pt) {
    let s = wrap(distance, shape.total);
    for (const g of shape.segments) {
      if (g.length > 0 && s <= g.length) {
        if (g.angle === null) { pt.x = g.x + g.dx * s; pt.y = g.y + g.dy * s; }
        else { const a = g.angle + s / shape.r; pt.x = g.x + Math.cos(a) * shape.r; pt.y = g.y + Math.sin(a) * shape.r; }
        return pt;
      }
      s -= g.length;
    }
    return pt;
  }
  document.querySelectorAll('.exp-logo').forEach(img => {
    const item = img.closest('.exp-item');
    if (!item) return;
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, { position: 'absolute', display: 'none', pointerEvents: 'none', zIndex: '5' });
    item.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    let running = false, dpr = 1, w = 0, h = 0, radius = 0, box = null, detected = false;
    const pt = { x: 0, y: 0 };
    // logos with transparent corners (e.g. a round logo): follow the visible circle instead of the image box
    function detect() {
      if (detected) return;
      detected = true;
      try {
        const n = 100, cv = document.createElement('canvas');
        cv.width = cv.height = n;
        const cx = cv.getContext('2d');
        cx.drawImage(img, 0, 0, n, n);
        const d = cx.getImageData(0, 0, n, n).data;
        const A = (x, y) => d[(y * n + x) * 4 + 3];
        if (A(1, 1) < 20 && A(n - 2, 1) < 20 && A(1, n - 2) < 20) {
          let x0 = n, y0 = n, x1 = 0, y1 = 0;
          for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (A(x, y) > 20) {
            if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
          }
          box = { x: x0 / n, y: y0 / n, w: (x1 - x0 + 1) / n, h: (y1 - y0 + 1) / n };
        }
      } catch (e) { /* image not readable: fall back to the image box */ }
    }
    function place() {
      detect();
      const i = img.getBoundingClientRect(), c = item.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const ox = box ? box.x * i.width : 0, oy = box ? box.y * i.height : 0;
      w = box ? box.w * i.width : i.width;
      h = box ? box.h * i.height : i.height;
      radius = box ? Math.min(w, h) / 2 : (parseFloat(getComputedStyle(img).borderTopLeftRadius) || 0);
      Object.assign(canvas.style, {
        left: (i.left + ox - c.left - item.clientLeft - BLEED) + 'px', top: (i.top + oy - c.top - item.clientTop - BLEED) + 'px',
        width: (w + BLEED * 2) + 'px', height: (h + BLEED * 2) + 'px', display: 'block'
      });
      canvas.width = Math.max(1, Math.round((w + BLEED * 2) * dpr));
      canvas.height = Math.max(1, Math.round((h + BLEED * 2) * dpr));
    }
    function stroke(x1, y1, x2, y2, width, style) {
      ctx.lineWidth = width; ctx.strokeStyle = style; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    function drawTrail(shape, head, length, alpha, rgb) {
      if (length < 0.5 || alpha <= 0) return;
      const steps = clamp(Math.ceil(length / 2), 2, 90);
      pointAt(shape, head, pt);
      let px = pt.x, py = pt.y;
      for (let k = 1; k <= steps; k++) {
        pointAt(shape, head - length * (k / steps), pt);
        const u = 1 - (k - 0.5) / steps, fade = u * u * alpha;
        ctx.lineCap = k === 1 ? 'round' : 'butt';
        stroke(px, py, pt.x, pt.y, 2 + 6 * GLOW, `rgba(${rgb},${(fade * (isDark() ? 0.2 : 0.1) * GLOW).toFixed(3)})`);
        stroke(px, py, pt.x, pt.y, THICKNESS, `rgba(${rgb},${fade.toFixed(3)})`);
        px = pt.x; py = pt.y;
      }
    }
    function drawHead(x, y, alpha, rgb) {
      const reach = 12 + 28 * GLOW;
      const g = ctx.createRadialGradient(x, y, 0, x, y, reach);
      const a = (isDark() ? 0.4 : 0.12) * GLOW * alpha;
      g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.25, `rgba(${rgb},${a * 0.4})`);
      g.addColorStop(0.6, `rgba(${rgb},${a * 0.1})`); g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g; ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    }
    function draw(u) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (u <= 0 || u >= 1) return;
      const off = (BLEED + THICKNESS / 2 - GAP) * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, off, off);
      ctx.globalCompositeOperation = isDark() ? 'lighter' : 'source-over';
      const rgb = starColor();
      const shape = outline(Math.max(1, w - THICKNESS + 2 * GAP), Math.max(1, h - THICKNESS + 2 * GAP), radius - THICKNESS / 2 + GAP);
      const e = ease(u), spacing = shape.total / STARS;
      const length = Math.min(shape.total * TRAIL * Math.sin(Math.PI * e), spacing * 0.92);
      const alpha = 1 - clamp((u - 0.85) / 0.15, 0, 1);
      for (let k = 0; k < STARS; k++) {
        const head = e * shape.total + k * spacing;
        drawTrail(shape, head, length, alpha, rgb);
        pointAt(shape, head, pt);
        drawHead(pt.x, pt.y, alpha, rgb);
      }
    }
    function play() {
      if (running || reduce) return;
      running = true; place();
      let t = 0, last = 0;
      const frame = now => {
        const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
        last = now; t += dt;
        if (t >= DURATION) { draw(0); canvas.style.display = 'none'; running = false; return; }
        draw(t / DURATION);
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }
    img.addEventListener('pointerenter', play);
  });
})();
