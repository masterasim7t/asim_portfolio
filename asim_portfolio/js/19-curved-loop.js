/*
 * CurvedLoop (React Bits) — vanilla JS port.
 * Usage: <div class="curved-loop" data-text="A ✦ B ✦ C" data-direction="left"></div>
 * Defaults match the React Bits example, except shape is "line" (straight) and
 * separator is "✦" so repeats are visibly separated.
 * Supported data-attributes (all optional):
 *   data-text · data-shape (arc|wave|circle|line) · data-speed · data-direction (left|right)
 *   data-curve-amount · data-font-size · data-font-weight · data-letter-spacing
 *   data-separator · data-separator-color · data-color · data-edge-fade
 *   data-scroll-boost · data-interactive (true|false) · data-pause-on-hover (true|false)
 */
(() => {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const XML_NS = 'http://www.w3.org/XML/1998/namespace';
  const VIEW_WIDTH = 1440;
  const VIEW_HEIGHT = 70;
  const MAX_FLING = 4000;
  const WAVE_LENGTH = 960;
  const RING_RADIUS = 2.2;
  const TAU = Math.PI * 2;

  const wrapOffset = (value, length) => (length > 0 ? (((value % length) + length) % length) - length : value);
  const wrapAngle = angle => Math.atan2(Math.sin(angle), Math.cos(angle));

  const edgeMask = (amount, span) => {
    const size = Math.min(Math.max(amount, 0), 1) * 50 * span;
    if (size <= 0) return '';
    const start = 50 - span * 50;
    const steps = 10;
    const left = [];
    const right = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const alpha = (t * t * t * (t * (t * 6 - 15) + 10)).toFixed(3);
      left.push(`rgba(0, 0, 0, ${alpha}) ${(start + t * size).toFixed(2)}%`);
      right.unshift(`rgba(0, 0, 0, ${alpha}) ${(100 - start - t * size).toFixed(2)}%`);
    }
    return `linear-gradient(to right, ${[...left, ...right].join(', ')})`;
  };

  const wavePath = (amplitude, baseline) => {
    const from = -100;
    const to = VIEW_WIDTH + 100;
    const k = TAU / WAVE_LENGTH;
    const y = x => baseline + amplitude * Math.cos(k * (x - VIEW_WIDTH / 2));
    const slope = x => -amplitude * k * Math.sin(k * (x - VIEW_WIDTH / 2));
    const count = Math.ceil((to - from) / (WAVE_LENGTH / 8));
    const step = (to - from) / count;
    const f = n => n.toFixed(2);
    let d = `M${f(from)},${f(y(from))}`;
    for (let i = 0; i < count; i++) {
      const x0 = from + i * step;
      const x1 = x0 + step;
      d += ` C${f(x0 + step / 3)},${f(y(x0) + (slope(x0) * step) / 3)} ${f(x1 - step / 3)},${f(y(x1) - (slope(x1) * step) / 3)} ${f(x1)},${f(y(x1))}`;
    }
    return d;
  };

  const getGeometry = (shape, curveAmount, fontSize, spacing) => {
    if (shape === 'circle') {
      const repeats = spacing > 0 ? Math.max(1, Math.round((TAU * fontSize * RING_RADIUS) / spacing)) : 1;
      const radius = spacing > 0 ? (repeats * spacing) / TAU : fontSize * RING_RADIUS;
      const half = radius + fontSize;
      return {
        d: `M${-radius},0 A${radius},${radius} 0 1,1 ${radius},0 A${radius},${radius} 0 1,1 ${-radius},0`,
        viewBox: `${-half} ${-half} ${half * 2} ${half * 2}`,
        radius,
        repeats,
        span: Math.min(1, (fontSize * (RING_RADIUS + 1) * 2) / VIEW_WIDTH)
      };
    }
    const flat = { viewBox: `0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`, radius: 0, repeats: 0, span: 1 };
    const baseline = VIEW_HEIGHT / 2 + fontSize * 0.36;
    if (shape === 'line') return { ...flat, d: `M-100,${baseline} L${VIEW_WIDTH + 100},${baseline}` };
    if (shape === 'wave') return { ...flat, d: wavePath(curveAmount * 0.25, baseline) };
    return { ...flat, d: `M-100,40 Q500,${40 + curveAmount} 1540,40` };
  };

  const el = (name, attrs) => {
    const node = document.createElementNS(SVG_NS, name);
    if (attrs) for (const key in attrs) node.setAttribute(key, attrs[key]);
    return node;
  };
  const preserve = node => node.setAttributeNS(XML_NS, 'xml:space', 'preserve');
  const bool = (value, fallback) => (value === undefined ? fallback : value !== 'false');
  const num = (value, fallback) => (value === undefined || value === '' || isNaN(Number(value)) ? fallback : Number(value));

  function mount(host) {
    const d = host.dataset;
    const o = {
      text: d.text || host.textContent.trim(),
      shape: d.shape || 'line',
      speed: num(d.speed, 2),
      curveAmount: num(d.curveAmount, 400),
      direction: d.direction === 'right' ? 'right' : 'left',
      fontSize: num(d.fontSize, 30),
      fontWeight: d.fontWeight || 700,
      letterSpacing: num(d.letterSpacing, 0),
      separator: d.separator === undefined ? '✦' : d.separator,
      separatorColor: d.separatorColor || '',
      color: d.color || 'currentColor',
      altColor: d.altColor || '',
      edgeFade: num(d.edgeFade, 0),
      scrollBoost: num(d.scrollBoost, 0),
      interactive: bool(d.interactive, true),
      pauseOnHover: bool(d.pauseOnHover, false)
    };

    const body = o.text.replace(/\s+$/, '');
    const mark = String(o.separator ?? '').trim();
    let items = null;
    if (o.altColor) {
      const splitter = mark && body.includes(mark) ? mark : '✦';
      items = body.split(splitter).map(t => t.trim()).filter(Boolean);
      if (items.length % 2 === 1) items = items.concat(items); /* even count keeps colours steady at the wrap point */
    }
    const glue = mark ? ` ${mark} ` : ' ';
    const text = items ? items.join(glue) + glue : mark ? `${body} ${mark} ` : `${body} `;
    const accent = Boolean(mark && o.separatorColor);
    const ring = o.shape === 'circle';
    const pathId = `curve-${Math.random().toString(36).slice(2, 9)}`;

    host.textContent = '';
    const jacket = document.createElement('div');
    jacket.className = 'curved-loop-jacket';
    jacket.style.visibility = 'hidden';
    jacket.style.cursor = o.interactive ? 'grab' : 'auto';
    jacket.style.touchAction = o.interactive ? 'pan-y' : 'auto';

    const svg = el('svg', { class: 'curved-loop-svg', role: 'img', 'aria-label': body });
    svg.style.fontSize = `${o.fontSize}px`;
    svg.style.fontWeight = String(o.fontWeight);
    svg.style.letterSpacing = `${o.letterSpacing}px`;

    const measure = el('text');
    preserve(measure);
    measure.style.cssText = 'visibility:hidden;opacity:0;pointer-events:none';
    measure.textContent = text;
    const defs = el('defs');
    const path = el('path', { id: pathId, fill: 'none', stroke: 'transparent' });
    defs.appendChild(path);
    const label = el('text', { fill: o.color });
    preserve(label);
    const textPath = el('textPath');
    textPath.setAttribute('href', `#${pathId}`);
    preserve(textPath);
    label.appendChild(textPath);
    svg.append(measure, defs, label);
    jacket.appendChild(svg);
    host.appendChild(jacket);

    /* ---- state ---- */
    let spacing = 0;
    let pathLength = 0;
    let built = '';
    let offset = 0;
    let velocity = 0;
    let direction = o.direction;
    let hovering = false;
    let frame = 0;
    let last = 0;
    let visible = true;
    let started = false;
    const scroll = { distance: 0, level: 0 };
    const drag = { active: false, x: 0, time: 0, scale: 1, velocity: 0, ring: false, radius: 0, angle: 0, cx: 0, cy: 0 };
    let geometry = getGeometry(o.shape, o.curveAmount, o.fontSize, 0);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const applyOffset = () => textPath.setAttribute('startOffset', `${offset}px`);

    const layout = () => {
      const measured = measure.getComputedTextLength();
      if (!(measured > 0)) return;
      spacing = measured;
      geometry = getGeometry(o.shape, o.curveAmount, o.fontSize, spacing);
      svg.setAttribute('viewBox', geometry.viewBox);
      if (ring) {
        svg.style.width = `${(geometry.span * 100).toFixed(3)}%`;
        svg.style.aspectRatio = '1';
      }
      path.setAttribute('d', geometry.d);
      pathLength = path.getTotalLength();
      const copies = ring ? geometry.repeats + 1 : Math.ceil((pathLength || 1800) / spacing) + 2;
      const key = `${copies}|${spacing}`;
      if (key !== built) {
        built = key;
        textPath.textContent = '';
        if (items) {
          for (let i = 0; i < copies; i++) {
            items.forEach((item, k) => {
              if (k % 2) {
                const t = el('tspan');
                t.style.fill = o.altColor;
                t.textContent = item;
                textPath.appendChild(t);
              } else {
                textPath.appendChild(document.createTextNode(item));
              }
              textPath.appendChild(document.createTextNode(glue));
            });
          }
        } else if (accent) {
          for (let i = 0; i < copies; i++) {
            textPath.appendChild(document.createTextNode(`${body} `));
            const t = el('tspan', { fill: o.separatorColor });
            t.textContent = mark;
            textPath.appendChild(t);
            textPath.appendChild(document.createTextNode(' '));
          }
        } else {
          textPath.textContent = text.repeat(copies);
        }
      }
      const mask = edgeMask(o.edgeFade, geometry.span);
      jacket.style.maskImage = mask;
      jacket.style.webkitMaskImage = mask;
      offset = wrapOffset(offset, spacing);
      applyOffset();
      jacket.style.visibility = 'visible';
      if (!started) {
        started = true;
        frame = requestAnimationFrame(tick);
      }
    };

    const tick = now => {
      frame = 0;
      if (!visible) return;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      const rate = dt > 0 ? scroll.distance / dt : 0;
      scroll.distance = 0;
      scroll.level += (rate - scroll.level) * (1 - Math.exp(-dt * (rate > scroll.level ? 10 : 2.4)));
      if (!drag.active) {
        const sign = direction === 'right' ? 1 : -1;
        const halted = reduceMotion || (o.pauseOnHover && hovering);
        const target = halted ? 0 : sign * o.speed * 60;
        const extra = halted ? 0 : sign * scroll.level * o.scrollBoost * 0.3;
        velocity += (target - velocity) * (1 - Math.exp(-dt * 3));
        const step = (velocity + extra) * dt;
        if (Math.abs(step) > 0.0001) {
          offset = wrapOffset(offset + step, spacing);
          applyOffset();
        }
      }
      frame = requestAnimationFrame(tick);
    };

    /* ---- interaction (drag / fling) ---- */
    const onDown = e => {
      if (!o.interactive || !(spacing > 0)) return;
      const rect = svg.getBoundingClientRect();
      const width = rect.width || VIEW_WIDTH;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      Object.assign(drag, {
        active: true,
        x: e.clientX,
        time: performance.now(),
        scale: VIEW_WIDTH / width,
        velocity: 0,
        ring,
        radius: geometry.radius,
        angle: Math.atan2(e.clientY - cy, e.clientX - cx),
        cx,
        cy
      });
      velocity = 0;
      jacket.style.cursor = 'grabbing';
      jacket.setPointerCapture?.(e.pointerId);
    };

    const onMove = e => {
      if (!drag.active) return;
      const now = performance.now();
      let delta = (e.clientX - drag.x) * drag.scale;
      if (drag.ring) {
        const angle = Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx);
        delta = wrapAngle(angle - drag.angle) * drag.radius;
        drag.angle = angle;
      }
      const dt = Math.max(now - drag.time, 1) / 1000;
      drag.x = e.clientX;
      drag.time = now;
      drag.velocity = drag.velocity * 0.5 + (delta / dt) * 0.5;
      offset = wrapOffset(offset + delta, spacing);
      applyOffset();
    };

    const endDrag = () => {
      if (!drag.active) return;
      drag.active = false;
      jacket.style.cursor = o.interactive ? 'grab' : 'auto';
      const fling = performance.now() - drag.time > 100 ? 0 : Math.max(-MAX_FLING, Math.min(MAX_FLING, drag.velocity));
      velocity = fling;
      if (Math.abs(fling) > 60) direction = fling > 0 ? 'right' : 'left';
    };

    jacket.addEventListener('pointerdown', onDown);
    jacket.addEventListener('pointermove', onMove);
    jacket.addEventListener('pointerup', endDrag);
    jacket.addEventListener('pointercancel', endDrag);
    jacket.addEventListener('lostpointercapture', endDrag);
    jacket.addEventListener('pointerenter', () => { hovering = true; });
    jacket.addEventListener('pointerleave', () => { hovering = false; endDrag(); });

    if (o.scrollBoost) {
      let previous = window.scrollY;
      window.addEventListener('scroll', () => {
        const position = window.scrollY;
        scroll.distance += Math.abs(position - previous);
        previous = position;
      }, { passive: true });
    }

    /* ---- lifecycle ---- */
    layout();
    document.fonts?.ready.then(layout);
    document.fonts?.addEventListener?.('loadingdone', layout);
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(layout).observe(svg);
    if (typeof IntersectionObserver !== 'undefined') {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible && !frame && started) {
          last = 0;
          scroll.level = 0;
          frame = requestAnimationFrame(tick);
        }
      }).observe(jacket);
    }
  }

  document.querySelectorAll('.curved-loop').forEach(mount);
})();
