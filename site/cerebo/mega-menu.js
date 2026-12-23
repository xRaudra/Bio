const asset = '/cerebo/assets/';
const visuals = {
  product: ['CEREBO_v37_01_side_three_quarter.webp', 'CEREBO handheld device, three-quarter view'],
  display: ['CEREBO_v37_02_display.webp', 'CEREBO touchscreen and buttons'],
  sensor: ['CEREBO_v37_03_sensor.webp', 'CEREBO optical sensor assembly'],
  profile: ['CEREBO_v37_04_side_profile.webp', 'CEREBO side profile and handle'],
  opposite: ['CEREBO_v37_05_opposite.webp', 'CEREBO opposite side'],
  brand: ['bioscan-logo.webp', 'Bioscan Research logo'],
};

const groups = {
  cerebo: {
    title: 'CEREBO®',
    items: [
      { label: 'Product overview', description: 'Meet the handheld screening device.', href: '#cerebo-showcase', image: 'product', title: 'Brain injury screening at the point of care.', text: 'Explore CEREBO® and its non-invasive, AI-assisted screening approach.' },
      { label: 'Interactive device views', description: 'Explore every angle and component.', href: '#cerebo-views', image: 'display', title: 'Get closer to CEREBO®.', text: 'Discover its display, optical sensor assembly and physical design in interactive 3D.' },
      { label: 'Features & benefits', description: 'Learn what guides its design.', href: '#product-benefits', image: 'profile', title: 'Designed around clinical workflows.', text: 'Explore the priorities behind its portability, optical measurements and accessibility.' },
      { label: 'How it works', description: 'Understand the screening technology.', href: '#technology-research', image: 'sensor', title: 'Light-based screening.', text: 'See how near-infrared spectroscopy and machine learning support clinical assessment.' },
    ],
  },
  about: {
    title: 'About Us',
    items: [
      { label: 'Mission & vision', description: 'The purpose behind Bioscan Research.', href: '#about-us', image: 'brand', title: 'Making neurological assessment more accessible.', text: 'Our work combines photonics, electronics and software with a focus on patient care.' },
      { label: 'Global scalability', description: 'Designed for diverse healthcare settings.', href: '#global-scalability', image: 'profile', title: 'Technology that can reach further.', text: 'Discover our vision for accessible and portable neurological screening.' },
      { label: 'Company milestones', description: 'Follow our research and progress.', href: '#resources', image: 'opposite', title: 'Progress through collaboration.', text: 'Explore the development of CEREBO® and Bioscan Research.' },
    ],
  },
  technology: {
    title: 'Technology & Research',
    items: [
      { label: 'Near-infrared spectroscopy', description: 'Explore the optical technology.', href: '#technology-research', image: 'sensor', title: 'Light-based measurements.', text: 'Near-infrared spectroscopy measures the interaction of light with tissue.' },
      { label: 'AI-assisted assessment', description: 'Understand the role of machine learning.', href: '#ai-assisted-assessment', image: 'display', title: 'AI-assisted insights.', text: 'The device analyses optical signals to provide additional screening information.' },
      { label: 'Clinical evidence', description: 'Review published research.', href: '#clinical-evidence', image: 'product', title: 'Science behind the screening process.', text: 'Explore published studies of portable NIRS-based screening and the CEREBO® system.' },
    ],
  },
  audiences: {
    title: 'Who we serve?',
    items: [
      { label: 'Clinicians & trauma teams', description: 'Screening and clinical evidence.', href: '#audience-clinicians', image: 'sensor', title: 'Supporting informed clinical assessment.', text: 'Explore the device workflow and published clinical research.' },
      { label: 'Hospitals & procurement', description: 'Product and workflow information.', href: '#audience-hospitals', image: 'product', title: 'Point-of-care technology.', text: 'Understand the product design and its potential role in healthcare settings.' },
      { label: 'Researchers & institutions', description: 'Optical technology and publications.', href: '#audience-researchers', image: 'display', title: 'Built on research and collaboration.', text: 'Explore CEREBO® technology and independent publication records.' },
      { label: 'Patients & families', description: 'Understand the screening process.', href: '#audience-patients', image: 'profile', title: 'Clarity for people seeking answers.', text: 'Learn about the device and its complementary role in clinical care.' },
      { label: 'Investors & partners', description: 'Vision and company development.', href: '#audience-investors', image: 'opposite', title: 'Accessible neurological technology.', text: 'Discover Bioscan Research’s mission and vision for wider access.' },
    ],
  },
  resources: {
    title: 'Resources',
    items: [
      { label: 'Publications', description: 'Explore published clinical studies.', href: '#clinical-evidence', image: 'display', title: 'Research and evidence.', text: 'Find studies relating to CEREBO®, optical screening and clinical triage.' },
      { label: 'News & milestones', description: 'Discover company progress.', href: '#resources', image: 'brand', title: 'Progress through collaboration.', text: 'See milestones in the development of Bioscan Research and CEREBO®.' },
      { label: 'Frequently asked questions', description: 'Find answers about the device.', href: '#faq', image: 'product', title: 'Your CEREBO® questions, answered.', text: 'Learn about its screening purpose, technology and relationship to clinical assessment.' },
    ],
  },
  contact: {
    title: 'Contact us',
    items: [
      { label: 'Product enquiry', description: 'Explore the enquiry form.', href: '#enquiry-form', image: 'product', title: 'Connect with Bioscan Research.', text: 'Use the enquiry preview for product information and business questions.' },
      { label: 'Book a Demo', description: 'Explore the demo enquiry experience.', href: '#book-demo', image: 'display', title: 'Discover CEREBO®.', text: 'Preselect the demo enquiry option in the preview form.' },
      { label: 'Contact details', description: 'Find our company contact information.', href: '#contact-us', image: 'brand', title: 'Let’s advance neurological care together.', text: 'Find contact information for product, research and business enquiries.' },
    ],
  },
};

