const asset = '/cerebo/assets/';

// The hero remains a non-interactive product preview on non-journey devices.
export function mountHeroModel(root) {
  const shell = document.createElement('div');
  shell.className = 'bio-hero-model';
  shell.dataset.state = 'poster';
  shell.innerHTML = `<div class="bio-hero-media"><img class="bio-hero-poster" src="${asset}CEREBO_v37_01_side_three_quarter.webp" alt="CEREBO handheld screening device" decoding="async" fetchpriority="high"></div>`;
  function place() {
    const candidates = [...root.querySelectorAll('header[data-framer-name="Hero"] [data-framer-name="Phone Sticky"]')];
    const target = candidates.find(element => element.getBoundingClientRect().width > 0) || candidates[0];
    if (target && shell.parentElement !== target) target.append(shell);
  }
  place();
  new MutationObserver(() => { if (!shell.isConnected || !shell.parentElement?.getBoundingClientRect().width) place(); }).observe(root, { childList: true, subtree: true });
  window.addEventListener('resize', place, { passive: true });
}

// Two independent layers let the cue appear to pass behind and in front of the handle.
export function addRotationCue(container) {
  if(container.querySelector('.bio-rotate-cue'))return;
  const back=document.createElement('div');
  back.className='bio-rotate-cue bio-rotate-cue-back';
  back.setAttribute('aria-hidden','true');
  back.innerHTML='<svg viewBox="0 0 180 66" fill="none" xmlns="http://www.w3.org/2000/svg"><path class="bio-rotate-stroke" pathLength="1" d="M36 59 C20 53 10 43 11 33 C12 23 21 14 36 8"/><path class="bio-rotate-tip" pathLength="1" d="M25 19 L36 8 L22 7"/></svg>';
  const front=document.createElement('div');
  front.className='bio-rotate-cue bio-rotate-cue-front';
  front.setAttribute('aria-hidden','true');
  front.innerHTML='<svg viewBox="0 0 180 66" fill="none" xmlns="http://www.w3.org/2000/svg"><path class="bio-rotate-stroke" pathLength="1" d="M144 8 C159 14 168 23 169 33 C170 43 160 53 144 59"/><path class="bio-rotate-tip" pathLength="1" d="M155 48 L144 59 L158 60"/></svg><span class="bio-rotate-cue-label">Drag to Rotate</span>';
  container.prepend(back);
  container.append(front);
}

// Tablets, mobile and reduced-motion visitors use a stationary viewer at Meet CEREBO.
export function mountMeetRotation(section) {
  const wordmark=section?.querySelector('.bio-meet-wordmark');
  if(!wordmark || section.dataset.meetBound==='true')return;
  section.dataset.meetBound='true';
  const host=document.createElement('div');
  host.className='bio-meet-local-viewer';
  host.hidden=true;
  wordmark.append(host);
  addRotationCue(host);
  let viewer, loading=false, visible=false, failed=false;
  const shared=()=>document.body.classList.contains('bio-journey-active')&&innerWidth>=1200;
  function update() {
    const local=!shared();
    host.hidden=!local||(!viewer&&!loading);
    host.dataset.rotationCue=String(local&&visible&&!!viewer);
    if(!local){
      viewer?.setActive(false);
      section.dataset.localReady='false';
      return;
    }
    section.dataset.meetRotation=String(!!viewer);
    section.dataset.localReady=String(!!viewer);
    if(viewer){viewer.setActive(visible);return;}
    if(!visible||loading||failed||navigator.connection?.saveData)return;
    loading=true;
    host.hidden=false;
    import('./viewer.bundle.js?v=rotation-only-1').then(module=>module.createViewer({
      section:()=>section,media:host,host,modelUrl:asset+'CEREBO_v37.glb',fitScale:.68,
    })).then(result=>{
      viewer=result;
      host.querySelector('canvas')?.setAttribute('aria-label','Interactive CEREBO device. Drag or use arrow keys to rotate. Press Home to reset.');
      loading=false;
      update();
    }).catch(error=>{
      console.warn('Meet CEREBO interactive preview unavailable',error);
      failed=true;loading=false;host.hidden=true;
    });
  }
  if('IntersectionObserver' in window){
    const observer=new IntersectionObserver(entries=>{
      visible=entries.some(entry=>entry.isIntersecting);
      update();
    },{threshold:.25});
    observer.observe(wordmark);
  }else{visible=true;update();}
  window.addEventListener('resize',update,{passive:true});
  update();
}
