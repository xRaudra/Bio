import { applyRollingText } from './link-motion.js';
const footerGroups = [
  { title: 'Company', links: [['Home','#main'],['About Us','#about-us'],['Who we serve','#who-we-serve'],['Resources','#resources']] },
  { title: 'Product', links: [['CEREBO®','#cerebo-showcase'],['Technology','#technology-research'],['Clinical Evidence','#clinical-evidence'],['Book a Demo','#book-demo']] }
];

function mountContactDetails(footer) {
  const column = footer.querySelector('.framer-12dz93n');
  if (!column || column.querySelector('.bio-footer-contact')) return;
  const details = document.createElement('div');
  details.className = 'bio-footer-contact';
  details.innerHTML = `
    <address>B/301, Shivalik Plaza, Dr. Vikram Sarabhai Marg, Near IIM, Ambawadi, Ahmedabad-380015, Gujarat, India</address>
    <a href="tel:+917948994429" aria-label="Phone: +91 7948994429">+91 7948994429</a>
    <a href="mailto:contact@bioscanresearch.com" aria-label="Email: contact@bioscanresearch.com">contact@bioscanresearch.com</a>`;
  column.classList.add('bio-footer-brand');
  column.append(details);
}

function mountFooterDetails(footer) {
  const copyright = footer.querySelector('.framer-34wh23');
  const oldBox = copyright?.closest('.framer-1cnujm1');
  const brand = footer.querySelector('.bio-footer-brand');
  if (!oldBox || !brand) return;

  const rights = document.createElement('p');
  rights.className = 'bio-footer-rights';
  rights.textContent = '© 2026. All Rights Reserved By Bioscan Research';
  brand.append(rights);

  const legal = document.createElement('section');
  legal.className = 'bio-footer-details bio-footer-legal-column';
  legal.setAttribute('aria-label', 'Legal and social media');
  legal.innerHTML = `
      <h2 class="bio-footer-nav-title">Legal</h2>
      <div class="bio-footer-legal">
        <span class="bio-footer-policy" aria-disabled="true" title="Terms &amp; Conditions — preview">Terms &amp; Conditions</span>
        <span class="bio-footer-policy" aria-disabled="true" title="Privacy Policy — preview">Privacy Policy</span>
        <span class="bio-footer-policy" aria-disabled="true" title="Sitemap — preview">Sitemap</span>
      </div>
      <div class="bio-footer-socials" role="group" aria-label="Social media previews">
        <span role="img" aria-label="Facebook (preview)" title="Facebook — profile pending"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M22 3H2v18h11v-7h-3v-3h3V9c0-3 2-5 5-5h3v3h-2c-1 0-2 1-2 2v2h4l-1 3h-3v7h5z"/></svg></span>
        <span role="img" aria-label="LinkedIn (preview)" title="LinkedIn — profile pending"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4.5 3a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM2.5 10h4v11h-4zm7 0h4v1.5a4.5 4.5 0 0 1 4-2c3.2 0 4.5 2 4.5 5V21h-4v-6c0-1.5-.5-2.3-2-2.3s-2.5 1-2.5 2.8V21h-4z"/></svg></span>
        <span role="img" aria-label="Twitter (preview)" title="Twitter — profile pending"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M22 5.7a8.3 8.3 0 0 1-2.4.7 4.3 4.3 0 0 0 1.9-2.4 8.5 8.5 0 0 1-2.7 1 4.2 4.2 0 0 0-7.2 3.8 12 12 0 0 1-8.7-4.4 4.2 4.2 0 0 0 1.3 5.6 4.2 4.2 0 0 1-1.9-.5 4.2 4.2 0 0 0 3.4 4.1 4.5 4.5 0 0 1-1.9.1 4.2 4.2 0 0 0 3.9 2.9A8.5 8.5 0 0 1 2 18.4a12 12 0 0 0 18.5-10.1v-.5A8.4 8.4 0 0 0 22 5.7z"/></svg></span>
        <span role="img" aria-label="YouTube (preview)" title="YouTube — channel pending"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M5 4.5h14a3.5 3.5 0 0 1 3.5 3.5v8a3.5 3.5 0 0 1-3.5 3.5H5A3.5 3.5 0 0 1 1.5 16V8A3.5 3.5 0 0 1 5 4.5zm5 3.5v8l6-4z"/></svg></span>
      </div>`;
  const social = document.createElement('section');
  social.className = 'bio-footer-details bio-footer-social-column';
  social.setAttribute('aria-label', 'Follow us');
  const socialHeading = document.createElement('h2');
  socialHeading.className = 'bio-footer-nav-title';
  socialHeading.textContent = 'Follow us';
  const icons = legal.querySelector('.bio-footer-socials');
  social.append(socialHeading, icons);
  legal.setAttribute('aria-label', 'Legal');
  oldBox.replaceWith(legal, social);
}

function updateFooter(footer) {
  if (footer.dataset.bioscanFooter === 'true') return;
  const logo = footer.querySelector('figure[data-framer-name="Logo"] img');
  if (logo) {
    logo.src = '/cerebo/assets/bioscan-logo.webp';
    logo.removeAttribute('srcset');
    logo.alt = 'Bioscan Research';
  }
  const content = footer.querySelector('.framer-3bp94a');
  const card = footer.querySelector('.framer-1x6rgta');
  if (content && card) {
    content.classList.add('bio-footer-layout');
    const columns = footerGroups.map(group => {
      const column = document.createElement('section');
      column.className = 'bio-footer-details bio-footer-nav-column';
      const heading = document.createElement('h2');
      heading.className = 'bio-footer-nav-title';
      heading.textContent = group.title;
      const list = document.createElement('nav');
      list.className = 'bio-footer-links bio-footer-nav-grid';
      list.setAttribute('aria-label', group.title + ' footer navigation');
      for (const [label, href] of group.links) {
        const item = document.createElement('a');
        item.textContent = label;
        item.href = href;
        if (href === '#book-demo') item.dataset.enquiryPurpose = 'demo';
        applyRollingText(item);
        list.append(item);
      }
      column.append(heading, list);
      return column;
    });
    card.replaceWith(...columns);
  }
  footer.classList.add('bio-compact-footer');
  mountContactDetails(footer);
  mountFooterDetails(footer);
  footer.dataset.bioscanFooter = 'true';
}

export function mountBranding() {
  const root = document.getElementById('main');
  if (!root) return;
  const refresh = () => root.querySelectorAll('footer').forEach(updateFooter);
  refresh();
  new MutationObserver(refresh).observe(root, { childList: true, subtree: true });
}
