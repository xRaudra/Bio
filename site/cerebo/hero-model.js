const asset = '/cerebo/assets/';

export function mountHeroModel(root) {
  const shell = document.createElement('div');
  shell.className = 'bio-hero-model';
  shell.dataset.state = 'poster';
  shell.innerHTML = `
    <div class="bio-hero-media">
      <img class="bio-hero-poster" src="${asset}CEREBO_v37_01_side_three_quarter.webp" alt="CEREBO handheld screening device" decoding="async" fetchpriority="high">
      <div class="bio-hero-canvas" hidden></div>
    </div>
    <div class="bio-hero-controls" role="group" aria-label="Hero 3D model controls" hidden>
      <span class="bio-hero-control-hint">Drag to rotate</span>
      <button type="button" data-hero-action="out" aria-label="Zoom out">−</button>
      <button type="button" data-hero-action="in" aria-label="Zoom in">+</button>
      <button type="button" data-hero-action="reset" aria-label="Reset 3D view">↻</button>
    </div>
    <button class="bio-hero-enable" type="button" hidden>Explore in 3D</button>
    <p class="bio-hero-status" role="status" aria-live="polite"></p>`;
  const media = shell.querySelector('.bio-hero-media');
  const host = shell.querySelector('.bio-hero-canvas');
  const poster = shell.querySelector('.bio-hero-poster');
  const controls = shell.querySelector('.bio-hero-controls');
  const enable = shell.querySelector('.bio-hero-enable');
  const status = shell.querySelector('.bio-hero-status');
  let viewer;
  let loading;

  function place() {
    const candidates = [...root.querySelectorAll('header[data-framer-name="Hero"] [data-framer-name="Phone Sticky"]')];
    const target = candidates.find(element => element.getBoundingClientRect().width > 0) || candidates[0];
    if (target && shell.parentElement !== target) target.append(shell);
  }
  place();
  new MutationObserver(() => { if (!shell.isConnected || !shell.parentElement?.getBoundingClientRect().width) place(); }).observe(root, { childList: true, subtree: true });
  window.addEventListener('resize', place, { passive: true });

  function fallback(error) {
    if (error) console.warn('The hero product viewer could not initialize', error);
    shell.dataset.state = 'fallback';
    host.hidden = true;
    poster.hidden = false;
    controls.hidden = true;
    enable.hidden = true;
    status.textContent = 'Product preview';
  }

  async function initialize() {
    if (loading || viewer) return;
    let probe;
    try { probe = document.createElement('canvas').getContext('webgl2'); }
    catch (error) { fallback(error); return; }
    if (!probe) { fallback(); return; }
    probe.getExtension('WEBGL_lose_context')?.loseContext();
    shell.dataset.state = 'loading';
    status.textContent = 'Loading interactive 3D…';
    enable.hidden = true;
    host.hidden = false;
    loading = import('./viewer.bundle.js').then(module => module.createViewer({
      section: () => shell.closest('header'), media, host, modelUrl: `${asset}CEREBO_v37.glb`, scrollMode: 'hero', fitScale: .86,
    })).then(result => {
      viewer = result;
      viewer.setActive(true);
      shell.dataset.state = 'ready';
      poster.hidden = true;
      controls.hidden = false;
      status.textContent = '';
    }).catch(fallback);
  }
  controls.addEventListener('click', event => {
    const button = event.target.closest('[data-hero-action]');
    if (button) viewer?.action(button.dataset.heroAction);
  });
  enable.addEventListener('click', initialize);
  if (navigator.connection?.saveData) enable.hidden = false;
  else {
    const visible = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) { visible.disconnect(); initialize(); }
    }, { rootMargin: '120px 0px' });
    visible.observe(media);
  }
}
