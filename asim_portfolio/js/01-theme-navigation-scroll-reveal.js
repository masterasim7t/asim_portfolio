(() => {
  const body = document.body;
  const themeToggle = document.getElementById('themeToggle');
  const themeIcon = themeToggle.querySelector('.theme-icon');
  const savedTheme = localStorage.getItem('portfolio-theme');
  if (savedTheme !== 'light') body.classList.add('dark');
  const updateThemeIcon = () => {
  // Icon swap is handled in CSS (body.dark shows the sun SVG, otherwise the moon SVG)
  themeToggleLabel();
};
const themeToggleLabel = () => {
  const btn = document.getElementById('themeToggle');
  if (btn) btn.setAttribute('aria-label', body.classList.contains('dark') ? 'Switch to light mode' : 'Switch to dark mode');
};
updateThemeIcon();
  themeToggle.addEventListener('click', () => {
    body.classList.toggle('dark');
    localStorage.setItem('portfolio-theme', body.classList.contains('dark') ? 'dark' : 'light');
    updateThemeIcon();
  });
  const menuToggle = document.getElementById('menuToggle');
  const siteHeader = document.querySelector('.site-header');
  const setMenu = open => {
    siteHeader.classList.toggle('menu-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  };
  menuToggle.addEventListener('click', () => setMenu(!siteHeader.classList.contains('menu-open')));
  // Header: light text while over the dark hero, solid bar once the hero is scrolled past.
  const header = document.querySelector('.site-header');
  const hero = document.getElementById('home');
  if (header && hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      const onHero = entries[0].isIntersecting;
      body.classList.toggle('on-hero', onHero);
      header.classList.toggle('is-solid', !onHero);
    }, { rootMargin: '-96px 0px 0px 0px' }).observe(hero);
  }
  // Gentle reveal as sections enter the viewport.
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: .08, rootMargin: '0px 0px -4% 0px' });
  document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));
  // Education bars animation

})();
