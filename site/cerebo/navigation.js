import { applyRollingText } from './link-motion.js';
import { mountMegaMenu } from './mega-menu.js';
export function mountNavigation() {
  const nav = document.createElement('nav');
  nav.className = 'bio-nav';
  nav.setAttribute('aria-label', 'Main navigation');
  nav.innerHTML = `
    <a href="#main" class="bio-home" aria-label="Bioscan Research home"><img src="/cerebo/assets/bioscan-logo.webp" width="500" height="210" alt="Bioscan Research"></a>
    <button class="bio-menu-toggle" type="button" aria-label="Open navigation" aria-expanded="false" aria-controls="bio-nav-links"><span class="bio-hamburger" aria-hidden="true"><span></span><span></span><span></span></span></button>
    <ul id="bio-nav-links" class="bio-nav-links" data-open="false">
      <li><button type="button" class="bio-menu-trigger bio-product" data-mega-group="cerebo" aria-expanded="false" aria-controls="bio-mega-menu">CEREBO<sup>®</sup></button></li>
      <li><button type="button" class="bio-menu-trigger" data-mega-group="about" aria-expanded="false" aria-controls="bio-mega-menu">About Us</button></li>
      <li><button type="button" class="bio-menu-trigger" data-mega-group="technology" aria-expanded="false" aria-controls="bio-mega-menu">Technology &amp; Research</button></li>
      <li><button type="button" class="bio-menu-trigger" data-mega-group="audiences" aria-expanded="false" aria-controls="bio-mega-menu">Who we serve?</button></li>
      <li><button type="button" class="bio-menu-trigger" data-mega-group="resources" aria-expanded="false" aria-controls="bio-mega-menu">Resources</button></li>
      <li><button type="button" class="bio-menu-trigger" data-mega-group="contact" aria-expanded="false" aria-controls="bio-mega-menu">Contact us</button></li>
      <li><a class="bio-demo-link" data-enquiry-purpose="demo" href="#book-demo">Book a Demo</a></li>
    </ul>`;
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
  document.body.append(nav);
}

