(() => {
  // Experience: one tall card per role. Tap the card (or a dot / arrow key) to swing to the next;
  // the new card's text decodes as it lands.
  const CHARS = '01<>/\\{}[]#$%&*+=?ABCDEFGHJKMNPQRSTUVWXYZ'; // scramble characters
  const DEC = '.exp-count,h3,h4,li,.exp-foot span';
  const cards = [...document.querySelectorAll('#expStage .exp-item')];
  const dotsEl = document.getElementById('expDots');
  const headEls = [...document.querySelectorAll('#experience .section-heading .eyebrow, #experience .section-heading h2, #experience .section-heading .section-lead')];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!cards.length) return;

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
  const stopDecode = el => { el._run = (el._run || 0) + 1; restore(el); };
  const decodeCard = c => { if (!reduce) decode([...c.querySelectorAll(DEC)]); };

  // ---- card stack ----
  let cur = 0, busy = false;
  const dots = cards.map((c, i) => {
    c.dataset.pos = i === 0 ? 'active' : 'wait';
    c.setAttribute('aria-hidden', i === 0 ? 'false' : 'true');
    c.tabIndex = i === 0 ? 0 : -1;
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'Show experience ' + (i + 1));
    b.addEventListener('click', e => { e.stopPropagation(); go(i); });
    if (dotsEl) dotsEl.appendChild(b);
    c.addEventListener('click', () => { if (i === cur) go((cur + 1) % cards.length, 1); });
    return b;
  });
  const paint = () => dots.forEach((d, i) => d.setAttribute('aria-current', i === cur ? 'true' : 'false'));
  paint();

  function go(n, dir) {
    if (n === cur || busy) return;
    dir = dir || (n > cur ? 1 : -1);
    const from = cards[cur], to = cards[n];
    busy = true;
    [...from.querySelectorAll(DEC)].forEach(stopDecode);
    // park the incoming card on the side it enters from, without a transition
    to.classList.add('snap');
    to.dataset.pos = dir > 0 ? 'wait' : 'out';
    void to.offsetWidth;
    to.classList.remove('snap');
    to.dataset.pos = 'active';
    from.dataset.pos = dir > 0 ? 'out' : 'wait';
    cards.forEach((c, i) => { c.setAttribute('aria-hidden', i === n ? 'false' : 'true'); c.tabIndex = i === n ? 0 : -1; });
    cur = n; paint();
    decodeCard(to);
    setTimeout(() => { busy = false; }, 450);
  }

  // arrow keys only while the experience section is on screen
  let inView = false;
  const sec = document.getElementById('experience');
  if (sec && 'IntersectionObserver' in window) {
    new IntersectionObserver(es => { inView = es[0].isIntersecting; }).observe(sec);
  }
  document.addEventListener('keydown', e => {
    const onCard = e.target.classList && e.target.classList.contains('exp-item');
    if (!(inView && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) && !(onCard && (e.key === 'Enter' || e.key === ' '))) return;
    e.preventDefault();
    go(e.key === 'ArrowLeft' ? (cur - 1 + cards.length) % cards.length : (cur + 1) % cards.length, e.key === 'ArrowLeft' ? -1 : 1);
  });

  if (!reduce) {
    // first card and heading decode once when they scroll into view
    const io = new IntersectionObserver(es => {
      if (es[0].isIntersecting) { decodeCard(cards[cur]); io.disconnect(); }
    }, { threshold: 0.35 });
    io.observe(document.getElementById('expStage'));
    if (headEls.length) {
      const headIo = new IntersectionObserver(es => {
        if (es[0].isIntersecting) { decode(headEls); headIo.disconnect(); }
      }, { threshold: 0.4 });
      headIo.observe(headEls[0]);
    }
  }
})();
