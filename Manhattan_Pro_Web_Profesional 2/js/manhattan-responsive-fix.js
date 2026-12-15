/* MANHATTAN PRO — menú móvil unificado para las cinco páginas */
(() => {
  'use strict';
  const header = document.querySelector('.site-header');
  const button = header?.querySelector('.menu-toggle');
  const nav = header?.querySelector('nav#nav, nav');
  if (!header || !button || !nav) return;

  button.id ||= 'menu-toggle';
  nav.id ||= 'nav';
  button.type = 'button';
  button.setAttribute('aria-controls', nav.id);
  button.setAttribute('aria-expanded', 'false');
  button.setAttribute('aria-label', 'Abrir menú');

  const isMobile = () => window.matchMedia('(max-width: 800px)').matches;
  const closeMenu = () => {
    nav.classList.remove('open');
    button.setAttribute('aria-expanded', 'false');
    button.setAttribute('aria-label', 'Abrir menú');
  };
  const toggleMenu = () => {
    if (!isMobile()) return;
    const opened = !nav.classList.contains('open');
    nav.classList.toggle('open', opened);
    button.setAttribute('aria-expanded', String(opened));
    button.setAttribute('aria-label', opened ? 'Cerrar menú' : 'Abrir menú');
  };

  // Captura el clic una sola vez y evita conflictos con handlers antiguos.
  button.addEventListener('click', event => {
    event.preventDefault();
    event.stopPropagation();
    toggleMenu();
  });
  nav.addEventListener('click', event => {
    if (event.target.closest('a,button:not(.menu-toggle)')) closeMenu();
  });
  document.addEventListener('click', event => {
    if (isMobile() && nav.classList.contains('open') && !header.contains(event.target)) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeMenu();
  });
  window.addEventListener('resize', () => { if (!isMobile()) closeMenu(); }, {passive:true});
  closeMenu();

  const year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());
})();
