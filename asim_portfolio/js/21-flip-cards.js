/*
 * FlipCard (React Bits) — vanilla JS port (no libraries).
 * Same behaviour: click to flip, drag to turn + flick, spring settle, hover tilt, glare, shadow.
 * Markup: <div class="skill-flip" data-label="Marketing">
 *           <div class="skill-front">…</div><div class="skill-back">…</div></div>
 * Optional data-attributes: data-axis (y|x), data-tilt-max, data-glare-opacity, data-hover-scale,
 *   data-perspective, data-stiffness, data-damping, data-drag-distance,
 *   data-tilt / data-draggable / data-flip-on-click (true|false)
 */
(() => {
  const SLOP = { fine: 4, coarse: 8 };
  const FLING = 0.16;
  const HISTORY_MS = 90;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const snap = deg => Math.round(deg / 180) * 180;
  const isBack = deg => Math.abs(Math.round(deg / 180)) % 2 === 1;
  const num = (v, f) => (v === undefined || v === '' || isNaN(Number(v)) ? f : Number(v));
  const bool = (v, f) => (v === undefined ? f : v !== 'false');

  class Spring {
    constructor(value, stiffness, damping, mass = 1, rest = 0.01) {
      Object.assign(this, { x: value, t: value, vel: 0, k: stiffness, c: damping, m: mass, rest });
    }
    get active() {
      return Math.abs(this.x - this.t) > this.rest || Math.abs(this.vel) > this.rest * 20;
    }
    jump(v) {
      this.x = this.t = v;
      this.vel = 0;
    }
    step(dt) {
      if (!this.active) return;
      const n = Math.max(1, Math.ceil(dt / 0.008));
      const h = dt / n;
      for (let i = 0; i < n; i++) {
        const a = (-this.k * (this.x - this.t) - this.c * this.vel) / this.m;
        this.vel += a * h;
        this.x += this.vel * h;
      }
      if (!this.active) {
        this.x = this.t;
        this.vel = 0;
      }
    }
  }

  function mount(root) {
    const d = root.dataset;
    const axis = d.axis === 'x' ? 'x' : 'y';
    const tiltMax = num(d.tiltMax, 12);
    const glareOpacity = num(d.glareOpacity, 0.22);
    const hoverScale = num(d.hoverScale, 1.03);
    const perspective = num(d.perspective, 1100);
    const stiffness = num(d.stiffness, 170);
    const damping = num(d.damping, 20);
    const dragDistance = num(d.dragDistance, 0);
    const tilt = bool(d.tilt, true);
    const draggable = bool(d.draggable, true);
    const flipOnClick = bool(d.flipOnClick, true);

    const frontNode = root.querySelector('.skill-front');
    const backNode = root.querySelector('.skill-back');
    if (!frontNode || !backNode) return;

    /* ---- build structure ---- */
    root.textContent = '';
    root.classList.add('flip-card');
    root.setAttribute('role', 'button');
    root.setAttribute('tabindex', '0');
    root.setAttribute('aria-label', d.label ? `${d.label} — flip card` : 'Flip card');
    root.style.setProperty('--fc-glare', glareOpacity);
    if (draggable && !reduce) root.setAttribute('data-draggable', '');

    const shadow = document.createElement('span');
    shadow.className = 'flip-card__shadow';
    shadow.setAttribute('aria-hidden', 'true');
    const rotor = document.createElement('div');
    rotor.className = 'flip-card__rotor';
    const mkFace = (cls, node) => {
      const face = document.createElement('div');
      face.className = `flip-card__face ${cls}`;
      face.appendChild(node);
      const glare = document.createElement('span');
      glare.className = 'flip-card__glare';
      glare.setAttribute('aria-hidden', 'true');
      face.appendChild(glare);
      return face;
    };
    const front = mkFace('flip-card__face--front', frontNode);
    const back = mkFace('flip-card__face--back', backNode);
    rotor.append(front, back);
    root.append(shadow, rotor);

    /* ---- state ---- */
    let shown = false;
    let dragging = false;
    let grip = null;
    let raf = 0;
    let last = 0;
    let target = 0;
    const turn = new Spring(0, stiffness, damping, 1, 0.05);
    const tiltX = new Spring(0, 240, 24, 0.6, 0.02);
    const tiltY = new Spring(0, 240, 24, 0.6, 0.02);
    const lift = new Spring(1, 320, 26, 1, 0.0005);
    const sheen = new Spring(0, 320, 26, 1, 0.002);
    const springs = [turn, tiltX, tiltY, lift, sheen];

    const CHARS = '01<>/\\{}[]#$%&*+=?ABCDEFGHJKMNPQRSTUVWXYZ';
    let decRun = 0;
    const decEls = () => [...back.querySelectorAll('.skill-back-title, .skill-chips li')];
    const restoreBack = () => {
      decRun++;
      decEls().forEach(e => { if (e._t) e.textContent = e._t; });
    };
    const decodeBack = () => {
      restoreBack();
      if (reduce) return;
      const els = decEls(), run = decRun, t0 = performance.now();
      els.forEach(e => { e._t = e._t || e.textContent; });
      const tick = now => {
        if (run !== decRun) return;
        let busy = false;
        els.forEach((e, k) => {
          const t = (now - t0 - k * 120) / 600;
          if (t >= 1) { e.textContent = e._t; return; }
          busy = true;
          const cut = Math.max(0, t) * e._t.length;
          e.textContent = [...e._t].map((c, i) => (c === ' ' || i < cut) ? c : CHARS[Math.random() * CHARS.length | 0]).join('');
        });
        if (busy) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const applyShown = () => {
      root.setAttribute('aria-pressed', String(shown));
      front.inert = shown;
      back.inert = !shown;
      front.setAttribute('aria-hidden', String(shown));
      back.setAttribute('aria-hidden', String(!shown));
      if (reduce) root.setAttribute('data-fade', shown ? 'back' : 'front');
      shown ? decodeBack() : restoreBack();
    };

    const render = () => {
      if (!reduce) {
        const t = turn.x;
        rotor.style.transform =
          axis === 'x'
            ? `perspective(${perspective}px) scale(${lift.x}) rotateY(${tiltY.x}deg) rotateX(${t + tiltX.x}deg)`
            : `perspective(${perspective}px) scale(${lift.x}) rotateX(${tiltX.x}deg) rotateY(${t + tiltY.x}deg)`;
        rotor.style.setProperty('--fc-sheen', clamp(sheen.x, 0, 1));
        const facing = Math.abs(Math.cos((t * Math.PI) / 180));
        const spread = 0.08 + 0.92 * facing;
        shadow.style.transform = axis === 'x' ? `scaleY(${spread})` : `scaleX(${spread})`;
        shadow.style.opacity = 0.1 + 0.9 * facing * facing;
      }
    };

    const tick = now => {
      raf = 0;
      const dt = clamp((now - last) / 1000, 0.001, 0.05);
      last = now;
      let busy = false;
      for (const s of springs) {
        s.step(dt);
        if (s.active) busy = true;
      }
      render();
      if (busy) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };

    const settle = (to, velocity, instant) => {
      target = to;
      if (instant || reduce) turn.jump(to);
      else {
        turn.t = to;
        turn.vel = velocity || 0;
      }
      const next = isBack(to);
      if (next !== shown) {
        shown = next;
        applyShown();
      }
      wake();
    };
    const flip = instant => {
      const base = snap(turn.x);
      settle(isBack(base) ? base - 180 : base + 180, 0, instant);
    };
    const rest = () => {
      tiltX.t = 0;
      tiltY.t = 0;
      sheen.t = 0;
      lift.t = 1;
      wake();
    };

    /* ---- pointer ---- */
    root.addEventListener('pointerdown', e => {
      if (e.button !== 0 || grip) return;
      try { root.setPointerCapture(e.pointerId); } catch (err) {}
      grip = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        base: turn.x,
        moved: false,
        slop: e.pointerType === 'touch' ? SLOP.coarse : SLOP.fine,
        hist: []
      };
      turn.t = turn.x;
      turn.vel = 0;
      if (!reduce) lift.t = hoverScale;
      wake();
    });

    root.addEventListener('pointermove', e => {
      const g = grip;
      if (g && g.id === e.pointerId) {
        const dd = axis === 'x' ? e.clientY - g.y : e.clientX - g.x;
        if (!g.moved) {
          if (Math.abs(dd) < g.slop || !draggable || reduce) return;
          g.moved = true;
          dragging = true;
          root.setAttribute('data-dragging', '');
          tiltX.t = 0;
          tiltY.t = 0;
          sheen.t = 0;
        }
        const span = dragDistance > 0 ? dragDistance : axis === 'x' ? root.offsetHeight : root.offsetWidth;
        const deg = g.base + (axis === 'x' ? -1 : 1) * (dd / span) * 180;
        turn.jump(deg);
        const now = performance.now();
        g.hist.push({ t: now, v: deg });
        while (g.hist.length > 2 && now - g.hist[0].t > HISTORY_MS) g.hist.shift();
        wake();
        return;
      }
      if (!tilt || reduce || e.pointerType === 'touch') return;
      const r = root.getBoundingClientRect();
      const px = clamp((e.clientX - r.left) / r.width, 0, 1);
      const py = clamp((e.clientY - r.top) / r.height, 0, 1);
      tiltX.t = (0.5 - py) * 2 * tiltMax;
      tiltY.t = (px - 0.5) * 2 * tiltMax;
      rotor.style.setProperty('--fc-gx', `${px * 100}%`);
      rotor.style.setProperty('--fc-gy', `${py * 100}%`);
      sheen.t = 1;
      wake();
    });

    const release = (e, cancelled) => {
      const g = grip;
      if (!g || g.id !== e.pointerId) return;
      grip = null;
      try { if (root.hasPointerCapture(e.pointerId)) root.releasePointerCapture(e.pointerId); } catch (err) {}
      dragging = false;
      root.removeAttribute('data-dragging');
      if (e.pointerType === 'touch' || !root.matches(':hover')) rest();
      if (!g.moved) {
        if (!cancelled && flipOnClick) flip(false);
        else settle(target, 0, false);
        return;
      }
      const here = turn.x;
      let velocity = 0;
      const a = g.hist[0];
      const b = g.hist[g.hist.length - 1];
      if (!cancelled && a && b && b.t > a.t && performance.now() - b.t < 60) velocity = ((b.v - a.v) / (b.t - a.t)) * 1000;
      const to = cancelled ? snap(g.base) : clamp(snap(here + velocity * FLING), snap(here) - 180, snap(here) + 180);
      settle(to, velocity, false);
    };
    root.addEventListener('pointerup', e => release(e, false));
    root.addEventListener('pointercancel', e => release(e, true));
    root.addEventListener('lostpointercapture', e => release(e, true));
    root.addEventListener('pointerenter', e => {
      if (!reduce && e.pointerType !== 'touch') {
        lift.t = hoverScale;
        wake();
      }
    });
    root.addEventListener('pointerleave', () => {
      if (!grip) rest();
    });
    root.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      if (!e.repeat) flip(true);
    });
    root.addEventListener('click', e => {
      if (e.detail === 0) flip(true);
    });
    root.addEventListener('dragstart', e => e.preventDefault());

    applyShown();
    render();
  }

  document.querySelectorAll('.skill-flip').forEach(mount);
})();
