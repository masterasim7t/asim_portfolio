(() => {
  // Scroll progress indicator (updated at most once per frame, page height cached).
  const progressBar = document.getElementById('progressBar');
  let max = 0;
  let queued = false;
  const measure = () => { max = document.documentElement.scrollHeight - window.innerHeight; };
  const paint = () => {
    queued = false;
    progressBar.style.width = `${max > 0 ? (window.scrollY / max) * 100 : 0}%`;
  };
  const updateProgress = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(paint);
  };
  const remeasure = () => { measure(); updateProgress(); };
  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', remeasure, { passive: true });
  window.addEventListener('load', remeasure);
  if ('ResizeObserver' in window) new ResizeObserver(remeasure).observe(document.body);
  remeasure();
  document.getElementById('year').textContent = new Date().getFullYear();

})();
