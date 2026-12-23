function localTarget(anchor) {
  const href = anchor.getAttribute('href');
  if (!href) return null;
  if (href.startsWith('#')) return href;
  // Allow only the contact details explicitly provided for the footer.
  if (anchor.closest('.bio-footer-contact') && ['tel:+917948994429', 'mailto:contact@bioscanresearch.com'].includes(href)) return href;
  const url = new URL(href, location.href);
  if (url.origin === location.origin && url.pathname === '/') return url.hash || '#main';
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
  if (!hash || hash === '#main') return document.querySelector('header[data-framer-name="Hero"]');
  return document.getElementById(hash.slice(1));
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
  if (hash === '#main') window.scrollTo({ top: 0, behavior: 'smooth' });
  else section.scrollIntoView({ behavior: 'smooth', block: 'start' });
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

