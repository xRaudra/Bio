import { applyRollingText } from './link-motion.js';
export function mountNavigation() {
  const nav = document.createElement('nav');
  nav.className = 'bio-nav';
  nav.setAttribute('aria-label', 'Main navigation');
  nav.innerHTML = `
    <a href="#main" class="bio-home" aria-label="Bioscan Research home"><img src="/cerebo/assets/bioscan-logo.webp" width="500" height="210" alt="Bioscan Research"></a>
    <button class="bio-menu-toggle" type="button" aria-label="Open navigation" aria-expanded="false" aria-controls="bio-nav-links">⋮</button>
    <ul id="bio-nav-links" class="bio-nav-links" data-open="false">
      <li><a class="bio-product" aria-label="CEREBO®" href="#cerebo-showcase">CEREBO<sup>®</sup></a></li>
      <li><span aria-disabled="true" title="Planned page">About Us</span></li>
      <li><span aria-disabled="true" title="Planned page">Technology &amp; Research</span></li>
      <li><span aria-disabled="true" title="Planned page">Who we serve?</span></li>
      <li><span aria-disabled="true" title="Planned page">Resources</span></li>
      <li><span class="bio-contact" aria-disabled="true" title="Planned page">Contact us</span></li>
    </ul>`;
  const menu = nav.querySelector('.bio-menu-toggle');
  const links = nav.querySelector('.bio-nav-links');
  links.querySelectorAll('li > a, li > span').forEach(applyRollingText);
  function setOpen(open) {
    links.dataset.open = String(open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    menu.textContent = open ? '✕' : '⋮';
  }
  menu.addEventListener('click', () => setOpen(links.dataset.open !== 'true'));
  links.addEventListener('click', event => { if (event.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && links.dataset.open === 'true') { setOpen(false); menu.focus(); } });
  document.addEventListener('pointerdown', event => { if (!nav.contains(event.target)) setOpen(false); });
  matchMedia('(max-width: 1090px)').addEventListener('change', () => setOpen(false));
  let previousY = Math.max(0, window.scrollY);
  let anchorY = previousY;
  let direction = 0;
  window.addEventListener('scroll', () => {
    const currentY = Math.max(0, window.scrollY);
    const nextDirection = Math.sign(currentY - previousY);
    if (nextDirection && nextDirection !== direction) {
      direction = nextDirection;
      anchorY = previousY;
    }
    previousY = currentY;
    if (currentY < 80 || direction < 0 && anchorY - currentY >= 8) {
      nav.dataset.hidden = 'false';
    } else if (direction > 0 && currentY - anchorY >= 8 && !nav.querySelector(':focus-visible')) {
      setOpen(false);
      nav.dataset.hidden = 'true';
    }
  }, { passive: true });
  nav.addEventListener('focusin', () => { nav.dataset.hidden = 'false'; });
  document.body.append(nav);
}
