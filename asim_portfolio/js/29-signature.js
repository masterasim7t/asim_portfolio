/* "Syed Asim" handwritten signature — writes itself once when the contact section scrolls into view.
   Click the signature to write it again.
   Change the look with the constants below. */
(() => {
  'use strict';
  const TEXT = 'Syed Asim';
  const FONT = '"Herr Von Muellerhoff"';        // must match the Google Font loaded in index.html
  const WRITE_TIME = 2600;          // ms to write the whole name
  const START_DELAY = 300;          // ms after it scrolls into view
  const SLANT = 0.28;               // lean of the pen edge, matches the letters
  const INK_DARK = '#ffffff';       // colour on the dark theme
  const INK_LIGHT = '#111111';      // colour on the light theme

  const canvas = document.getElementById('sigCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const off = document.createElement('canvas');
  const octx = off.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isDark = () => document.body.classList.contains('dark');

  let progress = 0, raf = 0, begin = 0, started = false;

  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return false;
    canvas.width = off.width = Math.round(w * dpr);
    canvas.height = off.height = Math.round(h * dpr);
    return dpr;
  }

  function draw() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = canvas.width, H = canvas.height;
    if (!W) return;
    // 1) the full name on an offscreen canvas
    octx.setTransform(1, 0, 0, 1, 0, 0);
    octx.clearRect(0, 0, W, H);
    octx.fillStyle = isDark() ? INK_DARK : INK_LIGHT;
    octx.textBaseline = 'alphabetic';
    octx.font = `100px ${FONT}`;
    const m = octx.measureText(TEXT);
    const fit = Math.min((W * 0.94) / m.width, (H * 0.8) / 100);
    octx.font = `${100 * fit}px ${FONT}`;
    const tw = octx.measureText(TEXT).width;
    octx.fillText(TEXT, (W - tw) / 2, H * 0.62);

    // 2) reveal it left to right with a slanted, soft pen edge
    const edge = progress * (W + H * SLANT + 60 * dpr) - H * SLANT;
    const g = octx.createLinearGradient(edge - 60 * dpr, 0, edge, 0);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    octx.globalCompositeOperation = 'destination-in';
    octx.setTransform(1, 0, -SLANT, 1, H * SLANT / 2, 0);   // lean the gradient edge
    octx.fillStyle = g;
    octx.fillRect(-W, 0, W * 3, H);
    octx.globalCompositeOperation = 'source-over';
    octx.setTransform(1, 0, 0, 1, 0, 0);

    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(off, 0, 0);
  }

  function frame(now) {
    const t = Math.min((now - begin) / WRITE_TIME, 1);
    progress = 0.5 * t + 0.5 * t * t * (3 - 2 * t);   // gentle ease, like a hand
    draw();
    if (t < 1) raf = requestAnimationFrame(frame); else raf = 0;
  }
  function play() {
    if (reduced) { progress = 1; draw(); return; }
    cancelAnimationFrame(raf);
    begin = performance.now();
    raf = requestAnimationFrame(frame);
  }

  function setup() {
    size();
    progress = started ? progress : 0;
    draw();
  }
  const ready = (document.fonts && document.fonts.load)
    ? document.fonts.load(`100px ${FONT}`, TEXT).catch(() => {})
    : Promise.resolve();

  ready.then(() => {
    setup();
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
