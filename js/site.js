/* Navegação e contato compartilhados pelas páginas da Nossa Arte. */
(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const config = window.NOSSA_ARTE;

  // A single source of truth for business information; unconfirmed details stay hidden.
  $$('[data-whatsapp]').forEach(link => { link.href = config.whatsappURL(config.greeting); });
  $$('[data-phone-link]').forEach(link => {
    link.textContent = config.phoneDisplay;
    link.href = `tel:+${config.whatsapp}`;
  });
  $$('[data-hours]').forEach(element => { element.textContent = config.hours; });
  if (config.address) $$('[data-address]').forEach(element => { element.textContent = config.address; });
  if ($('#instagram-link') && config.instagram && /^https:\/\/(www\.)?instagram\.com\//.test(config.instagram)) {
    $('#instagram-link').href = config.instagram;
    $('#instagram-link').hidden = false;
  }
  $('#year').textContent = new Date().getFullYear();

  const header = $('#site-header');
  const menu = $('#main-nav');
  const menuToggle = $('.menu-toggle');
  const mobile = window.matchMedia('(max-width: 650px)');
  function setMenu(open, restoreFocus = false) {
    menu.classList.toggle('is-open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    menu.inert = mobile.matches && !open;
    if (restoreFocus) menuToggle.focus();
  }
  setMenu(false);
  menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
  if (mobile.addEventListener) mobile.addEventListener('change', () => setMenu(false));
  else mobile.addListener(() => setMenu(false));
  $$('a', menu).forEach(link => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('click', event => { if (!header.contains(event.target)) setMenu(false); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.classList.contains('is-open')) setMenu(false, true);
    if (event.key === 'Tab' && mobile.matches && menu.classList.contains('is-open')) {
      const links = $$('a', menu);
      if (event.shiftKey && document.activeElement === links[0]) { event.preventDefault(); menuToggle.focus(); }
      else if (!event.shiftKey && document.activeElement === menuToggle) { event.preventDefault(); links[0].focus(); }
      else if (!event.shiftKey && document.activeElement === links.at(-1)) { event.preventDefault(); menuToggle.focus(); }
    }
  });
  const updateHeader = () => header.classList.toggle('scrolled', window.scrollY > 12);
  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();
})();
