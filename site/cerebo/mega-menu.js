const asset = '/cerebo/assets/';
const visuals = {
  product: ['CEREBO_v37_01_side_three_quarter.webp', 'CEREBO handheld device, three-quarter view'],
  display: ['CEREBO_v37_02_display.webp', 'CEREBO touchscreen and buttons'],
  sensor: ['CEREBO_v37_03_sensor.webp', 'CEREBO optical sensor assembly'],
  profile: ['CEREBO_v37_04_side_profile.webp', 'CEREBO side profile and handle'],
  opposite: ['CEREBO_v37_05_opposite.webp', 'CEREBO opposite side'],
  brand: ['bioscan-logo.webp', 'Bioscan Research logo'],
  research: ['audience-researchers-edge.png', 'Clinical research laboratory microscope'],
};

// Link directly to public publisher/institution PDFs. No unapproved manuals,
// specification sheets, certificates or fabricated files are presented as downloads.
const documents = {
  triage: {label:'AI-assisted triage after head injury',source:'World Neurosurgery: X · 2024',href:'https://pmc.ncbi.nlm.nih.gov/articles/PMC10904977/pdf/',filename:'CEREBO-ai-assisted-triage-2024.pdf'},
  screening: {label:'Portable CEREBO screening study',source:'IJMPR · 2025',href:'https://ijmpr.in/article/download/pdf/3083/',filename:'CEREBO-portable-screening-study-2025.pdf'},
  icmr: {label:'ICMR annual report 2023–24',source:'ICMR · CEREBO feature',href:'https://www.icmr.gov.in/icmrobject/uploads/Documents/1744706555_icmr_annualreport_2023-24_78804328_1.pdf#page=114',filename:'ICMR-Annual-Report-2023-24.pdf'},
  birac: {label:'BIRAC product catalogue',source:'BIRAC · CEREBO entry',href:'https://birac.nic.in/webcontent/1656069688_Product_Brochure.pdf#page=23',filename:'BIRAC-Product-Catalogue.pdf'}
};
function documentLink(doc){
  const link=document.createElement('a');
  link.className='bio-mega-pdf-link';
  link.href=doc.href;
  link.target='_blank';link.rel='noopener noreferrer';link.download=doc.filename;
  link.setAttribute('aria-label', 'Open or download PDF: '+doc.label+' (opens in a new tab if direct download is unavailable)');
  link.innerHTML='<span class="bio-mega-pdf-icon" aria-hidden="true">PDF</span><span class="bio-mega-pdf-copy"><strong></strong><small></small></span><span class="bio-mega-pdf-download" aria-hidden="true">↓</span>';
  link.querySelector('strong').textContent=doc.label;
  link.querySelector('small').textContent=doc.source;
  return link;
}
function documentLinks(item){return (item.documents||[]).map(key=>documentLink(documents[key]));}