export function mountMegaMenu(nav, links, compact) {
  const panel = document.createElement('div');
  panel.id = 'bio-mega-menu';
  panel.className = 'bio-mega-menu';
  panel.setAttribute('role', 'group');
  panel.hidden = true;
  panel.innerHTML = `
    <div class="bio-mega-preview" aria-hidden="true">
      <div class="bio-mega-art"><img alt="" width="320" height="230" decoding="async"></div>
      <div class="bio-mega-preview-copy"><h2></h2><p></p></div>
    </div>
    <div class="bio-mega-options">
      <p class="bio-mega-group"></p>
      <ul class="bio-mega-list"></ul>
    </div>`;
  nav.append(panel);
  const preview = panel.querySelector('.bio-mega-preview');
  const image = preview.querySelector('img');
  const previewTitle = preview.querySelector('h2');
  const previewCopy = preview.querySelector('p');
  const groupTitle = panel.querySelector('.bio-mega-group');
  const list = panel.querySelector('.bio-mega-list');
  const triggers = [...links.querySelectorAll('[data-mega-group]')];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  function syncPanelWidth() {
    if (compact.matches) return;
    const width = links.getBoundingClientRect().width;
    if (width > 0) panel.style.setProperty('--bio-mega-width', `${width}px`);
  }
  new ResizeObserver(syncPanelWidth).observe(links);
  let activeTrigger = null;
  let activeItem = null;
  let closeTimer;

  const cancelClose = () => { clearTimeout(closeTimer); };
  function close(restoreFocus = false) {
    cancelClose();
    const trigger = activeTrigger;
    activeTrigger = null;
    activeItem = null;
    panel.hidden = true;
    triggers.forEach(item => item.setAttribute('aria-expanded', 'false'));
    if (restoreFocus) trigger?.focus();
  }

  function selectItem(item, link) {
    if (compact.matches || activeItem === item) return;
    activeItem = item;
    list.querySelectorAll('a').forEach(option => option.dataset.previewSelected = String(option === link));
    const [file, alt] = visuals[item.image];
    image.src = asset + file;
    image.alt = alt;
    preview.dataset.visual = item.image;
    previewTitle.textContent = item.title;
    previewCopy.textContent = item.text;
    if (!reduceMotion.matches) preview.animate([{ opacity: .4 }, { opacity: 1 }], { duration: 180, easing: 'ease-out' });
  }

  function open(trigger) {
    cancelClose();
    if (activeTrigger === trigger) return;
    const group = groups[trigger.dataset.megaGroup];
    if (!group) return;
    activeTrigger = trigger;
    activeItem = null;
    triggers.forEach(item => item.setAttribute('aria-expanded', String(item === trigger)));
    groupTitle.textContent = group.title;
    panel.setAttribute('aria-label', `${group.title} submenu`);
    list.replaceChildren(...group.items.map(item => {
      const row = document.createElement('li');
      const link = document.createElement('a');
      link.href = item.href;
      if (item.href === '#book-demo') link.dataset.enquiryPurpose = 'demo';
      link.className = 'bio-mega-item';
      link.innerHTML = '<span class="bio-mega-item-copy"><strong></strong><small></small></span><span class="bio-mega-arrow" aria-hidden="true">→</span>';
      link.querySelector('strong').textContent = item.label;
      link.querySelector('small').textContent = item.description;
      link.addEventListener('pointerenter', () => selectItem(item, link));
      link.addEventListener('focus', () => selectItem(item, link));
      row.append(link);
      return row;
    }));
    if (compact.matches) {
      preview.hidden = true;
      image.removeAttribute('src');
      trigger.after(panel);
    } else {
      preview.hidden = false;
      nav.append(panel);
      syncPanelWidth();
      selectItem(group.items[0], list.querySelector('a'));
    }
    panel.hidden = false;
    if (!reduceMotion.matches) panel.animate([{ opacity: 0, transform: 'translateY(-5px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 180, easing: 'ease-out' });
  }

  function scheduleClose() {
    if (compact.matches || nav.querySelector(':focus-visible')) return;
    cancelClose();
    closeTimer = setTimeout(() => close(), 180);
  }

  for (const trigger of triggers) {
    trigger.addEventListener('pointerenter', event => { if (!compact.matches && event.pointerType !== 'touch') open(trigger); });
    trigger.addEventListener('click', () => { if (activeTrigger === trigger && compact.matches) close(); else open(trigger); });
    trigger.addEventListener('keydown', event => {
      if (event.key === 'ArrowDown') { event.preventDefault(); open(trigger); list.querySelector('a')?.focus(); }
      else if (event.key === 'Escape') { event.preventDefault(); close(true); }
    });
  }
  nav.addEventListener('pointerenter', cancelClose);
  nav.addEventListener('pointerleave', scheduleClose);
  panel.addEventListener('pointerenter', cancelClose);
  panel.addEventListener('pointerleave', scheduleClose);
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(true); }
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const options = [...list.querySelectorAll('a')];
      const index = options.indexOf(document.activeElement);
      event.preventDefault();
      options[(index + (event.key === 'ArrowDown' ? 1 : options.length - 1)) % options.length]?.focus();
    }
  });
  nav.querySelector('.bio-demo-link').addEventListener('pointerenter', () => { if (!compact.matches) close(); });
  nav.addEventListener('focusout', event => { if (event.relatedTarget && !nav.contains(event.relatedTarget)) close(); });
  compact.addEventListener('change', () => {
    close();
    preview.hidden = compact.matches;
    if (compact.matches) image.removeAttribute('src');
    nav.append(panel);
  });
  return { close, isOpen: () => activeTrigger !== null };
}

