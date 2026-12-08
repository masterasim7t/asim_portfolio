/* "Syed Asim" signature in the site font (DM Sans) — writes itself once when the contact section scrolls into view.
   Click it to write it again. Change the look with the constants below. */
(() => {
  'use strict';
  const TEXT = 'Syed Asim';
  const FAMILY = '"DM Sans"';       // the site font
  const WEIGHT = 600;               // 400 = light, 600 = semi-bold, 700 = bold
  const WIDTH = 220;                // size on screen in px (set here, so CSS cannot make it huge)
  const HEIGHT = 56;
  const WRITE_TIME = 2200;          // ms to write the whole name
  const START_DELAY = 300;          // ms after it scrolls into view
  const SLANT = 0.28;               // lean of the pen edge
  const INK_DARK = '#ffffff';       // colour on the dark theme
  const INK_LIGHT = '#111111';      // colour on the light theme

  const canvas = document.getElementById('sigCanvas');
  if (!canvas) return;
  canvas.style.width = WIDTH + 'px';
  canvas.style.height = HEIGHT + 'px';
  canvas.style.maxWidth = 'none';
  const ctx = canvas.getContext('2d');
  const off = document.createElement('canvas');
  const octx = off.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDark = () => document.body.classList.contains('dark');
  const dprNow = () => Math.min(window.devicePixelRatio || 1, 2);
  const fontAt = px => `${WEIGHT} ${px}px ${FAMILY}, system-ui, sans-serif`;

  let progress = 0, raf = 0, begin = 0, started = false;

  function size() {
    const dpr = dprNow();
    canvas.width = off.width = Math.round(WIDTH * dpr);
    canvas.height = off.height = Math.round(HEIGHT * dpr);
  }

  function draw() {
    const dpr = dprNow(), W = canvas.width, H = canvas.height;
    octx.setTransform(1, 0, 0, 1, 0, 0);
    octx.clearRect(0, 0, W, H);
    octx.fillStyle = isDark() ? INK_DARK : INK_LIGHT;
    octx.textBaseline = 'alphabetic';
    octx.font = fontAt(100);
    const fit = Math.min((W * 0.96) / octx.measureText(TEXT).width, (H * 0.7) / 100);
    octx.font = fontAt(100 * fit);
    const tw = octx.measureText(TEXT).width;
    octx.fillText(TEXT, (W - tw) / 2, H * 0.68);

    // reveal left to right with a slanted, soft pen edge
    const edge = progress * (W + H * SLANT + 40 * dpr) - H * SLANT;
    const g = octx.createLinearGradient(edge - 40 * dpr, 0, edge, 0);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    octx.globalCompositeOperation = 'destination-in';
    octx.setTransform(1, 0, -SLANT, 1, H * SLANT / 2, 0);
    octx.fillStyle = g;
    octx.fillRect(-W, 0, W * 3, H);
    octx.globalCompositeOperation = 'source-over';
    octx.setTransform(1, 0, 0, 1, 0, 0);

    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(off, 0, 0);
  }

  function frame(now) {
    const t = Math.min((now - begin) / WRITE_TIME, 1);
    progress = 0.5 * t + 0.5 * t * t * (3 - 2 * t);
    draw();
    raf = t < 1 ? requestAnimationFrame(frame) : 0;
  }
  function play() {
    if (reduced) { progress = 1; draw(); return; }
    cancelAnimationFrame(raf);
    begin = performance.now();
    raf = requestAnimationFrame(frame);
  }

  const ready = (document.fonts && document.fonts.load)
    ? document.fonts.load(fontAt(100), TEXT).catch(() => {})
    : Promise.resolve();

  ready.then(() => {
    size(); draw();
    new IntersectionObserver((es, io) => {
      if (es.some(e => e.isIntersecting) && !started) {
        started = true; io.disconnect(); setTimeout(play, START_DELAY);
      }
    }, { threshold: 0.4 }).observe(canvas);
  });

  canvas.addEventListener('click', play);
  addEventListener('resize', () => { size(); draw(); });
  new MutationObserver(() => draw()).observe(document.body, { attributes: true, attributeFilter: ['class'] });
})();
