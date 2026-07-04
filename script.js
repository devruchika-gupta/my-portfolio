(function () {
  'use strict';

  /* ─── LENIS-STYLE SMOOTH SCROLL (no external dep needed) ─── */
  let smoothY = 0;
  let targetY = 0;
  const LERP = 0.085; // < 0.1 = very buttery

  function lerp(a, b, t) { return a + (b - a) * t; }

  // We'll drive ScrollTrigger off a virtual scroll pos
  // Using native smooth via transform on a wrapper won't work well with ST
  // Instead, use wheel interception + virtual scroll + ScrollTrigger.scrollerProxy

  const html = document.documentElement;
  const body = document.body;

  // Create a fixed viewport wrapper
  const wrapper = document.createElement('div');
  wrapper.id = 'smooth-wrapper';
  wrapper.style.cssText = `
    position:fixed; inset:0; overflow:hidden; will-change:transform;
  `;
  const content = document.createElement('div');
  content.id = 'smooth-content';
  content.style.cssText = 'width:100%; will-change:transform;';

  // Move all body children into content > wrapper
 function resize() {
    pageH = content.scrollHeight;

    if (window.innerWidth > 768) {
        document.body.style.height = pageH + 'px';
        body.style.overflow = 'hidden';
        html.style.overflow = 'hidden';
    } else {
        document.body.style.height = 'auto';
        body.style.overflow = '';
        html.style.overflow = '';
    }
}

  function setHeight() {
    body.style.height = content.offsetHeight + 'px';
    // Also set a ghost body height so scrollbar works
  }
  // Fake scrollbar via body height trick — we use window scroll for bar
  // Re-approach: use a ghost scroller
  const ghost = document.createElement('div');
  ghost.id = 'ghost-scroller';
  ghost.style.cssText = `
    position:fixed; top:0; left:0; width:1px; height:100vh; pointer-events:none; opacity:0;
  `;
  // Actually, let's keep it simple: scroll the content div via translate
  // and keep body scrollable for the native scrollbar

  // Simpler approach: no proxy, just smooth translate the content
  let pageH = 0;

 
  // On wheel, update targetY from window
  function onScroll() {
    targetY = window.scrollY;
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', resize);

  // Override body height to allow scrollbar
  // We'll use a different trick: append a spacer to body
  body.style.overflow = '';
  html.style.overflow = '';
  body.style.height = 'auto';
  html.style.height = 'auto';
  // Remove the wrapper approach since it's complex; use simpler LERP scroll

  // RESET — go back to simple approach
  wrapper.style.position = '';
  content.style.position = '';
  body.style.overflow = '';
  html.style.overflow = '';

  // Move content back to body
  while (content.firstChild) body.insertBefore(content.firstChild, wrapper);
  wrapper.remove();

  // Simple LERP via scroll position applied as translateY to a scroll-content div
  // Actually the cleanest approach for an HTML file: CSS scroll-behavior + GSAP ticker

  /* ─── CUSTOM CURSOR ─── */
  const cur = document.getElementById('cursor');
  const ring = document.getElementById('cursor-ring');
  let mx = 0, my = 0, rx = 0, ry = 0;

  document.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    cur.style.left = mx + 'px';
    cur.style.top  = my + 'px';
  });

  gsap.ticker.add(() => {
    rx = lerp(rx, mx, 0.12);
    ry = lerp(ry, my, 0.12);
    ring.style.left = rx + 'px';
    ring.style.top  = ry + 'px';
  });

  document.querySelectorAll('a, button, .skill-card, .project-card, .social-icon, .contact-social').forEach(el => {
    el.addEventListener('mouseenter', () => document.body.classList.add('cursor-grow'));
    el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-grow'));
  });

  /* ─── GSAP + ScrollTrigger setup ─── */
  gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

  // Smooth scroll override using GSAP ticker
  let scrollY = window.scrollY;
  let currentY = scrollY;

  // We'll simply intercept wheel and apply smooth scrolling
  // by animating window.scrollTo  — works well in modern browsers
  let isScrolling = false;
  let wheelDelta = 0;

if (window.innerWidth > 768) {
  window.addEventListener('wheel', e => {
    e.preventDefault();
    wheelDelta += e.deltaY * 0.8;

    if (!isScrolling) {
      isScrolling = true;
      gsap.ticker.add(smoothScroll);
    }
  }, { passive: false });
}

  const progressBar = document.getElementById('scroll-progress');

  function updateProgressBar() {
    const maxY = document.body.scrollHeight - window.innerHeight;
    const pct = maxY > 0 ? (window.scrollY / maxY) * 100 : 0;
    if (progressBar) progressBar.style.width = pct + '%';
  }
  window.addEventListener('scroll', updateProgressBar, { passive: true });
  updateProgressBar();

  function smoothScroll() {
    currentY = lerp(currentY, currentY + wheelDelta, 0.1);
    wheelDelta *= 0.88;

    const maxY = document.body.scrollHeight - window.innerHeight;
    currentY = Math.max(0, Math.min(maxY, currentY));

    window.scrollTo(0, currentY);

    if (progressBar) {
      const pct = maxY > 0 ? (currentY / maxY) * 100 : 0;
      progressBar.style.width = pct + '%';
    }

    if (Math.abs(wheelDelta) < 0.5) {
      wheelDelta = 0;
      isScrolling = false;
      gsap.ticker.remove(smoothScroll);
    }
  }

  /* ─── SMOOTH ANCHOR-LINK SCROLLING (ScrollToPlugin) ─── */
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      const id = link.getAttribute('href');
      if (!id || id === '#') {
        e.preventDefault();
        gsap.to(window, {
          duration: 1.1,
          scrollTo: { y: 0 },
          ease: 'power3.inOut',
          onUpdate: () => { currentY = window.scrollY; },
          onComplete: () => { currentY = window.scrollY; }
        });
        return;
      }
      const target = document.querySelector(id);
      if (!target) return;
      e.preventDefault();
      gsap.to(window, {
        duration: 1.1,
        scrollTo: { y: target, offsetY: 70 },
        ease: 'power3.inOut',
        onUpdate: () => { currentY = window.scrollY; },
        onComplete: () => { currentY = window.scrollY; }
      });
    });
  });

  /* ─── NAVBAR ANIMATION ─── */
  const navbar = document.getElementById('navbar');
  gsap.to(navbar, {
    y: 0, opacity: 1,
    duration: 1,
    delay: 0.3,
    ease: 'power4.out'
  });

  ScrollTrigger.create({
    start: 'top -80px',
    onEnter: () => navbar.classList.add('scrolled'),
    onLeaveBack: () => navbar.classList.remove('scrolled'),
  });

  /* ─── HERO ENTRANCE ANIMATIONS ─── */
  const tl = gsap.timeline({ delay: 0.6 });

  tl.to('.hero-eyebrow', {
    y: 0, opacity: 1, duration: 0.8, ease: 'power4.out'
  });

  // Stagger word by word — 3D flip reveal
  tl.to('.hero-heading .word', {
    y: 0, opacity: 1, rotateX: 0,
    duration: 0.9,
    stagger: 0.12,
    ease: 'power4.out'
  }, '-=0.4');

  tl.to('.hero-sub', {
    y: 0, opacity: 1, duration: 0.9, ease: 'power4.out'
  }, '-=0.5');

  tl.to('.btn-primary', {
    opacity: 1, duration: 0.7, ease: 'power4.out'
  }, '-=0.5');

  tl.to('.btn-secondary', {
    opacity: 1, duration: 0.7, ease: 'power4.out'
  }, '-=0.5');

  tl.to('.hero-card-wrap', {
    x: 0, opacity: 1, duration: 1, ease: 'power4.out'
  }, '-=0.8');

  tl.to('.nav-links li', {
    y: 0, opacity: 1,
    duration: 0.6,
    stagger: 0.08,
    ease: 'power3.out'
  }, '-=1.1');

  /* ─── SCROLL-TRIGGERED REVEALS ─── */
  gsap.utils.toArray('.reveal-up').forEach(el => {
    gsap.to(el, {
      y: 0, opacity: 1,
      duration: 1.0,
      ease: 'power4.out',
      scrollTrigger: {
        trigger: el,
        start: 'top 85%',
        toggleActions: 'play none none none'
      }
    });
  });

  /* ─── SKILL CARDS STAGGER ─── */
  gsap.to('.skill-card', {
    y: 0, opacity: 1,
    duration: 0.8,
    stagger: 0.1,
    ease: 'power4.out',
    scrollTrigger: {
      trigger: '.skills-grid',
      start: 'top 80%',
      toggleActions: 'play none none none',
      onEnter: () => {
        document.querySelectorAll('.skill-card').forEach((card, i) => {
          setTimeout(() => {
            card.classList.add('shimmer');
            setTimeout(() => card.classList.remove('shimmer'), 1200);
          }, 400 + i * 100);
        });
      }
    }
  });

  /* ─── PROJECT CARDS STAGGER ─── */
  gsap.to('.project-card', {
    y: 0, opacity: 1,
    duration: 0.85,
    stagger: 0.15,
    ease: 'power4.out',
    scrollTrigger: {
      trigger: '.projects-grid',
      start: 'top 80%',
      toggleActions: 'play none none none',
      onEnter: () => {
        document.querySelectorAll('.project-card').forEach((card, i) => {
          setTimeout(() => {
            card.classList.add('shimmer', 'img-reveal');
            setTimeout(() => card.classList.remove('shimmer'), 1200);
          }, 500 + i * 150);
        });
      }
    }
  });

  /* ─── PROJECT TECH-TAG & SKILL-TAG POP STAGGER ─── */
  gsap.utils.toArray('.project-tech, .skill-tags').forEach(group => {
    gsap.from(group.children, {
      scale: 0.6, opacity: 0, y: 8,
      duration: 0.45,
      stagger: 0.06,
      ease: 'back.out(2.4)',
      scrollTrigger: {
        trigger: group,
        start: 'top 92%',
        toggleActions: 'play none none none'
      }
    });
  });

  /* ─── COUNT-UP NUMBERS IN STAT ITEMS ─── */
  document.querySelectorAll('.stat-num').forEach(el => {
    const raw = el.textContent.trim();
    const match = raw.match(/^(\d+)(.*)$/);
    if (!match) return; // skip non-numeric like "BCA"
    const target = parseInt(match[1], 10);
    const suffix = match[2] || '';
    const counter = { val: 0 };
    ScrollTrigger.create({
      trigger: '.hero-card-wrap',
      start: 'top 90%',
      once: true,
      onEnter: () => {
        gsap.to(counter, {
          val: target,
          duration: 1.4,
          delay: 1.3,
          ease: 'power2.out',
          onUpdate: () => { el.textContent = Math.round(counter.val) + suffix; }
        });
      }
    });
  });

  /* ─── SECTION HEADING UNDERLINE DRAW ─── */
  gsap.utils.toArray('.section-heading').forEach(heading => {
    ScrollTrigger.create({
      trigger: heading,
      start: 'top 85%',
      once: true,
      onEnter: () => heading.classList.add('underline-in')
    });
  });

  /* ─── STAT ITEMS POP-IN ─── */
  gsap.from('.stat-item', {
    scale: 0.7, opacity: 0,
    duration: 0.6,
    stagger: 0.12,
    ease: 'back.out(2.2)',
    delay: 1.4
  });

  /* ─── ABOUT SECTION ─── */
  // about-left and about-right are both .reveal-up, handled above
  // Add stagger for about-tags
  gsap.from('.about-tags .tag', {
    scale: 0.85, opacity: 0, y: 10,
    duration: 0.5,
    stagger: 0.05,
    ease: 'back.out(2)',
    scrollTrigger: {
      trigger: '.about-tags',
      start: 'top 90%',
      toggleActions: 'play none none none'
    }
  });

  /* ─── CONTACT SECTION ─── */
  gsap.from('.contact-social', {
    y: 16, opacity: 0,
    duration: 0.5,
    stagger: 0.1,
    ease: 'power4.out',
    scrollTrigger: {
      trigger: '.contact-socials',
      start: 'top 85%',
      toggleActions: 'play none none none'
    }
  });

  /* ─── PARALLAX BLOBS ─── */
  gsap.to('.hero-blob-1', {
    yPercent: -25,
    ease: 'none',
    scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true }
  });
  gsap.to('.hero-blob-2', {
    yPercent: -15,
    ease: 'none',
    scrollTrigger: { trigger: '#hero', start: 'top top', end: 'bottom top', scrub: true }
  });

  /* ─── CARD TILT (subtle) + SPOTLIGHT GLOW ─── */
  document.querySelectorAll('.project-card, .skill-card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dx = (e.clientX - cx) / (r.width / 2);
      const dy = (e.clientY - cy) / (r.height / 2);
      gsap.to(card, {
        rotateX: -dy * 3,
        rotateY:  dx * 3,
        transformPerspective: 900,
        duration: 0.4,
        ease: 'power2.out'
      });
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
    card.addEventListener('mouseleave', () => {
      gsap.to(card, {
        rotateX: 0, rotateY: 0,
        duration: 0.6,
        ease: 'power4.out'
      });
    });
  });

  /* ─── PROFILE CARD TILT ─── */
  const pCard = document.querySelector('.profile-card');
  if (pCard) {
    pCard.addEventListener('mousemove', e => {
      const r = pCard.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dx = (e.clientX - cx) / (r.width / 2);
      const dy = (e.clientY - cy) / (r.height / 2);
      gsap.to(pCard, {
        rotateX: -dy * 5, rotateY: dx * 5,
        transformPerspective: 800,
        duration: 0.4, ease: 'power2.out'
      });
    });
    pCard.addEventListener('mouseleave', () => {
      gsap.to(pCard, { rotateX: 0, rotateY: 0, duration: 0.8, ease: 'power4.out' });
    });
  }

  /* ─── STAR twinkling delay variety ─── */
  document.querySelectorAll('.star').forEach((s, i) => {
    s.style.animationDelay = (i * 0.7) + 's';
  });

  /* ─── DOT CLUSTER delay variety ─── */
  document.querySelectorAll('.dot-cluster span').forEach((d, i) => {
    d.style.animationDelay = (i * 0.35) + 's';
  });

  /* ─── BUTTON MAGNETIC EFFECT ─── */
  document.querySelectorAll('.btn-primary, .btn-secondary, .btn-submit').forEach(btn => {
    btn.addEventListener('mousemove', e => {
      const r = btn.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dx = (e.clientX - cx) * 0.25;
      const dy = (e.clientY - cy) * 0.25;
      gsap.to(btn, { x: dx, y: dy, duration: 0.3, ease: 'power2.out' });
    });
    btn.addEventListener('mouseleave', () => {
      gsap.to(btn, { x: 0, y: 0, duration: 0.5, ease: 'elastic.out(1, 0.4)' });
    });
  });

  /* ─── NAV LINK ACTIVE HIGHLIGHT ─── */
  const sections = document.querySelectorAll('section[id]');
  const navLinks = document.querySelectorAll('.nav-links a');
  ScrollTrigger.create({
    trigger: 'body',
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => {
      sections.forEach(sec => {
        const top = sec.offsetTop - 120;
        const bot = top + sec.offsetHeight;
        if (currentY >= top && currentY < bot) {
          navLinks.forEach(a => a.style.color = '');
          const link = document.querySelector(`.nav-links a[href="#${sec.id}"]`);
          if (link) link.style.color = 'var(--burgundy)';
        }
      });
    }
  });

})();

