// Pixel hover effect on the experience logos only (same image before and after).
(() => {
  const GRID = 24;           // pixels across the logo (higher = smaller squares)
  const DURATION = 0.4;      // seconds to cover, and again to clear
   // white pixels in dark theme, black pixels in light theme
  const pixelColor = () => document.body.classList.contains('dark') ? '#ffffff' : '#000000';

  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('.exp-logo').forEach(img => {
    const item = img.closest('.exp-item');
    if (!item) return;

    // canvas that will sit exactly on top of the logo image
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    Object.assign(canvas.style, {
      position: 'absolute', display: 'none', pointerEvents: 'none', zIndex: '5'
    });
    item.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    let running = false, noise = [], rows = GRID;

    function place() {
      const i = img.getBoundingClientRect();
      const c = item.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      Object.assign(canvas.style, {
        left: (i.left - c.left - item.clientLeft) + 'px',
        top: (i.top - c.top - item.clientTop) + 'px',
        width: i.width + 'px',
        height: i.height + 'px',
        borderRadius: getComputedStyle(img).borderRadius,
        display: 'block'
      });
      canvas.width = Math.max(1, Math.round(i.width * dpr));
      canvas.height = Math.max(1, Math.round(i.height * dpr));
    }

    function draw(p) {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      if (p <= 0 || p >= 1) return;
      const covering = p < 0.5;
      const local = covering ? p * 2 : p * 2 - 1;
      const cell = w / GRID;
      ctx.fillStyle = pixelColor();
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < GRID; c++) {
          if ((local >= noise[r * GRID + c]) !== covering) continue;
          const x = Math.round(c * cell), y = Math.round(r * cell);
          ctx.fillRect(x, y, Math.round((c + 1) * cell) - x, Math.round((r + 1) * cell) - y);
        }
      }
    }

    function play() {
      if (running || reduce) return;
      running = true;
      place();
      rows = Math.ceil(canvas.height / (canvas.width / GRID));
      noise = Array.from({ length: GRID * rows }, Math.random);
      let p = 0, last = 0;
      const frame = now => {
        const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
        last = now;
        p += dt / (2 * DURATION);
        if (p >= 1) { draw(0); canvas.style.display = 'none'; running = false; return; }
        draw(p);
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }

    img.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') play(); });
  });
})();
