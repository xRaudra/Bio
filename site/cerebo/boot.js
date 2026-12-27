import { mountHeroModel } from './hero-model.js?v=mobile-awards-33';
import { mountContactPreviews } from './contact-preview.js?v=mobile-awards-33';
import { mountBranding } from './branding.js';
import { mountNavigation } from './navigation.js?v=nav-impact-14';
import { mountJourney, supportsJourney, mountStaticScenes } from './journey.js?v=feature-rhythm-46';
const assets = '/cerebo/assets/';
const views = [
  { id: '01_side_three_quarter', name: 'Three-quarter view', alt: 'CEREBO device showing its side branding, sensor housing and handle' },
  { id: '02_display', name: 'Display view', alt: 'Rear touchscreen and navigation buttons of CEREBO' },
  { id: '03_sensor', name: 'Sensor view', alt: 'Front optical sensor assembly of CEREBO' },
  { id: '04_side_profile', name: 'Side profile', alt: 'Side profile of the CEREBO molded housing and handle' },
  { id: '05_opposite', name: 'Opposite view', alt: 'Opposite side of the CEREBO device' },
];
const imageUrl = (id, thumb = false) => `${assets}CEREBO_v37_${id}${thumb ? '_thumb' : ''}.webp`;

function renderShowcase() {
  const section = document.createElement('section');
  section.id = 'cerebo-showcase';
  section.className = 'cerebo-showcase';
  section.setAttribute('aria-labelledby', 'cerebo-title');
  section.innerHTML = `
    <div class="ce-heading">
      <p class="ce-brand">BIOSCAN RESEARCH</p>
      <h2 id="cerebo-title">Meet CEREBO®.</h2>
      <p>Meet the handheld, non-invasive screening device designed to help trained healthcare professionals assess suspected traumatic intracranial bleeding. Explore its design in 3D.</p>
    </div>
    <div class="ce-layout">
      <div class="ce-stage" data-mode="3d" data-state="poster">
        <div class="ce-media">
          <img class="ce-poster" src="${imageUrl(views[0].id)}" alt="${views[0].alt}" loading="lazy" decoding="async">
          <div class="ce-canvas" aria-hidden="true" hidden></div>
          <span class="ce-mode-label">Interactive 3D</span>
          <p class="ce-status" role="status" aria-live="polite"></p>
        </div>
        <div class="ce-toolbar" hidden>
          <p class="ce-hint">Drag to rotate · Use the rotation controls</p>
          <div class="ce-controls" role="group" aria-label="3D model controls">
            <button class="ce-control" type="button" data-action="left" aria-label="Rotate left">↶</button>
            <button class="ce-control" type="button" data-action="right" aria-label="Rotate right">↷</button>
            <button class="ce-control" type="button" data-action="reset">Reset</button>
          </div>
        </div>
      </div>
      <div class="ce-views" id="cerebo-views">
        <h3>Device views</h3>
        <button class="ce-3d-button" type="button" data-view="3d" aria-pressed="true"><span>Interactive 3D</span><span aria-hidden="true">360°</span></button>
        <div class="ce-gallery" role="group" aria-label="Reference product renders">
          ${views.map(view => `<button class="ce-view" type="button" data-view="${view.id}" aria-pressed="false"><img src="${imageUrl(view.id, true)}" alt="" loading="lazy" decoding="async"><span>${view.name}</span><span class="ce-chevron" aria-hidden="true">›</span></button>`).join('')}
        </div>
      </div>
    </div>`;
  return section;
}

