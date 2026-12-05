// Education roadmap: scroll-driven (forwards and back), with decode text
(() => {
  const rm = document.getElementById('roadmap');
  if (!rm) return;

  const HOP_MS = 1100;                       // marker travel time between stops
  const MILESTONES = [0.14, 0.40, 0.90];    // stop positions along the road (one per education item)
  const TRIGGER = 0.95;                       // an item counts as reached when its top passes 70% of the screen height
  const CHARS = '01<>/\\{}[]#$%&*+=?ABCDEFGHJKMNPQRSTUVWXYZ'; // scramble characters
  const DEC = '.edu-date,h3,h4,li,p';
  const road = document.getElementById('rmRoad');
  const fill = document.getElementById('rmFill');
  const marker = document.getElementById('rmMarker');
  const nodes = [...rm.querySelectorAll('.rm-node')];
  const labels = [...rm.querySelectorAll('.rm-label')];
  const items = [...document.querySelectorAll('#education .edu-item')];
  const headEls = [...document.querySelectorAll('#education .section-heading .eyebrow, #education .section-heading h2')];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const L = road.getTotalLength();
  let cur = 0, shown = -1, raf = 0;
  fill.style.strokeDasharray = L;

  MILESTONES.forEach((m, i) => {
    const pt = road.getPointAtLength(L * m);
    nodes[i].setAttribute('cx', pt.x);
    nodes[i].setAttribute('cy', pt.y);
    labels[i].style.left = (pt.x / 600 * 100) + '%';
    labels[i].style.top = (pt.y / 340 * 100) + '%';
  });

  const render = p => {
    cur = p;
    fill.style.strokeDashoffset = L * (1 - p);
    const pt = road.getPointAtLength(L * p);
    marker.setAttribute('transform', `translate(${pt.x} ${pt.y})`);
    MILESTONES.forEach((m, i) => {
      const on = p >= m - 0.001;
      nodes[i].classList.toggle('on', on);
      labels[i].classList.toggle('on', on);
    });
  };
  const moveTo = target => {
    cancelAnimationFrame(raf);
    if (reduce) { render(target); return; }
    const from = cur, t0 = performance.now();
    const tick = now => {
      const t = Math.min((now - t0) / HOP_MS, 1);
      render(from + (target - from) * (1 - Math.pow(1 - t, 3))); // ease-out
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  };

  // ---- decode helpers (keeps <em>/<br> structure intact) ----
  const prep = el => {
    if (el._tn) return;
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    el._tn = []; let n;
    while ((n = w.nextNode())) if (n.nodeValue.trim()) el._tn.push({ n, t: n.nodeValue });
    el._len = el._tn.reduce((s, o) => s + o.t.length, 0);
  };
  const restore = el => {
    if (!el._tn) return;
    el._tn.forEach(o => { o.n.nodeValue = o.t; });
    el.classList.remove('decoding');
    el.style.minHeight = '';
  };
  const stop = el => { el._run = (el._run || 0) + 1; restore(el); };
  const decode = els => {
    els.forEach(prep);
    els.forEach(e => { e.style.minHeight = e.offsetHeight + 'px'; }); // stops layout jumping
    const runs = els.map(e => (e._run = (e._run || 0) + 1));
    const t0 = performance.now();
    const tick = now => {
      let busy = false;
      els.forEach((e, k) => {
        if (e._run !== runs[k]) return;
        const dur = Math.min(1000, 400 + e._len * 9);   // decode speed per line
        const t = (now - t0 - k * 130) / dur;            // 130 = delay between lines
        if (t >= 1) { restore(e); return; }
        busy = true;
        e.classList.add('decoding');
        const cut = Math.max(0, t) * e._len;
        let base = 0;
        e._tn.forEach(o => {
          o.n.nodeValue = [...o.t].map((c, i) => (c === ' ' || c === '\n' || base + i < cut) ? c : CHARS[Math.random() * CHARS.length | 0]).join('');
          base += o.t.length;
        });
      });
      if (busy) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  // ---- scroll: reveal going down, rewind going back up ----
  const reveal = i => {
    for (let k = shown + 1; k <= i; k++) {
      items[k].classList.add('on');
      if (!reduce) decode([...items[k].querySelectorAll(DEC)]);
    }
    shown = i;
    moveTo(MILESTONES[i]);
  };
  const rewind = i => {
    for (let k = shown; k > i; k--) {
      items[k].classList.remove('on');
      [...items[k].querySelectorAll(DEC)].forEach(stop);
    }
    shown = i;
    moveTo(i < 0 ? 0 : MILESTONES[i]);
  };
    const STEP = 200;   // px of scroll per step (must match the 200px used in the CSS height)
  const desktop = window.matchMedia('(min-width: 1001px)');
  const sectionEl = document.getElementById('education');
  const sync = () => {
    let reached = -1;
    if (desktop.matches) {
      // desktop: section is pinned, each scroll step reveals the next item
      const top = sectionEl.getBoundingClientRect().top;
      if (top <= window.innerHeight * 0.25) {
        reached = Math.min(items.length - 1, Math.floor(Math.max(0, -top) / STEP));
      }
    } else {
      items.forEach((it, k) => { if (it.getBoundingClientRect().top < window.innerHeight * TRIGGER) reached = k; });
    }
    if (reached > shown) reveal(reached);
    else if (reached < shown) rewind(reached);
  };

  render(0);
  if (reduce) {
    items.forEach(it => it.classList.add('on'));
    shown = items.length - 1; render(1);
    return;
  }
  const io = new IntersectionObserver(sync, { rootMargin: '0px 0px -30% 0px' });
  items.forEach(it => io.observe(it));
  window.addEventListener('resize', sync);
    window.addEventListener('scroll', sync, { passive: true });
  sync();

  // heading decodes once when it appears
  const headIo = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) { decode(headEls); headIo.disconnect(); }
  }, { threshold: 0.4 });
  headIo.observe(headEls[0]);
})();
