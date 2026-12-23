/* Progressive enhancement: navigation, projects and quotes also have useful HTML fallbacks. */
(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const config = window.NOSSA_ARTE;
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const menu = $('#main-nav');

  if ('IntersectionObserver' in window) {
    const navObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        $$('a', menu).forEach(link => {
          if (link.hash === `#${entry.target.id}`) link.setAttribute('aria-current', 'page');
          else link.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-15% 0px -60% 0px' });
    ['inicio', 'servicos', 'diferenciais', 'portfolio', 'contato'].forEach(id => navObserver.observe(document.getElementById(id)));

    // Mantenha os links do rodapé acessíveis em telas estreitas.
    const floating = $('.floating-whatsapp');
    new IntersectionObserver(([entry]) => {
      floating.hidden = entry.isIntersecting;
    }).observe($('.site-footer'));
  }

  const partnersTrack = $('#partners-track');
  const partnersToggle = $('.partners-toggle');
  // The second copy closes the loop without repeating names for screen readers.
  const partnersCopy = $('.partners-list', partnersTrack).cloneNode(true);
  partnersCopy.setAttribute('aria-hidden', 'true');
  let partnersVisible = true;
  let partnersPaused = false;

  function syncPartners() {
    const running = !motionPreference.matches && partnersVisible && !partnersPaused && !document.hidden;
    partnersTrack.classList.toggle('is-running', running);
  }

  function updatePartnersMotion() {
    partnersToggle.hidden = motionPreference.matches;
    partnersTrack.classList.toggle('is-animated', !motionPreference.matches);
    if (motionPreference.matches) partnersCopy.remove();
    else partnersTrack.append(partnersCopy);
    syncPartners();
  }

  partnersToggle.addEventListener('click', () => {
    partnersPaused = !partnersPaused;
    partnersToggle.classList.toggle('is-paused', partnersPaused);
    const action = partnersPaused ? 'Continuar' : 'Pausar';
    partnersToggle.setAttribute('aria-label', `${action} animação dos parceiros`);
    $('span', partnersToggle).textContent = action;
    syncPartners();
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      partnersVisible = entry.isIntersecting;
      syncPartners();
    }).observe(partnersTrack);
  }
  document.addEventListener('visibilitychange', syncPartners);
  if (motionPreference.addEventListener) motionPreference.addEventListener('change', updatePartnersMotion);
  else motionPreference.addListener(updatePartnersMotion);
  updatePartnersMotion();

  function selectService(value) {
    $('#service').value = value;
    $('#service').dispatchEvent(new Event('change', { bubbles: true }));
  }
  $$('[data-service]').forEach(link => link.addEventListener('click', () => selectService(link.dataset.service)));

  // Accessible filter buttons retain keyboard focus; hidden projects leave the accessibility tree.
  const filters = $$('.filter-button');
  const cards = $$('.project-card');
  filters.forEach(button => button.addEventListener('click', () => {
    filters.forEach(filter => {
      const active = filter === button;
      filter.classList.toggle('active', active);
      filter.setAttribute('aria-pressed', String(active));
    });
    const visible = [];
    cards.forEach(card => {
      card.hidden = button.dataset.filter !== 'todos' && card.dataset.category !== button.dataset.filter;
      if (!card.hidden) visible.push(card);
    });
    $('#filter-status').textContent = `${visible.length} ${visible.length === 1 ? 'projeto disponível' : 'projetos disponíveis'}.`;
    if (window.gsap && !motionPreference.matches) {
      window.gsap.fromTo(visible, { autoAlpha: 0, y: 15 }, { autoAlpha: 1, y: 0, duration: .35, stagger: .06, overwrite: true, clearProps: 'all' });
    }
    window.ScrollTrigger?.refresh();
  }));

  const projectCategories = {
    fachadas: { category: 'Fachadas e letreiros', service: 'Fachadas e letreiros' },
    impressao: { category: 'Impressão digital', service: 'Impressão digital' },
    adesivacao: { category: 'Adesivação', service: 'Adesivação e envelopamento' },
    sinalizacao: { category: 'Sinalização', service: 'Sinalização' }
  };
  const modal = $('#project-modal');
  let modalTrigger = null;
  let modalService = '';
  $$('.project-open').forEach(button => button.addEventListener('click', () => {
    const card = button.closest('.project-card');
    const project = projectCategories[card.dataset.category];
    modalTrigger = button;
    modalService = project.service;
    const image = $('.project-image img', button);
    $('#modal-title').textContent = $('h3', button).textContent;
    $('#modal-category').textContent = project.category;
    $('#modal-description').textContent = $('.project-caption p', button).textContent;
    $('#modal-image').src = image.src;
    $('#modal-image').alt = image.alt;
    const isPortrait = Number(image.getAttribute('height')) > Number(image.getAttribute('width'));
    modal.classList.toggle('project-modal--portrait', isPortrait);
    if (typeof modal.showModal === 'function') {
      modal.showModal();
      document.body.classList.add('modal-open');
      $('.modal-close', modal).focus();
    } else {
      window.open(image.src, '_blank', 'noopener,noreferrer');
    }
  }));
  $('.modal-close', modal).addEventListener('click', () => modal.close());
  modal.addEventListener('click', event => {
    const bounds = modal.getBoundingClientRect();
    if (event.target === modal && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) modal.close();
  });
  modal.addEventListener('close', () => {
    document.body.classList.remove('modal-open');
    modalTrigger?.focus({ preventScroll: true });
  });
  $('#modal-cta').addEventListener('click', () => { selectService(modalService); modal.close(); });

  // No simulated delivery and no storage: visitors explicitly send the prepared message in WhatsApp.
  const form = $('#quote-form');
  const feedback = $('#form-feedback');
  const requiredFields = ['name', 'phone', 'service'].map(id => document.getElementById(id));
  $('.form-submit', form).disabled = false;
  function phoneDigits(value) {
    const digits = value.replace(/\D/g, '');
    return digits.startsWith('55') && digits.length > 11 ? digits.slice(2) : digits;
  }
  function fieldError(field) {
    if (field.id === 'name' && field.value.trim().length < 2) return 'Informe seu nome (pelo menos 2 caracteres).';
    if (field.id === 'phone' && !/^[1-9]\d\d{8,9}$/.test(phoneDigits(field.value))) return 'Informe um telefone com DDD e 10 ou 11 dígitos.';
    if (field.id === 'service' && !field.value) return 'Selecione um serviço ou escolha “Preciso de orientação”.';
    return '';
  }
  function validateField(field) {
    const error = fieldError(field);
    field.setAttribute('aria-invalid', String(Boolean(error)));
    document.getElementById(`${field.id}-error`).textContent = error;
    return !error;
  }
  requiredFields.forEach(field => {
    field.addEventListener('blur', () => { if (field.value || field.hasAttribute('aria-invalid')) validateField(field); });
    field.addEventListener('input', () => { if (field.getAttribute('aria-invalid') === 'true') validateField(field); });
    field.addEventListener('change', () => { if (field.hasAttribute('aria-invalid')) validateField(field); });
  });
  $('#phone').addEventListener('blur', event => {
    const digits = phoneDigits(event.target.value);
    if (/^\d{10,11}$/.test(digits)) {
      const middle = digits.length === 11 ? 7 : 6;
      event.target.value = `(${digits.slice(0, 2)}) ${digits.slice(2, middle)}-${digits.slice(middle)}`;
    }
  });
  ['input', 'change'].forEach(event => form.addEventListener(event, () => { feedback.hidden = true; }));
  form.addEventListener('submit', event => {
    event.preventDefault();
    const invalid = requiredFields.filter(field => !validateField(field));
    if (invalid.length) { feedback.hidden = true; invalid[0].focus(); return; }
    const data = new FormData(form);
    const message = [
      'Olá, Nossa Arte! Gostaria de solicitar um orçamento.',
      '',
      `Nome: ${String(data.get('name')).trim()}`,
      data.get('company')?.trim() ? `Empresa: ${data.get('company').trim()}` : '',
      `WhatsApp: ${String(data.get('phone')).trim()}`,
      `Serviço: ${data.get('service')}`,
      data.get('message')?.trim() ? `\nMinha ideia: ${data.get('message').trim()}` : ''
    ].filter((line, index) => line || index === 1).join('\n');
    $('#quote-whatsapp').href = config.whatsappURL(message);
    feedback.hidden = false;
    $('#quote-whatsapp').focus({ preventScroll: true });
    feedback.scrollIntoView({ behavior: motionPreference.matches ? 'instant' : 'smooth', block: 'nearest' });
    window.ScrollTrigger?.refresh();
  });

  const hero = $('.hero');
  const heroBackground = $('.hero-slides', hero);

  // Move the whole photo stack together during a crossfade.
  if (window.gsap && heroBackground) {
    const { gsap } = window;
    const backgroundMedia = gsap.matchMedia();
    backgroundMedia.add('(min-width: 651px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
      gsap.set(heroBackground, { x: 0, y: 0 });
      const moveX = gsap.quickTo(heroBackground, 'x', { duration: .8, ease: 'power3.out' });
      const moveY = gsap.quickTo(heroBackground, 'y', { duration: .8, ease: 'power3.out' });

      function moveBackground(event) {
        if (event.pointerType !== 'mouse') return;
        const bounds = hero.getBoundingClientRect();
        const x = Math.max(-1, Math.min(1, (event.clientX - bounds.left) / bounds.width * 2 - 1));
        const y = Math.max(-1, Math.min(1, (event.clientY - bounds.top) / bounds.height * 2 - 1));
        moveX(x * 28);
        moveY(y * 18);
      }

      function resetBackground() {
        moveX(0);
        moveY(0);
      }

      hero.addEventListener('pointermove', moveBackground, { passive: true });
      hero.addEventListener('pointerleave', resetBackground);
      hero.addEventListener('pointercancel', resetBackground);
      window.addEventListener('blur', resetBackground);
      return () => {
        hero.removeEventListener('pointermove', moveBackground);
        hero.removeEventListener('pointerleave', resetBackground);
        hero.removeEventListener('pointercancel', resetBackground);
        window.removeEventListener('blur', resetBackground);
      };
    });
  }

  // Content is visible by default. CDN failure never blocks reading or conversion.
  if (window.gsap && window.ScrollTrigger) {
    const { gsap, ScrollTrigger } = window;
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const intro = gsap.timeline({ defaults: { ease: 'power3.out', duration: .85 } });
      intro.from('.hero h1 > span', { autoAlpha: 0, y: 28, stagger: .09 }, .12)
        .from('.hero-description, .hero-actions, .hero-proof', { autoAlpha: 0, y: 16, stagger: .1 }, .4)
        .from('.hero-visual', { autoAlpha: 0, y: 20, duration: 1.1 }, .2);
      $$('.reveal').forEach(element => {
        gsap.from(element, { autoAlpha: 0, y: 22, duration: .7, ease: 'power2.out', scrollTrigger: { trigger: element, start: 'top 93%', once: true } });
      });
    });
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
  }
})();
