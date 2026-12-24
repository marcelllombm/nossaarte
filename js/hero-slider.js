/* The carousel starts independently of the animation libraries and the 3D scene. */
(() => {
  'use strict';
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const images = Array.from(hero.querySelectorAll('.hero-slides img'));
  const controls = hero.querySelector('.hero-controls');
  if (!images.length || !controls) return;

  const playback = controls.querySelector('.hero-playback');
  const thumbs = controls.querySelector('.hero-thumbs');
  const status = controls.querySelector('.sr-only');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 6000;
  const items = [];
  let current;
  let paused = motion.matches;
  let visible = true;
  let timer = null;
  let started;
  let remaining = duration;
  controls.style.setProperty('--slide-duration', duration + 'ms');

  // A browser timer drives the slides even when animations are unavailable or suspended.
  function syncPlayback() {
    const running = !paused && visible && !document.hidden && items.length > 1;
    controls.classList.toggle('is-running', running);
    playback.classList.toggle('is-paused', paused);
    playback.setAttribute('aria-label', paused ? 'Reproduzir apresentação' : 'Pausar apresentação');
    status.setAttribute('aria-live', paused ? 'polite' : 'off');
    if (running && timer === null) {
      started = performance.now();
      timer = setTimeout(() => advance(1), remaining);
    } else if (!running && timer !== null) {
      clearTimeout(timer);
      timer = null;
      remaining = Math.max(0, remaining - (performance.now() - started));
    }
  }

  function reveal(item) {
    if (item !== current || !item.image.naturalWidth) return;
    images.forEach(image => image.classList.toggle('is-active', image === item.image));
  }

  function updateStatus() {
    status.textContent = current ? `${current.image.alt}, ${items.indexOf(current) + 1} de ${items.length}` : '';
  }

  function select(item) {
    if (item === current) return;
    if (current) current.button.removeAttribute('aria-current');
    current = item;
    if (item) {
      reveal(item);
      item.button.setAttribute('aria-current', 'true');
    }
    updateStatus();
    clearTimeout(timer);
    timer = null;
    remaining = duration;
    syncPlayback();
  }

  function advance(direction) {
    const index = items.indexOf(current);
    select(items[(index + direction + items.length) % items.length]);
  }

  function updateControls() {
    controls.hidden = items.length < 2;
    items.forEach(({ button, image }, index) => {
      button.setAttribute('aria-label', `Mostrar ${image.alt}, foto ${index + 1} de ${items.length}`);
    });
  }

  images.forEach(image => {
    if (image.complete && !image.naturalWidth) return;
    const button = document.createElement('button');
    const item = { image, button };
    items.push(item);
    button.type = 'button';
    const thumbnail = new Image();
    thumbnail.alt = '';
    thumbnail.fetchPriority = 'low';
    // Reuse the file chosen by <picture> instead of fetching the desktop photo on mobile.
    function syncThumbnail() {
      const source = image.currentSrc || image.src;
      if (thumbnail.src !== source) thumbnail.src = source;
      reveal(item);
    }
    if (image.complete) syncThumbnail();
    image.addEventListener('load', syncThumbnail);
    button.appendChild(thumbnail);
    button.addEventListener('click', () => select(item));
    thumbs.appendChild(button);

    // A late image must not replace a newer selection. Skip any failed photos.
    image.addEventListener('error', () => {
      const index = items.indexOf(item);
      items.splice(index, 1);
      button.remove();
      updateControls();
      if (item === current) select(items[index] || items[0]);
      else {
        updateStatus();
        syncPlayback();
      }
    }, { once: true });
  });
  updateControls();
  select(items[0]);
  if (items.length < 2) return;

  playback.addEventListener('click', () => {
    paused = !paused;
    syncPlayback();
  });
  controls.querySelector('.hero-prev').addEventListener('click', () => advance(-1));
  controls.querySelector('.hero-next').addEventListener('click', () => advance(1));
  controls.addEventListener('focusin', event => {
    if (!controls.contains(event.relatedTarget) && window.CSS && CSS.supports('selector(:focus-visible)')
        && event.target.matches(':focus-visible')) {
      paused = true;
      syncPlayback();
    }
  });
  controls.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    advance(event.key === 'ArrowLeft' ? -1 : 1);
    if (thumbs.contains(event.target)) current.button.focus();
  });

  let start;
  hero.addEventListener('touchstart', event => {
    start = event.touches.length === 1 && !event.target.closest('a, .scene-controls') ? event.touches[0] : null;
  }, { passive: true });
  hero.addEventListener('touchcancel', () => { start = null; }, { passive: true });
  hero.addEventListener('touchend', event => {
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) advance(dx < 0 ? 1 : -1);
  }, { passive: true });

  function updateMotion() {
    paused = motion.matches;
    syncPlayback();
  }
  if (motion.addEventListener) motion.addEventListener('change', updateMotion);
  else motion.addListener(updateMotion);
  document.addEventListener('visibilitychange', syncPlayback);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncPlayback();
    }).observe(hero);
  }
})();
