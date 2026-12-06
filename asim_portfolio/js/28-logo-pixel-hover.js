// Pixel hover effect for the experience logos (vanilla port of React Bits PixelTransition).
// Same image before and after: pixels pop in to cover the logo, then pop out.
(() => {
  const GRID = 8;            // pixels across the logo
  const DURATION = 0.4;      // seconds to cover, and again to clear
  const COLOR = '#a855f7';   // pixel color (your purple accent)

  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('.exp-logo').forEach(img => {
    // wrap the logo so a canvas can sit on top of it
    const wrap = document.createElement('span');
    wrap.className = 'exp-logo-wrap';
    const canvas = document.createElement('canvas');
    canvas.className = 'exp-logo-pixels';
    canvas.setAttribute('aria-hidden', 'true');
    img.replaceWith(wrap);
    wrap.append(img, canvas);

    const ctx = canvas.getContext('2d');
    let raf = 0, running = false, noise = [];

    function draw(p) {
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      if (p <= 0 || p >= 1) return;
      const covering = p < 0.5;
      const local = covering ? p * 2 : p * 2 - 1;
      const cell = w / GRID;
      ctx.fillStyle = COLOR;
      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          const on = (local >= noise[r * GRID + c]) === covering;
          if (!on) continue;
          const x = Math.round(c * cell), y = Math.round(r * cell);
          ctx.fillRect(x, y, Math.round((c + 1) * cell) - x, Math.round((r + 1) * cell) - y);
        }
      }
    }

    function play() {
      if (running || reduce) return;
      running = true;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.round(wrap.clientWidth * dpr));
      canvas.height = Math.max(1, Math.round(wrap.clientHeight * dpr));
      noise = Array.from({ length: GRID * GRID }, Math.random);
      let p = 0, last = 0;
      const frame = now => {
        const dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
        last = now;
        p += dt / (2 * DURATION);
        if (p >= 1) { draw(0); running = false; return; }
        draw(p);
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    }

    wrap.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') play(); });
  });
})();
