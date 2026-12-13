
/* MANHATTAN PRO — Motion director. Sin dependencias externas. */
(() => {
  'use strict';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const header = document.querySelector('.site-header');
  const root = document.documentElement;

  // Barra de progreso de lectura.
  const progress = document.createElement('div');
  progress.className = 'mp-scroll-progress';
  progress.setAttribute('aria-hidden','true');
  progress.innerHTML = '<span></span>';
  document.body.appendChild(progress);

  // Luz ambiental muy sutil, solo en dispositivos con cursor.
  if (!coarsePointer && !reduceMotion) {
    const glow = document.createElement('div');
    glow.className = 'mp-cursor-glow';
    glow.setAttribute('aria-hidden','true');
    document.body.appendChild(glow);
    let pointerFrame = 0;
    window.addEventListener('pointermove', event => {
      if (pointerFrame) return;
      pointerFrame = requestAnimationFrame(() => {
        glow.style.left = event.clientX + 'px';
        glow.style.top = event.clientY + 'px';
        document.body.classList.add('mp-pointer-active');
        pointerFrame = 0;
      });
    }, {passive:true});
    document.addEventListener('pointerleave', () => document.body.classList.remove('mp-pointer-active'));
  }

  const updateScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min(100, Math.max(0, window.scrollY / max * 100)) : 0;
    root.style.setProperty('--mp-motion-progress', pct.toFixed(2) + '%');
    if (header) header.classList.toggle('mp-scrolled', window.scrollY > 48);
  };
  window.addEventListener('scroll', updateScroll, {passive:true});
  updateScroll();

  if (reduceMotion) return;

  // Revelado progresivo de secciones y bloques importantes.
  const revealTargets = document.querySelectorAll(
    'main > section:not(.hero), main section > .section-label, .intro-grid, .services-grid, .service-card, .gear-heading, .gear-card, .dc-service-card, .dc-value-card, .dc-step, .process-grid, .statement-content, .contact-grid, footer'
  );
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('mp-in-view');
        obs.unobserve(entry.target);
      });
    }, {threshold:0.12, rootMargin:'0px 0px -45px 0px'});
    revealTargets.forEach((el,index) => {
      if (el.closest('#auth-modal')) return;
      el.classList.add('mp-reveal');
      el.style.setProperty('--mp-reveal-delay', (index % 5) * 75 + 'ms');
      observer.observe(el);
    });
  }

  // Inclinación 3D ligera en tarjetas. Se desactiva en pantallas táctiles.
  if (!coarsePointer) {
    const cards = document.querySelectorAll('.service-card,.gear-card,.dc-service-card,.dc-value-card,.dc-step,.process-card,.value-card,.feature-card');
    cards.forEach(card => {
      card.addEventListener('pointermove', event => {
        const r = card.getBoundingClientRect();
        const x = (event.clientX - r.left) / r.width;
        const y = (event.clientY - r.top) / r.height;
        const tiltX = (0.5 - y) * 3.2;
        const tiltY = (x - 0.5) * 3.2;
        card.style.setProperty('--mp-tilt-x', tiltX.toFixed(2) + 'deg');
        card.style.setProperty('--mp-tilt-y', tiltY.toFixed(2) + 'deg');
        card.style.setProperty('--mp-glow-x', (x * 100).toFixed(1) + '%');
        card.style.setProperty('--mp-glow-y', (y * 100).toFixed(1) + '%');
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--mp-tilt-x','0deg');
        card.style.setProperty('--mp-tilt-y','0deg');
      });
    });
  }

  // Destello/ripple discreto al pulsar botones y enlaces de acción.
  document.addEventListener('click', event => {
    const target = event.target.closest('.button,.nav-cta,.mp-launcher,.mp-next');
    if (!target || target.disabled) return;
    const rect = target.getBoundingClientRect();
    const ripple = document.createElement('span');
    const size = Math.max(rect.width, rect.height) * 1.15;
    ripple.className = 'mp-ripple';
    ripple.style.width = ripple.style.height = size + 'px';
    ripple.style.left = (event.clientX - rect.left - size / 2) + 'px';
    ripple.style.top = (event.clientY - rect.top - size / 2) + 'px';
    target.appendChild(ripple);
    window.setTimeout(() => ripple.remove(), 700);
  });

  // Parallax mínimo en el hero para aportar profundidad sin distraer.
  const hero = document.querySelector('.hero,.dc-hero');
  if (hero && !coarsePointer) {
    let raf = 0;
    window.addEventListener('pointermove', event => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        const x = (event.clientX / window.innerWidth - .5) * 8;
        const y = (event.clientY / window.innerHeight - .5) * 6;
        hero.style.setProperty('--mp-parallax-x', x.toFixed(2) + 'px');
        hero.style.setProperty('--mp-parallax-y', y.toFixed(2) + 'px');
        raf = 0;
      });
    }, {passive:true});
    hero.style.backgroundPosition = 'calc(50% + var(--mp-parallax-x, 0px)) calc(50% + var(--mp-parallax-y, 0px))';
  }
})();
