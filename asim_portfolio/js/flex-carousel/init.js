// "Things I've worked on" — mounts the FlexCarousel with the 4 roles.
import { mountFlexCarousel } from './engine.js';

const IMG = 'assets/images/projects/';

// Swap the `src` files for your own images any time (same names = no code change).
const WORK = [
  {
    src: IMG + 'project1.jpg',
    alt: 'Illustration of a rising growth chart for performance marketing',
    title: 'Performance Marketing & Growth Executive',
    subtitle: 'SportCast · Nov 2025 – Nov 2026',
    eyebrow: 'SPORTCAST · NOV 2025 – NOV 2026',
    tools: 'Meta Ads Manager · Lead generation · CRM automation',
    points: [
      'Planned and managed Meta Ads Manager for lead generation with a conversion-led strategy, reducing Cost-Per-Lead by 60%.',
      'Reduced CAC by 28% through audience testing, creative iteration and budget optimisation.',
      'Built automated lead channels (lead form → CRM → follow-up) that improved lead-to-customer conversion by 18% and cut response time from 48 hours to 3 hours.'
    ]
  },
  {
    src: IMG + 'project2.jpg',
    alt: 'Illustration of a form feeding a CRM table and dashboard',
    title: 'Freelance CRM & Operations Consultant',
    subtitle: 'Gritpex Fitness · Jul 2025 – Nov 2025',
    eyebrow: 'GRITPEX FITNESS · JUL 2025 – NOV 2025',
    tools: 'Google Sheets · CRM · Automation · Data visualization',
    points: [
      'Built an automated membership enrollment system: a form submission creates a CRM record and feeds attendance tracking, removing manual data entry for 4 members.',
      'Designed a personal trainer slot-management system handling scheduling for 8 trainers and 64 sessions, with conversion tracking, churn rate analysis and data visualization.',
      'Developed a semi-automated CRM in Google Sheets covering enquiries, client records, payments, expenses, membership expiry tracking and a management dashboard.'
    ]
  },
  {
    src: IMG + 'project3.jpg',
    alt: 'Illustration of candidate profile cards with one selected',
    title: 'HR Intern',
    subtitle: 'Acmegrade · Jun 2025 – Jul 2025',
    eyebrow: 'ACMEGRADE · JUN 2025 – JUL 2025',
    tools: 'Recruitment · Onboarding · Coordination',
    points: [
      'Supported recruitment screening, onboarding and candidate coordination, handling 36 candidate profiles.',
      'Developed communication, coordination and stakeholder-management skills in a corporate setting.'
    ]
  },
  {
    src: IMG + 'project4.jpg',
    alt: 'Illustration of vector shapes with a pen-tool curve and colour swatches',
    title: 'Part-Time Designer',
    subtitle: 'Hajj People · Nov 2024 – Feb 2025',
    eyebrow: 'HAJJ PEOPLE · NOV 2024 – FEB 2025',
    tools: 'Illustrator · Photoshop · Acrobat · CorelDRAW',
    points: [
      'Designed catalogues, brochures and posters using Adobe Illustrator, Photoshop, Acrobat and CorelDRAW, supporting package marketing and print-ready client collateral.'
    ]
  }
];

const root = document.getElementById('workCarousel');

function fallback(el) {
  // No WebGL2: a simple swipeable row so the work is still visible.
  el.classList.add('flex-carousel--static');
  WORK.forEach(w => {
    const fig = document.createElement('figure');
    const img = document.createElement('img');
    img.src = w.src; img.alt = w.alt; img.loading = 'lazy';
    const cap = document.createElement('figcaption');
    cap.innerHTML = '<strong></strong><span></span>';
    cap.firstChild.textContent = w.title;
    cap.lastChild.textContent = w.subtitle;
    fig.append(img, cap);
    el.appendChild(fig);
  });
}

if (root) {
  const dialog = document.getElementById('caseDialog');
  let api = null;
  let openTimer = 0;

  const showDetails = item => {
    if (!dialog || typeof dialog.showModal !== 'function' || dialog.open) return;
    document.getElementById('dialogEyebrow').textContent = item.eyebrow;
    document.getElementById('dialogTitle').textContent = item.title;
    const text = document.getElementById('dialogText');
    text.textContent = item.points.map(p => '• ' + p).join('\n');
    text.classList.add('work-points');
    document.getElementById('dialogTools').textContent = item.tools;
    const link = document.getElementById('dialogLink');
    if (link) link.hidden = true;
    dialog.showModal();
  };

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  api = mountFlexCarousel(root, {
    items: WORK,
    ariaLabel: 'Things I have worked on',
    preset: 'liquid',
    intro: 'rise',
    cardHeight: 0.5,
    gap: 12,
    squeeze: 0.2,
    focusOnClick: true,
    captions: true,
    // keep normal page scrolling when the mouse is over the carousel (horizontal trackpad/shift+wheel still work)
    captureWheel: false,
    // slow continuous right-to-left motion (pixels per second). Lower = slower. 0 = off.
    drift: window.matchMedia('(max-width: 700px)').matches ? 34 : 46,
    // moving the mouse over the row steers it: cursor right -> row goes right, cursor left -> row goes left
    hoverSteer: true,
    // after the card has grown, show the role details in the site's existing dialog
    onOpen: (i, item) => {
      clearTimeout(openTimer);
      openTimer = setTimeout(() => showDetails(item), reduce ? 0 : 450);
    },
    onClose: () => clearTimeout(openTimer)
  });

  if (!api) {
    fallback(root);
  } else if (dialog) {
    dialog.addEventListener('close', () => {
      document.getElementById('dialogText')?.classList.remove('work-points');
      api.close(); // collapse the zoomed card again
    });
  }
  window.flexWorkCarousel = api;
}

// lets js/24-milestones-carousel.js reuse the same engine for the Milestones row
window.mountFlexCarousel = mountFlexCarousel;
