/* ---------- JavaScript scrollytelling completed with the help of Claude ---------- */


(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const content = document.getElementById('content');
  const hero = document.querySelector('.hero');
  if (!content) return;

  /* ---------- 1. Progress bar + chapter label ---------- */
  const bar = document.createElement('div');
  bar.id = 'progress-bar';
  document.body.appendChild(bar);

  const label = document.createElement('div');
  label.id = 'chapter-label';
  label.setAttribute('aria-hidden', 'true');
  document.body.appendChild(label);

  const chapters = Array.from(content.querySelectorAll('[data-chapter]'));
  let currentChapter = '';

  /* ---------- 2. Wrap images + captions in figures ---------- */
  const frames = [];
  content.querySelectorAll(':scope > img').forEach((img) => {
    const next = img.nextElementSibling;
    const cap = next && next.tagName === 'P' ? next : null;

    const fig = document.createElement('figure');
    fig.className = 'story-figure';
    const frame = document.createElement('div');
    frame.className = 'frame';

    img.replaceWith(fig);
    frame.appendChild(img);
    fig.appendChild(frame);

    if (cap) {
      cap.textContent = cap.textContent.replace(/^caption:\s*/i, '');
      cap.classList.add('caption');
      fig.appendChild(cap);
    }
    frames.push({ img, frame });
  });

  /* ---------- 3. Reveal on scroll NOT EVERY PARAGRAPH---------- */
  const targets = content.querySelectorAll(
  ':scope > figure, :scope > blockquote, :scope > div[id^="datawrapper"], :scope > iframe'
);

  if (!reduceMotion && 'IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    );
    targets.forEach((el) => {
      el.classList.add('reveal');
      revealObserver.observe(el);
    });
  }

  /* ---------- 4. Count-up numbers ---------- */
  function countUp(el) {
    const end = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || '0', 10);
    const suffix = el.dataset.suffix || '';
    const duration = 1600;
    const start = performance.now();

    function frame(now) {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3); // ease-out
      el.textContent = (end * eased).toFixed(decimals) + suffix;
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  const stats = content.querySelectorAll('[data-count]');
  if (!reduceMotion && 'IntersectionObserver' in window) {
    const statObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            countUp(entry.target);
            statObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.6 }
    );
    stats.forEach((el) => statObserver.observe(el));
  }

  /* ---------- 5. Scroll-driven updates ---------- */
  let ticking = false;

  function update() {
    const y = window.scrollY;
    const vh = window.innerHeight;
    const max = document.documentElement.scrollHeight - vh;

    // progress bar
    bar.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';

    // hero fades and lifts as you scroll away
    if (hero && !reduceMotion) {
      const h = hero.offsetHeight;
      if (y <= h) {
        hero.style.setProperty('--hero-fade', Math.max(0, 1 - (y / h) * 1.4).toFixed(3));
        hero.style.setProperty('--hero-lift', (-y * 0.15).toFixed(1) + 'px');
      }
    }

    // image parallax
    frames.forEach(({ img, frame }) => {
  if (img.hasAttribute('data-static')) return;
  const r = frame.getBoundingClientRect();
  if (r.bottom < 0 || r.top > vh) return;
  let p = (r.top + r.height / 2 - vh / 2) / vh;
  p = Math.max(-1, Math.min(1, p));
  img.style.transform = 'translate3d(0,' + (p * -30).toFixed(1) + 'px,0) scale(1.2)';
});

    // chapter label
    let active = '';
    chapters.forEach((c) => {
      if (c.getBoundingClientRect().top < vh * 0.5) active = c.dataset.chapter;
    });
    const pastHero = hero ? y > hero.offsetHeight * 0.8 : y > 200;
    label.classList.toggle('visible', pastHero && !!active);
    if (active && active !== currentChapter) {
      currentChapter = active;
      label.textContent = active;
    }

    ticking = false;
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('load', update);
  update();
})();