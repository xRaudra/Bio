const assets = '/cerebo/assets/';
const posterUrl = assets + 'CEREBO_v37_01_side_three_quarter.webp';
const placements = [
  ['#technology-research', 'right', 1.65],
  ['#clinical-evidence', 'left', .25], ['#who-we-serve', 'center', -.65]
];
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * t * (t * (t * 6 - 15) + 10);
export function supportsJourney() {
  // Respect reduced motion and avoid a WebGL download on data-saving connections.
  return matchMedia('(min-width:1200px)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches &&
    !navigator.connection?.saveData && 'IntersectionObserver' in window &&
    'ResizeObserver' in window;
}
function makeSlot() {
  const slot = document.createElement('div');
  slot.className = 'bio-journey-slot';
  slot.setAttribute('aria-hidden', 'true');
  return slot;
}

function element(tag, className, text) {
  const node=document.createElement(tag);
  if(className) node.className=className;
  if(text) node.textContent=text;
  return node;
}
function deviceSlot(scene, image = '01_side_three_quarter') {
  const slot=makeSlot();
  slot.dataset.scene=scene;
  const poster=element('img','bio-scene-poster');
  poster.src=assets+'CEREBO_v37_'+image+'.webp';
  poster.alt=''; poster.loading='lazy'; poster.decoding='async';
  slot.append(poster);
  return slot;
}

/* Only the workflow card nearest the viewport centre is highlighted. */
function markActiveFeature(section) {
  const cards=[...section?.querySelectorAll('.bio-feature-card')||[]];
  if(!cards.length || section.dataset.activeTracking==='true')return;
  section.dataset.activeTracking='true';
  let pending=0, active=null;
  function update(){
    pending=0;
    const focus=innerHeight*.52;
    let winner=cards[0],distance=Infinity;
    for(const card of cards){
      const rect=card.getBoundingClientRect();
      const d=Math.abs(rect.top+rect.height/2-focus);
      if(d<distance){winner=card;distance=d;}
    }
    if(winner===active)return;
    for(const card of cards){
      const selected=card===winner;
      card.dataset.active=String(selected);
      if(selected)card.setAttribute('aria-current','step');
      else card.removeAttribute('aria-current');
    }
    active=winner;
  }
  function schedule(){if(!pending)pending=requestAnimationFrame(update);}
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule,{passive:true});
  if('ResizeObserver' in window){const ro=new ResizeObserver(schedule);ro.observe(section);}
  update();
}

/* Recalculate the three feature connectors from the rendered title text to
   the visible left semicircle, keeping exactly one 8px gap beside each title. */
function alignProductFeatureConnectors(section) {
  if(!section || section.dataset.featureConnectorsBound==='true')return;
  const orbit=section.querySelector('.bio-feature-orbit');
  const titles=[...section.querySelectorAll('.bio-feature-principle h3')];
  const dots=[...section.querySelectorAll('.bio-feature-orbit-connector')];
  if(!orbit||titles.length!==3||dots.length!==3)return;
  section.dataset.featureConnectorsBound='true';
  let pending=0;
  function update(){
    pending=0;
    if(!matchMedia('(min-width:901px)').matches)return;
    const bounds=orbit.getBoundingClientRect();
    const radius=Math.min(bounds.width,bounds.height)/2;
    if(radius<1)return;
    const cx=bounds.left+bounds.width/2,cy=bounds.top+bounds.height/2;
    titles.forEach((title,i)=>{
      const range=document.createRange();range.selectNodeContents(title);
      const text=range.getBoundingClientRect();
      const sx=text.right+8,sy=(text.top+text.bottom)/2;
      const ey=Math.max(cy-radius+.5,Math.min(cy+radius-.5,sy));
      const ex=cx-Math.sqrt(Math.max(0,radius*radius-(ey-cy)*(ey-cy)));
      const dx=ex-sx,dy=ey-sy;
      const dot=dots[i];
      dot.style.setProperty('--connector-x',(ex-bounds.left-orbit.clientLeft)+'px');
      dot.style.setProperty('--connector-y',(ey-bounds.top-orbit.clientTop)+'px');
      dot.style.setProperty('--connector-length',(dx>0?Math.hypot(dx,dy):0)+'px');
      dot.style.setProperty('--connector-angle',Math.atan2(dy,Math.max(0.01,dx))*180/Math.PI+'deg');
    });
  }
  function schedule(){if(!pending)pending=requestAnimationFrame(update);}
  if('ResizeObserver' in window){
    const observer=new ResizeObserver(schedule);
    observer.observe(orbit);observer.observe(section);
    titles.forEach(title=>observer.observe(title));
  }
  window.addEventListener('resize',schedule,{passive:true});
  if(document.fonts?.ready)document.fonts.ready.then(schedule);
  schedule();
}

