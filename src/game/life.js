import * as THREE from 'three';
import { animated } from './models.js';
import { collide } from './collision.js';
import { shoreRadius } from './world.js';

// Habitants de l'île. Trois comportements :
// - guest   : reste devant un bâtiment et salue la voiture ;
// - stroller: se promène autour de la prairie centrale ;
// - wander  : flâne au hasard dans une zone.
// Tous s'écartent de la voiture : elle ne peut écraser personne.

const PEOPLE = 'people/character-';
const PEOPLE_SCALE = 2.6;
const STROLL_RADIUS = 23.4;

const GUESTS = [
  { who: 'female-b', at: 'starbucks', side: -6.4 },
  { who: 'male-f', at: 'starbucks', side: 6.4 },
  { who: 'female-e', at: 'hopital', side: 5 },
  { who: 'male-b', at: 'jesus-is-lord', side: -6.6 },
  { who: 'male-a', at: '2i-academy', side: 5 },
  { who: 'robot', at: 'epitech', side: -5 },
  { who: 'female-f', at: 'simplon', side: -5 },
  { who: 'male-e', at: 'marie-curie', side: 5 },
  { who: 'worker', at: 'competences', side: -5 },
];
const STROLLERS = ['female-c', 'female-d', 'male-b', 'female-f'];

const PETS = 'pets/animal-';
const PET_SCALE = 0.75;
const MEADOW = { angle: 0, from: 0, r: 19 };
// Zone entre deux bâtiments (n) ou sur la plage, repérée par angle et distance au centre.
const between = (n) => ({ angle: ((n + 0.5) / 11) * Math.PI * 2, from: 50, r: 5 });
const beach = (n) => ({ angle: ((n + 0.5) / 11) * Math.PI * 2, from: 63, r: 3.5 });
const ANIMALS = [
  { who: 'dog', zone: MEADOW, walk: 2.2 },
  { who: 'bunny', zone: MEADOW },
  { who: 'bunny', zone: MEADOW },
  { who: 'squirrel', zone: MEADOW },
  { who: 'cat', zone: between(1) },
  { who: 'mallard', zone: between(3) },
  { who: 'deer', zone: between(5), size: 1.25 },
  { who: 'fox', zone: between(7) },
  { who: 'cow', zone: between(9), size: 1.3, walk: 1 },
  { who: 'crab', zone: beach(0), size: 0.7 },
  { who: 'crab', zone: beach(10), size: 0.7 },
  { who: 'penguin', zone: beach(4) },
  { who: 'penguin', zone: beach(4) },
];

export const LIFE_MODELS = [
  ...GUESTS.map((g) => PEOPLE + g.who),
  ...STROLLERS.map((s) => PEOPLE + s),
  ...ANIMALS.map((p) => PETS + p.who),
];

const CAR_CLEARANCE = 2.7; // distance minimale au centre de la voiture
const SPRINT = 8;
const PASTIMES = ['idle', 'look-around', 'eat'];

