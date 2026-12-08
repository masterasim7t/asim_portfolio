// Experience carousel: one card at a time, tilt (3D door) transition like React Bits Carousel.
// Tap the RIGHT half of a card = next, tap the LEFT half = previous. Also dots / arrow keys / swipe.
(() => {
  const stage = document.getElementById('expStage');
  const dotsBox = document.getElementById('expDots');
  if (!stage) return;
  const items = [...stage.querySelectorAll('.exp-item')];
  if (!items.length) return;
  const n = items.length;
  let cur = 0;

  const dots = items.map((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'Show experience ' + (i + 1));
    b.addEventListener('click', e => { e.stopPropagation(); go(i); });
    if (dotsBox) dotsBox.appendChild(b);
    return b;
  });

  function render() {
    items.forEach((it, i) => {
      it.dataset.pos = i === cur ? 'active' : (i < cur ? 'out' : 'wait');
      it.setAttribute('aria-hidden', i === cur ? 'false' : 'true');
      it.tabIndex = i === cur ? 0 : -1;
    });
    dots.forEach((d, i) => d.setAttribute('aria-current', i === cur ? 'true' : 'false'));
  }

  // jump the card to a side instantly (no animation) so it can swing in from that side
  function snapTo(el, pos) {
    el.classList.add('snap');
    el.dataset.pos = pos;
    void el.offsetWidth;
    el.classList.remove('snap');
  }

  // Decode animation: text of the active card scrambles, then resolves left to right.
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@$*+=<>/';
  const timers = new WeakMap();
  function decodeEl(el, delay) {
    const full = el.dataset.full || (el.dataset.full = el.textContent);
    cancelAnimationFrame(timers.get(el));
    if (reduceMotion) { el.textContent = full; return; }
    el.setAttribute('aria-label', full);
    el.style.minHeight = el.offsetHeight + 'px'; // keep the card height steady while letters change
    const dur = Math.min(1500, 500 + full.length * 6);
    const t0 = performance.now() + delay;
    const tick = now => {
      const p = Math.min(1, Math.max(0, (now - t0) / dur));
      let out = '';
      for (let i = 0; i < full.length; i++) {
        const ch = full[i];
        out += (ch === ' ' || i / full.length < p * 1.15 - 0.15 || p >= 1) ? ch : (/[A-Za-z0-9]/.test(ch) ? GLYPHS[(Math.random() * GLYPHS.length) | 0] : ch);
      }
      el.textContent = out;
      if (p < 1) timers.set(el, requestAnimationFrame(tick));
      else el.style.minHeight = '';
    };
    timers.set(el, requestAnimationFrame(tick));
  }
  function decodeCard(it) {
    it.querySelectorAll('h3, h4, li').forEach((el, k) => decodeEl(el, k * 140));
  }
  // first card decodes when the section scrolls into view
  new IntersectionObserver((entries, io) => {
    if (entries.some(e => e.isIntersecting)) { decodeCard(items[cur]); io.disconnect(); }
  }, { threshold: 0.35 }).observe(stage);

  // dir: +1 = moving forward (new card enters from the right), -1 = backward (enters from the left)
  function go(i, dir) {
    const prev = cur;
    cur = ((i % n) + n) % n;
    if (cur === prev) return;
    if (dir === undefined) dir = cur > prev ? 1 : -1;
    snapTo(items[cur], dir > 0 ? 'wait' : 'out');
    render();
    decodeCard(items[cur]);
    items[prev].dataset.pos = dir > 0 ? 'out' : 'wait'; // old card leaves on the opposite side
  }
  const next = () => go(cur + 1, 1);
  const back = () => go(cur - 1, -1);

    // single tap: right half of the card -> next, left half -> previous
  items.forEach(it => it.addEventListener('click', e => {
    const r = it.getBoundingClientRect();
    if (e.clientX - r.left < r.width / 2) back(); else next();
  }));

  // cursor-follow gradient: pass mouse position to CSS
  items.forEach(it => it.addEventListener('mousemove', e => {
    const r = it.getBoundingClientRect();
    it.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    it.style.setProperty('--my', (e.clientY - r.top) + 'px');
  }));

  stage.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); back(); }
  });
  let sx = null;
  stage.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 50) { if (dx < 0) next(); else back(); }
  }, { passive: true });

  render();
})();