/* ============================================================
   PRELOADER — hides once the page has fully loaded
   ============================================================ */
(function () {
  const pre = document.getElementById('preloader');
  if (!pre) return;
  function hidePreloader() {
    pre.classList.add('is-hidden');
    setTimeout(() => pre.remove(), 700);
  }
  if (document.readyState === 'complete') {
    setTimeout(hidePreloader, 400);
  } else {
    window.addEventListener('load', () => setTimeout(hidePreloader, 400));
  }
  // safety net: never let the preloader block the site for more than 4s
  setTimeout(hidePreloader, 4000);
})();

/* ============================================================
   MOBILE NAV TOGGLE
   ============================================================ */
(function () {
  const toggle = document.getElementById('nav-toggle');
  const mobileNav = document.getElementById('mobile-nav-links');
  if (!toggle || !mobileNav) return;

  function closeMenu() {
    toggle.classList.remove('is-open');
    mobileNav.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  }
  function openMenu() {
    toggle.classList.add('is-open');
    mobileNav.classList.add('is-open');
    toggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  }
  toggle.addEventListener('click', () => {
    const isOpen = mobileNav.classList.contains('is-open');
    isOpen ? closeMenu() : openMenu();
  });
  mobileNav.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
})();

/* ============================================================
   CONTACT FORM — sends details straight to WhatsApp or Email
   (this is a static portfolio page with no backend server, so
   the "submit" action opens a pre-filled WhatsApp / email draft
   instead of silently posting to nowhere)
   ============================================================ */
