import * as THREE from 'three';
import { model } from './models.js';
import { collide } from './collision.js';
import { shoreRadius, START } from './world.js';

const MAX_SPEED = 21;
const MAX_REVERSE = 8;
const ACCEL = 17;
const BRAKE = 38;
const DRAG = 9;
const TURN_RATE = 2.1;
const RADIUS = 1.9;

export const CAR_MODEL = 'car/sedan-sports';
const SCALE = 1.65;
const WHEEL_RADIUS = 0.3 * SCALE;

function createCarMesh() {
  const root = new THREE.Group();
  const car = model(CAR_MODEL, { scale: SCALE });
  root.add(car);

  // La caisse s'incline dans les virages, les roues restent au sol.
  const body = new THREE.Group();
  const wheels = [];
  for (const part of [...car.children]) {
    if (part.name.startsWith('wheel')) {
      const pivot = new THREE.Group(); // braquage
      pivot.position.copy(part.position);
      part.position.set(0, 0, 0);
      pivot.add(part);
      car.add(pivot);
      wheels.push({ pivot, spin: part, front: part.name.includes('front') });
    } else {
      body.add(part);
    }
  }
  car.add(body);
  return { root, body, wheels };
}

export function createCar(scene, colliders) {
  const { root, body, wheels } = createCarMesh();
  scene.add(root);
  const car = { x: START.x, z: START.z, heading: START.heading, speed: 0, root, update, sync };
  let steer = 0;

  function stayOnIsland() {
    collide(colliders, car, RADIUS, hit);
    // Bord de l'île
    const r = Math.hypot(car.x, car.z);
    const limit = shoreRadius(Math.atan2(car.x, car.z)) + 1;
    if (r > limit) hit(-car.x / r, -car.z / r, r - limit);
  }

  function hit(nx, nz, push) {
    car.x += nx * push;
    car.z += nz * push;
    // Perd la part de vitesse dirigée vers l'obstacle
    const along = (Math.sin(car.heading) * nx + Math.cos(car.heading) * nz) * Math.sign(car.speed);
    if (along < 0) car.speed *= 1 + along * 0.9;
  }

  function update(dt, input) {
    const { throttle, brake } = input;
    if (brake) {
      car.speed -= Math.sign(car.speed) * Math.min(Math.abs(car.speed), BRAKE * dt);
    } else if (throttle) {
      const opposing = car.speed * throttle < 0;
      car.speed += throttle * (opposing ? BRAKE : ACCEL) * dt;
    } else {
      car.speed -= Math.sign(car.speed) * Math.min(Math.abs(car.speed), DRAG * dt);
    }
    car.speed = THREE.MathUtils.clamp(car.speed, -MAX_REVERSE, MAX_SPEED);

    steer = THREE.MathUtils.damp(steer, input.steer, 10, dt);
    const grip = THREE.MathUtils.clamp(car.speed / 7, -1, 1);
    car.heading += steer * TURN_RATE * grip * dt;
    car.x += Math.sin(car.heading) * car.speed * dt;
    car.z += Math.cos(car.heading) * car.speed * dt;
    stayOnIsland();
    sync(dt);
  }

  function sync(dt = 0) {
    root.position.set(car.x, 0, car.z);
    root.rotation.y = car.heading;
    const pace = car.speed / MAX_SPEED;
    body.rotation.z = THREE.MathUtils.damp(body.rotation.z, steer * pace * 0.1, 8, dt);
    for (const w of wheels) {
      w.spin.rotation.x += (car.speed * dt) / WHEEL_RADIUS;
      if (w.front) w.pivot.rotation.y = steer * 0.45;
    }
  }

  sync();
  return car;
}