export function createLife(scene, world) {
  const beings = [];

  function add(path, scale, being) {
    const { object, clips } = animated(path, scale);
    const mixer = new THREE.AnimationMixer(object);
    const actions = Object.fromEntries(clips.map((c) => [c.name, mixer.clipAction(c)]));
    scene.add(object);
    const b = { object, mixer, actions, current: null, heading: 0, wait: 0, flee: 0, walk: 1.5, ...being };
    play(b, 'idle');
    mixer.update(Math.random() * 2); // évite que tous bougent en même temps
    beings.push(b);
  }

  function play(b, name) {
    const next = b.actions[name] ?? b.actions.run; // les animaux n'ont pas « sprint »
    if (!next || b.current === next) return;
    next.reset().fadeIn(0.2).play();
    b.current?.fadeOut(0.2);
    b.current = next;
  }

  for (const { who, at, side } of GUESTS) {
    const { x, z } = world.places.find((p) => p.place.id === at);
    const a = Math.atan2(x, z);
    const home = {
      x: Math.sin(a) * 40.6 + Math.cos(a) * side,
      z: Math.cos(a) * 40.6 - Math.sin(a) * side,
    };
    add(PEOPLE + who, PEOPLE_SCALE, { kind: 'guest', ...home, home, rest: a + Math.PI, heading: a + Math.PI });
  }
  STROLLERS.forEach((who, i) => {
    const a = (i / STROLLERS.length) * Math.PI * 2 + 0.6;
    const x = Math.sin(a) * STROLL_RADIUS;
    const z = Math.cos(a) * STROLL_RADIUS;
    add(PEOPLE + who, PEOPLE_SCALE, { kind: 'stroller', x, z, dir: i % 2 ? 1 : -1 });
  });

  for (const { who, zone, size = 1, walk = 1.5 } of ANIMALS) {
    const area = { x: Math.sin(zone.angle) * zone.from, z: Math.cos(zone.angle) * zone.from, r: zone.r };
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random()) * area.r;
    const x = area.x + Math.sin(a) * r;
    const z = area.z + Math.cos(a) * r;
    add(PETS + who, PET_SCALE * size, { kind: 'wander', x, z, area, walk, heading: a, wait: Math.random() * 4 });
  }

  // Prochain point à atteindre, ou null pour rester sur place.
  function nextGoal(b) {
    if (b.kind === 'guest') return Math.hypot(b.home.x - b.x, b.home.z - b.z) > 0.4 ? b.home : null;
    if (b.kind === 'stroller') {
      const a = Math.atan2(b.x, b.z) + b.dir * 0.15;
      return { x: Math.sin(a) * STROLL_RADIUS, z: Math.cos(a) * STROLL_RADIUS };
    }
    if (!b.goal) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * b.area.r;
      b.goal = { x: b.area.x + Math.sin(a) * r, z: b.area.z + Math.cos(a) * r };
      b.patience = 9; // abandonne si un obstacle bloque le chemin
    }
    return b.goal;
  }

  function turn(b, heading, rate, dt) {
    const delta = Math.atan2(Math.sin(heading - b.heading), Math.cos(heading - b.heading));
    b.heading += delta * (1 - Math.exp(-rate * dt));
  }

  function update(dt, car) {
    const speed = Math.abs(car.speed);
    for (const b of beings) {
      const dx = b.x - car.x;
      const dz = b.z - car.z;
      const dist = Math.hypot(dx, dz) || 0.001;

      if (speed > 2 && dist < 4.5 + speed * 0.28) b.flee = 0.45;
      b.flee -= dt;
      let pace = 0;

      if (b.flee > 0) {
        // Fuit sur le côté de la trajectoire, pas devant la voiture.
        const sin = Math.sin(car.heading);
        const cos = Math.cos(car.heading);
        const side = dx * cos - dz * sin >= 0 ? 1 : -1;
        const vx = cos * side + (dx / dist) * 0.6;
        const vz = -sin * side + (dz / dist) * 0.6;
        turn(b, Math.atan2(vx, vz), 16, dt);
        pace = SPRINT;
        b.goal = null;
        play(b, 'sprint');
      } else if (b.wait > 0) {
        b.wait -= dt;
        play(b, b.pastime ?? 'idle');
      } else {
        const goal = nextGoal(b);
        if (goal) {
          const gx = goal.x - b.x;
          const gz = goal.z - b.z;
          turn(b, Math.atan2(gx, gz), 6, dt);
          pace = b.walk;
          play(b, 'walk');
          if (b.kind === 'wander') {
            b.patience -= dt;
            if (Math.hypot(gx, gz) < 0.6 || b.patience < 0) {
              b.goal = null;
              b.wait = 1.5 + Math.random() * 5;
              b.pastime = PASTIMES[Math.floor(Math.random() * PASTIMES.length)];
            }
          }
        } else if (dist < 10) {
          turn(b, Math.atan2(-dx, -dz), 5, dt); // regarde et salue la voiture
          play(b, 'emote-yes');
        } else {
          turn(b, b.rest, 3, dt);
          play(b, 'idle');
        }
      }

      b.x += Math.sin(b.heading) * pace * dt;
      b.z += Math.cos(b.heading) * pace * dt;
      keepClear(b, car);
      b.mixer.update(dt);
      // Le sable est un peu plus bas que l'herbe.
      const sand = Math.hypot(b.x, b.z) > shoreRadius(Math.atan2(b.x, b.z));
      b.object.position.set(b.x, sand ? -0.12 : 0, b.z);
      b.object.rotation.y = b.heading;
    }
  }

  // Jamais dans la voiture, dans un mur ni dans l'eau.
  function keepClear(b, car) {
    const push = (nx, nz, p) => {
      b.x += nx * p;
      b.z += nz * p;
    };
    const limit = shoreRadius(Math.atan2(b.x, b.z)) + 2;
    const r = Math.hypot(b.x, b.z);
    if (r > limit) push(-b.x / r, -b.z / r, r - limit);
    collide([{ x: car.x, z: car.z, r: CAR_CLEARANCE - 0.5 }], b, 0.5, push);
    collide(world.colliders, b, 0.5, push);
  }

  return { beings, update };
}
