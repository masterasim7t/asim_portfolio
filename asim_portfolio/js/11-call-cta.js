// "Let's talk" call button: click -> green handle fills the pill, phone rings, then the link opens
(() => {
  const GO_MS = 1000;     // wait this long (ms) before following the link, so the animation is seen
  const RESET_MS = 3000;  // go back to the resting state after this long (set 0 to stay green)
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('.call-cta').forEach(btn => {
    let busy = false;
    btn.addEventListener('click', event => {
      event.preventDefault();
      if (busy) return;
      busy = true;
      btn.classList.add('is-called');

      setTimeout(() => {
        const href = btn.getAttribute('href') || '';
        if (href.startsWith('#')) {
          const target = document.querySelector(href);
          if (target) target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
                } else if (href) {
          if (btn.target === '_blank') {
            const w = window.open(href, '_blank', 'noopener');
            if (!w) window.location.href = href;   // popup blocked: open in same tab
          } else {
            window.location.href = href;
          }
        }
      }, reduced ? 0 : GO_MS);

      if (RESET_MS > 0) {
        setTimeout(() => {
          btn.classList.remove('is-called');
          busy = false;
        }, RESET_MS);
      }
    });
  });
})();
/* Two header CTAs: tighten on small laptops, hide the CV one on phones (no room) */
@media (min-width: 1001px) and (max-width: 1180px) {
  .site-header .call-cta--small { --cta-w: 170px; --cta-handle: 56px; font-size: .85rem; }
}
@media (max-width: 639px) {
  .call-cta--cv { display: none; }
}
