import { applyRollingText } from './link-motion.js';
import { mountMegaMenu } from './mega-menu.js?v=section-links-2';
export function mountNavigation() {
  const nav = document.querySelector('.bio-nav');
  if (!nav || nav.dataset.initialized) return;
  nav.dataset.initialized = 'true';
  const menu = nav.querySelector('.bio-menu-toggle');
  const links = nav.querySelector('.bio-nav-links');
  links.querySelectorAll(':scope > li > a, :scope > li > button').forEach(applyRollingText);
  const compact = matchMedia('(max-width: 1240px)');
  const mega = mountMegaMenu(nav, links, compact);
  function setOpen(open) {
    if (!open) mega.close();
    links.dataset.open = String(open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
  }
  menu.addEventListener('click', () => setOpen(links.dataset.open !== 'true'));
  window.addEventListener('click', event => {
    if (event.target.closest('.bio-mega-item, .bio-demo-link')) setOpen(false);
  }, { capture: true });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mega.isOpen()) mega.close(true);
    else if (event.key === 'Escape' && links.dataset.open === 'true') { setOpen(false); menu.focus(); }
  });
  document.addEventListener('pointerdown', event => { if (!nav.contains(event.target)) setOpen(false); });
  compact.addEventListener('change', () => setOpen(false));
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
    if (compact.matches && links.dataset.open === 'true') return;
    if (currentY < 80 || direction < 0 && anchorY - currentY >= 8) {
      nav.dataset.hidden = 'false';
    } else if (direction > 0 && currentY - anchorY >= 8 && !nav.querySelector(':focus-visible')) {
      setOpen(false);
      nav.dataset.hidden = 'true';
    }
  }, { passive: true });
  nav.addEventListener('focusin', () => { nav.dataset.hidden = 'false'; });

}

