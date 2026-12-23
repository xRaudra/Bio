const assets = '/cerebo/assets/';
const posterUrl = assets + 'CEREBO_v37_01_side_three_quarter.webp';
const placements = [
  ['.bio-trust', 'center', .35], ['#screening-challenge', 'left', .7],
  ['#product-benefits', 'center', -.45], ['#technology-research', 'right', 1.65],
  ['#clinical-evidence', 'left', .25], ['#who-we-serve', 'center', -.65],
  ['.bio-impact', 'center', .35], ['#about-us', 'right', -.3],
  ['#resources', 'left', .6], ['#faq', 'left', -.15]
];
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * t * (t * (t * 6 - 15) + 10);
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
function detailChip(title, description) {
  const chip=element('div','bio-detail-chip');
  chip.append(element('strong','',title),element('span','',description));
  return chip;
}

/* Connect the real card midpoints to the device slot, rather than drawing
   diagonals across the whole grid. Local layout coordinates ignore entrance
   transforms and stay accurate when text wraps or the viewport changes. */
function connectBenefitCards(grid, slot) {
  const cards=[...grid.querySelectorAll('.bio-card')];
  const layer=element('div','bio-benefit-connectors');
  layer.setAttribute('aria-hidden','true');
  const lines=cards.map(()=>element('span','bio-benefit-connector'));
  layer.append(...lines);
  grid.prepend(layer);
  let pending=0;
  function draw(){
    pending=0;
    const cx=slot.offsetLeft+slot.offsetWidth/2;
    const cy=slot.offsetTop+slot.offsetHeight/2;
    if(!grid.offsetWidth||!slot.offsetWidth)return;
    cards.forEach((card,i)=>{
      const x=card.offsetLeft,y=card.offsetTop,w=card.offsetWidth,h=card.offsetHeight;
      const mx=x+w/2,my=y+h/2;
      // Intersect a ray from the card center towards the model with its
      // rectangle. Use the midpoint of the facing edge for a neat fan.
      let ex,ey;
      if(x+w<=cx){ex=x+w-1;ey=my;}
      else if(x>=cx){ex=x+1;ey=my;}
      else if(y>=cy){ex=mx;ey=y+1;}
      else {ex=mx;ey=y+h-1;}
      const dx=ex-cx,dy=ey-cy;
      const line=lines[i];
      line.style.left=cx+'px';line.style.top=(cy-1)+'px';
      line.style.width=Math.hypot(dx,dy)+'px';
      line.style.setProperty('--bio-connector-angle',Math.atan2(dy,dx)+'rad');
    });
  }
  function schedule(){if(!pending)pending=requestAnimationFrame(draw);}
  if('ResizeObserver' in window){
    const observer=new ResizeObserver(schedule);
    observer.observe(grid);observer.observe(slot);cards.forEach(card=>observer.observe(card));
  }
  window.addEventListener('resize',schedule,{passive:true});
  document.fonts?.ready.then(schedule);
  schedule();
}

