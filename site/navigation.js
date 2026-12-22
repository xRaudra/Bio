// The scope is the homepage. Preserve the destination of links to the original
// site's other pages without loading an unpublished local Framer route bundle.
const referenceOrigin = 'https://geniai.framer.website';
const externalRoutes = new Set(['/about', '/features', '/pricing', '/contact', '/changelog', '/404', '/policies/privacy-and-policy', '/policies/terms-and-conditions']);

function externalizeLink(event) {
  const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
  if (!anchor) return;
  const url = new URL(anchor.href, location.href);
  if (![location.origin, referenceOrigin].includes(url.origin) || !externalRoutes.has(url.pathname)) return;
  anchor.href = new URL(url.pathname + url.search + url.hash, referenceOrigin).href;
  if (event.type === 'click') event.stopImmediatePropagation();
}

// Keep the browser's normal navigation and modifier-key behavior. Framer's
// client-side router remains available for homepage-local actions.
document.addEventListener('click', externalizeLink, true);
document.addEventListener('contextmenu', externalizeLink, true);