const groups = {
  cerebo: {
    title: "CEREBO®",
    items: [
      {"label":"Product Overview","description":"Meet the CEREBO® device.","href":"#cerebo-showcase","image":"product","title":"Explore CEREBO®.","text":"Discover the portable screening device and its interactive showcase."},
      {"label":"How it works","description":"Explore the screening process.","href":"#technology-research","image":"sensor","title":"How CEREBO® works.","text":"Explore the optical measurements and AI-assisted analysis described on the homepage."},
      {"label":"Features & Benefits","description":"Explore the device design and intended use.","href":"#cerebo-features","image":"profile","title":"Designed for point-of-care workflows.","text":"Explore the device’s handheld design and intended use."},
      {"label":"Technical Specifications","description":"Explore device views; full specifications are pending.","href":"#cerebo-views","image":"display","title":"Get closer to CEREBO®.","text":"View the display, sensor and device design. Detailed specifications will be added after client confirmation."},
      {"label":"Request a Demo","description":"Explore the demo enquiry form.","href":"#book-demo","image":"opposite","title":"Experience CEREBO®.","text":"Preview the demo request form for the device."},
    ],
  },
  about: {
    title: "About Us",
    items: [
      {"label":"Our story","description":"Meet Bioscan Research.","href":"#bioscan-introduction","image":"brand","title":"Our story.","text":"Discover the purpose behind Bioscan Research and CEREBO®."},
      {"label":"Mission & Vision","description":"Explore our purpose and direction.","href":"#about-us","image":"brand","title":"Making neurological assessment more accessible.","text":"Explore the company’s mission and vision."},
      {"label":"Leadership & Team","description":"Company overview; team details are pending.","href":"#about-us","image":"brand","title":"Leadership & Team.","text":"Learn about Bioscan Research. Leadership profiles will be added after client confirmation."},
      {"label":"Milestones","description":"Follow our research and progress.","href":"#resources","image":"opposite","title":"Progress through collaboration.","text":"Explore the company and research milestones."},
    ],
  },
  products: {
    title: "Products",
    items: [
      {label:"CEREBO Value",description:"Enquire about CEREBO Value.",href:"#enquiry-form",image:"brand",title:"CEREBO Value",text:"Request product information and availability from Bioscan Research.",purpose:"general",topic:"CEREBO Value"},
      {label:"CEREBO Plus",description:"Enquire about CEREBO Plus.",href:"#enquiry-form",image:"brand",title:"CEREBO Plus",text:"Request product information and availability from Bioscan Research.",purpose:"general",topic:"CEREBO Plus"},
      {label:"CEREBO Cloud",description:"Enquire about CEREBO Cloud.",href:"#enquiry-form",image:"brand",title:"CEREBO Cloud",text:"Connect with Bioscan Research for product information.",purpose:"general",topic:"CEREBO Cloud"},
      {label:"Technology",description:"Near-infrared spectroscopy and AI.",href:"#technology-research",image:"sensor",title:"Technology behind CEREBO®.",text:"Explore the optical sensing and machine-learning approach behind neurological screening."},
    ],
  },
  clinical: {
    title: "Research",
    items: [
      {"label":"Clinical Studies","description":"Explore published clinical research.","href":"#clinical-evidence","image":"research","title":"Science behind the screening process.","text":"Review the clinical evidence and study information.",documents:["triage","screening"]},
      {"label":"Publications","description":"Find research publications.","href":"#clinical-evidence","image":"research","title":"Research and publications.","text":"Explore selected published studies and their original research records.",documents:["triage","screening"]},
      {"label":"Certifications & Approvals","description":"Certification details are pending client confirmation.","href":"#clinical-evidence","image":"brand","title":"Certifications & Approvals.","text":"Certification and approval information will be added once confirmed by the client."},
    ],
  },
  audiences: {
    title: "Industry",
    items: [
      {"label":"Healthcare professionals","description":"Explore clinical workflows and evidence.","href":"#audience-clinicians","image":"sensor","title":"Supporting clinical assessment.","text":"Explore the device workflow and published clinical research."},
      {"label":"Hospitals & Institutions","description":"Explore product and workflow information.","href":"#audience-hospitals","image":"product","title":"Point-of-care technology.","text":"Understand the product design and its potential role in healthcare settings."},
      {"label":"Research Partners","description":"Explore technology and research.","href":"#audience-researchers","image":"display","title":"Built on research and collaboration.","text":"Explore research and publication records."},
      {"label":"Patients & Families","description":"Understand the screening process.","href":"#audience-patients","image":"profile","title":"Information for patients and families.","text":"Learn about the device and its role in clinical care."},
    ],
  },
  career: {
    title: "Career",
    items: [
      {label:"Life at Bioscan",description:"Learn about the company and its mission.",href:"#bioscan-introduction",image:"brand",title:"Meet Bioscan Research.",text:"Discover the purpose behind our work in medical technology."},
      {label:"Open positions",description:"Ask about current career opportunities.",href:"#enquiry-form",image:"brand",title:"Career opportunities",text:"Connect with the team to enquire about current openings.",purpose:"career",topic:"Current career opportunities"},
      {label:"Internships & Research",description:"Explore internship and research enquiries.",href:"#enquiry-form",image:"brand",title:"Internships and research",text:"Enquire about opportunities to learn and contribute.",purpose:"career",topic:"Internship and research opportunities"},
      {label:"Career enquiries",description:"Connect with Bioscan Research.",href:"#enquiry-form",image:"brand",title:"Career enquiries",text:"Share your interest and ask about working with the team.",purpose:"career",topic:"Career enquiry"},
    ],
  },
  resources: {
    title: "Resources",
    items: [
      {"label":"News & Media","description":"Explore recent company milestones.","href":"#resources","image":"brand","title":"News & Media.","text":"Explore current company and research milestones."},
      {"label":"Blogs & Insights","description":"Explore research insights; dedicated articles are pending.","href":"#clinical-evidence","image":"sensor","title":"Blogs & Insights.","text":"Explore published research while dedicated articles are being prepared."},
      {"label":"Downloads","description":"Access published research and public resources.","href":"#resources","image":"display","title":"Downloads.","text":"Access public research and institutional resources.",documents:["triage","screening","icmr","birac"]},
      {"label":"FAQ's","description":"Find answers about the device.","href":"#faq","image":"product","title":"CEREBO® questions, answered.","text":"Explore common questions about the device and its technology."},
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
    <div class="bio-mega-preview">
      <div class="bio-mega-art"><img alt="" width="320" height="230" decoding="async"></div>
      <div class="bio-mega-preview-copy"><h2></h2><p></p></div>
      <div class="bio-mega-documents" aria-label="PDF documents" hidden></div>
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
  const pdfList = preview.querySelector('.bio-mega-documents');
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
    list.querySelectorAll('.bio-mega-item').forEach(option => option.dataset.previewSelected = String(option === link));
    const [file, alt] = visuals[item.image];
    image.src = asset + file;
    image.alt = alt;
    preview.dataset.visual = item.image;
    previewTitle.textContent = item.title;
    previewCopy.textContent = item.text;
    const files=documentLinks(item);
    pdfList.replaceChildren(...files);
    pdfList.hidden=files.length===0;
    preview.dataset.hasDocuments=String(files.length>0);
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
    panel.dataset.documentGroup = String(group.items.some(item => item.documents?.length));
    panel.setAttribute('aria-label', `${group.title} submenu`);
    list.replaceChildren(...group.items.map(item => {
      const row = document.createElement('li');
      const link = document.createElement('a');
      link.href = item.href;
      if (item.href === '#book-demo') link.dataset.enquiryPurpose = 'demo';
      if (item.purpose) link.dataset.enquiryPurpose = item.purpose;
      if (item.topic) link.dataset.enquiryTopic = item.topic;
      link.className = 'bio-mega-item';
      link.innerHTML = '<span class="bio-mega-item-copy"><strong></strong><small></small></span><span class="bio-mega-arrow" aria-hidden="true">→</span>';
      link.querySelector('strong').textContent = item.label;
      link.querySelector('small').textContent = item.description;
      link.addEventListener('pointerenter', () => selectItem(item, link));
      link.addEventListener('focus', () => selectItem(item, link));
      row.append(link);
      if(compact.matches && item.documents?.length){
        const files=document.createElement('div');files.className='bio-mega-mobile-pdfs';
        files.append(...documentLinks(item));row.append(files);
      }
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
      if(document.activeElement?.classList.contains('bio-mega-pdf-link'))return;
      const options = [...list.querySelectorAll('.bio-mega-item')];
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