function initialize(section) {
  const stage = section.querySelector('.ce-stage');
  const media = section.querySelector('.ce-media');
  const host = section.querySelector('.ce-canvas');
  const poster = section.querySelector('.ce-poster');
  const label = section.querySelector('.ce-mode-label');
  const status = section.querySelector('.ce-status');
  const toolbar = section.querySelector('.ce-toolbar');
  const modeButton = section.querySelector('.ce-3d-button');
  let selected = '3d';
  let viewer = null;
  let loading = null;

  function showFallback(error) {
    if (error) console.warn('CEREBO viewer could not initialize', error);
    stage.dataset.state = 'fallback';
    status.textContent = '3D is unavailable on this device. Explore the product renders instead.';
    modeButton.disabled = true;
    host.hidden = true;
    poster.hidden = false;
  }

  function syncViewer() {
    const ready = selected === '3d' && !!viewer;
    host.hidden = !ready;
    host.setAttribute('aria-hidden', String(!ready));
    host.dataset.ready = String(ready);
    poster.hidden = ready;
    toolbar.hidden = !ready;
    viewer?.setActive(ready);
    stage.dataset.state = ready ? 'ready' : selected === '3d' ? 'poster' : 'image';
  }

  async function ensureViewer() {
    if (viewer) return syncViewer();
    if (loading) return loading;
    // Avoid downloading the WebGL bundle or GLB on unsupported devices.
    let probe;
    try { probe = document.createElement('canvas').getContext('webgl2'); }
    catch (error) { showFallback(error); return; }
    if (!probe) { showFallback(); return; }
    probe.getExtension('WEBGL_lose_context')?.loseContext();
    status.textContent = 'Loading CEREBO 3D model…';
    stage.dataset.state = 'loading';
    loading = import('./viewer.bundle.js?v=rotation-only-1').then(module => module.createViewer({ section, media, host, modelUrl: `${assets}CEREBO_v37.glb` }))
      .then(result => {
        viewer = result;
        status.textContent = '';
        syncViewer();
      }).catch(showFallback);
    return loading;
  }

  function selectView(id) {
    selected = id;
    stage.dataset.mode = id;
    section.querySelectorAll('[data-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === id)));
    const view = views.find(item => item.id === id) || views[0];
    label.textContent = id === '3d' ? 'Interactive 3D' : view.name;
    poster.src = imageUrl(view.id);
    poster.alt = view.alt;
    status.textContent = '';
    syncViewer();
    if (id === '3d') ensureViewer();
  }

  section.addEventListener('click', event => {
    const view = event.target.closest('[data-view]');
    const control = event.target.closest('[data-action]');
    if (view && !view.disabled) selectView(view.dataset.view);
    if (control) viewer?.action(control.dataset.action);
  });

  // On a data-saving connection the original hero render stays visible until
  // the user explicitly chooses the interactive view.
  if (!navigator.connection?.saveData) {
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        if (selected === '3d') ensureViewer();
      }
    }, { rootMargin: '180px 0px' });
    observer.observe(section);
  }
}


/* The secondary CEREBO visual is decorative, so the existing interactive
   hero/showcase remains the accessible place to rotate and zoom the model. */
function mountFooterModel(home, journey = false) {
  const section = home.querySelector('.bio-contact-section');
  if (!section || section.classList.contains('bio-contact-with-model')) return;
  const copy = document.createElement('div');
  copy.className = 'bio-contact-copy';
  const intro = document.createElement('div');
  intro.className = 'bio-contact-intro';
  const direct = document.createElement('div');
  direct.className = 'bio-contact-direct';
  intro.append(...section.childNodes);
  const email = intro.querySelector('.bio-contact-email');
  const footer = document.querySelector('footer.bio-compact-footer');
  const footerEmail = footer?.querySelector('a[href^="mailto:"]');
  const phone = footer?.querySelector('a[href^="tel:"]');
  function addContact(label, link) {
    const caption = document.createElement('p');
    caption.className = 'bio-contact-label';
    caption.textContent = label;
    direct.append(caption, link);
  }
  if (footerEmail) {
    addContact('Email', footerEmail.cloneNode(true));
    email?.remove();
  } else if (email?.textContent.trim()) {
    const link = document.createElement('a');
    link.href = 'mailto:' + email.textContent.trim();
    link.textContent = email.textContent.trim();
    addContact('Email', link);
    email.remove();
  }
  if (phone) addContact('Phone', phone.cloneNode(true));
  copy.append(intro);
  if (direct.childElementCount) copy.append(direct);
  const slot = document.createElement('div');
  slot.className = 'bio-footer-model-slot';
  slot.setAttribute('aria-hidden', 'true');
  slot.innerHTML = `
    <div class="bio-footer-model-media">
      <img class="bio-footer-model-poster" src="${imageUrl(views[0].id)}" alt="" loading="lazy" decoding="async">
      <div class="bio-footer-model-canvas" hidden></div>
    </div>`;
  section.classList.add('bio-contact-with-model');
  section.append(slot, copy);
  const media = slot.querySelector('.bio-footer-model-media');
  const host = slot.querySelector('.bio-footer-model-canvas');
  const poster = slot.querySelector('.bio-footer-model-poster');
  if (journey || matchMedia('(max-width: 1199px)').matches || navigator.connection?.saveData || !('IntersectionObserver' in window)) return;
  let started = false;
  const observer = new IntersectionObserver(async entries => {
    if (started || !entries.some(entry => entry.isIntersecting)) return;
    started = true;
    observer.disconnect();
    try {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return;
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      host.hidden = false;
      const { createViewer } = await import('./viewer.bundle.js?v=rotation-only-1');
      const viewer = await createViewer({ section, media, host, modelUrl: `${assets}CEREBO_v37.glb`, fitScale: .96 });
      host.querySelector('canvas')?.setAttribute('tabindex','-1');
      viewer.setActive(true);
      poster.hidden = true;
    } catch (error) {
      host.hidden = true;
      poster.hidden = false;
      console.warn('Pre-footer CEREBO preview unavailable', error);
    }
  }, { rootMargin: '180px 0px' });
  observer.observe(slot);
}

/* Count once on the first view after each page load; no-JS and reduced
   motion visitors retain the complete values rendered in the document. */
