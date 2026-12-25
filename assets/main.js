// Every form on the site goes to one Google Form, called "pretos".
// PRETOS_FORM_URL is that form's address ending in /formResponse. While it is
// empty, visitors are asked to call. PRETOS_QUESTIONS gives the id of each
// Google Form question; if a question is deleted and re-added, its id changes.
const PRETOS_FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSd2OYng4NtfQeqhQO7Iah4TlAG3KktYBv48VqE5YBOlsrDseA/formResponse';
const PRETOS_QUESTIONS = {
  type: 'entry.1569064173',
  name: 'entry.1211049379',
  phone: 'entry.1772343188',
  email: 'entry.1400827691',
  date: 'entry.1254283760',
  time: 'entry.742031886',
  party_size: 'entry.1339810442',
  message: 'entry.1351711712',
};

const CALL_US = 'Please call us at (508) 427-6900.';

// Google does not let other sites read its answer, so this only fails when the
// request could not be sent at all.
async function sendToPretos(form, type) {
  const body = new URLSearchParams({ [PRETOS_QUESTIONS.type]: type });
  for (const [field, value] of new FormData(form)) {
    if (PRETOS_QUESTIONS[field]) body.append(PRETOS_QUESTIONS[field], value);
  }
  await fetch(PRETOS_FORM_URL, { method: 'POST', mode: 'no-cors', body });
}

// Say "sent" only once the request has gone out. If it fails, keep what was typed.
function connectForm(form, msg, { type, off, sent }) {
  const button = form.querySelector('[type="submit"]');
  const say = (text) => { msg.textContent = text; msg.classList.add('show'); msg.scrollIntoView({ block: 'nearest', behavior: 'instant' }); };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!PRETOS_FORM_URL) { say(`${off} ${CALL_US}`); return; }
    button.disabled = true;
    say('Sending…');
    try {
      await sendToPretos(form, type);
      form.reset();
      say(sent);
    } catch {
      say(`Sorry, that didn't go through. ${CALL_US}`);
    } finally {
      button.disabled = false;
    }
  });
}

// Sticky header shrink
const header = document.getElementById('siteHeader');
if (header) {
  window.addEventListener('scroll', () => {
    header.classList.toggle('scrolled', window.scrollY > 40);
  });
}

// Mobile menu. It stays open until the visitor taps the X, picks a page or presses Escape.
const hamburger = document.getElementById('hamburgerBtn');
const mainNav = document.getElementById('mainNav');
const navOverlay = document.getElementById('navOverlay');
let menuChangedAt = -Infinity;
function setMenu(open) {
  if (!hamburger || !mainNav || !navOverlay) return;
  mainNav.classList.toggle('open', open);
  navOverlay.classList.toggle('open', open);
  document.body.classList.toggle('menu-open', open);
  hamburger.setAttribute('aria-expanded', String(open));
}
if (hamburger) {
  hamburger.addEventListener('click', (e) => {
    // A double tap must not open the menu and close it again
    if (e.timeStamp - menuChangedAt < 400) return;
    menuChangedAt = e.timeStamp;
    setMenu(!mainNav.classList.contains('open'));
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
}

const navLinks = document.querySelectorAll('.nav-link');
navLinks.forEach(link => {
  link.addEventListener('click', () => setMenu(false));
});

// Active nav link on scroll (IntersectionObserver) — only meaningful on pages
// that contain these in-page anchor sections (currently the homepage).
const sections = ['top']
  .map(id => document.getElementById(id))
  .filter(Boolean);

if (sections.length) {
  const setActive = (id) => {
    navLinks.forEach(l => l.classList.toggle('active', l.dataset.target === id));
  };
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) setActive(entry.target.id);
    });
  }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });
  sections.forEach(sec => observer.observe(sec));
}

