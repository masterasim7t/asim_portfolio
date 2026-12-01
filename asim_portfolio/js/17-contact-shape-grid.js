
(() => {
  const container = document.getElementById("contactShapeGrid");
  if (!container) return;

  const canvas = document.createElement("canvas");
  canvas.className = "contact-shape-grid-canvas";
  container.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // ShapeGrid settings
  const cellSize = 40;
  const speed = 0.5;
  const lineColor = "#2a2734";
  const hoverColor = "#ffffff";
  const fillOpacity = 0.15;
  const hoverRadius = 1.5;

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  let width = 1;
  let height = 1;
  let dpr = 1;
  let offsetX = 0;
  let offsetY = 0;
  let lastTime = 0;
  let raf = 0;
  let visible = true;
  let alive = true;

  let pointerInside = false;
  let pointerX = 0;
  let pointerY = 0;
  let spotX = 0;
  let spotY = 0;
  let spotPower = 0;

  const ripples = [];

  function resize() {
    const rect = container.getBoundingClientRect();

    width = Math.max(1, rect.width);
    height = Math.max(1, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    draw();
  }

  function smoothstep(edge0, edge1, value) {
    const t = Math.max(
      0,
      Math.min(1, (value - edge0) / (edge1 - edge0))
    );
    return t * t * (3 - 2 * t);
  }

  function getPointerPosition(event) {
    const rect = container.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
      return null;
    }

    return { x, y };
  }

  function draw() {
    if (!ctx || !alive) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // Base moving square grid
    ctx.beginPath();
    ctx.strokeStyle = lineColor;
    ctx.lineWidth = 1;

    const startX = -((offsetX % cellSize) + cellSize) % cellSize;
    const startY = -((offsetY % cellSize) + cellSize) % cellSize;

    for (let x = startX; x <= width; x += cellSize) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
    }

    for (let y = startY; y <= height; y += cellSize) {
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }

    ctx.stroke();

    // Hover spotlight and illuminated squares
    if (spotPower > 0.01) {
      const reach = cellSize * hoverRadius;
      const firstCol = Math.floor((spotX - reach - offsetX) / cellSize);
      const lastCol = Math.ceil((spotX + reach - offsetX) / cellSize);
      const firstRow = Math.floor((spotY - reach - offsetY) / cellSize);
      const lastRow = Math.ceil((spotY + reach - offsetY) / cellSize);

      for (let col = firstCol; col <= lastCol; col++) {
        for (let row = firstRow; row <= lastRow; row++) {
          const x = col * cellSize + offsetX;
          const y = row * cellSize + offsetY;
          const centerX = x + cellSize / 2;
          const centerY = y + cellSize / 2;
          const distance = Math.hypot(
            centerX - spotX,
            centerY - spotY
          );

          const intensity =
            (1 - smoothstep(0, reach, distance)) * spotPower;

          if (intensity <= 0.01) continue;

          ctx.globalAlpha = intensity * fillOpacity;
          ctx.fillStyle = hoverColor;
          ctx.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2);

          ctx.globalAlpha = intensity;
          ctx.strokeStyle = hoverColor;
          ctx.lineWidth = 1;
          ctx.strokeRect(
            x + 0.5,
            y + 0.5,
            cellSize,
            cellSize
          );
        }
      }
    }

    // Tap/click ripple effect
    const now = performance.now();

    for (let i = ripples.length - 1; i >= 0; i--) {
      const ripple = ripples[i];
      const elapsed = (now - ripple.start) / 1000;
      const progress = elapsed / 0.8;

      if (progress >= 1) {
        ripples.splice(i, 1);
        continue;
      }

      const radius = progress * ripple.maxRadius;
      const alpha = (1 - progress) * 0.65;

      ctx.beginPath();
      ctx.arc(ripple.x, ripple.y, radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
  }

  function animate(now) {
    raf = 0;
    if (!alive || !visible) return;

    const dt = lastTime
      ? Math.min(0.05, (now - lastTime) / 1000)
      : 1 / 60;

    lastTime = now;

    if (!reduceMotion) {
      offsetX -= speed * 60 * dt;
      offsetY -= speed * 60 * dt;
    }

    const targetPower = pointerInside ? 1 : 0;
    const easing = targetPower ? 10 : 5;

    spotPower +=
      (targetPower - spotPower) *
      (1 - Math.exp(-easing * dt));

    const stiffness = 220;
    const damping = 2 * Math.sqrt(stiffness) * 0.85;

    // Smooth spring movement for the spotlight
    spotVX +=
      (stiffness * (pointerX - spotX) - damping * spotVX) * dt;
    spotVY +=
      (stiffness * (pointerY - spotY) - damping * spotVY) * dt;

    spotX += spotVX * dt;
    spotY += spotVY * dt;

    draw();
    raf = requestAnimationFrame(animate);
  }

  let spotVX = 0;
  let spotVY = 0;

  function wake() {
    if (!raf && alive && visible) {
      raf = requestAnimationFrame(animate);
    }
  }

  function onPointerMove(event) {
    const point = getPointerPosition(event);

    pointerInside = point !== null;

    if (point) {
      if (spotPower < 0.02) {
        spotX = point.x;
        spotY = point.y;
        spotVX = 0;
        spotVY = 0;
      }

      pointerX = point.x;
      pointerY = point.y;
      wake();
    }
  }

  function onPointerLeave() {
    pointerInside = false;
  }

  function onPointerDown(event) {
    const point = getPointerPosition(event);
    if (!point) return;

    ripples.push({
      x: point.x,
      y: point.y,
      start: performance.now(),
      maxRadius: Math.hypot(width, height) * 0.45
    });

    if (ripples.length > 5) ripples.shift();
    wake();
  }

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);

  const visibilityObserver = new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting);

    if (visible) {
      lastTime = 0;
      wake();
    } else {
      cancelAnimationFrame(raf);
      raf = 0;
      lastTime = 0;
    }
  });

  visibilityObserver.observe(container);

  window.addEventListener("pointermove", onPointerMove, {
    passive: true
  });
  window.addEventListener("pointerdown", onPointerDown, {
    passive: true
  });
  window.addEventListener("blur", onPointerLeave);
  document.documentElement.addEventListener(
    "pointerleave",
    onPointerLeave
  );

  resize();
  wake();

  // Clean up if the Contact section is removed
  window.addEventListener("pagehide", () => {
    alive = false;
    cancelAnimationFrame(raf);
    resizeObserver.disconnect();
    visibilityObserver.disconnect();

    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerdown", onPointerDown);
    window.removeEventListener("blur", onPointerLeave);
    document.documentElement.removeEventListener(
      "pointerleave",
      onPointerLeave
    );
  }, { once: true });
})();
