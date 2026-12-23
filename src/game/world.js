import * as THREE from 'three';
import { NAME, DISTRICTS, PLACES } from '../content.js';
import { box, cyl, mat, signTexture } from './shapes.js';
import { createBuilding, BUILDING_MODELS, BUILDING_SKINS } from './buildings.js';
import { model } from './models.js';

const nature = (...names) => names.map((n) => `nature/${n}`);
const TREES = nature('tree_default', 'tree_oak', 'tree_detailed', 'tree_fat', 'tree_pineRoundA', 'tree_pineRoundC');
const PALMS = nature('tree_palmDetailedTall', 'tree_palmBend');
const ROCKS = nature('stone_largeA', 'stone_largeC', 'stone_largeE');
const PLANTS = nature('plant_bushLarge', 'plant_bushDetailed', 'flower_redA', 'flower_yellowA', 'flower_purpleA', 'grass_large');
export const WORLD_MODELS = [...BUILDING_MODELS, ...TREES, ...PALMS, ...ROCKS, ...PLANTS];
export const WORLD_SKINS = BUILDING_SKINS;

const ROAD_RADIUS = 30;
const ROAD_WIDTH = 8;
const FRONT_RADIUS = 43.6; // toutes les façades à la même distance du centre
const STOP_RADIUS = 38.5; // place devant le bâtiment
const MAX_HEIGHT = 10.5; // au-delà, le panneau sort du cadre
const SLOTS = PLACES.length + 1; // + 1 : l'emplacement du départ, au sud

// Contour de l'île : distance du centre à la côte selon l'angle (0 = sud, +z).
export const shoreRadius = (a) => 63 + 1.8 * Math.sin(3 * a + 1) + 1.3 * Math.sin(5 * a + 2);

export const START = { x: 0, z: 53, heading: Math.PI };

const polar = (a, r) => [Math.sin(a) * r, Math.cos(a) * r];

// Tirage pseudo-aléatoire fixe : l'île est la même à chaque visite.
function seeded(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

function flat(geometry, color, y) {
  const m = new THREE.Mesh(geometry, mat(color));
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  m.receiveShadow = true;
  return m;
}

function islandSlab(offset, depth, color, top) {
  const points = [];
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    const [x, z] = polar(a, shoreRadius(a) + offset);
    points.push(new THREE.Vector2(x, -z));
  }
  const geometry = new THREE.ExtrudeGeometry(new THREE.Shape(points), { depth, bevelEnabled: false });
  return flat(geometry, color, top - depth);
}