// Reserve modal
const modal = document.getElementById('reserve-modal');
if (modal) {
  let opener = null;
  const openModal = (e) => {
    e.preventDefault();
    opener = e.currentTarget;
    modal.classList.add('open');
    modal.querySelector('input')?.focus();
  };
  const closeModal = () => {
    if (!modal.classList.contains('open')) return;
    modal.classList.remove('open');
    opener?.focus();
  };
  const reserveBtnHeader = document.getElementById('reserveBtnHeader');
  const reserveBtnHero = document.getElementById('reserveBtnHero');
  if (reserveBtnHeader) reserveBtnHeader.addEventListener('click', openModal);
  if (reserveBtnHero) reserveBtnHero.addEventListener('click', openModal);

  const modalClose = document.getElementById('modalClose');
  if (modalClose) modalClose.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

  const reserveForm = document.getElementById('reserveForm');
  if (reserveForm) {
    connectForm(reserveForm, document.getElementById('reserveFormMsg'), {
      type: 'Reservation request',
      off: "Online requests aren't available yet.",
      sent: "Request sent. Your table isn't confirmed until we call you.",
    });
  }
}

// Menu page: category filter pills
const filterPills = document.querySelectorAll('.filter-pill');
if (filterPills.length) {
  const sectionHeads = document.querySelectorAll('[data-section-category]');
  const items = document.querySelectorAll('.filterable[data-category]');
  const filterBar = document.querySelector('.filter-bar');
  filterPills.forEach(pill => {
    pill.addEventListener('click', () => {
      filterPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      const cat = pill.dataset.filter;

      // Section-based filtering (e.g. Menu page's category blocks)
      sectionHeads.forEach(section => {
        const sectionCat = section.dataset.sectionCategory;
        const show = cat === 'all' || cat === sectionCat;
        section.style.display = show ? '' : 'none';
      });
      // Menu page: one food section on its own fills the page; none hides the food sheet
      const food = document.getElementById('menu-food');
      if (food) {
        food.style.display = cat === 'drinks' ? 'none' : '';
        food.classList.toggle('one-section', cat !== 'all');
      }

      // Item-based filtering (e.g. Photos page's flat grid)
      items.forEach(item => {
        const show = cat === 'all' || cat === item.dataset.category;
        item.style.display = show ? '' : 'none';
      });

      // If the reader is far down the list, bring them back to its start
      let first = filterBar?.nextElementSibling;
      while (first && first.style.display === 'none') first = first.nextElementSibling;
      if (first) {
        const barBottom = filterBar.getBoundingClientRect().bottom;
        const top = first.getBoundingClientRect().top;
        if (top < barBottom) window.scrollBy({ top: top - barBottom });
      }
    });
  });
}

// Menu page: "View All" links jump to & activate the matching filter pill
document.querySelectorAll('[data-view-all]').forEach(link => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const cat = link.dataset.viewAll;
    const pill = document.querySelector(`.filter-pill[data-filter="${cat}"]`);
    if (pill) pill.click();
    document.getElementById('menu-top')?.scrollIntoView({ behavior: 'smooth' });
  });
});

