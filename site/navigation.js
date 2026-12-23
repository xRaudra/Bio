const sections = {
  '#about': 'Empowering Every User',
  '#features': 'Unlock the Power of Gen AI',
  '#pricing': 'Innovative Pricing for Modern Needs',
  '#contact': 'Start Your Geni AI Journey Today',
  '#download': 'Start Your Geni AI Journey Today',
};

const routeTargets = {
  '/': '#main',
  '/about': '#about',
  '/features': '#features',
  '/pricing': '#pricing',
  '/contact': '#contact',
};

function localTarget(anchor) {
  const href = anchor.getAttribute('href');
  if (!href) return null;
  if (href.startsWith('#')) return href;
  // Allow only the contact details explicitly provided for the footer.
  if (anchor.closest('.bio-footer-contact') && ['tel:+917948994429', 'mailto:contact@bioscanresearch.com'].includes(href)) return href;
  const url = new URL(href, location.href);
  if (url.origin === location.origin) return routeTargets[url.pathname] || '#unavailable';
  if (/apple\.com|appstore\.com|googleplay\.com/.test(url.hostname)) return '#download';
  if (/framer\.com/.test(url.hostname) && anchor.textContent.trim() === 'Get Started') return '#download';
  return '#unavailable';
}

function normalizeLink(anchor) {
  const target = localTarget(anchor);
  if (!target) return;
  if (anchor.getAttribute('href') !== target) anchor.setAttribute('href', target);
  if (anchor.hasAttribute('target')) anchor.removeAttribute('target');
  if (target === '#unavailable') anchor.setAttribute('aria-disabled', 'true');
}

function findSection(hash) {
  const title = sections[hash];
  if (!title) return document.getElementById(hash.slice(1));
  return [...document.querySelectorAll('h1,h2')].find(heading =>
    heading.textContent.trim() === title && heading.getBoundingClientRect().height > 0
  );
}

function activate(event) {
  const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (!anchor) return;
  normalizeLink(anchor);
  const hash = anchor.getAttribute('href');
  if (!hash?.startsWith('#')) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (hash === '#unavailable') return;
  const section = findSection(hash);
  if (!section) return;
  history.pushState(null, '', hash);
  section.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function synchronizeLinks() {
  document.querySelectorAll('a[href]').forEach(normalizeLink);
}

document.addEventListener('click', activate, true);
document.addEventListener('auxclick', activate, true);
document.addEventListener('contextmenu', event => {
  const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (anchor) normalizeLink(anchor);
}, true);
synchronizeLinks();
new MutationObserver(synchronizeLinks).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['href'] });
window.addEventListener('hashchange', () => findSection(location.hash)?.scrollIntoView());
window.addEventListener('load', () => { if (location.hash) findSection(location.hash)?.scrollIntoView(); });
