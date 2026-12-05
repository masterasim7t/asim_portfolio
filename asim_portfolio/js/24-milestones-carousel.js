// MILESTONES — reuses the same WebGL carousel as "Things I've worked on".
// Swap the `src` files in assets/images/certificates/ for your own certificate images (same names = no code change).
(() => {
  const root = document.getElementById('milestoneCarousel');
  if (!root || typeof window.mountFlexCarousel !== 'function') return;

  const IMG = 'assets/images/certificates/';
  const CERTS = [
    { src: IMG + 'cert1.jpg', issuer: 'SAMPLE ACADEMY', title: 'Communication Essentials', text: 'Clear writing, speaking and teamwork basics.' },
    { src: IMG + 'cert2.jpg', issuer: 'DEMO INSTITUTE', title: 'Digital Marketing Fundamentals', text: 'Channels, audiences and campaign measurement.' },
    { src: IMG + 'cert3.jpg', issuer: 'EXAMPLE LEARNING', title: 'Spreadsheet Modeling', text: 'Formulas, scenarios and clean reporting.' },
    { src: IMG + 'cert4.jpg', issuer: 'PLACEHOLDER UNIVERSITY', title: 'Financial Literacy', text: 'Budgets, interest and everyday money decisions.' },
    { src: IMG + 'cert5.jpg', issuer: 'SAMPLE ACADEMY', title: 'Intro to Data Analysis', text: 'Cleaning data and reading simple charts.' },
    { src: IMG + 'cert6.jpg', issuer: 'DEMO INSTITUTE', title: 'Project Management Basics', text: 'Planning, tracking and delivering small projects.' }
  ].map(c => ({
    src: c.src,
    alt: c.title + ' certificate',
    title: c.title,
    subtitle: c.issuer,
    eyebrow: c.issuer,
    tools: 'Certification · sample placeholder',
    points: [c.text]
  }));

  const dialog = document.getElementById('caseDialog');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let openTimer = 0;

  const showDetails = item => {
    if (!dialog || typeof dialog.showModal !== 'function' || dialog.open) return;
    document.getElementById('dialogEyebrow').textContent = item.eyebrow;
    document.getElementById('dialogTitle').textContent = item.title;
    const text = document.getElementById('dialogText');
    text.textContent = item.points.join('\n');
    text.classList.add('work-points');
    document.getElementById('dialogTools').textContent = item.tools;
    const link = document.getElementById('dialogLink');
    if (link) link.hidden = true;
    dialog.showModal();
  };

  const api = window.mountFlexCarousel(root, {
    items: CERTS,
    ariaLabel: 'Certifications and courses',
    preset: 'liquid',
    intro: 'rise',
    cardHeight: 0.5,
    gap: 12,
    squeeze: 0.2,
    focusOnClick: true,
    captions: true,
    captureWheel: false,
    drift: window.matchMedia('(max-width: 700px)').matches ? 34 : 46,
    hoverSteer: true,
    onOpen: (i, item) => {
      clearTimeout(openTimer);
      openTimer = setTimeout(() => showDetails(item), reduce ? 0 : 450);
    },
    onClose: () => clearTimeout(openTimer)
  });

  if (!api) {
    // No WebGL2: simple swipeable row so the certificates are still visible.
    root.classList.add('flex-carousel--static');
    CERTS.forEach(c => {
      const fig = document.createElement('figure');
      const img = document.createElement('img');
      img.src = c.src; img.alt = c.alt; img.loading = 'lazy';
      const cap = document.createElement('figcaption');
      cap.innerHTML = '<strong></strong><span></span>';
      cap.firstChild.textContent = c.title;
      cap.lastChild.textContent = c.subtitle;
      fig.append(img, cap);
      root.appendChild(fig);
    });
  } else if (dialog) {
    dialog.addEventListener('close', () => api.close());
  }
  window.flexMilestoneCarousel = api;
})();