// Photos page: lightbox
const lightbox = document.getElementById('lightbox');
if (lightbox) {
  const lightboxImg = lightbox.querySelector('img');
  document.querySelectorAll('.gallery-grid a').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      lightboxImg.src = link.querySelector('img').src;
      lightboxImg.alt = link.querySelector('img').alt;
      lightbox.classList.add('open');
    });
  });
  lightbox.querySelector('.modal-close').addEventListener('click', () => lightbox.classList.remove('open'));
  lightbox.addEventListener('click', (e) => { if (e.target === lightbox) lightbox.classList.remove('open'); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') lightbox.classList.remove('open'); });
}

// Contact page: message form
const contactForm = document.getElementById('contactForm');
if (contactForm) {
  connectForm(contactForm, document.getElementById('contactFormMsg'), {
    type: 'Message',
    off: "Online messages aren't available yet.",
    sent: "Message sent. We'll get back to you soon.",
  });
}

// News page: inline "read more" expand
document.querySelectorAll('.read-more').forEach(btn => {
  btn.addEventListener('click', () => {
    const card = btn.closest('.news-card');
    const more = card.querySelector('.more-text');
    const isOpen = more.classList.toggle('open');
    btn.textContent = isOpen ? 'Read Less' : 'Read More';
    btn.setAttribute('aria-expanded', String(isOpen));
  });
});

// Newsletter subscribe forms
document.querySelectorAll('.newsletter-form').forEach(form => {
  connectForm(form, form.closest('.newsletter').querySelector('.newsletter-msg'), {
    type: 'Newsletter sign-up',
    off: "Online sign-up isn't available yet.",
    sent: "You're on the list.",
  });
});

// Home page: rotate the photos of the inside. Visitors can pause or pick one.
const insideSlides = document.getElementById('insideSlides');
if (insideSlides) {
  const photos = insideSlides.querySelectorAll('img');
  const dots = insideSlides.querySelectorAll('.slide-dot');
  const pauseBtn = insideSlides.querySelector('.slide-pause');
  let current = 0;
  let timer = null;

  const show = (index) => {
    current = index % photos.length;
    photos.forEach((photo, i) => photo.classList.toggle('on', i === current));
    dots.forEach((dot, i) => {
      if (i === current) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
  };
  const setPlaying = (playing) => {
    clearInterval(timer);
    timer = playing ? setInterval(() => show(current + 1), 5000) : null;
    insideSlides.classList.toggle('paused', !playing);
    pauseBtn.setAttribute('aria-label', playing ? 'Pause photos' : 'Play photos');
  };

  dots.forEach((dot, i) => dot.addEventListener('click', () => { show(i); setPlaying(false); }));
  pauseBtn.addEventListener('click', () => setPlaying(timer === null));
  setPlaying(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

// Home page storefront: afternoon, then night with the lights and TVs on under the sign for 30 seconds, then back.
const heroPhoto = document.getElementById('heroPhoto');
if (heroPhoto) {
  const heroPause = heroPhoto.querySelector('.hero-pause');
  // Each step: classes to set, then how long to wait (fade time plus hold time, in ms).
  const steps = [
    ['', 6000 + 20000],
    ['night', 6000],
    ['night lit', 2000 + 30000],
    ['night', 2000]
  ];
  let step = 0;
  let sceneTimer = null;

  const showStep = (index) => {
    step = index % steps.length;
    const [classes, wait] = steps[step];
    heroPhoto.classList.toggle('night', classes.includes('night'));
    heroPhoto.classList.toggle('lit', classes.includes('lit'));
    sceneTimer = setTimeout(() => showStep(step + 1), wait);
  };
  const setScenePlaying = (playing) => {
    clearTimeout(sceneTimer);
    heroPhoto.classList.toggle('paused', !playing);
    heroPause.setAttribute('aria-label', playing ? 'Pause day and night change' : 'Play day and night change');
    if (playing) showStep(step + 1);
  };

  // The night photos load after the page, so they never slow down the first view.
  const addScene = (name) => {
    const img = new Image();
    img.src = `assets/home-storefront-${name}.webp?v=6`;
    img.alt = '';
    img.className = `hero-scene hero-${name}`;
    return img.decode().then(() => img);
  };
  const startScenes = () => Promise.all([addScene('dusk'), addScene('night')]).then((scenes) => {
    heroPause.before(...scenes);
    heroPause.hidden = false;
    let playing = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    heroPause.addEventListener('click', () => { playing = !playing; setScenePlaying(playing); });
    if (playing) sceneTimer = setTimeout(() => showStep(1), 6000);
    else setScenePlaying(false);
  }).catch(() => {}); // Without the night photos the afternoon photo simply stays.
  if (document.readyState === 'complete') startScenes();
  else window.addEventListener('load', startScenes);
}
