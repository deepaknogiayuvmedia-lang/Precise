(() => {
  'use strict';

  const FRAME_COUNT = 187;
  const CAPTION_COUNT = 4;

  const canvas = document.getElementById('scene');
  const ctx = canvas.getContext('2d', { alpha: false });
  const loader = document.getElementById('loader');
  const loaderCount = document.getElementById('loaderCount');
  const loaderFill = document.getElementById('loaderFill');
  const progressFill = document.getElementById('progressFill');
  const frameCounter = document.getElementById('frameCounter');
  const scrollHint = document.getElementById('scrollHint');
  const scrollRailFill = document.getElementById('scrollRailFill');
  const siteHeader = document.querySelector('.site-header');
  const navLinks = Array.from(document.querySelectorAll('.site-nav a[href^="#"]'));
  const navSections = navLinks
    .map(link => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);
  const captions = Array.from(document.querySelectorAll('.caption'));
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  const frames = new Array(FRAME_COUNT);
  const loadingFrames = new Set();
  let loaded = 0;
  let target = 0;
  let shown = 0;
  let currentIndex = -1;
  let activeCaption = -1;
  let needsDraw = true;
  let viewWidth = 1;
  let viewHeight = 1;
  let hintHidden = false;

  const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
  const framePath = index => `image/webp/${String(index + 1).padStart(3, '0')}.webp`;

  function updateLoader() {
    loaderCount.textContent = `${loaded} / ${FRAME_COUNT}`;
    loaderFill.style.transform = `scaleX(${loaded / FRAME_COUNT})`;
  }

  function loadFrame(index) {
    if (frames[index] || loadingFrames.has(index)) return Promise.resolve(frames[index]);
    loadingFrames.add(index);
    return new Promise(resolve => {
      const image = new Image();
      image.decoding = 'async';
      image.onload = image.onerror = () => {
        frames[index] = image;
        loadingFrames.delete(index);
        if (image.naturalWidth) {
          loaded += 1;
          updateLoader();
        }
        resolve();
      };
      image.src = framePath(index);
    });
  }

  function ensureNearbyFrames(index) {
    const first = Math.max(0, index - 5);
    const last = Math.min(FRAME_COUNT - 1, index + 5);
    for (let nearby = first; nearby <= last; nearby += 1) {
      if (!frames[nearby] && !loadingFrames.has(nearby)) {
        loadFrame(nearby);
      }
    }
  }

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewWidth = Math.max(1, rect.width);
    viewHeight = Math.max(1, rect.height);

    const width = Math.round(viewWidth * dpr);
    const height = Math.round(viewHeight * dpr);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    needsDraw = true;
  }

  function drawFrame(index) {
    let image = frames[index];
    if (!image || !image.naturalWidth) {
      for (let distance = 1; distance < FRAME_COUNT && (!image || !image.naturalWidth); distance += 1) {
        const previous = frames[index - distance];
        const next = frames[index + distance];
        image = previous && previous.naturalWidth ? previous : (next && next.naturalWidth ? next : image);
      }
    }
    if (!image || !image.naturalWidth) return;

    const scale = Math.max(viewWidth / image.naturalWidth, viewHeight / image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;

    ctx.clearRect(0, 0, viewWidth, viewHeight);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, (viewWidth - width) / 2, (viewHeight - height) / 2, width, height);
    frameCounter.textContent = `${String(index + 1).padStart(3, '0')} / ${FRAME_COUNT}`;
  }

  function updateCaption(progress) {
    const step = clamp(Math.floor(progress * CAPTION_COUNT), 0, CAPTION_COUNT - 1);
    if (step === activeCaption) return;
    captions.forEach((caption, index) => caption.classList.toggle('is-active', index === step));
    activeCaption = step;
  }

  const parallaxElements = reducedMotion.matches
    ? []
    : Array.from(document.querySelectorAll('.service-card img, .why__visual img'));

  function tick() {
    const track = document.querySelector('.track');
    const trackRect = track.getBoundingClientRect();
    const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
    target = clamp(-trackRect.top / maxScroll, 0, 1);
    shown += (target - shown) * (reducedMotion.matches ? 1 : 0.18);

    progressFill.style.transform = `scaleX(${shown})`;
    const pageProgress = clamp(window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight), 0, 1);
    if (scrollRailFill) scrollRailFill.style.transform = `scaleY(${pageProgress})`;
    if (siteHeader) siteHeader.classList.toggle('is-scrolled', window.scrollY > 28);
    if (navLinks.length) {
      let activeIndex = 0;
      navSections.forEach((section, index) => {
        if (section.getBoundingClientRect().top < window.innerHeight * 0.38) activeIndex = index;
      });
      navLinks.forEach((link, index) => link.classList.toggle('is-active', index === activeIndex));
    }
    parallaxElements.forEach(element => {
      const rect = element.parentElement.getBoundingClientRect();
      if (rect.bottom < -100 || rect.top > window.innerHeight + 100) return;
      const centerOffset = rect.top + rect.height * 0.5 - window.innerHeight * 0.5;
      element.style.translate = `0 ${clamp(centerOffset * -0.035, -18, 18)}px`;
    });
    updateCaption(shown);

    const index = clamp(Math.round(shown * (FRAME_COUNT - 1)), 0, FRAME_COUNT - 1);
    ensureNearbyFrames(index);
    if (index !== currentIndex || needsDraw) {
      drawFrame(index);
      currentIndex = index;
      needsDraw = false;
    }

    if (!hintHidden && window.scrollY > 2) {
      scrollHint.classList.add('is-hidden');
      hintHidden = true;
    }

    requestAnimationFrame(tick);
  }

  updateLoader();
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  window.addEventListener('orientationchange', resizeCanvas);

  const quoteForm = document.querySelector('.quote-form');
  if (quoteForm) {
    quoteForm.addEventListener('submit', event => {
      event.preventDefault();
      const button = quoteForm.querySelector('button');
      button.textContent = 'Quotation request ready';
      button.disabled = true;
    });
  }

  if (!reducedMotion.matches && 'IntersectionObserver' in window) {
    const revealTargets = document.querySelectorAll(
      '.section-heading, .about__content, .stats article, .service-card, .why__visual, .why__content, ' +
      '.industry-grid article, .infrastructure__grid article, .testimonial-grid article, ' +
      '.contact__intro, .quote-form, .faq-list'
    );

    revealTargets.forEach((element, index) => {
      element.classList.add('reveal');
      element.style.setProperty('--reveal-delay', `${(index % 4) * 90}ms`);
    });

    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px' });

    revealTargets.forEach(element => revealObserver.observe(element));

    const statNumbers = document.querySelectorAll('.stats strong');
    statNumbers.forEach(stat => {
      const match = stat.textContent.match(/^(\d+)/);
      if (!match) return;
      const targetNumber = Number(match[1]);
      const suffix = stat.textContent.replace(match[1], '').trim();
      stat.dataset.value = String(targetNumber);
      stat.textContent = '0';

      const numberObserver = new IntersectionObserver(entries => {
        if (!entries[0].isIntersecting) return;
        numberObserver.disconnect();
        const start = performance.now();
        const duration = 1100;
        const animate = now => {
          const progress = clamp((now - start) / duration, 0, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          stat.textContent = `${Math.round(targetNumber * eased)}${suffix}`;
          if (progress < 1) requestAnimationFrame(animate);
        };
        requestAnimationFrame(animate);
      }, { threshold: 0.7 });
      numberObserver.observe(stat);
    });

    const serviceCards = document.querySelectorAll('.service-card');
    serviceCards.forEach((card, index) => {
      card.style.setProperty('--reveal-delay', `${index * 80}ms`);
    });

    const tiltableCards = document.querySelectorAll('.service-card, .industry-grid article');
    tiltableCards.forEach(card => {
      card.addEventListener('pointerenter', event => {
        if (event.pointerType === 'touch') return;
        card.classList.add('is-tilting');
      });
      card.addEventListener('pointermove', event => {
        if (event.pointerType === 'touch') return;
        const rect = card.getBoundingClientRect();
        const px = (event.clientX - rect.left) / rect.width;
        const py = (event.clientY - rect.top) / rect.height;
        card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
        card.style.setProperty('--tilt-x', `${(py - 0.5) * -6}deg`);
        card.style.setProperty('--tilt-y', `${(px - 0.5) * 6}deg`);
      });
      card.addEventListener('pointerleave', () => {
        card.classList.remove('is-tilting');
        card.style.setProperty('--tilt-x', '0deg');
        card.style.setProperty('--tilt-y', '0deg');
      });
    });
  }

  loadFrame(0).then(() => {
    drawFrame(0);
    currentIndex = 0;
    needsDraw = false;
    loader.classList.add('is-done');
    requestAnimationFrame(tick);
  });
})();
