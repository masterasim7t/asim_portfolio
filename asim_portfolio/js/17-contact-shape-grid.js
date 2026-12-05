/*
 * ShapeGrid (React Bits) — vanilla JS port, used ONLY on the Contact section.
 * Same engine as the React component: drifting grid, spring-follow spotlight,
 * trailing glow, click/tap cascade ring, intro draw-in and edge fade.
 * Mount point: <div id="contactShapeGrid"></div> inside #contact.
 */
(() => {
  const container = document.getElementById('contactShapeGrid');
  if (!container) return;

  /* ---------------- settings (tweak these) ---------------- */
  const THEMES = {
    dark:  { lineColor: '#2a2734', hoverColor: '#ffffff', hoverFillColor: '#ffffff' },
    light: { lineColor: '#e3ddf0', hoverColor: '#a855f7', hoverFillColor: '#a855f7' }
  };
  const CFG = {
    shape: 'square',      // square | tile | hexagon | triangle | diamond | circle | cross | dot
    cellSize: 40,
    lineWidth: 1,
    direction: 'diagonal', // diagonal | up | down | left | right | none
    speed: 0.5,
    fillOpacity: 0.15,
    radius: 1.5,          // size of the light around the cursor, in cells
    trail: 0.6,           // seconds a lit cell takes to fade
    glow: 0.35,
    twinkle: 0,
    fade: 1,              // edge fade 0..1
    clickCascade: true,
    intro: true,
    rainbow: false
  };
  const MOBILE_CELL = 32; // slightly smaller cells on phones

  /* ---------------- engine ---------------- */
  const SHAPES = ['square', 'tile', 'hexagon', 'triangle', 'diamond', 'circle', 'cross', 'dot'];
  const DIRECTIONS = {
    right: [1, 0], left: [-1, 0], up: [0, -1], down: [0, 1],
    diagonal: [Math.SQRT1_2, -Math.SQRT1_2], none: [0, 0]
  };
  const SQRT3 = Math.sqrt(3);
  const OFFSET = 32768;
  const MAX_PIXELS = 8e6;

  const clamp = (v, a, b) => Math.min(Math.max(v, a), b);
  const smoothstep = (e0, e1, v) => {
    const t = clamp((v - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const smootherstep = t => t * t * t * (t * (t * 6 - 15) + 10);
  const hash = (i, j) => {
    const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const keyOf = (i, j) => (i + OFFSET) * 65536 + (j + OFFSET);
  const tint = (hue, l) => `hsl(${(((hue % 360) + 360) % 360).toFixed(1)}, 90%, ${(l * 100).toFixed(1)}%)`;

  const fadeMask = amount => {
    if (amount <= 0) return 'none';
    const edge = amount * 26;
    const stops = [];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8;
      stops.push(`rgba(0, 0, 0, ${smootherstep(t).toFixed(3)}) ${(t * edge).toFixed(2)}%`);
    }
    const inner = stops.join(', ');
    const outer = [...stops].reverse()
      .map(s => s.replace(/ ([\d.]+)%$/, (_, v) => ` ${(100 - parseFloat(v)).toFixed(2)}%`))
      .join(', ');
    const axis = d => `linear-gradient(${d}, ${inner}, ${outer})`;
    return `${axis('to right')}, ${axis('to bottom')}`;
  };

  const layoutFor = (shape, size) => {
    if (shape === 'hexagon') { const r = size / SQRT3; return { stepX: r * 1.5, stepY: size, radius: r }; }
    if (shape === 'triangle') { const side = (size * 2) / SQRT3; return { stepX: side / 2, stepY: size, side }; }
    return { stepX: size, stepY: size };
  };

  const centerOf = (shape, layout, i, j) => {
    const { stepX, stepY } = layout;
    if (shape === 'hexagon') return [i * stepX, j * stepY + (Math.abs(i) % 2 === 1 ? stepY / 2 : 0)];
    if (shape === 'triangle') {
      const up = (((i + j) % 2) + 2) % 2 === 0;
      return [i * stepX, j * stepY + (up ? stepY * (2 / 3) : stepY / 3)];
    }
    if (shape === 'cross' || shape === 'dot') return [i * stepX, j * stepY];
    return [(i + 0.5) * stepX, (j + 0.5) * stepY];
  };

  const traceCell = (ctx, shape, layout, size, i, j, x, y, inset) => {
    if (shape === 'hexagon') {
      const r = layout.radius - inset;
      for (let k = 0; k < 6; k++) {
        const a = (Math.PI / 3) * k;
        const px = x + r * Math.cos(a), py = y + r * Math.sin(a);
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (shape === 'triangle') {
      const up = (((i + j) % 2) + 2) % 2 === 0;
      const half = layout.side / 2 - inset * 1.7;
      const h = size - inset * 2.6;
      const top = up ? y - h * (2 / 3) : y + h * (2 / 3);
      const base = up ? y + h / 3 : y - h / 3;
      ctx.moveTo(x, top); ctx.lineTo(x + half, base); ctx.lineTo(x - half, base); ctx.closePath();
    } else if (shape === 'diamond') {
      const r = size / 2 - inset;
      ctx.moveTo(x, y - r); ctx.lineTo(x + r, y); ctx.lineTo(x, y + r); ctx.lineTo(x - r, y); ctx.closePath();
    } else if (shape === 'circle') {
      ctx.moveTo(x + size / 2 - inset, y);
      ctx.arc(x, y, Math.max(0.5, size / 2 - inset), 0, Math.PI * 2);
    } else if (shape === 'tile') {
      const half = size / 2 - Math.max(inset, size * 0.06);
      const r = Math.min(half, size * 0.22);
      if (ctx.roundRect) ctx.roundRect(x - half, y - half, half * 2, half * 2, r);
      else ctx.rect(x - half, y - half, half * 2, half * 2);
    } else if (shape === 'cross') {
      const arm = size * 0.16 + inset;
      ctx.moveTo(x - arm, y); ctx.lineTo(x + arm, y);
      ctx.moveTo(x, y - arm); ctx.lineTo(x, y + arm);
    } else if (shape === 'dot') {
      const r = size * 0.05 + inset;
      ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, Math.PI * 2);
    } else {
      const half = size / 2 - inset;
      ctx.rect(x - half, y - half, half * 2, half * 2);
    }
  };

  /* ---------------- setup ---------------- */
  const canvas = document.createElement('canvas');
  canvas.className = 'shape-grid-canvas';
  container.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const shape = SHAPES.includes(CFG.shape) ? CFG.shape : 'square';
  const dirVec = DIRECTIONS[CFG.direction] || DIRECTIONS.diagonal;
  const markers = shape === 'cross' || shape === 'dot';
  const isDark = () => document.body.classList.contains('dark');

  const mask = fadeMask(clamp(CFG.fade, 0, 1));
  if (mask !== 'none') {
    container.style.maskImage = mask;
    container.style.webkitMaskImage = mask;
    container.style.maskComposite = 'intersect';
    container.style.webkitMaskComposite = 'source-in';
  }

  const state = {
    alive: true, raf: 0, last: 0, time: 0, visible: true,
    width: 1, height: 1, ratio: 1,
    offsetX: 0, offsetY: 0,
    started: false, startedAt: 0,
    inside: false, pointerX: 0, pointerY: 0,
    spotX: 0, spotY: 0, spotVX: 0, spotVY: 0, spotPower: 0,
    lit: new Map(), hues: new Map(), cascades: [], cascadeHue: 0
  };

  const cellSize = () => Math.max(8, coarse || state.width < 700 ? MOBILE_CELL : CFG.cellSize);

  const resize = () => {
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    let ratio = Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2);
    const pixels = width * height * ratio * ratio;
    if (pixels > MAX_PIXELS) ratio *= Math.sqrt(MAX_PIXELS / pixels);
    state.width = width; state.height = height; state.ratio = ratio;
    const pw = Math.max(1, Math.round(width * ratio));
    const ph = Math.max(1, Math.round(height * ratio));
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
  };

  const nearestCell = (layout, wx, wy) => {
    const { stepX, stepY } = layout;
    const ci = Math.round(wx / stepX), cj = Math.round(wy / stepY);
    let best = Infinity, cell = [ci, cj];
    for (let i = ci - 2; i <= ci + 2; i++) {
      for (let j = cj - 2; j <= cj + 2; j++) {
        const [x, y] = centerOf(shape, layout, i, j);
        const d = (x - wx) ** 2 + (y - wy) ** 2;
        if (d < best) { best = d; cell = [i, j]; }
      }
    }
    return cell;
  };

  const illuminate = (layout, size, dt) => {
    const decay = Math.exp(-dt / Math.max(0.05, CFG.trail));
    for (const [key, value] of state.lit) {
      const next = value * decay;
      if (next < 0.004) { state.lit.delete(key); state.hues.delete(key); }
      else state.lit.set(key, next);
    }
    if (state.spotPower < 0.01) return;
    const wx = state.spotX + state.offsetX;
    const wy = state.spotY + state.offsetY;
    const reach = Math.max(CFG.radius, 0.5) * size;
    const [hi, hj] = nearestCell(layout, wx, wy);
    const spanI = Math.ceil(reach / layout.stepX) + 2;
    const spanJ = Math.ceil(reach / layout.stepY) + 2;
    const hue = state.time * 120;
    for (let i = hi - spanI; i <= hi + spanI; i++) {
      for (let j = hj - spanJ; j <= hj + spanJ; j++) {
        const [x, y] = centerOf(shape, layout, i, j);
        const distance = Math.hypot(x - wx, y - wy);
        let value = CFG.radius > 0 ? smoothstep(reach, reach * 0.15, distance) : 0;
        if (i === hi && j === hj) value = Math.max(value, 1);
        value *= state.spotPower;
        if (value <= 0.004) continue;
        const key = keyOf(i, j);
        if (value > (state.lit.get(key) ?? 0)) {
          state.lit.set(key, value);
          state.hues.set(key, hue + ((x + y) / size) * 12);
        }
      }
    }
  };

  const cascadeAt = (size, x, y) => {
    let value = 0;
    for (const c of state.cascades) {
      const ring = Math.round(Math.hypot(x - c.x, y - c.y) / size);
      const local = state.time - c.time - ring * 0.055;
      if (local < 0) continue;
      const pulse = Math.exp(-((local / 0.085) ** 2)) * c.power * Math.max(0, 1 - ring / c.reach);
      if (pulse > value) { value = pulse; state.cascadeHue = c.hue + ring * 16; }
    }
    return value;
  };

  const draw = () => {
    const pal = isDark() ? THEMES.dark : THEMES.light;
    const size = cellSize();
    const layout = layoutFor(shape, size);
    const { ratio, width, height } = state;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    const { stepX, stepY } = layout;
    const i0 = Math.floor((state.offsetX - size) / stepX) - 1;
    const i1 = Math.ceil((state.offsetX + width + size) / stepX) + 1;
    const j0 = Math.floor((state.offsetY - size) / stepY) - 1;
    const j1 = Math.ceil((state.offsetY + height + size) / stepY) + 1;

    const elapsed = state.time - state.startedAt;
    const reach = Math.hypot(width, height) / 2;
    const introRadius = CFG.intro && !reduce ? elapsed * reach * 1.8 : Infinity;
    const originX = width / 2, originY = height / 2;
    const centerX = originX + state.offsetX, centerY = originY + state.offsetY;

    ctx.lineWidth = CFG.lineWidth;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = pal.lineColor;
    ctx.fillStyle = pal.lineColor;
    ctx.beginPath();
    if (shape === 'square') {
      for (let i = i0; i <= i1; i++) {
        const x = i * stepX - state.offsetX;
        ctx.moveTo(x, -size); ctx.lineTo(x, height + size);
      }
      for (let j = j0; j <= j1; j++) {
        const y = j * stepY - state.offsetY;
        ctx.moveTo(-size, y); ctx.lineTo(width + size, y);
      }
    } else {
      for (let i = i0; i <= i1; i++) {
        for (let j = j0; j <= j1; j++) {
          const [cx, cy] = centerOf(shape, layout, i, j);
          traceCell(ctx, shape, layout, size, i, j, cx - state.offsetX, cy - state.offsetY, 0);
        }
      }
    }
    if (shape === 'dot') ctx.fill(); else ctx.stroke();

    if (introRadius !== Infinity) {
      const g = ctx.createRadialGradient(originX, originY, 0, originX, originY, Math.max(1, introRadius));
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.82, 'rgba(0,0,0,1)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalCompositeOperation = 'destination-in';
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'source-over';
    }

    const glowing = CFG.glow > 0;
    const tone = isDark() ? 0.6 : 0.55;
    for (let i = i0; i <= i1; i++) {
      for (let j = j0; j <= j1; j++) {
        const [cx, cy] = centerOf(shape, layout, i, j);
        const key = keyOf(i, j);
        let value = state.lit.get(key) ?? 0;
        let hue = state.hues.get(key) ?? 0;
        if (state.cascades.length) {
          const pulse = cascadeAt(size, cx, cy);
          if (pulse > value) { value = pulse; hue = state.cascadeHue; }
        }
        if (CFG.twinkle > 0 && !reduce) {
          const seed = hash(i, j);
          const wave = Math.sin(state.time * (0.35 + seed * 0.5) + seed * 40);
          const sparkle = CFG.twinkle * 0.7 * Math.max(0, wave) ** 18;
          if (sparkle > value) { value = sparkle; hue = seed * 360; }
        }
        if (introRadius !== Infinity) {
          const front = introRadius - Math.hypot(cx - centerX, cy - centerY);
          if (front < 0) continue;
          const wave = Math.exp(-((front / (size * 1.4)) ** 2)) * 0.85;
          if (wave > value) {
            value = wave;
            hue = (Math.atan2(cy - centerY, cx - centerX) * 180) / Math.PI + state.time * 120;
          }
        }
        if (value <= 0.01) continue;
        const color = CFG.rainbow ? tint(hue, tone) : pal.hoverColor;
        const x = cx - state.offsetX, y = cy - state.offsetY;
        ctx.beginPath();
        traceCell(ctx, shape, layout, size, i, j, x, y, markers ? value * size * 0.08 : CFG.lineWidth * 0.5);
        if (markers) {
          ctx.globalAlpha = Math.min(1, value);
          if (glowing) { ctx.shadowColor = color; ctx.shadowBlur = CFG.glow * 14 * value; }
          if (shape === 'dot') { ctx.fillStyle = color; ctx.fill(); }
          else { ctx.strokeStyle = color; ctx.lineWidth = CFG.lineWidth * (1 + value * 0.6); ctx.stroke(); }
          ctx.shadowBlur = 0;
          continue;
        }
        if (CFG.fillOpacity > 0) {
          ctx.globalAlpha = Math.min(1, value) * CFG.fillOpacity;
          ctx.fillStyle = CFG.rainbow ? color : pal.hoverFillColor;
          ctx.fill();
        }
        ctx.globalAlpha = Math.min(1, value) * 0.85;
        if (glowing) { ctx.shadowColor = color; ctx.shadowBlur = CFG.glow * 16 * value; }
        ctx.strokeStyle = color;
        ctx.lineWidth = CFG.lineWidth;
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }
    ctx.globalAlpha = 1;
  };

  const frame = now => {
    state.raf = 0;
    if (!state.alive) return;
    const dt = state.last ? Math.min(0.05, (now - state.last) / 1000) : 1 / 60;
    state.last = now;
    if (!state.started) { state.started = true; state.startedAt = state.time; }
    state.time += dt;
    if (!reduce) {
      state.offsetX -= dirVec[0] * CFG.speed * 60 * dt;
      state.offsetY -= dirVec[1] * CFG.speed * 60 * dt;
    }
    const want = state.inside ? 1 : 0;
    state.spotPower += (want - state.spotPower) * (1 - Math.exp(-(want ? 10 : 5) * dt));
    const stiffness = 220;
    const damping = 2 * Math.sqrt(stiffness) * 0.85;
    state.spotVX += (stiffness * (state.pointerX - state.spotX) - damping * state.spotVX) * dt;
    state.spotVY += (stiffness * (state.pointerY - state.spotY) - damping * state.spotVY) * dt;
    state.spotX += state.spotVX * dt;
    state.spotY += state.spotVY * dt;
    const size = cellSize();
    illuminate(layoutFor(shape, size), size, dt);
    const ringReach = Math.hypot(state.width, state.height) / size;
    state.cascades = state.cascades.filter(c => state.time - c.time < ringReach * 0.055 + 0.4);
    draw();

    const settled = (CFG.speed === 0 || CFG.direction === 'none' || reduce)
      ? state.lit.size === 0 && state.cascades.length === 0 && CFG.twinkle === 0 &&
        state.spotPower < 0.005 && state.time - state.startedAt > 3
      : false;
    if (!settled && state.visible) state.raf = requestAnimationFrame(frame);
    else state.last = 0;
  };

  const wake = () => {
    if (!state.raf && state.alive && state.visible) state.raf = requestAnimationFrame(frame);
  };

  const pointFrom = event => {
    const rect = container.getBoundingClientRect();
    const x = event.clientX - rect.left, y = event.clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) return null;
    return [x, y];
  };

  const onMove = event => {
    const p = pointFrom(event);
    if (p && !state.inside && state.spotPower < 0.02) {
      state.spotX = p[0]; state.spotY = p[1]; state.spotVX = 0; state.spotVY = 0;
    }
    state.inside = p !== null;
    if (p) { state.pointerX = p[0]; state.pointerY = p[1]; wake(); }
  };
  const onLeave = () => { state.inside = false; };
  // Touch: when the finger lifts, let the light fade out instead of sticking.
  const onUp = event => { if (event.pointerType !== 'mouse') state.inside = false; };

  const onDown = event => {
    if (!CFG.clickCascade) return;
    const p = pointFrom(event);
    if (!p) return;
    const size = cellSize();
    if (event.pointerType !== 'mouse') {
      // tap should also light the tapped cell
      state.spotX = state.pointerX = p[0];
      state.spotY = state.pointerY = p[1];
      state.spotVX = state.spotVY = 0;
      state.inside = true;
    }
    state.cascades.push({
      x: p[0] + state.offsetX, y: p[1] + state.offsetY,
      time: state.time, power: 1,
      reach: Math.hypot(state.width, state.height) / size,
      hue: state.time * 120
    });
    if (state.cascades.length > 6) state.cascades.shift();
    wake();
  };

  const resizeObserver = new ResizeObserver(() => { resize(); draw(); wake(); });
  resizeObserver.observe(container);

  const visibility = new IntersectionObserver(entries => {
    state.visible = entries.some(e => e.isIntersecting);
    if (state.visible) wake(); else state.last = 0;
  });
  visibility.observe(container);

  const themeObserver = new MutationObserver(() => { draw(); wake(); });
  themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });

  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  window.addEventListener('pointercancel', onUp, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeave);
  window.addEventListener('blur', onLeave);

  resize();
  wake();

  window.addEventListener('pagehide', () => {
    state.alive = false;
    cancelAnimationFrame(state.raf);
    resizeObserver.disconnect();
    visibility.disconnect();
    themeObserver.disconnect();
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    document.documentElement.removeEventListener('pointerleave', onLeave);
    window.removeEventListener('blur', onLeave);
  }, { once: true });
})();
