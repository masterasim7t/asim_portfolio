(() => {
  const canvas = document.getElementById("dotGridCanvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let dots = [];
  let animationFrame;

  const spacing = 28;
  const baseRadius = 1.4;
  const mouseRadius = 150;

  const pointer = {
    x: -1000,
    y: -1000,
    active: false
  };

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    width = window.innerWidth;
    height = window.innerHeight;

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    dots = [];

    for (let y = spacing / 2; y < height + spacing; y += spacing) {
      for (let x = spacing / 2; x < width + spacing; x += spacing) {
        dots.push({ x, y });
      }
    }

    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);

    for (const dot of dots) {
      const dx = pointer.x - dot.x;
      const dy = pointer.y - dot.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      const influence = pointer.active
        ? Math.max(0, 1 - distance / mouseRadius)
        : 0;

      const radius = baseRadius + influence * 3.2;
      const alpha = 0.22 + influence * 0.7;

      ctx.beginPath();
      ctx.arc(dot.x, dot.y, radius, 0, Math.PI * 2);

      ctx.fillStyle = `rgba(168, 85, 247, ${alpha})`;
      ctx.fill();
    }

    if (!reducedMotion) {
      animationFrame = requestAnimationFrame(draw);
    }
  }

  window.addEventListener("pointermove", event => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.active = true;
  });

  window.addEventListener("pointerleave", () => {
    pointer.active = false;
  });

  window.addEventListener("resize", resize);

  resize();

  if (reducedMotion) {
    cancelAnimationFrame(animationFrame);
  }
})();
