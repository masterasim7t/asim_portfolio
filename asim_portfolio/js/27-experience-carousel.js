// Experience carousel: shows one card at a time. Click / tap / arrow keys / dots / swipe to change.
(() => {
  const stage = document.getElementById('expStage');
  const dotsBox = document.getElementById('expDots');
  if (!stage) return;
  const items = [...stage.querySelectorAll('.exp-item')];
  if (!items.length) return;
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
  function go(i) { cur = (i + items.length) % items.length; render(); }

  items.forEach(it => it.addEventListener('click', () => go(cur + 1)));
  stage.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(cur + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
  });
  let sx = null;
  stage.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  stage.addEventListener('touchend', e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx; sx = null;
    if (Math.abs(dx) > 50) go(cur + (dx < 0 ? 1 : -1));
  }, { passive: true });

  render();
})();