export function createWorld(scene) {
  const colliders = []; // { x, z, r } ou { x, z, w, d, rot }
  const tickers = [];
  const places = [];
  const rand = seeded(42);

  // --- Mer et île ---
  const sea = flat(new THREE.CircleGeometry(420, 48), '#3a9fb0', -1.5);
  const foam = islandSlab(7, 0.1, '#bfe6e6', -1.35);
  scene.add(sea, foam, islandSlab(4, 2, '#ecd8a6', -0.12), islandSlab(0, 1, '#7ab56f', 0));
  tickers.push((t) => {
    const s = 1 + Math.sin(t * 1.1) * 0.008;
    foam.scale.set(s, s, 1);
  });

  // --- Routes ---
  const ROAD = '#59636f';
  const LINE = '#f6f3ea';
  scene.add(
    flat(new THREE.RingGeometry(ROAD_RADIUS - ROAD_WIDTH / 2, ROAD_RADIUS + ROAD_WIDTH / 2, 96), ROAD, 0.04)
  );
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const [x, z] = polar(a, ROAD_RADIUS);
    const dash = flat(new THREE.PlaneGeometry(2.1, 0.28), LINE, 0.08);
    dash.position.set(x, 0.08, z);
    dash.rotation.set(-Math.PI / 2, 0, a);
    scene.add(dash);
  }
  // Route d'arrivée
  const spur = flat(new THREE.PlaneGeometry(ROAD_WIDTH, 24), ROAD, 0.03);
  spur.position.z = ROAD_RADIUS + 15;
  scene.add(spur);
  for (let z = 37; z < 57; z += 4) {
    const dash = flat(new THREE.PlaneGeometry(0.28, 2.1), LINE, 0.08);
    dash.position.z = z;
    scene.add(dash);
  }

  // --- Portique avec le nom, au-dessus de la route d'arrivée ---
  const { texture, ratio } = signTexture(NAME, '#2b4a9b');
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3 * ratio, 2.3),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true })
  );
  board.position.set(0, 7, 39.35);
  scene.add(
    board,
    box(2.3 * ratio - 0.3, 2.1, 0.2, '#8a95a3', [0, 5.95, 39.2]),
    box(16, 0.4, 0.4, '#8a95a3', [0, 6.8, 39]),
    cyl(0.25, 0.25, 7.2, '#8a95a3', [-7.8, 0, 39], 10),
    cyl(0.25, 0.25, 7.2, '#8a95a3', [7.8, 0, 39], 10)
  );
  colliders.push({ x: -7.8, z: 39, r: 0.4 }, { x: 7.8, z: 39, r: 0.4 });

  // --- Bâtiments ---
  PLACES.forEach((place, i) => {
    const color = DISTRICTS[place.district].color;
    const a = ((i + 1) / SLOTS) * Math.PI * 2;
    const building = createBuilding(place.id);
    const scale = Math.min(1, MAX_HEIGHT / building.height);
    const [x, z] = polar(a, FRONT_RADIUS + (building.size[1] / 2) * scale);
    building.group.position.set(x, 0, z);
    building.group.rotation.y = a + Math.PI; // façade vers le centre
    building.group.scale.setScalar(scale);
    building.group.traverse((o) => (o.userData.placeId = place.id));
    scene.add(building.group);
    if (building.tick) tickers.push(building.tick);
    colliders.push({ x, z, w: building.size[0] * scale, d: building.size[1] * scale, rot: a + Math.PI });
    for (const [px, pz, r] of building.props ?? []) {
      const cos = -Math.cos(a) * scale;
      const sin = -Math.sin(a) * scale;
      colliders.push({ x: x + px * cos + pz * sin, z: z - px * sin + pz * cos, r: r * scale });
    }

    // Allée et place d'arrêt
    const drive = flat(new THREE.PlaneGeometry(6, 11), ROAD, 0.03);
    const [dx, dz] = polar(a, ROAD_RADIUS + 8);
    drive.position.set(dx, 0.03, dz);
    drive.rotation.set(-Math.PI / 2, 0, a);
    scene.add(drive);

    const [sx, sz] = polar(a, STOP_RADIUS);
    const marker = new THREE.Mesh(
      new THREE.RingGeometry(1.9, 2.4, 40),
      new THREE.MeshBasicMaterial({ color: '#f2b632' })
    );
    marker.rotation.x = -Math.PI / 2;
    marker.position.set(sx, 0.1, sz);
    scene.add(marker);

    // Panneau flottant
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true }));
    sprite.position.set(x, building.height * scale + 1.7, z);
    sprite.userData.placeId = place.id;
    const setSign = (check) => {
      const sign = signTexture(place.sign, color, { check });
      sprite.material.map?.dispose();
      sprite.material.map = sign.texture;
      sprite.material.needsUpdate = true;
      sprite.scale.set(2.2 * sign.ratio, 2.2, 1);
    };
    setSign(false);
    scene.add(sprite);

    places.push({
      place,
      color,
      x: sx,
      z: sz,
      marker,
      pickable: [building.group, sprite],
      markVisited() {
        setSign(true);
        marker.material.color.set('#ffffff');
      },
    });
  });

  // --- Végétation ---
  const free = (x, z, margin) => {
    const r = Math.hypot(x, z);
    if (r > 12 && r < 43) return false; // route, places d'arrêt et recul de la caméra
    if (Math.abs(x) < 9 && z > 0) return false; // arrivée
    return colliders.every((c) => {
      const size = c.r ?? Math.hypot(c.w, c.d) / 2;
      return Math.hypot(c.x - x, c.z - z) > size + margin;
    });
  };
  const pick = (list) => list[Math.floor(rand() * list.length)];

  // Pose `count` modèles au hasard ; `solid` = rayon de collision (0 = traversable).
  function scatter(list, count, { scale, margin, solid }) {
    for (let tries = 0, placed = 0; tries < count * 25 && placed < count; tries++) {
      const a = rand() * Math.PI * 2;
      const [x, z] = polar(a, Math.sqrt(rand()) * (shoreRadius(a) - 3));
      if (!free(x, z, margin)) continue;
      placed++;
      const s = 0.8 + rand() * 0.5;
      scene.add(model(pick(list), { scale: scale * s, at: [x, 0, z], turn: rand() * 6 }));
      if (solid) colliders.push({ x, z, r: solid * s });
    }
  }
  scatter(TREES, 58, { scale: 4.2, margin: 2.6, solid: 0.5 });
  scatter(ROCKS, 12, { scale: 2.2, margin: 2, solid: 1 });
  scatter(PLANTS, 90, { scale: 3.2, margin: 0.8, solid: 0 });

  // Palmiers sur la plage
  for (let i = 0; i < 22; i++) {
    const a = 0.2 + ((i + rand() * 0.7) / 22) * (Math.PI * 2 - 0.4);
    const [x, z] = polar(a, shoreRadius(a) + 2);
    scene.add(model(pick(PALMS), { scale: 4 + rand(), at: [x, -0.15, z], turn: rand() * 6 }));
  }

  return { colliders, places, tick: (t) => tickers.forEach((f) => f(t)) };
}