(function () {
  const form = document.getElementById('contact-form');
  if (!form) return;

  const status = document.getElementById('form-status');
  const WHATSAPP_NUMBER = '919311770791'; // country code + number, no + or spaces
  const EMAIL_TO = 'ruchika1112005@gmail.com';

  function getValues() {
    return {
      name: form.name.value.trim(),
      email: form.email.value.trim(),
      subject: form.subject.value.trim(),
      message: form.message.value.trim(),
      company: form.company.value.trim() // honeypot
    };
  }

  function validate(v) {
    if (v.company) return 'Spam detected.'; // honeypot tripped
    if (!v.name) return 'Please enter your name.';
    if (!v.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) return 'Please enter a valid email address.';
    if (!v.subject) return 'Please add a subject.';
    if (!v.message) return 'Please write a short message.';
    return null;
  }

  function showStatus(msg, type) {
    status.textContent = msg;
    status.className = type ? 'is-' + type : '';
  }

  function buildMessage(v) {
    return `New portfolio enquiry\n\nName: ${v.name}\nEmail: ${v.email}\nSubject: ${v.subject}\n\nMessage:\n${v.message}`;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    const v = getValues();
    const err = validate(v);
    if (err) { showStatus(err, 'error'); return; }

    const text = encodeURIComponent(buildMessage(v));
    const waUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${text}`;
    showStatus('Opening WhatsApp with your message pre-filled…', 'success');
    window.open(waUrl, '_blank', 'noopener');
  });

  const emailBtn = document.getElementById('send-email-btn');
  if (emailBtn) {
    emailBtn.addEventListener('click', function () {
      const v = getValues();
      const err = validate(v);
      if (err) { showStatus(err, 'error'); return; }

      const subject = encodeURIComponent(`Portfolio enquiry: ${v.subject}`);
      const body = encodeURIComponent(buildMessage(v));
      showStatus('Opening your email app with the message pre-filled…', 'success');
      window.location.href = `mailto:${EMAIL_TO}?subject=${subject}&body=${body}`;
    });
  }
})();