function prepareScenes(home) {
  const result=new Map();
  const about=home.querySelector('#bioscan-introduction');
  const aboutSlot=about?.querySelector('.bio-about-device');
  if(aboutSlot)result.set(about,[{slot:aboutSlot,section:about,yaw:.35,side:'left',kind:'section',scene:'about'}]);
  const productFeatures=home.querySelector('#cerebo-features');
  alignProductFeatureConnectors(productFeatures);
  const featuresSlot=productFeatures?.querySelector('.bio-product-feature-device');
  if(featuresSlot)result.set(productFeatures,[{slot:featuresSlot,section:productFeatures,yaw:.18,side:'center',kind:'section',scene:'product-features',zone:'product-features'}]);
  const tech=home.querySelector('#technology-research');
  if(tech) {
    const intro=tech.querySelector('.bio-section-copy');
    const stack=tech.querySelector('.bio-step-list');
    if(intro && stack) {
      const entries=[];
      const views=['03_sensor','02_display','01_side_three_quarter'];
      const angles=[1.65,-1.1,.3];
      const tags=[['Low-energy near-infrared light','Non-invasive optical sensing'],['Returned light measurements','Differential light absorption'],['Machine-learning analysis','Screening, not diagnosis']];
      [...stack.children].forEach((card,i)=>{
        const copy=element('div','bio-feature-text');copy.append(...card.childNodes);
        const list=element('ul','bio-feature-points');
        tags[i]?.forEach(label=>list.append(element('li','',label)));
        copy.append(list);
        const slot=deviceSlot('feature-card',views[i]);
        card.classList.add('bio-feature-card');
        card.append(copy,slot);
        entries.push({slot,section:tech,yaw:angles[i]??0,side:'right',kind:'section',scene:'feature-card',zone:'feature-'+i});
      });
      tech.replaceChildren(intro,stack);tech.classList.add('bio-scene','bio-scene-feature-stack');
      result.set(tech,entries);
    }
  }
  for(const [selector,scene,yaw] of [['#who-we-serve','audience',-.65]]) {
    const section=home.querySelector(selector);
    const heading=section?.querySelector('.bio-section-copy');
    const grid=section?.querySelector('.bio-grid');
    if(!section||!heading||!grid)continue;
    const slot=deviceSlot(scene);
    slot.classList.add('bio-audience-model-tile');
    grid.append(slot);
    section.classList.add('bio-scene');
    result.set(section,[{slot,section,yaw,side:'center',kind:'section',scene}]);
  }
  const faq=home.querySelector('#faq');
  const faqLetter=faq?.querySelector('.bio-faq-letter-slot');
  if(faqLetter)result.set(faq,[{slot:faqLetter,section:faq,yaw:0,side:'inline',kind:'section',scene:'faq-letter',zone:'faq-letter'}]);
  markActiveFeature(tech);
  document.body.classList.add('bio-scene-active');
  return result;
}
export function mountStaticScenes(home) { prepareScenes(home); }

