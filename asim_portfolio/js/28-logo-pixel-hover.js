// Star-border on the experience cards (vanilla port of React Bits StarBorder).
// A glowing star orbits the card border all the time; on hover / tap it speeds up and the border brightens.
(() => {
  const SPEED = 420;        // px per second around the border (idle)
  const HOVER_BOOST = 3.2;  // speed multiplier while hovered
  const THICKNESS = 2;      // star / trail line width in px
  const TRAIL_TIME = 0.6;   // trail length in seconds of travel (stretches when faster)
  const GLOW = 0.7;         // bloom strength, 0 to 1
  const STARS = 1;          // stars spaced evenly around the border (1-6)
  const BLEED = 40;         // canvas room around the card for the glow

  const isDark = () => document.body.classList.contains('dark');
  const rgbNow = () => (isDark() ? '255,255,255' : '0,0,0');
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const wrap = (v, t) => ((v % t) + t) % t;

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

  document.querySelectorAll('.exp-item').forEach(item => {
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, { position: 'absolute', pointerEvents: 'none', zIndex: '1', maxWidth: 'none', maxHeight: 'none' });
    item.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    const pt = { x: 0, y: 0 };
    let w = 0, h = 0, dpr = 1, radius = 28, phase = 0, velocity = SPEED, boost = 0;
    let hovered = false, onScreen = true, raf = 0, last = 0;

    function measure() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = item.offsetWidth; h = item.offsetHeight;
      radius = parseFloat(getComputedStyle(item).borderTopLeftRadius) || 0;
      Object.assign(canvas.style, {
        left: (-BLEED - item.clientLeft) + 'px', top: (-BLEED - item.clientTop) + 'px',
        width: (w + BLEED * 2) + 'px', height: (h + BLEED * 2) + 'px'
      });
      canvas.width = Math.max(1, Math.round((w + BLEED * 2) * dpr));
      canvas.height = Math.max(1, Math.round((h + BLEED * 2) * dpr));
    }

    function stroke(x1, y1, x2, y2, width, style) {
      ctx.lineWidth = width; ctx.strokeStyle = style; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    function drawTrail(shape, head, length, rgb) {
      if (length < 0.5) return;
      const steps = clamp(Math.ceil(length / 3), 2, 120);
      const dark = isDark();
      pointAt(shape, head, pt);
      let px = pt.x, py = pt.y;
      for (let k = 1; k <= steps; k++) {
        pointAt(shape, head - length * (k / steps), pt);
        const u = 1 - (k - 0.5) / steps, fade = u * u;
        ctx.lineCap = k === 1 ? 'round' : 'butt';
        stroke(px, py, pt.x, pt.y, 2 + 6 * GLOW, `rgba(${rgb},${(fade * (dark ? 0.2 : 0.1) * GLOW).toFixed(3)})`);
        stroke(px, py, pt.x, pt.y, THICKNESS, `rgba(${rgb},${fade.toFixed(3)})`);
        px = pt.x; py = pt.y;
      }
    }
    function drawHead(x, y, rgb) {
      const dark = isDark(), reach = 14 + 34 * GLOW;
      const g = ctx.createRadialGradient(x, y, 0, x, y, reach);
      const a = (dark ? 0.45 : 0.14) * GLOW * (1 + 0.5 * boost);
      g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.25, `rgba(${rgb},${a * 0.4})`);
      g.addColorStop(0.6, `rgba(${rgb},${a * 0.1})`); g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g; ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    }

    function draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const off = (BLEED + THICKNESS / 2) * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, off, off);
      ctx.globalCompositeOperation = isDark() ? 'lighter' : 'source-over';
      const rgb = rgbNow();
      const shape = outline(Math.max(1, w - THICKNESS), Math.max(1, h - THICKNESS), radius - THICKNESS / 2);

      // border lights up softly while hovered
      if (boost > 0.01) {
        ctx.lineWidth = THICKNESS + 1;
        ctx.strokeStyle = `rgba(${rgb},${(boost * (isDark() ? 0.32 : 0.22)).toFixed(3)})`;
        ctx.beginPath();
        ctx.roundRect(0, 0, Math.max(1, w - THICKNESS), Math.max(1, h - THICKNESS), Math.max(0, shape.r));
        ctx.stroke();
      }

      const spacing = shape.total / STARS;
      const length = Math.min(Math.abs(velocity) * TRAIL_TIME, spacing * 0.9, shape.total * 0.3);
      for (let k = 0; k < STARS; k++) {
        const head = phase + k * spacing;
        drawTrail(shape, head, length, rgb);
        pointAt(shape, head, pt);
        drawHead(pt.x, pt.y, rgb);
      }
    }

    function frame(now) {
      raf = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const active = item.dataset.pos === 'active' || !item.dataset.pos;
      if (active && onScreen) {
        const targetV = reduce ? 0 : SPEED * (hovered ? HOVER_BOOST : 1);
        velocity += (targetV - velocity) * (1 - Math.exp(-dt / 0.4));
        boost += ((hovered ? 1 : 0) - boost) * (1 - Math.exp(-dt / (hovered ? 0.18 : 0.5)));
        const total = outline(Math.max(1, w - THICKNESS), Math.max(1, h - THICKNESS), radius - THICKNESS / 2).total;
        phase = wrap(phase + velocity * dt, total);
        draw();
      } else {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
      raf = requestAnimationFrame(frame);
    }
    const start = () => { if (!raf) { last = 0; raf = requestAnimationFrame(frame); } };

    new ResizeObserver(measure).observe(item);
    new IntersectionObserver(es => { onScreen = es.some(e => e.isIntersecting); }).observe(item);
    item.addEventListener('pointerenter', () => { hovered = true; });
    item.addEventListener('pointerleave', () => { hovered = false; });
    measure();
    start();
  });
})();
