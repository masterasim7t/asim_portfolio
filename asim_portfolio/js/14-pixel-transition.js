(() => {
  const root = document.getElementById("pixelTransition");
  if (!root) return;

  const canvas = root.querySelector(".pixel-transition-canvas");
  const bw = root.querySelector(".pixel-photo-bw");
  const color = root.querySelector(".pixel-photo-color");
  const ctx = canvas.getContext("2d");

  const GRID = 10;
  const DURATION = 400;
  const PIXEL_COLOR = "#ffffff";

  let progress = 0;
  let target = 0;
  let raf = null;
  let lastTime = 0;
  let seed = 1;
  let cols = GRID;
  let rows = 0;
  let cell = 0;
  let dpr = 1;
  let delays = [];

  const hash = (x, y, s) => {
    let h =
      Math.imul(x + 1, 0x27d4eb2d) ^
      Math.imul(y + 1, 0x165667b1) ^
      Math.imul(s + 1, 0x2c1b3c6d);

    h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);

    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };

  const clamp = (v, min, max) =>
    Math.min(max, Math.max(min, v));

  const smooth = t => t * t * (3 - 2 * t);

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    const width = root.clientWidth;
    const height = root.clientHeight;

    canvas.width = Math.max(1, Math.round(width * dpr));
    canvas.height = Math.max(1, Math.round(height * dpr));

    cell = canvas.width / GRID;
    rows = Math.ceil(canvas.height / cell);

    delays = [];

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < GRID; x++) {
        delays.push(hash(x, y, seed));
      }
    }

    draw();
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (progress <= 0 || progress >= 1) return;

    const covering = progress < 0.5;

    const local = covering
      ? progress * 2
      : (progress - 0.5) * 2;

    const gap = 0;

    let index = 0;

    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < GRID; x++) {
        const delay = delays[index++];

        let amount;

        if (covering) {
          amount = smooth(
            clamp((local - delay * 0.65) / 0.35, 0, 1)
          );
        } else {
          amount = 1 - smooth(
            clamp((local - delay * 0.65) / 0.35, 0, 1)
          );
        }

        if (amount <= 0.002) continue;

        const size = cell * amount - gap;

        if (size <= 0) continue;

        const cx = x * cell + cell / 2;
        const cy = y * cell + cell / 2;

        ctx.fillStyle = PIXEL_COLOR;

        ctx.fillRect(
          cx - size / 2,
          cy - size / 2,
          size,
          size
        );
      }
    }
  }

  function showLayer() {
    const showColor = progress >= 0.5;

    bw.style.visibility = showColor ? "hidden" : "visible";
    color.style.visibility = showColor ? "visible" : "hidden";
  }

  function animate(now) {
    raf = null;

    const dt = lastTime
      ? Math.min(0.1, (now - lastTime) / 1000)
      : 1 / 60;

    lastTime = now;

    const step = dt / (2 * DURATION / 1000);

    if (progress < target) {
      progress = Math.min(target, progress + step);
    } else {
      progress = Math.max(target, progress - step);
    }

    showLayer();
    draw();

    if (progress !== target) {
      raf = requestAnimationFrame(animate);
    } else {
      lastTime = 0;
      draw();
    }
  }

  function activate(next) {
    if (target === next) return;

    target = next;

    if (next === 1) {
      seed = Math.floor(Math.random() * 65536);
      resize();
    }

    if (!raf) {
      lastTime = 0;
      raf = requestAnimationFrame(animate);
    }
  }

  // Laptop: hover to reveal colour
  root.addEventListener("pointerenter", event => {
    if (event.pointerType === "touch") return;
    activate(1);
  });

  root.addEventListener("pointerleave", event => {
    if (event.pointerType === "touch") return;
    activate(0);
  });

  // Phone: tap to toggle colour
  root.addEventListener("click", event => {
    if (event.pointerType === "mouse") return;

    activate(target === 1 ? 0 : 1);
  });

  // Keyboard accessibility
  root.tabIndex = 0;

  root.addEventListener("keydown", event => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      activate(target === 1 ? 0 : 1);
    }
  });

  const observer = new ResizeObserver(resize);
  observer.observe(root);

  resize();
})();
