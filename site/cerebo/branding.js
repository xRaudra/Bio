import { applyRollingText } from './link-motion.js';
const footerGroups = [
  { target: 'Navigation', title: 'Navigation', items: [['Home', '#main'], ['About Us', '#about-us']] },
  { target: 'Documentation', title: 'Product', items: [['CEREBO®', '#cerebo-showcase'], ['Technology & Research', '#technology-research']] },
  { target: 'Other Pages', title: 'Explore', items: [['Who we serve?', '#who-we-serve'], ['Resources', '#resources']] },
  { target: 'Social Connects', title: 'Contact', items: [['Contact us', '#contact-us']] },
];

function updateFooter(footer) {
  if (footer.dataset.bioscanFooter === 'true') return;
  const logo = footer.querySelector('figure[data-framer-name="Logo"] img');
  if (logo) {
    logo.src = '/cerebo/assets/bioscan-logo.webp';
    logo.removeAttribute('srcset');
    logo.alt = 'Bioscan Research';
  }
  for (const group of footerGroups) {
    const column = footer.querySelector(`[data-framer-name="${group.target}"]`);
    if (!column) continue;
    const title = column.querySelector('p');
    if (title) title.textContent = group.title;
    const list = column.querySelector('nav');
    if (!list) continue;
    list.classList.add('bio-footer-links');
    list.replaceChildren(...group.items.map(([label, href]) => {
      const item = document.createElement(href ? 'a' : 'span');
      item.textContent = label;
      if (href) item.href = href;
      else { item.setAttribute('aria-disabled', 'true'); item.title = 'Planned page'; }
      applyRollingText(item);
      return item;
    }));
  }
  const credit = footer.querySelector('.framer-1rwiudr');
  if (credit) {
    const item = document.createElement('a');
    item.href = '#cerebo-showcase';
    item.textContent = 'Explore CEREBO®';
    item.className = 'bio-footer-credit';
    applyRollingText(item);
    credit.replaceChildren(item);
  }
  footer.dataset.bioscanFooter = 'true';
}

export function mountBranding() {
  const root = document.getElementById('main');
  if (!root) return;
  const refresh = () => root.querySelectorAll('footer').forEach(updateFooter);
  refresh();
  new MutationObserver(refresh).observe(root, { childList: true, subtree: true });
}
