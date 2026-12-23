import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const HERO_DIRECTION = new THREE.Vector3(-0.6576342583, 0.0364643559, 0.7524543405).normalize();
const VIEW_ROTATION = Math.PI / 7.5;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const touchDevice = matchMedia('(pointer: coarse)');
const modelCache = new Map();

function loadModel(modelUrl) {
  if (!modelCache.has(modelUrl)) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const pending = loader.loadAsync(modelUrl).then(gltf => gltf.scene).catch(error => {
      modelCache.delete(modelUrl);
      throw error;
    });
    modelCache.set(modelUrl, pending);
  }
  return modelCache.get(modelUrl);
}

export async function createViewer({ section, media, host, modelUrl, scrollMode = 'section', fitScale = .90 }) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = .94;
  renderer.setClearColor(0xffffff, 0);
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Interactive CEREBO device. Use the rotation and zoom controls to inspect the model.');
  host.append(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, .0001, 10);
  const room = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(room, .04);
  scene.environment = environment.texture;
  scene.environmentIntensity = .78;
  room.dispose();
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9c6dc, .68));
  const key = new THREE.DirectionalLight(0xffffff, 1.65);
  key.position.set(-2, 3, 4);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xe6efff, .55);
  fill.position.set(4, 1.1, -2);
  scene.add(fill);

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = !reducedMotion.matches;
  controls.dampingFactor = .085;
  controls.enablePan = false;
  controls.rotateSpeed = .75;
  controls.zoomSpeed = .8;
  controls.minPolarAngle = Math.PI * .09;
  controls.maxPolarAngle = Math.PI * .91;
  // Horizontal touch drags can rotate the product while vertical gestures
  // continue scrolling the page; the toolbar provides reliable mobile zoom.
  canvas.style.touchAction = touchDevice.matches ? 'pan-y' : 'none';
  canvas.addEventListener('pointerdown', () => canvas.focus({ preventScroll: true }));
  canvas.addEventListener('wheel', event => {
    if (document.activeElement !== canvas) event.stopImmediatePropagation();
  }, { capture: true, passive: true });

  let model;
  try {
    model = (await loadModel(modelUrl)).clone(true);
  } catch (error) {
    controls.dispose();
    environment.dispose();
    renderer.dispose();
    canvas.remove();
    throw error;
  }

  const box = new THREE.Box3().setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  const radius = box.getBoundingSphere(new THREE.Sphere()).radius;
  if (!Number.isFinite(radius) || radius <= 0) throw new Error('The CEREBO model has invalid bounds');
  const pivot = new THREE.Group();
  model.position.sub(center);
  pivot.add(model);
  scene.add(pivot);

  let initialDistance = 0;
  let active = false;
  let visible = false;
  let manuallyControlled = false;
  let targetYaw = 0;
  let cameraGoal = null;
  let frameId = 0;
  let lastTime = 0;
  let frames = 0;

  function schedule() {
    if (!frameId && active && visible) frameId = requestAnimationFrame(render);
  }

  function resize() {
    const width = Math.max(1, Math.round(media.clientWidth));
    const height = Math.max(1, Math.round(media.clientHeight));
    const aspect = width / height;
    const vertical = THREE.MathUtils.degToRad(camera.fov) / 2;
    const horizontal = Math.atan(Math.tan(vertical) * aspect);
    const fittedDistance = radius / Math.sin(Math.min(vertical, horizontal)) * fitScale;
    const zoomRatio = initialDistance ? camera.position.distanceTo(controls.target) / initialDistance : 1;
    initialDistance = fittedDistance;
    camera.aspect = aspect;
    camera.near = radius / 100;
    camera.far = radius * 100;
    camera.updateProjectionMatrix();
    controls.minDistance = radius * 1.15;
    controls.maxDistance = initialDistance * 2.1;
    cameraGoal = null;
    const direction = camera.position.lengthSq() ? camera.position.clone().normalize() : HERO_DIRECTION;
    camera.position.copy(direction).multiplyScalar(THREE.MathUtils.clamp(initialDistance * zoomRatio, controls.minDistance, controls.maxDistance));
    controls.update();
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, touchDevice.matches ? 1.25 : 1.65));
    renderer.setSize(width, height, false);
    schedule();
  }

  function scrollTarget() {
    if (manuallyControlled || reducedMotion.matches) return;
    const element = typeof section === 'function' ? section() : section;
    if (!element) return;
    const rect = element.getBoundingClientRect();
    if (scrollMode === 'hero') {
      const travel = Math.max(1, rect.height - innerHeight);
      const progress = THREE.MathUtils.clamp(-rect.top / travel, 0, 1);
      targetYaw = progress * Math.PI * .7;
    } else {
      const progress = THREE.MathUtils.clamp((innerHeight - rect.top) / (innerHeight + rect.height), 0, 1);
      targetYaw = (progress - .48) * VIEW_ROTATION;
    }
    schedule();
  }

  function render(now) {
    frameId = 0;
    if (!active || !visible) return;
    const delta = lastTime ? Math.min((now - lastTime) / 1000, .04) : .016;
    lastTime = now;
    if (cameraGoal) {
      const current = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
      const angle = Math.atan2(Math.sin(cameraGoal.theta - current.theta), Math.cos(cameraGoal.theta - current.theta));
      const factor = 1 - Math.exp(-13 * delta);
      const close = Math.abs(angle) < .002 && Math.abs(cameraGoal.phi - current.phi) < .002 && Math.abs(cameraGoal.radius - current.radius) < radius * .001;
      if (close) {
        camera.position.setFromSpherical(cameraGoal).add(controls.target);
        cameraGoal = null;
      } else {
        current.theta += angle * factor;
        current.phi = THREE.MathUtils.lerp(current.phi, cameraGoal.phi, factor);
        current.radius = THREE.MathUtils.lerp(current.radius, cameraGoal.radius, factor);
        camera.position.setFromSpherical(current).add(controls.target);
      }
    }
    const changed = controls.update();
    const currentYaw = pivot.rotation.y;
    pivot.rotation.y = reducedMotion.matches ? targetYaw : THREE.MathUtils.damp(currentYaw, targetYaw, 5, delta);
    renderer.render(scene, camera);
    frames++;
    // Expose minimal diagnostic state for the automated interaction test.
    host.dataset.yaw = pivot.rotation.y.toFixed(5);
    host.dataset.distance = camera.position.length().toFixed(6);
    host.dataset.azimuth = controls.getAzimuthalAngle().toFixed(5);
    host.dataset.frames = String(frames);
    if (cameraGoal || changed || Math.abs(pivot.rotation.y - targetYaw) > .0005) schedule();
    else lastTime = 0;
  }

  function aimAt(spherical, immediate = false) {
    if (immediate || reducedMotion.matches) {
      cameraGoal = null;
      camera.position.setFromSpherical(spherical).add(controls.target);
      controls.update();
    } else cameraGoal = spherical;
    schedule();
  }

  function reset(immediate = false) {
    manuallyControlled = false;
    controls.target.set(0, 0, 0);
    aimAt(new THREE.Spherical().setFromVector3(HERO_DIRECTION.clone().multiplyScalar(initialDistance)), immediate);
    scrollTarget();
    schedule();
  }

  controls.addEventListener('start', () => {
    manuallyControlled = true;
    targetYaw = pivot.rotation.y;
    cameraGoal = null;
    schedule();
  });
  controls.addEventListener('change', schedule);
  window.addEventListener('scroll', scrollTarget, { passive: true });
  const intersection = new IntersectionObserver(entries => {
    visible = entries.some(entry => entry.isIntersecting);
    if (visible) { scrollTarget(); schedule(); }
    else { if (frameId) cancelAnimationFrame(frameId); frameId = 0; lastTime = 0; }
  }, { rootMargin: '40px 0px' });
  intersection.observe(media);
  new ResizeObserver(resize).observe(media);

  function action(name) {
    if (name === 'reset') return reset();
    manuallyControlled = true;
    targetYaw = pivot.rotation.y;
    const spherical = cameraGoal?.clone() || new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    if (name === 'left' || name === 'right') {
      spherical.theta += name === 'left' ? -.22 : .22;
    } else if (name === 'in' || name === 'out') {
      spherical.radius = THREE.MathUtils.clamp(spherical.radius * (name === 'in' ? .82 : 1.22), controls.minDistance, controls.maxDistance);
    }
    aimAt(spherical);
  }

  canvas.addEventListener('keydown', event => {
    const actions = { ArrowLeft: 'left', ArrowRight: 'right', '+': 'in', '=': 'in', '-': 'out', Home: 'reset' };
    if (actions[event.key]) { event.preventDefault(); action(actions[event.key]); }
  });

  resize();
  reset(true);
  renderer.render(scene, camera);
  host.dataset.triangles = String(renderer.info.render.triangles);
  host.dataset.drawCalls = String(renderer.info.render.calls);

  return {
    action,
    setActive(value) {
      active = value;
      controls.enabled = value;
      if (value) { resize(); scrollTarget(); schedule(); }
      else { if (frameId) cancelAnimationFrame(frameId); frameId = 0; lastTime = 0; }
    },
  };
}