function setupSlots(home) {
  const result = prepareScenes(home);
  const media=home.querySelector('#resources');
  const mediaHeader=media?.querySelector('.bio-media-header');
  if(mediaHeader){
    const slot=makeSlot();
    slot.className='bio-media-model-slot';
    mediaHeader.append(slot);
    result.set(media,[{slot,section:media,yaw:.6,side:'right',kind:'section',scene:'media',zone:'media'}]);
  }
  for (const [selector, side, yaw] of placements) {
    const section = home.querySelector(selector);
    if (!section || result.has(section)) continue;
    const slot = makeSlot();
    slot.dataset.scene = 'standard';
    section.classList.add('bio-journey-section', 'bio-journey-' + side);
    const copy = document.createElement('div');
    copy.className = 'bio-journey-content';
    copy.append(...section.childNodes);
    section.append(copy, slot);
    result.set(section, [{ slot, section, yaw, side, kind: 'section', scene:slot.dataset.scene }]);
  }
  return result;
}
export function mountJourney(root, home, showcase) {
  let hero = root.querySelector('header[data-framer-name="Hero"]');
  if (!hero || !showcase) return null;
  const heroAnchor = document.createElement('div');
  heroAnchor.className = 'bio-hero-model bio-journey-hero-anchor';
  heroAnchor.innerHTML = '<div class="bio-hero-media"><img class="bio-hero-poster bio-journey-mobile-poster" src="'+posterUrl+'" alt="CEREBO handheld screening device"></div><div class="bio-hero-controls"><span class="bio-hero-control-hint">Drag to Rotate</span></div>';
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
  const faqLetter=home.querySelector('.bio-faq-letter-slot');
  const showcasePoster = showcase.querySelector('.ce-poster');
  const toolbar = showcase.querySelector('.ce-toolbar');
  const modeLabel = showcase.querySelector('.ce-mode-label');
  const galleryStatus = showcase.querySelector('.ce-status');
  let viewer = null, viewerActive = false, selected = '3d';
  let lastYaw = null, lastTransform = '', lastZone = '';
  let target = null, displayed = null, motionFrame = 0, lastFrame = 0, lastViewport = '';
  let galleryBounds = null, mediaStoryBounds = null, geometryDirty = true, cachedPoints = [], lastScroll = NaN, heroBottom = 0, faqPoint = null;

  const ordered = () => [
    {slot:heroMedia, section:hero, yaw:0, kind:'hero'},
    ...[...home.querySelectorAll('.bio-section, #cerebo-showcase')].flatMap(section =>
      section === showcase ? [{slot:galleryMedia,section,yaw:-.16,kind:'showcase'}] :
      sectionSlots.get(section) || []),
    {slot:footerSlot, section:footer, yaw:.02, kind:'footer'}
  ];
  function pointFor(entry) {
    const rect=entry.slot.getBoundingClientRect();
    const small=innerWidth<768;
    const central=entry.scene==='audience'||entry.scene==='product-features';
    let width=Math.min(rect.width,small?290:central?520:440), height;
    let y=scrollY+rect.top+rect.height/2;
    let hold=Math.min(innerHeight*.19,rect.height*.22);
    if(entry.kind==='hero') {
      width=Math.min(rect.width,550); height=Math.min(rect.height,width*1.25);
      hold=Math.min(innerHeight*.30,rect.height*.32);
    } else if(entry.kind==='showcase') {
      width=Math.min(rect.width*.84,rect.height*.8,490);height=width*1.25;
    } else if(entry.kind==='footer') {
      width=Math.min(rect.width*1.18,small?360:570);height=width*1.25;
      y=footer.getBoundingClientRect().top+scrollY;hold=0;
    } else if(entry.scene==='faq-letter') {
      width=Math.min(rect.width*.96,rect.height*.78);height=width*1.25;
      hold=Math.min(innerHeight*.34,Math.max(100,entry.section.getBoundingClientRect().height*.30));
    } else if(entry.scene==='product-features') {
      // Slightly enlarge only this showcase, preserving the shared anchor and glass alignment.
      width=Math.min(rect.width,520,rect.height*.88);height=width*1.25;
    } else if(entry.scene==='feature-card') {
      width=Math.min(rect.width*.94,rect.height*.82,small?290:430);
      height=width*1.25;
    } else {
      width=Math.min(width,rect.height*.8);height=width*1.25;
    }
    const roll=entry.scene==='feature-card'?-12:entry.kind!=='section'?0:entry.side==='left'?-5:entry.side==='right'?5:0;
    return {...entry,anchorY:y,hold,x:rect.left+rect.width/2,width,height,roll,opacity:1,slotTop:scrollY+rect.top,slotBottom:scrollY+rect.bottom,slotWidth:rect.width,slotHeight:rect.height};
  }
  function sample(points,focus) {
    if(focus<=points[0].start)return {...points[0],y:points[0].anchorY};
    for(let i=0;i<points.length;i++){
      const p=points[i],q=points[i+1];
      if(focus<=p.end || !q) {
        const progress=clamp((focus-p.start)/Math.max(1,p.end-p.start),0,1);
        const turn=p.scene==='feature-card'?.18:p.scene==='audience'?.22:0;
        return {...p,y:p.anchorY,yaw:p.yaw+turn*Math.sin(Math.PI*progress)**2};
      }
      if(focus<q.start){
        const t=ease(clamp((focus-p.end)/Math.max(1,q.start-p.end),0,1));
        const arc=Math.sin(Math.PI*t)**2;
        const crossing=Math.abs(p.x-q.x)>Math.min(p.width,q.width)*.35;
        const shrink=1-(innerWidth<768?.20:crossing?.17:.06)*arc;
        // Interpolate viewport offsets, not distant document coordinates.
        // This keeps the single device visible even across tall text-only sections.
        let width=mix(p.width,q.width,t)*shrink,height=mix(p.height,q.height,t)*shrink;
        const fit=Math.min(1,innerHeight*.80/Math.max(1,height));
        const scale=mix(1,fit,arc);
        width*=scale;height*=scale;
        const offset=mix(p.anchorY-p.end,q.anchorY-q.start,t);
        let viewportY=innerHeight*.52+offset;
        const safeHalf=Math.min(height*.43,innerHeight*.40);
        const safeY=clamp(viewportY,safeHalf+12,Math.max(safeHalf+12,innerHeight-safeHalf-12));
        viewportY=mix(viewportY,safeY,arc);
        return {kind:'transition',x:mix(p.x,q.x,t),y:focus-innerHeight*.52+viewportY,
          width,height,yaw:mix(p.yaw,q.yaw,t)+.16*arc,roll:mix(p.roll,q.roll,t)+(q.x>p.x?4:-4)*arc,opacity:1};
      }
    }
    return {...points[points.length-1],y:points[points.length-1].anchorY};
  }
  function measure() {
    placeHero();
    cachedPoints=ordered().map(pointFor).filter(p=>p.scene==='faq-letter'?p.width>18&&p.height>18:p.width>30&&p.height>30).sort((a,b)=>a.anchorY-b.anchorY);
    cachedPoints.forEach((p,i)=>{
      const prev=cachedPoints[i-1],next=cachedPoints[i+1];
      p.start=p.anchorY-Math.min(p.hold,prev?(p.anchorY-prev.anchorY)*.30:p.hold);
      p.end=p.anchorY+Math.min(p.hold,next?(next.anchorY-p.anchorY)*.30:p.hold);
    });
    // Dock the device while the compact About card is visible, rather than
    // letting its short default hold send the model through the adjacent copy.
    cachedPoints.forEach((p,i)=>{
      if(p.scene!=='about'&&p.scene!=='audience')return;
      const prev=cachedPoints[i-1],next=cachedPoints[i+1];
      const fullCardStart=p.slotBottom-innerHeight*.48+12;
      const fullCardEnd=p.slotTop+innerHeight*.52-12;
      const minStart=prev?prev.end+Math.min(32,Math.max(0,(p.anchorY-prev.end)*.12)):-Infinity;
      const maxEnd=next?next.start-Math.min(32,Math.max(0,(next.start-p.anchorY)*.12)):Infinity;
      p.start=Math.max(minStart,Math.min(p.start,fullCardStart));
      p.end=Math.min(maxEnd,Math.max(p.end,fullCardEnd));
    });
    const gr=galleryMedia.getBoundingClientRect();
    galleryBounds={top:gr.top+scrollY,bottom:gr.bottom+scrollY};
    const mediaGrid=home.querySelector('.bio-media-grid')?.getBoundingClientRect();
    mediaStoryBounds=mediaGrid?{top:mediaGrid.top+scrollY,bottom:mediaGrid.bottom+scrollY,left:mediaGrid.left,right:mediaGrid.right}:null;
    heroBottom=hero.getBoundingClientRect().bottom+scrollY;
    faqPoint=cachedPoints.find(p=>p.scene==='faq-letter')||null;
    geometryDirty=false;
  }
  function update() {
    const sy=scrollY;
    const viewport=innerWidth+'x'+innerHeight;
    const resized=viewport!==lastViewport;
    // The hero can move with the initial sticky layout. Other anchors are
    // cached in document space and only remeasured when layout changes.
    if(geometryDirty||resized||!cachedPoints.length||(sy!==lastScroll&&sy<heroBottom))measure();
    if(!cachedPoints.length)return;
    const pose=sample(cachedPoints,sy+innerHeight*.52);
    const zone=pose.zone||pose.section?.id||(pose.kind==='hero'?'hero':pose.kind==='footer'?'footer':pose.kind);
    target={...pose,y:pose.y-sy,zone,scale:Math.min(pose.width/440,pose.height/550)};
    if(!displayed||resized||(Number.isFinite(lastScroll)&&Math.abs(sy-lastScroll)>innerHeight*.85))displayed={...target};
    lastScroll=sy;lastViewport=viewport;
    const sceneVisibility=new Map();
    for(const p of cachedPoints){
      const section=p.slot.closest('.bio-scene');
      if(!section)continue;
      sceneVisibility.set(section,sceneVisibility.get(section)||(p.slotTop-sy<innerHeight*.85&&p.slotBottom-sy>innerHeight*.12));
    }
    for(const [section,visible] of sceneVisibility)section.classList.toggle('bio-scene-in-view',visible);
  }
  function tick(now) {
    motionFrame=0;
    if(innerWidth<1200){stage.style.visibility='hidden';stage.dataset.interactive='false';faqLetter?.classList.remove('bio-faq-letter-docked');if(viewer&&viewerActive){viewer.setActive(false);viewerActive=false;}return;}
    if(geometryDirty||scrollY!==lastScroll||lastViewport!==innerWidth+'x'+innerHeight||!target)update();
    renderMotion(now);
  }
  function renderMotion(now) {
    if(!target||!displayed)return;
    const dt=lastFrame?Math.min(50,now-lastFrame):16.7;
    lastFrame=now;
    // The vertical coordinate follows scroll in the same animation frame;
    // only the lateral shift, scale and rotation have short damping.
    const alpha=1-Math.exp(-dt/42);
    displayed.y=target.y;
    let unsettled=false;
    for(const key of ['x','scale','roll','yaw','width','height']){
      const epsilon=key==='scale'||key==='yaw'?.0005:.12;
      if(Math.abs(target[key]-displayed[key])>epsilon){
        displayed[key]=mix(displayed[key],target[key],alpha);unsettled=true;
      }else displayed[key]=target[key];
    }
    const p=displayed, halfWidth=Math.min(p.width/2,innerWidth/2), x=clamp(p.x,halfWidth,innerWidth-halfWidth), y=p.y;
    const transform='translate3d('+(x-220).toFixed(2)+'px,'+(y-275).toFixed(2)+'px,0) scale('+p.scale.toFixed(5)+') rotate('+p.roll.toFixed(3)+'deg)';
    if(transform!==lastTransform){stage.style.transform=transform;lastTransform=transform;}
    const visible=y+p.height/2>0&&y-p.height/2<innerHeight;
    const absoluteY=y+scrollY;
    // Keep the moving model visible in the media heading, but fade it when
    // its path intersects the news grid so it cannot obscure editorial content.
    const storyOverlap=mediaStoryBounds&&x+p.width*.38>mediaStoryBounds.left&&x-p.width*.38<mediaStoryBounds.right
      ?Math.max(0,Math.min(absoluteY+p.height*.4,mediaStoryBounds.bottom)-Math.max(absoluteY-p.height*.4,mediaStoryBounds.top)):0;
    stage.style.opacity=String(1-clamp(storyOverlap/Math.max(12,p.height*.18),0,1));
    const galleryImage=selected!=='3d'&&(target.kind==='showcase'||(galleryBounds&&absoluteY+p.height/2>galleryBounds.top&&absoluteY-p.height/2<galleryBounds.bottom));
    const interactive=visible&&!galleryImage&&(target.kind==='hero'||target.kind==='showcase')&&!unsettled;
    stage.dataset.location=target.kind;stage.dataset.zone=target.zone;
    stage.dataset.interactive=String(interactive);
    stage.style.visibility=visible&&!galleryImage?'visible':'hidden';
    // Keep a readable real letter until the model has actually reached the
    // tiny inline slot; let the letter return as the model moves to the CTA.
    if(faqLetter){
      const rendered=!!viewer||(!poster.hidden&&poster.complete&&poster.naturalWidth>0);
      const docked=!!faqPoint&&rendered&&visible&&!galleryImage&&
        Math.abs(x-faqPoint.x)<Math.max(5,faqPoint.slotWidth*.30)&&
        Math.abs(y-(faqPoint.anchorY-scrollY))<Math.max(5,faqPoint.slotHeight*.26)&&
        p.width<faqPoint.slotWidth*1.55&&p.width>faqPoint.slotWidth*.65;
      faqLetter.classList.toggle('bio-faq-letter-docked',docked);
    }
    const canvas=host.querySelector('canvas');
    if(canvas)canvas.tabIndex=interactive?0:-1;
    if(viewer&&viewerActive!==(visible&&!galleryImage)){
      viewerActive=visible&&!galleryImage;viewer.setActive(viewerActive);
    }
    if(viewer&&(Math.abs(p.yaw-(lastYaw??Infinity))>.0005||target.zone!==lastZone)){
      viewer.setJourneyYaw?.(p.yaw,target.zone!==lastZone);lastYaw=p.yaw;
    }
    lastZone=target.zone;
    if(unsettled)scheduleFrame();
    else lastFrame=0;
  }
  function scheduleFrame(){if(!motionFrame)motionFrame=requestAnimationFrame(tick);}
  function requestUpdate(){geometryDirty=true;scheduleFrame();}
  function requestScroll(){if(innerWidth>=1200)scheduleFrame();}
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
    const cards = section.querySelectorAll('.bio-card,.bio-problem-panel,.bio-faq-list details,.bio-detail-chip');
    cards.forEach((card,index)=>{
      card.style.setProperty('--bio-motion-delay',Math.min(index,4)*65+'ms');
      reveal.observe(card);
    });
  }
  poster.addEventListener('load',requestUpdate);
  updateGallery();
  window.addEventListener('scroll',requestScroll,{passive:true});
  window.addEventListener('resize',requestUpdate,{passive:true});
  window.visualViewport?.addEventListener('resize',requestUpdate,{passive:true});
  const ro=new ResizeObserver(requestUpdate);
  ro.observe(home); ro.observe(hero); ro.observe(galleryMedia); ro.observe(footer);
  for(const infos of sectionSlots.values()) for(const info of infos) ro.observe(info.slot);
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
      const {createViewer}=await import('./viewer.bundle.js?v=journey-4');
      viewer=await createViewer({section:()=>hero,media:stage,host,modelUrl:assets+'CEREBO_v37.glb',scrollMode:'journey',fitScale:.68});
      stage.dataset.state='ready';
      poster.hidden=true;
      galleryStatus.textContent='';
      lastYaw=null;lastZone='';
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
