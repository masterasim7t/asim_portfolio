
(() => {
  const canvas = document.getElementById("microSlatsCanvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let columns = 0;
  let rows = 0;
  let cellWidth = 0;
  let cellHeight = 0;
  let animationFrame;
  let lastTime = 0;
  const pointer = { x: -9999, y: -9999, sx: -9999, sy: -9999, active: 0, fade: 0 };

  const gapX = 5;
  const gapY = 5;
  const slatWidth = 12;
  const slatHeight = 34;
  const speed = 0.000045;

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    width = rect.width;
    height = rect.height;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    cellWidth = slatWidth + gapX;
    cellHeight = slatHeight + gapY;

    columns = Math.ceil(width / cellWidth) + 2;
    rows = Math.ceil(height / cellHeight) + 2;

    draw(lastTime);
  }

  function roundedRect(x, y, w, h, radius) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
  }

  function draw(time) {
    ctx.clearRect(0, 0, width, height);

    // Deep black background
    ctx.fillStyle = "#050505";
    ctx.fillRect(0, 0, width, height);

    const t = time * speed;
pointer.sx += (pointer.x - pointer.sx) * 0.12;
pointer.sy += (pointer.y - pointer.sy) * 0.12;
pointer.fade += (pointer.active - pointer.fade) * 0.08;
    // Multiple moving light waves
    const waves = [
      {
        x: ((t * width * 1.8) % (width * 2)) - width * 0.5,
        y: height * 0.43,
        strength: 1
      },
      {
        x: width - ((t * width * 1.25) % (width * 2)),
        y: height * 0.68,
        strength: 0.65
      }
    ];

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < columns; col++) {
        const x = col * cellWidth - 3;
        const y = row * cellHeight - 3;

        let brightness = 0.055;

        for (const wave of waves) {
          const dx = x - wave.x;
          const dy = (y - wave.y) * 0.55;
          const distance = Math.sqrt(dx * dx + dy * dy);

          const glow = Math.exp(
            -(distance * distance) / (width * width * 0.018)
          );

          brightness += glow * wave.strength * 0.48;
      
        const pdx = x - pointer.sx;
const pdy = (y - pointer.sy) * 0.8;
brightness += Math.exp(-(pdx * pdx + pdy * pdy) / 18000) * 0.6 * pointer.fade;
           }

        // Subtle natural variation in the grid
        const variation =
          0.025 * (0.5 + 0.5 * Math.sin(col * 0.7 + row * 0.35));

        brightness = Math.min(0.9, brightness + variation);

        const shade = Math.round(255 * brightness);

        ctx.fillStyle = `rgb(${shade}, ${shade}, ${shade})`;

        roundedRect(
          x,
          y,
          slatWidth,
          slatHeight,
          5
        );

        ctx.fill();
      }
    }
  }

  function animate(time) {
    if (time - lastTime >= 30) {
      lastTime = time;
      draw(time);
    }

    animationFrame = requestAnimationFrame(animate);
  }
const hero = canvas.parentElement;

hero.addEventListener("pointermove", (e) => {
  const r = canvas.getBoundingClientRect();
  pointer.x = e.clientX - r.left;
  pointer.y = e.clientY - r.top;
  if (pointer.sx < -9000) {
    pointer.sx = pointer.x;
    pointer.sy = pointer.y;
  }
  pointer.active = 1;
});

hero.addEventListener("pointerleave", () => {
  pointer.active = 0;
});
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas.parentElement);

  resize();

  if (!reducedMotion) {
    animationFrame = requestAnimationFrame(animate);
  }

  window.addEventListener("pagehide", () => {
    cancelAnimationFrame(animationFrame);
    resizeObserver.disconnect();
  });
})();
(() => {
  const hero = document.getElementById("home");
  if (!hero) return;

  const update = () => {
    const bottom = hero.getBoundingClientRect().bottom;
    document.body.classList.toggle("on-hero", bottom > 70);
  };

  update();
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
})();
