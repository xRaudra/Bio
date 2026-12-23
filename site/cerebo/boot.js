import { mountHeroModel } from './hero-model.js';
import { mountContactPreviews } from './contact-preview.js';
import { mountBranding } from './branding.js';
import { mountNavigation } from './navigation.js';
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
      <h2 id="cerebo-title">Introducing CEREBO®.</h2>
      <p>Explore the handheld, non-invasive brain injury screening device, its touchscreen and optical sensor assembly from every angle.</p>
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
          <p class="ce-hint">Drag to rotate · Use the zoom controls</p>
          <div class="ce-controls" role="group" aria-label="3D model controls">
            <button class="ce-control" type="button" data-action="left" aria-label="Rotate left">↶</button>
            <button class="ce-control" type="button" data-action="right" aria-label="Rotate right">↷</button>
            <button class="ce-control" type="button" data-action="in" aria-label="Zoom in">+</button>
            <button class="ce-control" type="button" data-action="out" aria-label="Zoom out">−</button>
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
    loading = import('./viewer.bundle.js').then(module => module.createViewer({ section, media, host, modelUrl: `${assets}CEREBO_v37.glb` }))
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

function mount() {
  const root = document.getElementById('main');
  const home = window.__bioHomeContent;
  if (!root || !home || home.dataset.bioMounted === 'true') return;
  home.dataset.bioMounted = 'true';
  mountNavigation();
  mountBranding();
  const section = renderShowcase();
  home.querySelector('#bio-showcase-slot').replaceChildren(section);
  function place() {
    const hero = root.querySelector('main[data-framer-name="Main"] > header[data-framer-name="Hero"]');
    if (hero && home.previousElementSibling !== hero) hero.insertAdjacentElement('afterend', home);
    else if (!hero && !home.isConnected) root.insertAdjacentElement('afterend', home);
  }
  place();
  mountContactPreviews(root, home);
  mountHeroModel(root);
  initialize(section);
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'start' });
  // Keep the independently managed product section in its proper position if a
  // responsive Framer layout change replaces the underlying hero subtree.
  const observer = new MutationObserver(() => {
    if (!home.isConnected || home.previousElementSibling?.dataset.framerName !== 'Hero') place();
  });
  observer.observe(root, { childList: true, subtree: true });
}

// The main Framer module signals when it has executed. This avoids waiting
// for all page images and other unrelated resources, while keeping the new
// section out of the server-rendered tree during initial hydration.
function mountWhenRuntimeReady() {
  const schedule = () => requestAnimationFrame(() => requestAnimationFrame(mount));
  if (window.__bioFramerReady || document.readyState === 'complete') schedule();
  else window.addEventListener('bio:framer-ready', schedule, { once: true });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountWhenRuntimeReady, { once: true });
else mountWhenRuntimeReady();
