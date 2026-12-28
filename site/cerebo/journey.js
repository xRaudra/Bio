import { addRotationCue } from './hero-model.js?v=meet-rotate-1';
const assets = '/cerebo/assets/';
const posterUrl = assets + 'CEREBO_v37_01_side_three_quarter.webp';
const placements = [
  ['#technology-research', 'right', 1.65],
  ['#clinical-evidence', 'left', .25]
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

/* Small explanatory diagrams, intentionally schematic rather than clinical imagery. */
let workflowSensorPoint=null;
function technologyDemo(index,card) {
  const figure=element('div','bio-flow-demo');
  figure.style.cssText='width:100%;min-width:0;aspect-ratio:10/7;position:relative;align-self:center;';
  const canvas=element('canvas','bio-flow-demo-canvas');
  canvas.style.cssText='display:block;width:100%;height:auto;aspect-ratio:10/7;';
  const labels=[
    'Illustration: near-infrared light travels through scalp and skull into tissue.',
    'Illustration: light scatters back from tissue; higher absorption changes the returned signal.',
    'Illustration: optical signals are processed by machine learning to support a screening result.'
  ];
  canvas.width=720;canvas.height=504;
  canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',labels[index]||'Illustrative technology diagram');
  figure.append(canvas);
  const ctx=canvas.getContext('2d');
  if(!ctx)return figure;
  const blue='#23699b',ink='#496379',muted='#7b94a5',line='#adc5d4';
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let visible=false,frame=0,contactSince=null;
  function box(x,y,w,h,r,fill,stroke){
    ctx.beginPath();ctx.roundRect(x,y,w,h,r);
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}
  }
  function text(value,x,y,size=10,color=ink,align='left',weight=500){
    ctx.fillStyle=color;ctx.font=weight+' '+size+'px Inter, system-ui, sans-serif';
    ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(value,x,y);
  }
  function dot(x,y,r,color,alpha=1){
    ctx.save();ctx.globalAlpha=alpha;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fillStyle=color;ctx.fill();ctx.restore();
  }
  function curve(points,color,width=1.5,dash=[]){
    ctx.save();ctx.beginPath();ctx.moveTo(...points[0]);
    if(points.length===4)ctx.bezierCurveTo(...points[1],...points[2],...points[3]);
    else points.slice(1).forEach(p=>ctx.lineTo(...p));
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';
    ctx.setLineDash(dash);ctx.stroke();ctx.restore();
  }
  function arrow(x,y,angle,color){
    curve([[x-6*Math.cos(angle-.58),y-6*Math.sin(angle-.58)],[x,y],
      [x-6*Math.cos(angle+.58),y-6*Math.sin(angle+.58)]],color,1.4);
  }
  function pulse(points,time,color,offset=0){
    const t=(time+offset)%1,u=1-t;
    const x=u*u*u*points[0][0]+3*u*u*t*points[1][0]+3*u*t*t*points[2][0]+t*t*t*points[3][0];
    const y=u*u*u*points[0][1]+3*u*u*t*points[1][1]+3*u*t*t*points[2][1]+t*t*t*points[3][1];
    dot(x,y,5,color,.14);dot(x,y,2.6,color,.95);
  }
  const probe=new Image(),display=new Image();
  const probeCrop=[45,44,697,969],displayCrop=[45,45,536,977];
  const shared=()=>document.body.classList.contains('bio-journey-active')&&innerWidth>=1200;
  function fallbackModel(cx,cy,h,face){
    if(shared())return;
    const img=face==='display'?display:probe;
    if(!img.complete||!img.naturalWidth)return;
    const [sx,sy,sw,sh]=face==='display'?displayCrop:probeCrop;
    if(face==='display'){
      const w=h*sw/sh;ctx.drawImage(img,sx,sy,sw,sh,cx-w/2,cy-h/2,w,h);
    }else{
      const w=h*sh/sw;ctx.save();ctx.translate(cx,cy);ctx.rotate(-Math.PI*72/180);
      ctx.drawImage(img,sx,sy,sw,sh,-h*.035,-w*.21,h,w);ctx.restore();
    }
  }
  // A softly curved, schematic tissue cutaway; no patient-specific imagery.
  function ring(cx,cy,rx,ry){
    const glow=ctx.createRadialGradient(cx,cy,6,cx,cy,Math.max(rx,ry));
    glow.addColorStop(0,'rgba(85,166,205,.13)');glow.addColorStop(.65,'rgba(85,166,205,.045)');glow.addColorStop(1,'rgba(85,166,205,0)');
    ctx.fillStyle=glow;ctx.beginPath();ctx.ellipse(cx,cy,rx*1.22,ry*1.22,0,0,Math.PI*2);ctx.fill();
    [1,.79].forEach((n,i)=>{ctx.beginPath();ctx.ellipse(cx,cy,rx*n,ry*n,0,0,Math.PI*2);ctx.strokeStyle=i?'rgba(35,105,155,.06)':'rgba(35,105,155,.11)';ctx.lineWidth=1;ctx.setLineDash(i?[2,5]:[]);ctx.stroke();ctx.setLineDash([]);});
  }
  function dome(cx,top,bottom,inset,fill,stroke){
    const x=30+inset,r=330-inset,t=top+inset*.45;
    ctx.beginPath();ctx.moveTo(x,bottom-17);
    ctx.bezierCurveTo(x+17,t+15,cx-55,t,cx,t);
    ctx.bezierCurveTo(cx+55,t,r-17,t+15,r,bottom-17);
    ctx.quadraticCurveTo(r+2,bottom,r-13,bottom);
    ctx.lineTo(x+13,bottom);ctx.quadraticCurveTo(x-2,bottom,x,bottom-17);ctx.closePath();
    ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}
  }
  function tissue(cx,top,bottom){
    const scalp=ctx.createLinearGradient(0,top,0,bottom);scalp.addColorStop(0,'#ecdbd5');scalp.addColorStop(1,'#e1c9bd');
    const skull=ctx.createLinearGradient(0,top,0,bottom);skull.addColorStop(0,'#faf4e8');skull.addColorStop(1,'#e5e4d9');
    const brain=ctx.createLinearGradient(0,top,0,bottom);brain.addColorStop(0,'#e4f1f6');brain.addColorStop(1,'#cddfe9');
    dome(cx,top,bottom,0,scalp,'#d6c5bd');
    dome(cx,top+7,bottom-3,5,skull,'#e2d9c9');
    dome(cx,top+16,bottom-7,11,brain,'#c5dce7');
    ctx.save();
    // Clip the subtle tissue pattern inside the innermost layer.
    ctx.clip();
    for(let i=0;i<5;i++){
      const y=top+28+i*10;
      curve([[33,y+8],[110,y-5],[240,y-4],[327,y+8]],'rgba(91,147,170,.14)',.8);
    }
    ctx.restore();
  }
  function legend(label,x,y,color){
    dot(x,y,3.2,color);text(label,x+8,y,10,ink,'left',500);
  }
  function beam(path,phase,color=blue,offset=0,dashed=false,progress=1){
    if(progress<=0)return;
    ctx.save();ctx.shadowColor=color;ctx.shadowBlur=7;
    if(progress>=1)curve(path,color,dashed?1.3:1.9,dashed?[4,4]:[]);
    else{
      const points=[];
      for(let i=0;i<=32;i++){const t=progress*i/32,u=1-t;
        points.push([u*u*u*path[0][0]+3*u*u*t*path[1][0]+3*u*t*t*path[2][0]+t*t*t*path[3][0],
          u*u*u*path[0][1]+3*u*u*t*path[1][1]+3*u*t*t*path[2][1]+t*t*t*path[3][1]]);}
      curve(points,color,dashed?1.3:1.9,dashed?[4,4]:[]);
    }
    ctx.restore();
    if(progress>=1)pulse(path,phase,color,offset);
  }
  function draw(phase,now=performance.now()){
    ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,360,252);
    // The scalp stays fixed in its card. No light or glow is rendered while
    // the shared device is flying in, turning, or leaving the contact point.
    const ty=139,bottom=225,sx=178;
    const raw=workflowSensorPoint?.(index,canvas);
    const active=visible&&card.dataset.active==='true';
    const landed=active&&(shared()?raw?.landed===true:probe.complete&&probe.naturalWidth>0);
    if(index<2){
      if(landed){if(contactSince===null)contactSince=now;}
      else contactSince=null;
      const elapsed=contactSince===null?0:Math.max(0,now-contactSince-160);
      const forward=reduced.matches&&landed?1:clamp(elapsed/650,0,1);
      const returned=reduced.matches&&landed?1:clamp((elapsed-550)/650,0,1);
      const lightPhase=(elapsed/2300)%1;
      ring(211,76,88,59);
      tissue(sx,ty,bottom);
      // These positions are the two physical optical ports projected by the
      // existing WebGL camera. Static mobile artwork has the same contact point.
      const source=shared()&&raw?.source?[raw.source.x,raw.source.y]:[175,136];
      const detector=shared()&&raw?.detector?[raw.detector.x,raw.detector.y]:[181,136];
      if(index===0){
        if(forward>0){
          const [ex,ey]=source;
          const paths=[
            [[ex,ey],[ex-13,ty+17],[ex-46,ty+45],[ex-32,bottom-14]],
            [[ex,ey],[ex,ty+20],[ex+1,ty+43],[ex+4,bottom-13]],
            [[ex,ey],[ex+14,ty+17],[ex+48,ty+45],[ex+36,bottom-14]]
          ];
          paths.forEach((p,i)=>beam(p,lightPhase,blue,i*.23,false,forward));
        }
        legend('Scalp',78,241,'#dcb9ac');legend('Skull',155,241,'#d8d1b9');legend('Brain tissue',227,241,'#a8c9da');
      }else{
        const deep=195,hx=226;
        const patch=ctx.createRadialGradient(hx,deep,2,hx,deep,28);patch.addColorStop(0,'rgba(165,88,92,.48)');patch.addColorStop(1,'rgba(165,88,92,0)');
        ctx.fillStyle=patch;ctx.beginPath();ctx.ellipse(hx,deep,30,17,0,0,Math.PI*2);ctx.fill();
        if(forward>0){
          const [ex,ey]=source,[dx,dy]=detector;
          const l1=[[ex,ey],[ex-38,ty+25],[ex-62,deep],[145,deep]],
            l2=[[145,deep],[dx-5,deep+5],[dx+10,ty+14],[dx,dy]];
          const r1=[[ex,ey],[ex+35,ty+23],[ex+64,deep],[226,deep]],
            r2=[[226,deep],[dx+24,deep],[dx+3,ty+18],[dx,dy]];
          beam(l1,lightPhase,blue,0,false,forward);beam(r1,lightPhase,'#4c91b5',.15,false,forward);
          beam(l2,lightPhase,blue,.45,false,returned);beam(r2,lightPhase,'#9aadb8',.52,true,returned);
        }
        legend('More light returns',48,241,blue);legend('Greater absorption',205,241,'#b78b8c');
      }
      fallbackModel(178,136,108,'probe');
      if(forward>0){dot(source[0],source[1],7,'#5aabc9',.10*forward);dot(source[0],source[1],2,'#3a8ab5',.8*forward);}
    }else{
      ring(256,112,75,92);
      const panel=ctx.createLinearGradient(0,0,145,0);panel.addColorStop(0,'rgba(255,255,255,.90)');panel.addColorStop(1,'rgba(240,248,251,.72)');
      box(16,24,125,75,12,panel,'rgba(35,105,155,.14)');
      text('Optical signal',27,39,10,blue,'left',600);
      for(let i=0;i<3;i++)curve([[27,54+i*13],[130,54+i*13]],'#dbe9ef',.8);
      const signal=[[27,73],[39,73],[47,61],[54,87],[62,54],[72,74],[80,64],[90,80],[103,60],[130,73]];
      curve(signal,blue,1.7);dot(27+103*phase,73,2.8,blue,.8);
      box(16,137,125,75,12,panel,'rgba(35,105,155,.14)');
      text('Machine learning',27,152,10,blue,'left',600);
      const nodes=[[30,166],[30,182],[30,198],[76,174],[76,191],[123,183]];
      for(const a of nodes.slice(0,3))for(const b of nodes.slice(3,5))curve([a,b],'#b3ccda',1);
      for(const a of nodes.slice(3,5))curve([a,nodes[5]],'#b3ccda',1);
      nodes.forEach((p,i)=>dot(...p,3.5,Math.floor(phase*nodes.length)===i?blue:'#9bbdcc'));
      curve([[78,101],[78,131]],'#80acc4',1.2,[3,3]);arrow(78,131,Math.PI/2,blue);
      curve([[145,183],[168,183],[168,124],[188,124]],'#80acc4',1.2,[3,3]);arrow(188,124,0,blue);
      fallbackModel(256,117,174,'display');
      text('Screening result',256,231,11,blue,'center',600);
      text('Supports clinical judgement',256,245,9,muted,'center');
    }
  }
  function update(now){
    frame=0;
    if(!visible||card.dataset.active!=='true'||reduced.matches){draw(.45);return;}
    draw((now/2300)%1,now);
    frame=requestAnimationFrame(update);
  }
  const sync=()=>{
    if(visible&&card.dataset.active==='true'&&!reduced.matches){
      if(!frame)frame=requestAnimationFrame(update);
    }else{if(frame)cancelAnimationFrame(frame);frame=0;draw(.45);}
  };
  if('IntersectionObserver' in window){
    new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);sync();},{threshold:.15}).observe(card);
  }else visible=true;
  new MutationObserver(sync).observe(card,{attributes:true,attributeFilter:['data-active']});
  reduced.addEventListener?.('change',sync);
  window.addEventListener('resize',sync,{passive:true});
  probe.onload=sync;display.onload=sync;
  if(index<2)probe.src=assets+'CEREBO_v37_03_sensor.webp';
  else display.src=assets+'CEREBO_v37_02_display.webp';
  sync();
  return figure;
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
        const slot=makeSlot();slot.dataset.scene='feature-card';
        const demo=technologyDemo(i,card);slot.append(demo);
        card.classList.add('bio-feature-card');
        card.append(copy,slot);
        entries.push({slot:demo,section:tech,yaw:angles[i]??0,side:'right',kind:'section',scene:'feature-card',zone:'feature-'+i,workflowMode:i===2?'display':'probe'});
      });
      tech.replaceChildren(intro,stack);tech.classList.add('bio-scene','bio-scene-feature-stack');
      result.set(tech,entries);
    }
  }
  // The first journey terminates at the R in the research heading.
  // Do not add a device tile or anchor to Who we serve or News.
  const research=home.querySelector('#clinical-evidence');
  const researchLetter=research?.querySelector('.bio-research-letter-slot');
  if(researchLetter)result.set(research,[{slot:researchLetter,section:research,yaw:0,side:'inline',kind:'section',scene:'research-letter',zone:'research-letter'}]);
  // The second journey begins in the FAQ wordmark, not at the news section.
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
  heroAnchor.innerHTML = '<div class="bio-hero-media"><img class="bio-hero-poster bio-journey-mobile-poster" src="'+posterUrl+'" alt="CEREBO handheld screening device"></div>';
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
  const meetLetter = showcase.querySelector('.bio-meet-letter-slot');
  const footerSlot = home.querySelector('.bio-footer-model-slot');
  const footer = document.querySelector('footer.bio-compact-footer');
  if (!meetLetter) return null;

  const stage = document.createElement('div');
  stage.className = 'bio-journey-stage';
  stage.dataset.state = 'poster';
  stage.setAttribute('aria-label', 'CEREBO device travelling through the page');
  stage.innerHTML = '<img class="bio-journey-poster" src="' + posterUrl + '" alt="CEREBO handheld screening device" decoding="async"><div class="bio-journey-canvas" hidden></div>';
  addRotationCue(stage);
  document.body.append(stage);
  document.body.classList.add('bio-journey-active');
  const host = stage.querySelector('.bio-journey-canvas');
  const poster = stage.querySelector('.bio-journey-poster');
  const faqLetter=home.querySelector('.bio-faq-letter-slot');
  const researchLetter=home.querySelector('.bio-research-letter-slot');
  let viewer = null, viewerActive = false;
  let lastYaw = null, lastTransform = '', lastZone = '';
  let target = null, displayed = null, motionFrame = 0, lastFrame = 0, lastViewport = '';
  let journeyEndY = Infinity, geometryDirty = true, cachedPoints = [], earlyPoints = [], resumedPoints = [], lastScroll = NaN, heroBottom = 0, faqPoint = null, meetPoint = null, researchPoint = null;

  const ordered = () => [
    {slot:heroMedia, section:hero, yaw:0, kind:'hero'},
    ...[...home.querySelectorAll('.bio-section, #cerebo-showcase')].flatMap(section =>
      section === showcase ? [{slot:meetLetter,section,yaw:0,side:'inline',kind:'section',scene:'meet-letter',zone:'meet-letter'}] :
      sectionSlots.get(section) || []),
    ...(footerSlot&&footer?[{slot:footerSlot,section:footer,yaw:.02,kind:'footer'}]:[])
  ];
  function pointFor(entry) {
    const rect=entry.slot.getBoundingClientRect();
    const small=innerWidth<768;
    const central=entry.scene==='audience'||entry.scene==='product-features';
    let width=Math.min(rect.width,small?290:central?520:440), height;
    let y=scrollY+rect.top+rect.height/2;
    let x=rect.left+rect.width/2;
    let hold=Math.min(innerHeight*.19,rect.height*.22),focusY=null,cardTop=null,cardBottom=null;
    if(entry.kind==='hero') {
      width=Math.min(rect.width,550); height=Math.min(rect.height,width*1.25);
      hold=Math.min(innerHeight*.30,rect.height*.32);
    } else if(entry.scene==='meet-letter') {
      const sceneBounds=(entry.section.closest('#bio-showcase-slot')||entry.section).getBoundingClientRect();
      const wordmarkBounds=(entry.section.querySelector('.bio-meet-wordmark')||entry.slot).getBoundingClientRect();
      x=wordmarkBounds.left+wordmarkBounds.width/2;
      y=scrollY+wordmarkBounds.top+wordmarkBounds.height/2;
      width=Math.min(rect.width*2.20,rect.height*2.05,innerHeight*.86);height=width*1.25;
      hold=Math.min(innerHeight*.32,Math.max(96,sceneBounds.height*.28));
    } else if(entry.kind==='footer') {
      width=Math.min(rect.width*1.06,small?324:513);height=width*1.25;
      y=footer.getBoundingClientRect().top+scrollY;hold=0;
    } else if(entry.scene==='research-letter') {
      // Fit the actual visible product to the cap height of the inline R.
      width=Math.min(rect.width*1.34,rect.height*1.12);height=width*1.25;
      hold=Math.min(innerHeight*.32,Math.max(96,entry.section.getBoundingClientRect().height*.30));
    } else if(entry.scene==='faq-letter') {
      width=Math.min(rect.width*.96,rect.height*.78);height=width*1.25;
      hold=Math.min(innerHeight*.34,Math.max(100,entry.section.getBoundingClientRect().height*.30));
    } else if(entry.scene==='about') {
      // The transparent shared viewer fits its mesh at .68 of its canvas.
      // Size the canvas so the rendered device matches the copy-defined anchor.
      const meshFit=.68;
      width=Math.min(rect.width,rect.height*.8)/meshFit;
      height=width*1.25;
    } else if(entry.scene==='product-features') {
      // Slightly enlarge only this showcase, preserving the shared anchor and glass alignment.
      width=Math.min(rect.width,520,rect.height*.88);height=width*1.25;
    } else if(entry.scene==='feature-card') {
      const probe=entry.workflowMode==='probe';
      width=probe?Math.min(rect.width*.54,rect.height*.84,310):Math.min(rect.width*.56,rect.height*.90,350);
      height=width*1.25;
      if(probe){
        // Dock the actual optical window at the curved scalp contact point.
        const sensor=viewer?.getWorkflowTargetSensor?.()??{x:.18,y:.23};
        const scale=width/440,dx=(sensor.x-.5)*440*scale,dy=(sensor.y-.5)*550*scale;
        // The probe is tilted in 3D, so the stage itself stays upright.
        x=rect.left+rect.width*(178/360)-dx;
        y=scrollY+rect.top+rect.height*(139/252)-dy;
      }else{
        x=rect.left+rect.width*(256/360);
        y=scrollY+rect.top+rect.height*(117/252);
      }
      // Scroll focus follows the whole card, not the model's upper anchor.
      // Otherwise the selected card could already be in transition.
      const card=entry.slot.closest('.bio-feature-card')?.getBoundingClientRect()||rect;
      cardTop=scrollY+card.top;cardBottom=scrollY+card.bottom;
      focusY=(cardTop+cardBottom)/2;
      hold=Math.min(innerHeight*.32,card.height*.43);
    } else {
      width=Math.min(width,rect.height*.8);height=width*1.25;
    }
    const roll=entry.scene==='feature-card'?0:entry.kind!=='section'?0:entry.side==='left'?-5:entry.side==='right'?5:0;
    return {...entry,anchorY:y,focusY:focusY??y,cardTop,cardBottom,hold,x,width,height,roll,opacity:1,slotTop:scrollY+rect.top,slotBottom:scrollY+rect.bottom,slotWidth:rect.width,slotHeight:rect.height};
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
          width,height,yaw:mix(p.yaw,q.yaw,t)+.16*arc,roll:mix(p.roll,q.roll,t)+(q.x>p.x?4:-4)*arc,workflowMode:(t<.5?p:q).workflowMode??null,opacity:1};
      }
    }
    return {...points[points.length-1],y:points[points.length-1].anchorY};
  }
  function measure() {
    placeHero();
    cachedPoints=ordered().map(pointFor).filter(p=>(p.scene==='faq-letter'||p.scene==='research-letter')?p.width>18&&p.height>18:p.width>30&&p.height>30).sort((a,b)=>a.focusY-b.focusY);
    cachedPoints.forEach((p,i)=>{
      const prev=cachedPoints[i-1],next=cachedPoints[i+1];
      p.start=p.focusY-Math.min(p.hold,prev?(p.focusY-prev.focusY)*.30:p.hold);
      p.end=p.focusY+Math.min(p.hold,next?(next.focusY-p.focusY)*.30:p.hold);
      if(p.scene==='feature-card'&&p.cardTop!==null){
        const margin=Math.min(48,(p.cardBottom-p.cardTop)*.12);
        p.start=p.cardTop+margin;p.end=p.cardBottom-margin;
      }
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
    const research=home.querySelector('#clinical-evidence');
    journeyEndY=research?research.getBoundingClientRect().bottom+scrollY:Infinity;
    heroBottom=hero.getBoundingClientRect().bottom+scrollY;
    faqPoint=cachedPoints.find(p=>p.scene==='faq-letter')||null;
    // Sample these as separate tracks so there is no interpolation across News.
    researchPoint=cachedPoints.find(p=>p.scene==='research-letter')||null;
    earlyPoints=cachedPoints.filter(p=>p.scene!=='faq-letter'&&p.kind!=='footer'&&(!researchPoint||p.focusY<=researchPoint.focusY));
    resumedPoints=cachedPoints.filter(p=>p.scene==='faq-letter'||p.kind==='footer');
    meetPoint=cachedPoints.find(p=>p.scene==='meet-letter')||null;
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
    const resume=!!faqPoint&&resumedPoints.length>0&&sy+innerHeight*.92>=faqPoint.slotTop;
    const segment=resume?'faq-footer':'intro-research';
    const points=resume?resumedPoints:earlyPoints;
    if(!points.length)return;
    const pose=sample(points,sy+innerHeight*.52);
    const zone=pose.zone||pose.section?.id||(pose.kind==='hero'?'hero':pose.kind==='footer'?'footer':pose.kind);
    const segmentChanged=target?.segment!==segment;
    target={...pose,y:pose.y-sy,zone,segment,scale:Math.min(pose.width/440,pose.height/550)};
    // Reappear directly at the FAQ R (and snap back on reverse scroll), never fly across News.
    if(!displayed||resized||segmentChanged||(Number.isFinite(lastScroll)&&Math.abs(sy-lastScroll)>innerHeight*.85))displayed={...target};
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
    if(innerWidth<1200){stage.style.visibility='hidden';stage.dataset.interactive='false';stage.dataset.rotationCue='false';faqLetter?.classList.remove('bio-faq-letter-docked');researchLetter?.classList.remove('bio-research-letter-docked');meetLetter.classList.remove('bio-meet-letter-docked');if(viewer&&viewerActive){viewer.setActive(false);viewerActive=false;}return;}
    if(geometryDirty||scrollY!==lastScroll||lastViewport!==innerWidth+'x'+innerHeight||!target)update();
    renderMotion(now);
  }
  workflowSensorPoint=(index,canvas)=>{
    if(!displayed||!target||target.zone!=='feature-'+index||index===2||innerWidth<1200||!viewer)return null;
    const p=displayed,rect=canvas.getBoundingClientRect(),optodes=viewer.getWorkflowOptodes?.();
    if(!rect.width||!rect.height||!optodes||stage.dataset.state!=='ready')return null;
    const angle=p.roll*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
    const cx=p.x; // The actual product, not the transparent stage bounds, is docked.
    const project=(sensor)=>{
      const dx=(sensor.x-.5)*440*p.scale,dy=(sensor.y-.5)*550*p.scale;
      return {x:(cx+dx*c-dy*s-rect.left)*360/rect.width,y:(p.y+dx*s+dy*c-rect.top)*252/rect.height};
    };
    const center=project(optodes.center),source=project(optodes.source),detector=project(optodes.detector);
    const close=Math.hypot(center.x-178,center.y-139)<5;
    const stageSettled=Math.abs(p.x-target.x)<1.5&&Math.abs(p.scale-target.scale)<.004&&Math.abs(p.roll-target.roll)<.35;
    const landed=optodes.facing&&optodes.settled&&stageSettled&&close&&stage.style.visibility==='visible';
    // Once the true 3D pose settles, request a final contact alignment pass.
    if(!landed)scheduleFrame();
    return {center,source,detector,landed};
  };
  function renderMotion(now) {
    if(!target||!displayed)return;
    if((target.zone==='feature-0'||target.zone==='feature-1')&&viewer){
      const optical=viewer.getWorkflowOptodes?.(),rect=target.slot?.querySelector('canvas')?.getBoundingClientRect();
      if(optical?.settled&&rect?.width&&rect.height){
        // Align the real projected optical face to the fixed scalp apex,
        // correcting for camera perspective instead of relying on an estimate.
        target.x=rect.left+rect.width*(178/360)-(optical.center.x-.5)*440*target.scale;
        target.y=rect.top+rect.height*(139/252)-(optical.center.y-.5)*550*target.scale;
      }
    }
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
    const p=displayed, halfWidth=Math.min(p.width/2,innerWidth/2), isOpticalDock=target.zone==='feature-0'||target.zone==='feature-1', x=isOpticalDock?p.x:clamp(p.x,halfWidth,innerWidth-halfWidth), y=p.y;
    const transform='translate3d('+(x-220).toFixed(2)+'px,'+(y-275).toFixed(2)+'px,0) scale('+p.scale.toFixed(5)+') rotate('+p.roll.toFixed(3)+'deg)';
    if(transform!==lastTransform){stage.style.transform=transform;lastTransform=transform;}
    // The first journey stays at the research R and never enters Who we serve or News.
    const absoluteY=y+scrollY;
    const withinJourney=target.segment==='faq-footer'?1:clamp((journeyEndY-(absoluteY+p.height*.5))/48,0,1)*clamp((journeyEndY-scrollY)/64,0,1);
    const visible=y+p.height/2>0&&y-p.height/2<innerHeight&&withinJourney>0;
    stage.style.opacity=String(withinJourney);
    const interactive=visible&&target.zone==='meet-letter'&&!unsettled&&!!viewer;
    stage.dataset.location=target.kind;stage.dataset.zone=target.zone;
    stage.dataset.interactive=String(interactive);
    stage.style.visibility=visible?'visible':'hidden';
    // Keep a readable real letter until the model has actually reached the
    // tiny inline slot; let the letter return as the model moves to the CTA.
    if(faqLetter){
      const rendered=!!viewer||(!poster.hidden&&poster.complete&&poster.naturalWidth>0);
      const docked=!!faqPoint&&rendered&&visible&&
        Math.abs(x-faqPoint.x)<Math.max(5,faqPoint.slotWidth*.30)&&
        Math.abs(y-(faqPoint.anchorY-scrollY))<Math.max(5,faqPoint.slotHeight*.26)&&
        p.width<faqPoint.slotWidth*1.55&&p.width>faqPoint.slotWidth*.65;
      faqLetter.classList.toggle('bio-faq-letter-docked',docked);
    }
    // Replace the research heading's R only once the device is precisely docked.
    if(researchLetter){
      const rendered=!!viewer||(!poster.hidden&&poster.complete&&poster.naturalWidth>0);
      const docked=!!researchPoint&&target.zone==='research-letter'&&rendered&&visible&&
        Math.abs(x-researchPoint.x)<Math.max(4,researchPoint.slotWidth*.20)&&
        Math.abs(y-(researchPoint.anchorY-scrollY))<Math.max(4,researchPoint.slotHeight*.20)&&
        Math.abs(p.width-researchPoint.width)<Math.max(4,researchPoint.width*.15);
      researchLetter.classList.toggle('bio-research-letter-docked',docked);
    }
    // Dock the single travelling device in the full-width product wordmark.
    const meetRendered=!!viewer||(!poster.hidden&&poster.complete&&poster.naturalWidth>0);
    const meetDocked=!!meetPoint&&meetRendered&&visible&&
      Math.abs(x-meetPoint.x)<Math.max(8,meetPoint.slotWidth*.20)&&
      Math.abs(y-(meetPoint.anchorY-scrollY))<Math.max(8,meetPoint.slotHeight*.18)&&
      Math.abs(p.width-meetPoint.width)<Math.max(12,meetPoint.width*.20);
    meetLetter.classList.toggle('bio-meet-letter-docked',meetDocked);
    stage.dataset.rotationCue=String(interactive&&meetDocked);
    const canvas=host.querySelector('canvas');
    if(canvas){canvas.tabIndex=interactive?0:-1;if(!interactive&&document.activeElement===canvas)canvas.blur();}
    if(viewer&&viewerActive!==(visible)){
      viewerActive=visible;viewer.setActive(viewerActive);
    }
    viewer?.setWorkflowMode?.(target.workflowMode??null,isOpticalDock&&!unsettled);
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
  window.addEventListener('scroll',requestScroll,{passive:true});
  window.addEventListener('resize',requestUpdate,{passive:true});
  window.visualViewport?.addEventListener('resize',requestUpdate,{passive:true});
  const ro=new ResizeObserver(requestUpdate);
  ro.observe(home); ro.observe(hero); ro.observe(meetLetter); if(footer)ro.observe(footer);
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
      const {createViewer}=await import('./viewer.bundle.js?v=optical-contact-v1');
      viewer=await createViewer({section:()=>hero,media:stage,host,modelUrl:assets+'CEREBO_v37.glb',scrollMode:'journey',fitScale:.68});
      stage.dataset.state='ready';
      showcase.dataset.meetRotation='true';
      poster.hidden=true;
      lastYaw=null;lastZone='';
      requestUpdate();
    } catch(error) {
      host.hidden=true;
      stage.dataset.state='fallback';
      requestUpdate();
      console.warn('CEREBO journey using product render',error);
    }
  }
  load();
  return {stage, requestUpdate};
}
