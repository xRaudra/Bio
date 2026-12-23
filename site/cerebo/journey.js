const assets = '/cerebo/assets/';
const posterUrl = assets + 'CEREBO_v37_01_side_three_quarter.webp';
const placements = [
  ['.bio-trust', 'center', .35], ['#screening-challenge', 'left', .7],
  ['#product-benefits', 'left', -.45], ['#technology-research', 'right', 1.65],
  ['#clinical-evidence', 'left', .25], ['#who-we-serve', 'right', -.65],
  ['.bio-impact', 'left', .35], ['#about-us', 'right', -.3],
  ['#resources', 'left', .6], ['#faq', 'left', -.15]
];
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
export function supportsJourney() {
  // Respect reduced motion and avoid a WebGL download on data-saving connections.
  return !matchMedia('(prefers-reduced-motion: reduce)').matches &&
    !navigator.connection?.saveData && 'IntersectionObserver' in window &&
    'ResizeObserver' in window;
}
function makeSlot() {
  const slot = document.createElement('div');
  slot.className = 'bio-journey-slot';
  slot.setAttribute('aria-hidden', 'true');
  return slot;
}
function setupSlots(home) {
  const result = new Map();
  for (const [selector, side, yaw] of placements) {
    const section = home.querySelector(selector);
    if (!section) continue;
    const slot = makeSlot();
    slot.dataset.scene = selector === '.bio-trust' ? 'reveal' : selector === '#technology-research' ? 'optics' : selector === '#product-benefits' ? 'features' : 'standard';
    section.classList.add('bio-journey-section', 'bio-journey-' + side);
    if (selector === '#faq') {
      const intro = section.querySelector('.bio-section-copy');
      const questions = section.querySelector('.bio-faq-list');
      const left = document.createElement('div');
      left.className = 'bio-journey-faq-intro';
      if (intro) left.append(intro);
      left.append(slot);
      section.prepend(left);
      questions?.classList.add('bio-journey-content');
    } else {
      const copy = document.createElement('div');
      copy.className = 'bio-journey-content';
      copy.append(...section.childNodes);
      section.append(copy, slot);
    }
    result.set(section, { slot, yaw, side, kind: 'section', scene:slot.dataset.scene });
  }
  return result;
}
export function mountJourney(root, home, showcase) {
  let hero = root.querySelector('header[data-framer-name="Hero"]');
  if (!hero || !showcase) return null;
  const heroAnchor = document.createElement('div');
  heroAnchor.className = 'bio-hero-model bio-journey-hero-anchor';
  heroAnchor.innerHTML = '<div class="bio-hero-media"></div><div class="bio-hero-controls"><span class="bio-hero-control-hint">drag to rotate</span></div>';
  function placeHero() {
    hero = root.querySelector('header[data-framer-name="Hero"]') || hero;
    const candidates = [...hero.querySelectorAll('[data-framer-name="Phone Sticky"]')];
    const target = candidates.find(node => node.getBoundingClientRect().width > 0) || candidates[0];
    if (target && heroAnchor.parentElement !== target) target.append(heroAnchor);
  }
  placeHero();
  if (!heroAnchor.isConnected) return null;
  const sectionSlots = setupSlots(home);
  const heroMedia = heroAnchor.querySelector('.bio-hero-media');
  const galleryMedia = showcase.querySelector('.ce-media');
  const footerSlot = home.querySelector('.bio-footer-model-slot');
  const footer = document.querySelector('footer.bio-compact-footer');
  if (!galleryMedia || !footerSlot || !footer) return null;

  const stage = document.createElement('div');
  stage.className = 'bio-journey-stage';
  stage.dataset.state = 'poster';
  stage.setAttribute('aria-label', 'CEREBO device travelling through the page');
  stage.innerHTML = '<img class="bio-journey-poster" src="' + posterUrl + '" alt="CEREBO handheld screening device" decoding="async"><div class="bio-journey-canvas" hidden></div>';
  document.body.append(stage);
  document.body.classList.add('bio-journey-active');
  const host = stage.querySelector('.bio-journey-canvas');
  const poster = stage.querySelector('.bio-journey-poster');
  const showcasePoster = showcase.querySelector('.ce-poster');
  const toolbar = showcase.querySelector('.ce-toolbar');
  const modeLabel = showcase.querySelector('.ce-mode-label');
  const galleryStatus = showcase.querySelector('.ce-status');
  let viewer = null, viewerActive = false, selected = '3d', pending = 0;
  let lastKind = '', lastYaw = null, lastTransform = '';
  let lastZone = '';

  const ordered = () => [
    {slot:heroMedia, section:hero, yaw:0, kind:'hero'},
    ...[...home.querySelectorAll('.bio-section, #cerebo-showcase')].map(section =>
      section === showcase ? {slot:galleryMedia,section,yaw:-.16,kind:'showcase'} :
      sectionSlots.has(section) ? {...sectionSlots.get(section),section} : null).filter(Boolean),
    {slot:footerSlot, section:footer, yaw:.02, kind:'footer'}
  ];
  function pointFor(entry) {
    const rect = entry.slot.getBoundingClientRect();
    const y = scrollY + rect.top;
    const small = innerWidth < 768;
    let width = Math.min(rect.width, small ? 290 : entry.scene === 'reveal' ? 500 : 440);
    let height = width * 1.25;
    let x = rect.left + rect.width / 2;
    let start, end;
    if (entry.kind === 'hero') {
      width = Math.min(rect.width, 550);
      height = Math.min(rect.height, width * 1.27);
      start = y + rect.height / 2;
      end = Math.max(start, hero.getBoundingClientRect().bottom + scrollY - height / 2);
    } else if (entry.kind === 'showcase') {
      width = Math.min(rect.width * .84, rect.height * .8, 490);
      height = width * 1.25;
      const middle = y + rect.height / 2;
      start = middle - Math.min(140, rect.height*.28);
      end = middle + Math.min(140, rect.height*.28);
    } else if (entry.kind === 'footer') {
      width = Math.min(rect.width * 1.18, small ? 360 : 570);
      height = width * 1.25;
      start = end = footer.getBoundingClientRect().top + scrollY;
    } else {
      width = Math.min(width, rect.height * .8);
      height = width * 1.25;
      start = y + height / 2;
      end = Math.max(start, y + rect.height - height / 2);
    }
    const roll = entry.kind === 'hero' || entry.kind === 'showcase' || entry.kind === 'footer' ? 0 : entry.side === 'left' ? -5 : entry.side === 'right' ? 5 : 0;
    return { ...entry, start, end, x, width, height, roll, opacity:1 };
  }
  function sample(points, focus) {
    if (focus <= points[0].start) return {...points[0],y:points[0].start};
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      if (focus <= p.end) {
        const progress = clamp((focus-p.start)/Math.max(1,p.end-p.start),0,1);
        // Slowly turn in the feature/optics scenes; other scenes hold a clear display angle.
        const turn = p.scene==='optics' ? .48 : p.scene==='features' ? .3 : .10;
        const yaw = p.kind==='section' ? p.yaw + turn*Math.sin(Math.PI*progress) : p.yaw;
        return {...p,y:focus,yaw};
      }
      const q = points[i+1];
      if (q && focus < q.start) {
        const t = ease(clamp((focus-p.end) / Math.max(1, q.start-p.end),0,1));
        const arc = Math.sin(Math.PI*t);
        const crossing = Math.abs(p.x-q.x)>Math.min(p.width,q.width)*.35;
        // A slight pull-back and turn during travel lets the device settle in each scene.
        const travelScale = 1 - (innerWidth<768?.35:crossing?.25:.10)*arc;
        return {kind:'transition', x:mix(p.x,q.x,t), y:focus,
          width:mix(p.width,q.width,t)*travelScale,height:mix(p.height,q.height,t)*travelScale,
          yaw:mix(p.yaw,q.yaw,t)+.28*arc,roll:mix(p.roll,q.roll,t)+(q.x>p.x?7:-7)*arc,
          opacity:1-(innerWidth<768?.86:crossing?.40:.12)*arc};
      }
    }
    const last = points[points.length-1];
    return {...last,y:last.end};
  }
  function update() {
    pending = 0;
    placeHero();
    const points = ordered().map(pointFor).filter(p=>p.width>30&&p.height>30);
    if (!points.length) return;
    const focus = scrollY + innerHeight * .52;
    const pose = sample(points,focus);
    // Keep the landing model aligned to the original stage when the sticky track is visible.
    if (pose.kind === 'showcase') {
      const r = galleryMedia.getBoundingClientRect();
      pose.y = scrollY + r.top + r.height/2;
    }
    if (pose.kind === 'hero') {
      const r = heroMedia.getBoundingClientRect();
      pose.y = scrollY + r.top + r.height/2;
    }
    // CSS scales a single fixed-size canvas instead of reallocating WebGL buffers on scroll.
    const scale = Math.min(pose.width/440,pose.height/550);
    const x = clamp(pose.x, pose.width/2, innerWidth-pose.width/2);
    const y = pose.y-scrollY;
    const transform = 'translate3d('+(x-220)+'px,'+(y-275)+'px,0) scale('+scale+') rotate('+(pose.roll||0)+'deg)';
    stage.style.opacity=String(pose.opacity ?? 1);
    if (transform !== lastTransform) { stage.style.transform=transform; lastTransform=transform; }
    const visible = y+pose.height/2>0 && y-pose.height/2<innerHeight;
    const gr=galleryMedia.getBoundingClientRect();
    const galleryImage = selected!=='3d' && (pose.kind==='showcase'||(y>gr.top&&y<gr.bottom));
    const interactive = visible && !galleryImage && (pose.kind==='hero'||pose.kind==='showcase');
    stage.dataset.location=pose.kind;
    stage.dataset.zone=pose.section?.id || (pose.kind==='hero'?'hero':pose.kind==='footer'?'footer':pose.section?.classList.contains('bio-trust')?'trust':pose.section?.classList.contains('bio-impact')?'human-impact':pose.kind);
    stage.dataset.interactive=String(interactive);
    stage.style.visibility=visible&&!galleryImage?'visible':'hidden';
    const canvas = host.querySelector('canvas');
    if(canvas) canvas.tabIndex=interactive?0:-1;
    if(viewer && viewerActive !== (visible&&!galleryImage)) {
      viewerActive=visible&&!galleryImage;
      viewer.setActive(viewerActive);
    }
    const zone = stage.dataset.zone;
    if (viewer && (pose.yaw!==lastYaw || zone!==lastZone)) {
      viewer.setJourneyYaw?.(pose.yaw,zone!==lastZone);
      lastYaw=pose.yaw;
    }
    lastKind=pose.kind; lastZone=zone;
  }
  function requestUpdate() { if(!pending) pending=requestAnimationFrame(update); }
  function updateGallery() {
    const is3D=selected==='3d';
    showcase.querySelector('.ce-stage').dataset.mode=selected;
    showcase.querySelector('.ce-stage').dataset.state=is3D?(viewer?'ready':stage.dataset.state):'image';
    showcase.querySelectorAll('[data-view]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.view===selected)));
    showcasePoster.hidden=is3D;
    toolbar.hidden=!is3D||!viewer;
    modeLabel.textContent=is3D?(viewer?'Interactive 3D':'Product preview'):showcase.querySelector('[data-view="'+selected+'"] span')?.textContent||'Product view';
    if(!is3D) showcasePoster.src=assets+'CEREBO_v37_'+selected+'.webp';
    requestUpdate();
  }
  showcase.addEventListener('click',event=>{
    const view=event.target.closest('[data-view]');
    const control=event.target.closest('[data-action]');
    if(view && !view.disabled) { selected=view.dataset.view; updateGallery(); }
    if(control) { viewer?.action(control.dataset.action); }
  });
  // Reveal the actual Bioscan cards in sequence without hiding information while loading.
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('bio-motion-entered');
      reveal.unobserve(entry.target);
    }
  }, {threshold:.12,rootMargin:'0px 0px -35px 0px'});
  for (const section of home.querySelectorAll('.bio-section')) {
    const cards = section.querySelectorAll('.bio-card,.bio-problem-panel,.bio-faq-list details');
    cards.forEach((card,index)=>{
      card.style.setProperty('--bio-motion-delay',Math.min(index,4)*65+'ms');
      reveal.observe(card);
    });
  }
  updateGallery();
  window.addEventListener('scroll',requestUpdate,{passive:true});
  window.addEventListener('resize',requestUpdate,{passive:true});
  const ro=new ResizeObserver(requestUpdate);
  ro.observe(home); ro.observe(hero); ro.observe(galleryMedia); ro.observe(footer);
  for(const info of sectionSlots.values()) ro.observe(info.slot);
  new MutationObserver(()=>{if(!heroAnchor.isConnected||!heroAnchor.parentElement?.getBoundingClientRect().width)placeHero();requestUpdate();}).observe(root,{childList:true,subtree:true});
  document.fonts?.ready.then(requestUpdate);
  document.addEventListener('toggle',requestUpdate,true);
  requestUpdate();

  async function load() {
    try {
      const probe=document.createElement('canvas').getContext('webgl2');
      if(!probe) throw new Error('WebGL unavailable');
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      host.hidden=false;
      const {createViewer}=await import('./viewer.bundle.js?v=journey-2');
      viewer=await createViewer({section:()=>hero,media:stage,host,modelUrl:assets+'CEREBO_v37.glb',scrollMode:'journey',fitScale:.68});
      stage.dataset.state='ready';
      poster.hidden=true;
      galleryStatus.textContent='';
      lastKind='';lastYaw=null;lastZone='';
      updateGallery(); requestUpdate();
    } catch(error) {
      host.hidden=true;
      stage.dataset.state='fallback';
      galleryStatus.textContent='Interactive 3D is unavailable; explore the product renders.';
      updateGallery(); requestUpdate();
      console.warn('CEREBO journey using product render',error);
    }
  }
  load();
  return {stage, requestUpdate};
}