function prepareScenes(home) {
  const result=new Map();
  const trust=home.querySelector('.bio-trust');
  if(trust) {
    const copy=element('div','bio-scene-heading');
    copy.append(...trust.childNodes);
    const orbit=element('div','bio-detail-orbit');
    const left=element('div','bio-detail-side bio-detail-left');
    const right=element('div','bio-detail-side bio-detail-right');
    const slot=deviceSlot('reveal');
    left.append(detailChip('Non-invasive','Optical screening'),detailChip('Portable','Handheld design'));
    right.append(detailChip('NIRS','Near-infrared light'),detailChip('AI-assisted','Machine-learning analysis'));
    orbit.append(left,slot,right); trust.append(orbit,copy);
    trust.classList.add('bio-scene','bio-scene-intro');
    result.set(trust,[{slot,section:trust,yaw:.35,side:'center',kind:'section',scene:'reveal'}]);
  }
  const tech=home.querySelector('#technology-research');
  const benefits=home.querySelector('#product-benefits');
  if(tech && benefits) benefits.before(tech);
  if(tech) {
    const intro=tech.querySelector('.bio-section-copy');
    const stack=tech.querySelector('.bio-step-list');
    if(intro && stack) {
      const entries=[];
      const views=['03_sensor','02_display','01_side_three_quarter'];
      const angles=[1.65,-1.1,.3];
      const tags=[['Near-infrared light','Optical measurements'],['Machine-learning analysis','Signal patterns'],['Screening information','Clinical judgement']];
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
  for(const [selector,scene,yaw] of [['#product-benefits','benefits',-.45],['#who-we-serve','audience',-.65]]) {
    const section=home.querySelector(selector);
    const heading=section?.querySelector('.bio-section-copy');
    const grid=section?.querySelector('.bio-grid');
    if(!section||!heading||!grid)continue;
    const slot=deviceSlot(scene);
    grid.classList.add('bio-scene-network'); grid.append(slot);
    [...grid.querySelectorAll('.bio-card')].forEach((c,i)=>{c.dataset.sceneCard=String(i+1);});
    heading.classList.add('bio-scene-heading');
    section.classList.add('bio-scene','bio-scene-'+scene);
    if(scene==='benefits')connectBenefitCards(grid,slot);
    result.set(section,[{slot,section,yaw,side:'center',kind:'section',scene}]);
  }
  const impact=home.querySelector('.bio-impact');
  if(impact) {
    const intro=impact.querySelector('.bio-impact-panel');
    if(intro) {
      intro.classList.remove('bio-panel','bio-impact-panel');intro.classList.add('bio-scene-heading');
      const strip=element('div','bio-workflow');
      const left=element('div','bio-workflow-side');
      const right=element('div','bio-workflow-side');
      const slot=deviceSlot('workflow');
      for(const title of ['Point-of-care screening','Optical measurements']) left.append(detailChip(title,''));
      for(const title of ['Clinical judgement','Further evaluation']) right.append(detailChip(title,''));
      strip.append(left,slot,right);impact.replaceChildren(intro,strip);
      impact.classList.add('bio-scene','bio-scene-workflow');
      result.set(impact,[{slot,section:impact,yaw:.35,side:'center',kind:'section',scene:'workflow'}]);
    }
  }
  document.body.classList.add('bio-scene-active');
  return result;
}
export function mountStaticScenes(home) { prepareScenes(home); }

function setupSlots(home) {
  const result = prepareScenes(home);
  for (const [selector, side, yaw] of placements) {
    const section = home.querySelector(selector);
    if (!section || result.has(section)) continue;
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
    result.set(section, [{ slot, section, yaw, side, kind: 'section', scene:slot.dataset.scene }]);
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
  let lastYaw = null, lastTransform = '', lastZone = '';
  let target = null, displayed = null, motionFrame = 0, lastFrame = 0, lastViewport = 0;
  let galleryBounds = null;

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
    const central=['reveal','benefits','audience','workflow'].includes(entry.scene);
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
    } else if(entry.scene==='feature-card') {
      width=Math.min(rect.width*.94,rect.height*.82,small?290:430);
      height=width*1.25;
    } else {
      width=Math.min(width,rect.height*.8);height=width*1.25;
    }
    const roll=entry.scene==='feature-card'?-12:entry.kind!=='section'?0:entry.side==='left'?-5:entry.side==='right'?5:0;
    return {...entry,anchorY:y,hold,x:rect.left+rect.width/2,width,height,roll,opacity:1};
  }
  function sample(points,focus) {
    if(focus<=points[0].start)return {...points[0],y:points[0].anchorY};
    for(let i=0;i<points.length;i++){
      const p=points[i],q=points[i+1];
      if(focus<=p.end || !q) {
        const progress=clamp((focus-p.start)/Math.max(1,p.end-p.start),0,1);
        const turn=p.scene==='feature-card'?.18:p.scene==='benefits'?.34:p.scene==='audience'?.22:0;
        return {...p,y:p.anchorY,yaw:p.yaw+turn*Math.sin(Math.PI*progress)**2};
      }
      if(focus<q.start){
        const t=ease(clamp((focus-p.end)/Math.max(1,q.start-p.end),0,1));
        const arc=Math.sin(Math.PI*t)**2;
        const crossing=Math.abs(p.x-q.x)>Math.min(p.width,q.width)*.35;
        const shrink=1-(innerWidth<768?.20:crossing?.17:.06)*arc;
        return {kind:'transition',x:mix(p.x,q.x,t),y:mix(p.anchorY,q.anchorY,t),
          width:mix(p.width,q.width,t)*shrink,height:mix(p.height,q.height,t)*shrink,
          yaw:mix(p.yaw,q.yaw,t)+.16*arc,roll:mix(p.roll,q.roll,t)+(q.x>p.x?4:-4)*arc,opacity:1};
      }
    }
    return {...points[points.length-1],y:points[points.length-1].anchorY};
  }
  function update() {
    pending=0;
    placeHero();
    // Read stable anchor geometry first; cap the hold windows so no adjacent
    // sections overlap, even on compact screens or after an FAQ opens.
    const points=ordered().map(pointFor).filter(p=>p.width>30&&p.height>30).sort((a,b)=>a.anchorY-b.anchorY);
    if(!points.length)return;
    points.forEach((p,i)=>{
      const prev=points[i-1],next=points[i+1];
      p.start=p.anchorY-Math.min(p.hold,prev?(p.anchorY-prev.anchorY)*.30:p.hold);
      p.end=p.anchorY+Math.min(p.hold,next?(next.anchorY-p.anchorY)*.30:p.hold);
    });
    const pose=sample(points,scrollY+innerHeight*.52);
    const zone=pose.zone||pose.section?.id||(pose.kind==='hero'?'hero':pose.kind==='footer'?'footer':pose.section?.classList.contains('bio-trust')?'trust':pose.section?.classList.contains('bio-impact')?'human-impact':pose.kind);
    const gr=galleryMedia.getBoundingClientRect();
    galleryBounds={top:gr.top+scrollY,bottom:gr.bottom+scrollY};
    target={...pose,zone,scale:Math.min(pose.width/440,pose.height/550)};
    if(!displayed||lastViewport!==innerWidth||Math.abs(displayed.y-target.y)>innerHeight*1.3)displayed={...target};
    lastViewport=innerWidth;
    // Scene decoration can animate independently; it never moves the anchor.
    const sceneVisibility=new Map();
    for(const p of points){
      const section=p.slot.closest('.bio-scene');
      if(!section)continue;
      const r=p.slot.getBoundingClientRect();
      sceneVisibility.set(section,sceneVisibility.get(section)||(r.top<innerHeight*.85&&r.bottom>innerHeight*.12));
    }
    for(const [section,visible] of sceneVisibility)section.classList.toggle('bio-scene-in-view',visible);
    if(!motionFrame)motionFrame=requestAnimationFrame(renderMotion);
  }
  function renderMotion(now) {
    motionFrame=0;
    if(!target||!displayed)return;
    const dt=lastFrame?Math.min(50,now-lastFrame):16.7;
    lastFrame=now;
    // Time-based damping, independent of scroll-event frequency and refresh rate.
    const alpha=1-Math.exp(-dt/72);
    let unsettled=false;
    for(const key of ['x','y','scale','roll','yaw','width','height']){
      const epsilon=key==='scale'||key==='yaw'?.0005:.12;
      if(Math.abs(target[key]-displayed[key])>epsilon){
        displayed[key]=mix(displayed[key],target[key],alpha);unsettled=true;
      }else displayed[key]=target[key];
    }
    const p=displayed, x=clamp(p.x,p.width/2,innerWidth-p.width/2), y=p.y-scrollY;
    const transform='translate3d('+(x-220).toFixed(2)+'px,'+(y-275).toFixed(2)+'px,0) scale('+p.scale.toFixed(5)+') rotate('+p.roll.toFixed(3)+'deg)';
    if(transform!==lastTransform){stage.style.transform=transform;lastTransform=transform;}
    stage.style.opacity='1';
    const visible=y+p.height/2>0&&y-p.height/2<innerHeight;
    const galleryImage=selected!=='3d'&&(target.kind==='showcase'||(galleryBounds&&p.y+p.height/2>galleryBounds.top&&p.y-p.height/2<galleryBounds.bottom));
    const interactive=visible&&!galleryImage&&(target.kind==='hero'||target.kind==='showcase')&&!unsettled;
    stage.dataset.location=target.kind;stage.dataset.zone=target.zone;
    stage.dataset.interactive=String(interactive);
    stage.style.visibility=visible&&!galleryImage?'visible':'hidden';
    const canvas=host.querySelector('canvas');
    if(canvas)canvas.tabIndex=interactive?0:-1;
    if(viewer&&viewerActive!==(visible&&!galleryImage)){
      viewerActive=visible&&!galleryImage;viewer.setActive(viewerActive);
    }
    if(viewer&&(Math.abs(p.yaw-(lastYaw??Infinity))>.0005||target.zone!==lastZone)){
      viewer.setJourneyYaw?.(p.yaw,target.zone!==lastZone);lastYaw=p.yaw;
    }
    lastZone=target.zone;
    if(unsettled)motionFrame=requestAnimationFrame(renderMotion);
    else lastFrame=0;
  }
  function requestUpdate(){if(!pending)pending=requestAnimationFrame(update);}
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
  updateGallery();
  window.addEventListener('scroll',requestUpdate,{passive:true});
  window.addEventListener('resize',requestUpdate,{passive:true});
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
