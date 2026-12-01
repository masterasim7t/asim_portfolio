(() => {
  const body = document.body;
  const themeToggle = document.getElementById('themeToggle');
  const themeIcon = themeToggle.querySelector('.theme-icon');
  const savedTheme = localStorage.getItem('portfolio-theme');
  if (savedTheme !== 'light') body.classList.add('dark');
  const updateThemeIcon = () => { themeIcon.textContent = body.classList.contains('dark') ? '☀' : '☾'; };
  updateThemeIcon();
  themeToggle.addEventListener('click', () => {
    body.classList.toggle('dark');
    localStorage.setItem('portfolio-theme', body.classList.contains('dark') ? 'dark' : 'light');
    updateThemeIcon();
  });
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