function mountImpactCounters(home) {
  const stats=home.querySelector('.bio-impact-stats');
  if(!stats||stats.dataset.countMounted==='true')return;
  stats.dataset.countMounted='true';
  const nodes=[...stats.querySelectorAll('[data-count]')];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  if(!nodes.length||reduced.matches)return;
  const format=new Intl.NumberFormat('en-US');
  const values=nodes.map(node=>({node,target:Number(node.dataset.count),prefix:node.dataset.prefix||''}));
  const write=(progress)=>{
    const eased=1-Math.pow(1-progress,3);
    for(const entry of values){
      const number=progress>=1?entry.target:Math.floor(entry.target*eased);
      const next=entry.prefix+format.format(number);
      if(entry.node.textContent!==next)entry.node.textContent=next;
    }
  };
  write(0);
  let started=false;
  function begin(){
    if(started)return;
    started=true;
    if(reduced.matches){write(1);return;}
    let first;
    const tick=(now)=>{
      if(first===undefined)first=now;
      const progress=reduced.matches?1:Math.min(1,(now-first)/1450);
      write(progress);
      if(progress<1)requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){
        observer.disconnect();
        begin();
      }
    },{threshold:.15});
    observer.observe(stats);
  }else begin();
}

/* Existing product renders act as replaceable gallery image placeholders. */
function mountAboutGallery(home) {
  const gallery=home.querySelector('.bio-about-gallery');
  if(!gallery||gallery.dataset.ready==='true')return;
  gallery.dataset.ready='true';
  const controls=[...gallery.querySelectorAll('[data-gallery-select]')];
  const images=[...gallery.querySelectorAll('[data-gallery-view]')];
  function select(id) {
    if(!images.some(image=>image.dataset.galleryView===id))return;
    for(const image of images){
      const active=image.dataset.galleryView===id;
      image.dataset.active=String(active);
      image.setAttribute('aria-hidden',String(!active));
    }
    for(const button of controls)button.setAttribute('aria-pressed',String(button.dataset.gallerySelect===id));
  }
  for(const button of controls){
    const activate=()=>select(button.dataset.gallerySelect);
    button.addEventListener('pointerenter',activate);
    button.addEventListener('focus',activate);
    button.addEventListener('click',activate);
    button.addEventListener('keydown',event=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      event.preventDefault();
      const index=controls.indexOf(button);
      const next=event.key==='Home'?0:event.key==='End'?controls.length-1:
        (index+(event.key==='ArrowRight'?1:controls.length-1))%controls.length;
      controls[next]?.focus();
    });
  }
  select(controls[0]?.dataset.gallerySelect);
}

/* Keep scroll indicators in sync with the right news feed only. */
function mountNewsScrollFades(home) {
  const wrap=home.querySelector('.bio-media-feed');
  const feed=wrap?.querySelector('.bio-media-secondary');
  if(!feed)return;
  let frame=0;
  const update=()=>{
    frame=0;
    const max=Math.max(0,feed.scrollHeight-feed.clientHeight);
    wrap.dataset.canScrollUp=String(feed.scrollTop>2);
    wrap.dataset.canScrollDown=String(feed.scrollTop<max-2);
  };
  const schedule=()=>{if(!frame)frame=requestAnimationFrame(update);};
  feed.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule,{passive:true});
  if('ResizeObserver' in window){
    const observer=new ResizeObserver(schedule);
    observer.observe(feed);
    for(const card of feed.children)observer.observe(card);
  }
  if('MutationObserver' in window){
    const observer=new MutationObserver(schedule);
    observer.observe(feed,{childList:true,subtree:true});
  }
  requestAnimationFrame(update);
}
 
// The current navigation, home content and footer are server-rendered outside
// the legacy animation runtime, so there is no retired view to flash.
function mount() {
  const root = document.getElementById('main');
  const home = document.getElementById('bio-home-content');
  if (!root || !home || home.dataset.bioMounted === 'true') return;
  home.dataset.bioMounted = 'true';
  mountNavigation();
  mountBranding();
  mountImpactCounters(home);
  mountAboutGallery(home);
  mountNewsScrollFades(home);
  const awards=home.querySelector('.bio-awards-section');
  const track=awards?.querySelector('.bio-awards-track');
  if(track?.firstElementChild){
    const duplicate=track.firstElementChild.cloneNode(true);
    duplicate.setAttribute('aria-hidden','true');
    track.append(duplicate);
    awards.dataset.loop='true';
  }
  const journey = supportsJourney();
  mountFooterModel(home, journey);
  const section = renderShowcase();
  home.querySelector('#bio-showcase-slot').replaceChildren(section);
  if (!journey) { mountStaticScenes(home); initialize(section); }
  const attachHero = () => {
    mountContactPreviews(root, home);
    if (journey) {
      const mounted = mountJourney(root, home, section);
      if (!mounted) { if(!document.body.classList.contains('bio-scene-active')) mountStaticScenes(home); initialize(section); mountHeroModel(root); }
    } else mountHeroModel(root);
    window.__bioResetInitialScroll?.();
  };
  if (window.__bioFramerReady || document.readyState === 'complete') attachHero();
  else window.addEventListener('bio:framer-ready', attachHero, { once: true });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
else mount();
