import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const HERO_DIRECTION = new THREE.Vector3(-0.6576342583, 0.0364643559, 0.7524543405).normalize();
const VIEW_ROTATION = Math.PI / 7.5;
// The optical face points along -X in the CEREBO GLB. Rotate it down in
// model space, then widen the camera framing for the sideways instrument.
const PROBE_ROLL = Math.PI / 2;
const PROBE_DIRECTION = new THREE.Vector3(0, -.18, .98).normalize();
const DISPLAY_DIRECTION = new THREE.Vector3(1, .06, .13).normalize();
const PROBE_DISTANCE = 1.3;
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
  canvas.setAttribute('aria-label', 'Interactive CEREBO device. Drag or use the rotation controls to inspect the model.');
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
  controls.enableZoom = false;
  controls.minPolarAngle = Math.PI * .09;
  controls.maxPolarAngle = Math.PI * .91;
  // Horizontal touch drags can rotate the product while vertical gestures
  // continue scrolling the page; camera zoom is disabled.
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

  // Track a cross-section near the lower end of the real handle. The
  // rubber grip defines the height; the main polymer shell defines its width.
  let gripMesh = null, bodyMesh = null;
  model.traverse(node => {
    if (!node.isMesh) return;
    if (!gripMesh && /grip.*wraparound.*overmold/i.test(node.name)) gripMesh = node;
    if (!bodyMesh && /main.*sculpted.*head/i.test(node.name)) bodyMesh = node;
  });
  const trackMesh = bodyMesh || gripMesh;
  const gripPoint = new THREE.Vector3();
  const projectedGrip = new THREE.Vector3();
  const projectedEdge = new THREE.Vector3();
  let gripEdges = null;
  if (gripMesh && trackMesh?.geometry?.attributes.position) {
    gripMesh.geometry.computeBoundingBox();
    const gripBounds = gripMesh.geometry.boundingBox;
    const gripY = gripBounds.min.y + (gripBounds.max.y - gripBounds.min.y) * .12;
    const localGuide = trackMesh.worldToLocal(gripMesh.localToWorld(new THREE.Vector3(0,gripY,0)));
    const geometry = trackMesh.geometry;
    geometry.computeBoundingBox();
    const bounds = geometry.boundingBox;
    const positions = geometry.attributes.position;
    const y = localGuide.y;
    const band = (bounds.max.y - bounds.min.y) * (trackMesh === bodyMesh ? .025 : .08);
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (let i = 0; i < positions.count; i++) {
      if (Math.abs(positions.getY(i) - y) > band) continue;
      const x = positions.getX(i), z = positions.getZ(i);
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minZ = Math.min(minZ, z); maxZ = Math.max(maxZ, z);
    }
    if (Number.isFinite(minX)) {
      gripPoint.set((minX + maxX) / 2, y, (minZ + maxZ) / 2);
      gripEdges = [
        new THREE.Vector3(minX,y,minZ),new THREE.Vector3(minX,y,maxZ),
        new THREE.Vector3(maxX,y,minZ),new THREE.Vector3(maxX,y,maxZ)
      ];
    }
  }

  // Cache real mesh vertices in pivot space. The lowest projected vertex
  // gives the true visible silhouette edge, not the empty corners of a box.
  const silhouetteMeshes=[];
  let vertexCount=0;
  model.traverse(node=>{
    if(!node.isMesh||!node.geometry?.attributes.position)return;
    silhouetteMeshes.push(node);vertexCount+=node.geometry.attributes.position.count;
  });
  pivot.updateMatrixWorld(true);
  const inversePivot=new THREE.Matrix4().copy(pivot.matrixWorld).invert();
  const localTransform=new THREE.Matrix4();
  const silhouetteVertices=new Float32Array(vertexCount*3);
  const silhouettePoint=new THREE.Vector3();
  let vertexOffset=0;
  for(const mesh of silhouetteMeshes){
    localTransform.multiplyMatrices(inversePivot,mesh.matrixWorld);
    const positions=mesh.geometry.attributes.position;
    for(let i=0;i<positions.count;i++){
      silhouettePoint.fromBufferAttribute(positions,i).applyMatrix4(localTransform);
      silhouetteVertices[vertexOffset++]=silhouettePoint.x;
      silhouetteVertices[vertexOffset++]=silhouettePoint.y;
      silhouetteVertices[vertexOffset++]=silhouettePoint.z;
    }
  }
  const silhouetteProjection=new THREE.Matrix4();
  function projectedBottom(){
    // Only two clip-space components are needed; avoid allocating vectors
    // or traversing the scene for every vertex on each animation frame.
    const m=silhouetteProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(pivot.matrixWorld).elements;
    let lowest=Infinity;
    for(let i=0;i<silhouetteVertices.length;i+=3){
      const x=silhouetteVertices[i],y=silhouetteVertices[i+1],z=silhouetteVertices[i+2];
      const w=m[3]*x+m[7]*y+m[11]*z+m[15];
      if(w>0){
        const v=(m[1]*x+m[5]*y+m[9]*z+m[13])/w;
        if(v<lowest)lowest=v;
      }
    }
    return Number.isFinite(lowest)?(1-lowest)*50:100;
  }

  function updateGripCue() {
    if (!trackMesh || !gripEdges || !media.querySelector('.bio-rotate-cue')) return;
    projectedGrip.copy(gripPoint).applyMatrix4(trackMesh.matrixWorld).project(camera);
    if (!Number.isFinite(projectedGrip.x) || !Number.isFinite(projectedGrip.y)) return;
    let left = Infinity, right = -Infinity;
    for (const edge of gripEdges) {
      projectedEdge.copy(edge).applyMatrix4(trackMesh.matrixWorld).project(camera);
      left = Math.min(left, projectedEdge.x);
      right = Math.max(right, projectedEdge.x);
    }
    const width = THREE.MathUtils.clamp((right - left) * 50 * 1.90, 30, 50);
    const cueX = (1 + (left + right) / 2) * 50;
    const cueY = (1 - projectedGrip.y) * 50;
    const bottom = projectedBottom();
    const arrowHeight = media.clientWidth * width / 100 * 66 / 180;
    const cueTop = media.clientHeight * cueY / 100 - arrowHeight / 2;
    const modelBottom = media.clientHeight * bottom / 100;
    const labelTop = Math.max(arrowHeight+5,modelBottom-cueTop+5);
    media.style.setProperty('--bio-cue-x',cueX.toFixed(3) + '%');
    media.style.setProperty('--bio-cue-y',cueY.toFixed(3) + '%');
    media.style.setProperty('--bio-cue-width',width.toFixed(3) + '%');
    if(Number.isFinite(labelTop))media.style.setProperty('--bio-cue-label-top',labelTop.toFixed(2)+'px');
    media.dataset.gripTracked = 'true';
  }

  let initialDistance = 0;
  let active = false;
  let visible = false;
  let manuallyControlled = false;
  let targetYaw = 0;
  let cameraGoal = null;
  let frameId = 0;
  let lastTime = 0;
  let frames = 0;
  let workflowMode = null, targetRoll = 0, workflowStartedAt = 0, probeLocked = false;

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
    if (workflowMode === null) cameraGoal = null;
    else if (cameraGoal) cameraGoal.radius = initialDistance * (workflowMode === 'probe' ? PROBE_DISTANCE : 1);
    const direction = camera.position.lengthSq() ? camera.position.clone().normalize() : HERO_DIRECTION;
    camera.position.copy(direction).multiplyScalar(THREE.MathUtils.clamp(initialDistance * zoomRatio, controls.minDistance, controls.maxDistance));
    controls.update();
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, touchDevice.matches ? 1.25 : 1.65));
    renderer.setSize(width, height, false);
    schedule();
  }

  function scrollTarget() {
    if (workflowMode !== null || scrollMode === 'journey' || manuallyControlled || reducedMotion.matches) return;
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
    pivot.rotation.z = reducedMotion.matches ? targetRoll : THREE.MathUtils.damp(pivot.rotation.z, targetRoll, 11, delta);
    renderer.render(scene, camera);
    updateGripCue();
    frames++;
    // Expose minimal diagnostic state for the automated interaction test.
    host.dataset.yaw = pivot.rotation.y.toFixed(5);
    host.dataset.distance = camera.position.length().toFixed(6);
    host.dataset.azimuth = controls.getAzimuthalAngle().toFixed(5);
    host.dataset.frames = String(frames);
    if (cameraGoal || changed || Math.abs(pivot.rotation.y - targetYaw) > .0005 || Math.abs(pivot.rotation.z - targetRoll) > .0005) schedule();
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
    if (name !== 'left' && name !== 'right') return;
    manuallyControlled = true;
    targetYaw = pivot.rotation.y;
    const spherical = cameraGoal?.clone() || new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    spherical.theta += name === 'left' ? -.22 : .22;
    aimAt(spherical);
  }

  canvas.addEventListener('keydown', event => {
    const actions = { ArrowLeft: 'left', ArrowRight: 'right', Home: 'reset' };
    if (actions[event.key]) { event.preventDefault(); action(actions[event.key]); }
  });

  resize();
  reset(true);
  renderer.render(scene, camera);
  updateGripCue();
  host.dataset.triangles = String(renderer.info.render.triangles);
  host.dataset.drawCalls = String(renderer.info.render.calls);

  // Geometry-driven docking API used by the single scrolling viewer.
  // Coordinates are normalized to the transparent WebGL canvas.
  function opticalPoint(px,py,pz,view=camera){
    const p=pivot.localToWorld(new THREE.Vector3(px,py,pz).sub(center)).project(view);
    return {x:(p.x+1)*.5,y:(1-p.y)*.5};
  }

  function lockProbePose(){
    cameraGoal=null;targetYaw=0;targetRoll=PROBE_ROLL;
    pivot.rotation.set(0,0,PROBE_ROLL);
    controls.target.set(0,0,0);
    camera.position.copy(PROBE_DIRECTION).multiplyScalar(initialDistance*PROBE_DISTANCE);
    const damping=controls.enableDamping;
    controls.enableDamping=false;controls.update();controls.enableDamping=damping;
    camera.lookAt(0,0,0);camera.updateMatrixWorld(true);pivot.updateMatrixWorld(true);
    renderer.render(scene,camera);
    probeLocked=true;host.dataset.workflowPose='probe-locked';
    schedule();
  }

  function setWorkflowMode(mode,dock=false){
    if(mode===workflowMode){
      if(mode==='probe'&&dock&&!probeLocked&&performance.now()-workflowStartedAt>=180)lockProbePose();
      return;
    }
    workflowMode=mode;probeLocked=false;workflowStartedAt=performance.now();
    targetRoll=mode==='probe'?PROBE_ROLL:0;
    host.dataset.workflowPose=mode||'journey';
    if(mode===null){reset();schedule();return;}
    manuallyControlled=false;targetYaw=0;controls.target.set(0,0,0);
    const direction=mode==='probe'?PROBE_DIRECTION:DISPLAY_DIRECTION;
    const distance=initialDistance*(mode==='probe'?PROBE_DISTANCE:1);
    aimAt(new THREE.Spherical().setFromVector3(direction.clone().multiplyScalar(distance)));
    schedule();
  }

  function getWorkflowTargetSensor(){
    const view=camera.clone();
    view.position.copy(PROBE_DIRECTION).multiplyScalar(initialDistance*PROBE_DISTANCE);
    view.lookAt(0,0,0);view.updateMatrixWorld(true);
    const p=new THREE.Vector3(-.0773,.0933,0).sub(center)
      .applyAxisAngle(new THREE.Vector3(0,0,1),PROBE_ROLL).project(view);
    return {x:(p.x+1)*.5,y:(1-p.y)*.5};
  }

  function getWorkflowOptodes(){
    pivot.updateMatrixWorld(true);camera.updateMatrixWorld(true);
    const center=opticalPoint(-.0773,.0933,0),screen=opticalPoint(.0267,.0913,0);
    const facing=center.y>screen.y+.08;
    const direction=camera.position.clone().sub(controls.target).normalize();
    const settled=workflowMode==='probe'&&facing&&(probeLocked||
      (!cameraGoal&&Math.abs(pivot.rotation.y)<.012&&Math.abs(pivot.rotation.z-PROBE_ROLL)<.018&&direction.dot(PROBE_DIRECTION)>.9995));
    return {center,source:opticalPoint(-.0773,.0933,-.009),detector:opticalPoint(-.0773,.0933,.009),settled,facing};
  }

  return {
    action,
    setWorkflowMode,
    getWorkflowTargetSensor,
    getWorkflowOptodes,
    setJourneyYaw(value, resume = false) {
      // Do not let the ordinary scroll-yaw controller fight the optical pose.
      if (workflowMode !== null) return;
      if (resume && manuallyControlled) reset();
      if (manuallyControlled || !Number.isFinite(value)) return;
      targetYaw = value;
      schedule();
    },
    setActive(value) {
      active = value;
      controls.enabled = value;
      if (value) { resize(); scrollTarget(); schedule(); }
      else { if (frameId) cancelAnimationFrame(frameId); frameId = 0; lastTime = 0; }
    },
  };
}
