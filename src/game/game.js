import * as THREE from 'three';
import { createWorld, WORLD_MODELS, WORLD_SKINS } from './world.js';
import { createCar, CAR_MODEL } from './car.js';
import { loadModels } from './models.js';
import { createLife, LIFE_MODELS } from './life.js';
import { createInput } from './input.js';

const STOP_DISTANCE = 4.6; // distance à la place d'arrêt pour ouvrir la fiche
const SKY = '#a9d6de';

export async function createGame({ canvas, hint, openButton, stick, knob, brake, onOpen }) {
  await loadModels([CAR_MODEL, ...WORLD_MODELS, ...LIFE_MODELS], WORLD_SKINS);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);
  scene.fog = new THREE.Fog(SKY, 110, 300);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.5, 500);

  scene.add(new THREE.HemisphereLight('#f4f9ff', '#c9c6a4', 3.1));
  const sun = new THREE.DirectionalLight('#fff0d2', 1.9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 160 });
  scene.add(sun, sun.target);

  const world = createWorld(scene);
  const car = createCar(scene, world.colliders);

  const life = createLife(scene, world);

  let running = false;
  let near = null;
  let last = 0;
  let time = 0;

  const input = createInput({
    stick,
    knob,
    brake,
    isActive: () => running,
    onAction: () => near && onOpen(near.place),
  });

  const touchFirst = matchMedia('(pointer: coarse)').matches;
  hint.textContent = touchFirst
    ? 'Conduisez avec le joystick et arrêtez-vous devant un bâtiment pour ouvrir sa fiche.'
    : 'Conduisez avec les flèches ou ZQSD, freinez avec Espace. Arrêtez-vous devant un bâtiment pour ouvrir sa fiche.';

  openButton.addEventListener('click', () => near && onOpen(near.place));

  // --- Clic direct sur un bâtiment ---
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const pickables = world.places.flatMap((p) => p.pickable);
  function pick(e) {
    const rect = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((e.clientY - rect.top) / rect.height) * 2);
    raycaster.setFromCamera(pointer, camera);
    const found = raycaster.intersectObjects(pickables, true)[0];
    return found && world.places.find((p) => p.place.id === found.object.userData.placeId);
  }
  canvas.addEventListener('click', (e) => {
    const target = pick(e);
    if (target) onOpen(target.place);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') canvas.style.cursor = pick(e) ? 'pointer' : '';
  });

  // --- Caméra derrière la voiture ---
  const look = new THREE.Vector3();
  const wanted = new THREE.Vector3();
  let camHeading = car.heading;
  let camDistance = 13;
  let lift = 0; // relève le regard devant un bâtiment, pour voir son panneau

  // Vrai si le point est dans un bâtiment (marge comprise).
  function blocked(x, z) {
    return world.colliders.some((c) => {
      if (c.r) return false;
      const dx = x - c.x;
      const dz = z - c.z;
      const lx = dx * Math.cos(c.rot) - dz * Math.sin(c.rot);
      const lz = dx * Math.sin(c.rot) + dz * Math.cos(c.rot);
      return Math.abs(lx) < c.w / 2 + 1.2 && Math.abs(lz) < c.d / 2 + 1.2;
    });
  }

  function updateCamera(dt) {
    const turn = Math.atan2(Math.sin(car.heading - camHeading), Math.cos(car.heading - camHeading));
    camHeading += turn * (1 - Math.exp(-3.2 * dt));
    const sin = Math.sin(camHeading);
    const cos = Math.cos(camHeading);
    // En portrait, on recule pour garder les panneaux dans le cadre.
    const full = camera.aspect < 0.8 ? 17 : 13;
    let distance = 3;
    while (distance < full && !blocked(car.x - sin * (distance + 0.5), car.z - cos * (distance + 0.5))) {
      distance += 0.5;
    }
    camDistance = THREE.MathUtils.damp(camDistance, distance, distance < camDistance ? 12 : 3, dt);
    wanted.set(car.x - sin * camDistance, 7.2 + (full - camDistance) * 0.5, car.z - cos * camDistance);
    camera.position.copy(wanted);
    lift = THREE.MathUtils.damp(lift, near ? 2 : 0, 3, dt);
    look.set(car.x + sin * 6, 2.2 + lift, car.z + cos * 6);
    camera.lookAt(look);
  }

  function updateNear() {
    let best = null;
    for (const p of world.places) {
      if (Math.hypot(p.x - car.x, p.z - car.z) < STOP_DISTANCE) best = p;
    }
    if (best === near) return;
    if (near) near.marker.scale.setScalar(1);
    near = best;
    openButton.hidden = !near;
    if (near) {
      openButton.textContent = `Ouvrir : ${near.place.sign}${document.body.classList.contains('touch') ? '' : ' (Entrée)'}`;
      openButton.style.setProperty('--sign', near.color);
    }
  }

  function step(dt) {
    time += dt;
    const controls = input.read();
    if (controls.throttle) hint.classList.add('gone');
    car.update(dt, controls);
    life.update(dt, car);
    world.tick(time);
    updateNear();
    if (near) near.marker.scale.setScalar(1 + Math.sin(time * 5) * 0.08);
    updateCamera(dt);
    sun.target.position.set(car.x, 0, car.z);
    sun.position.set(car.x + 38, 60, car.z + 26);
  }

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    step(dt);
    renderer.render(scene, camera);
  }

  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas.parentElement;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < h ? 62 : 50;
    camera.updateProjectionMatrix();
    if (!running) renderer.render(scene, camera);
  }
  new ResizeObserver(resize).observe(canvas.parentElement);
  resize();

  return {
    car,
    places: world.places,
    life,
    step,
    resume() {
      if (running) return;
      running = true;
      last = performance.now();
      renderer.setAnimationLoop(frame);
    },
    pause() {
      running = false;
      input.reset();
      renderer.setAnimationLoop(null);
    },
    markVisited(id) {
      world.places.find((p) => p.place.id === id)?.markVisited();
    },
  };
}
