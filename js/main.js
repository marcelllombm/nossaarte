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

  const facadePhoto = { category: 'Fachadas e letreiros', service: 'Fachadas e letreiros' };
  const studies = {
    impressao: { category: 'Impressão digital', service: 'Impressão digital', description: 'Tipografia expressiva e cores de alto contraste em uma campanha pensada para ocupar espaços. Uma possibilidade para banners, painéis e materiais promocionais.' },
    adesivacao: { category: 'Adesivação & envelopamento', service: 'Adesivação e envelopamento', description: 'Um conceito de envelopamento de frota que transforma o veículo em um ponto de contato com a marca. Formas contínuas e boa leitura para comunicar em movimento.' },
    sinalizacao: { category: 'Sinalização', service: 'Sinalização', description: 'Um sistema de orientação com placas em camadas, identificação de ambientes e hierarquia clara. Design integrado à arquitetura para tornar cada caminho mais simples.' }
  };
  const modal = $('#project-modal');
  const modalNote = $('.modal-note', modal);
  let modalTrigger = null;
  let modalService = '';
  $$('.project-open').forEach(button => button.addEventListener('click', () => {
    const isPhoto = Boolean(button.closest('.project-card--photo'));
    const project = isPhoto ? facadePhoto : studies[button.dataset.project];
    modalTrigger = button;
    modalService = project.service;
    const image = $('.project-image img', button);
    $('#modal-title').textContent = $('h3', button).textContent;
    $('#modal-category').textContent = project.category;
    $('#modal-description').textContent = project.description || $('.project-caption p', button).textContent;
    $('#modal-image').src = image.src;
    $('#modal-image').alt = image.alt;
    modalNote.hidden = isPhoto;
    modal.classList.toggle('project-modal--photo', isPhoto);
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

  function initHeroSlider() {
    const slides = $$('img', heroBackground);
    const controls = $('.hero-controls', hero);
    const playback = $('.hero-playback', controls);
    const thumbs = $('.hero-thumbs', controls);
    const status = $('.sr-only', controls);
    const progress = document.createElement('span');
    progress.className = 'hero-progress';
    let current = 0;
    let paused = motionPreference.matches;
    let visible = true;
    let timer;

    const buttons = slides.map((slide, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', `Mostrar ${slide.alt}, foto ${index + 1} de ${slides.length}`);
      const thumbnail = new Image();
      thumbnail.alt = '';
      thumbnail.fetchPriority = 'low';
      thumbnail.src = slide.src;
      button.append(thumbnail);
      button.addEventListener('click', () => show(index));
      thumbs.append(button);
      return button;
    });

    function syncPlayback() {
      playback.classList.toggle('is-paused', paused);
      playback.setAttribute('aria-label', paused ? 'Reproduzir apresentação' : 'Pausar apresentação');
      status.setAttribute('aria-live', paused ? 'polite' : 'off');
      if (paused || document.hidden || !visible) timer.pause();
      else timer.play();
    }

    function show(index) {
      buttons[current].removeAttribute('aria-current');
      current = (index + slides.length) % slides.length;
      const slide = slides[current];
      // Keep the last photo visible during a slow download or rapid navigation.
      function reveal() {
        if (slides[current] !== slide || !slide.naturalWidth) return;
        $('.is-active', heroBackground).classList.remove('is-active');
        slide.classList.add('is-active');
      }
      if (slide.complete) reveal();
      else slide.addEventListener('load', reveal, { once: true });

      buttons[current].setAttribute('aria-current', 'true');
      status.textContent = `${slide.alt}, ${current + 1} de ${slides.length}`;

      // A single clock keeps the progress bar and slide changes in sync, even after a pause.
      timer?.cancel();
      buttons[current].append(progress);
      timer = progress.animate({ transform: ['scaleX(0)', 'scaleX(1)'] }, 6000);
      timer.onfinish = () => show(current + 1);
      syncPlayback();
    }

    playback.addEventListener('click', () => {
      paused = !paused;
      syncPlayback();
    });
    $('.hero-prev', controls).addEventListener('click', () => show(current - 1));
    $('.hero-next', controls).addEventListener('click', () => show(current + 1));
    controls.addEventListener('focusin', event => {
      if (!controls.contains(event.relatedTarget) && event.target.matches(':focus-visible')) {
        paused = true;
        syncPlayback();
      }
    });
    controls.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      show(current + (event.key === 'ArrowLeft' ? -1 : 1));
      if (thumbs.contains(event.target)) buttons[current].focus();
    });

    let start;
    hero.addEventListener('touchstart', event => {
      start = event.touches.length === 1 && !event.target.closest('a, .layers-toggle') ? event.touches[0] : null;
    }, { passive: true });
    hero.addEventListener('touchend', event => {
      if (!start) return;
      const dx = event.changedTouches[0].clientX - start.clientX;
      const dy = event.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) show(current + (dx < 0 ? 1 : -1));
    }, { passive: true });

    motionPreference.addEventListener('change', () => {
      paused = motionPreference.matches;
      syncPlayback();
    });
    document.addEventListener('visibilitychange', syncPlayback);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        syncPlayback();
      }).observe(heroBackground);
    }
    show(0);
    controls.hidden = false;
  }

  if (heroBackground && Element.prototype.animate) initHeroSlider();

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
