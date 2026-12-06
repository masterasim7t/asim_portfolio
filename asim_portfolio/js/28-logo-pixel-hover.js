// Star-border hover effect on the experience logos only
// (vanilla port of React Bits StarBorder, "lap" hover).
(() => {
  const DURATION = 1.0;    // seconds for one lap around the logo
  const THICKNESS = 2;     // star / trail line width in px
  const TRAIL = 0.3;       // trail length as a share of the border
  const GLOW = 0.6;        // bloom strength, 0 to 1
  const STARS = 1;         // stars spaced evenly around the border (1-6)
  const BLEED = 32;        // extra canvas room around the logo for the glow

  // white star in dark theme, black star in light theme
  const isDark = () => document.body.classList.contains('dark');
  const starColor = () => (isDark() ? '255,255,255' : '0,0,0');

  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const wrap = (v, t) => ((v % t) + t) % t;
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);

  // rounded-rectangle outline, measured so the star keeps the same pace on every side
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
        else {
          const a = g.angle + s / shape.r;
          pt.x = g.x + Math.cos(a) * shape.r;
          pt.y = g.y + Math.sin(a) * shape.r;
        }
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
    let running = false, dpr = 1, w = 0, h = 0, radius = 0;
    const pt = { x: 0, y: 0 };

    function place() {
      const i = img.getBoundingClientRect();
      const c = item.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = i.width; h = i.height;
      radius = parseFloat(getComputedStyle(img).borderTopLeftRadius) || 0;
      Object.assign(canvas.style, {
        left: (i.left - c.left - item.clientLeft - BLEED) + 'px',
        top: (i.top - c.top - item.clientTop - BLEED) + 'px',
        width: (w + BLEED * 2) + 'px',
        height: (h + BLEED * 2) + 'px',
        display: 'block'
      });
      canvas.width = Math.max(1, Math.round((w + BLEED * 2) * dpr));
      canvas.height = Math.max(1, Math.round((h + BLEED * 2) * dpr));
    }

    function stroke(x1, y1, x2, y2, width, style) {
      ctx.lineWidth = width;
      ctx.strokeStyle = style;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }

    function drawTrail(shape, head, length, alpha, rgb) {
      if (length < 0.5 || alpha <= 0) return;
      const steps = clamp(Math.ceil(length / 2), 2, 90);
      pointAt(shape, head, pt);
      let px = pt.x, py = pt.y;
      for (let k = 1; k <= steps; k++) {
        pointAt(shape, head - length * (k / steps), pt);
        const u = 1 - (k - 0.5) / steps;
        const fade = u * u * alpha;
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
      g.addColorStop(0, `rgba(${rgb},${a})`);
      g.addColorStop(0.25, `rgba(${rgb},${a * 0.4})`);
      g.addColorStop(0.6, `rgba(${rgb},${a * 0.1})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    }

    function draw(u) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (u <= 0 || u >= 1) return;
      const off = (BLEED + THICKNESS / 2) * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, off, off);
      ctx.globalCompositeOperation = isDark() ? 'lighter' : 'source-over';

      const rgb = starColor();
      const shape = outline(Math.max(1, w - THICKNESS), Math.max(1, h - THICKNESS), radius - THICKNESS / 2);
      const e = ease(u);
      const spacing = shape.total / STARS;
      const length = Math.min(shape.total * TRAIL * Math.sin(Math.PI * e), spacing *
