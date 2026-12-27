import { applyRollingText } from './link-motion.js';
import { mountMegaMenu } from './mega-menu.js?v=nav-impact-14';
export function mountNavigation() {
  const nav = document.querySelector('.bio-nav');
  if (!nav || nav.dataset.initialized) return;
  nav.dataset.initialized = 'true';
  const menu = nav.querySelector('.bio-menu-toggle');
  const links = nav.querySelector('.bio-nav-links');
  links.querySelectorAll(':scope > li > a, :scope > li > button').forEach(applyRollingText);
  const compact = matchMedia('(max-width: 1240px)');
  const mega = mountMegaMenu(nav, links, compact);
  nav.querySelector('.bio-nav-book-cta')?.addEventListener('pointerenter', () => { if (!compact.matches) mega.close(); });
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
  nav.dataset.hidden = 'false';
  const firstSection = document.getElementById('awards-honours');
  const footer = document.querySelector('footer.bio-compact-footer');
  let frame = 0;
  let previousY = Math.max(0, window.scrollY);
  let anchorY = previousY;
  let direction = 0;
  function refreshSurface() {
    // Use the fixed header's untransformed height: hiding must not alter the background threshold.
    const headerMid = nav.offsetHeight * .5;
    nav.dataset.glass = String(!!firstSection && firstSection.getBoundingClientRect().top <= headerMid);
    nav.dataset.surface = footer && footer.getBoundingClientRect().top <= headerMid ? 'dark' : 'light';
  }
  function update() {
    frame = 0;
    refreshSurface();
    const currentY = Math.max(0, window.scrollY);
    const nextDirection = Math.sign(currentY - previousY);
    if (nextDirection && direction !== nextDirection) {
      direction = nextDirection;
      anchorY = previousY;
    }
    previousY = currentY;
    if (currentY <= 12 || (compact.matches && links.dataset.open === 'true') || nav.querySelector(':focus-visible')) {
      nav.dataset.hidden = 'false';
      anchorY = currentY;
      return;
    }
    if (direction < 0 && anchorY - currentY >= 10) {
      nav.dataset.hidden = 'false';
    } else if (direction > 0 && currentY - anchorY >= 12) {
      setOpen(false);
      nav.dataset.hidden = 'true';
    }
  }
  function scheduleUpdate() { if (!frame) frame = requestAnimationFrame(update); }
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate, { passive: true });
  window.addEventListener('load', scheduleUpdate, { once: true });
  nav.addEventListener('focusin', () => { nav.dataset.hidden = 'false'; });
  refreshSurface();

}

