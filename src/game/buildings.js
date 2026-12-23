import * as THREE from 'three';
import { box, cyl, ball, ring } from './shapes.js';
import { model, sizeOf } from './models.js';

// Un bâtiment par lieu : un modèle Kenney, plus un objet fait maison qui le
// rend reconnaissable. L'avant est vers +z. La palette suit le quartier :
// d'origine (vert) = expériences, a (bleu) = formations, b (rouge) = profil.
// Chaque fonction rend { parts, size: [largeur, profondeur], height, props?, tick? } ;
// props = objets posés autour, à éviter en voiture : [x, z, rayon].

export const BUILDING_MODELS = [
  'commercial/building-e',
  'commercial/building-n',
  'commercial/building-k',
  'commercial/building-i',
  'commercial/building-h',
  'commercial/building-j',
  'commercial/detail-parasol-a',
  'suburban/building-type-b',
  'suburban/building-type-q',
  'suburban/building-type-d',
  'suburban/planter',
  'car/ambulance',
];
export const BUILDING_SKINS = ['commercial/a', 'commercial/b', 'suburban/a', 'suburban/b'];

const WHITE = '#f6f3ea';
const DARK = '#38424f';

// Modèle principal, retourné car la façade Kenney est vers -z.
// Ses dimensions servent aux collisions.
function kit(path, scale, skin) {
  const main = model(path, { scale, skin, turn: Math.PI });
  const { x, y, z } = sizeOf(main);
  return { main, w: x, h: y, d: z };
}

const builders = {
  // Café, tasse géante sur l'aile basse
  starbucks() {
    const { main, w, h, d } = kit('commercial/building-e', 7);
    const cup = new THREE.Group();
    cup.add(
      cyl(1.7, 1.2, 2.6, WHITE),
      cyl(1.5, 1.5, 0.1, '#6b4630', [0, 2.55, 0]),
      ring(0.8, 0.2, WHITE, [1.7, 1.35, 0])
    );
    cup.position.set(w * 0.24, 3.4, 0);
    return {
      parts: [
        main,
        cup,
        model('commercial/detail-parasol-a', { scale: 5, at: [-4.8, 0, d / 2 + 1.6] }),
        model('commercial/detail-parasol-a', { scale: 5, at: [4.8, 0, d / 2 + 1.6] }),
      ],
      size: [w, d],
      height: h,
      props: [[-4.8, d / 2 + 1.6, 0.7], [4.8, d / 2 + 1.6, 0.7]],
    };
  },

  // Hôpital, croix bleue et ambulance
  hopital() {
    const { main, w, h, d } = kit('commercial/building-n', 4.3);
    const blue = '#2f7fa8';
    return {
      parts: [
        main,
        box(3, 3, 0.3, WHITE, [-1, 6.6, d / 2]),
        box(0.75, 2.3, 0.3, blue, [-1, 6.95, d / 2 + 0.1]),
        box(2.3, 0.75, 0.3, blue, [-1, 7.725, d / 2 + 0.1]),
        model('car/ambulance', { scale: 1.6, at: [w / 2 + 1.6, 0, 1], turn: -0.25 }),
      ],
      size: [w, d],
      height: h,
      props: [[w / 2 + 1.6, 1, 1.8]],
    };
  },

  // Salle avec enceintes de sonorisation
  'jesus-is-lord'() {
    const { main, w, h, d } = kit('suburban/building-type-b', 7);
    const speaker = (x) => {
      const g = new THREE.Group();
      g.add(box(1.9, 4.2, 1.6, DARK));
      for (const [y, r] of [[1.3, 0.7], [3, 0.5]]) {
        const cone = cyl(r, r, 0.15, '#8a95a3');
        cone.rotation.x = Math.PI / 2;
        cone.position.set(0, y, 0.85);
        g.add(cone);
      }
      g.position.set(x, 0, d / 2 + 0.9);
      return g;
    };
    return {
      parts: [main, speaker(-4.4), speaker(4.4)],
      size: [w, d],
      height: h,
      props: [[-4.4, d / 2 + 0.9, 1], [4.4, d / 2 + 0.9, 1]],
    };
  },

  '2i-academy'() {
    const { main, w, h, d } = kit('commercial/building-k', 5.6, 'a');
    return {
      parts: [
        main,
        model('suburban/planter', { scale: 5, at: [-4.6, 0, d / 2 + 1.1] }),
        model('suburban/planter', { scale: 5, at: [4.6, 0, d / 2 + 1.1] }),
      ],
      size: [w, d],
      height: h,
    };
  },

  // Grand écran de terminal en façade
  epitech() {
    const { main, w, h, d } = kit('commercial/building-i', 5.6, 'a');
    const code = [2.8, 1.9, 3.4, 1.3].map((len, i) =>
      box(len, 0.32, 0.1, i % 2 ? '#f2b632' : '#8fe0b0', [-2.2 + len / 2, 7.1 - i * 0.8, d / 2 + 0.4])
    );
    return {
      parts: [main, box(5.6, 4, 0.4, '#1d2430', [0, 4.2, d / 2 + 0.15]), ...code],
      size: [w, d],
      height: h,
    };
  },

  // Téléphone géant à côté de l'entrée
  simplon() {
    const { main, w, h, d } = kit('commercial/building-h', 6.6, 'a');
    main.position.x = -2.2;
    const phone = new THREE.Group();
    const colors = ['#e0533d', '#f2b632', '#4c9f70', '#3f68c4', '#a8478f', '#e88a3a'];
    phone.add(
      box(3.4, 6.4, 0.6, DARK),
      box(2.9, 5.4, 0.1, '#dcebf0', [0, 0.5, 0.3]),
      ...colors.map((c, i) => box(0.65, 0.65, 0.1, c, [((i % 3) - 1) * 0.9, 4.6 - Math.floor(i / 3) * 0.95, 0.38]))
    );
    phone.position.set(3.4, 0, d / 2 - 0.6);
    phone.rotation.y = -0.12;
    return { parts: [main, phone], size: [w + 4.4, d], height: h };
  },

  // Lycée, erlenmeyer sur le toit
  'marie-curie'() {
    const { main, w, h, d } = kit('commercial/building-j', 5, 'a');
    const flask = new THREE.Group();
    flask.add(
      cyl(0.45, 1.8, 2.2, '#bfe3ea'),
      cyl(1.2, 1.85, 1, '#4c9f70'),
      cyl(0.45, 0.45, 1.1, '#bfe3ea', [0, 2.2, 0]),
      cyl(0.62, 0.62, 0.22, WHITE, [0, 3.3, 0])
    );
    flask.position.set(0, h - 0.3, 0);
    return { parts: [main, flask], size: [w, d], height: h + 3.2 };
  },

  // Atelier avec engrenage qui tourne
  competences() {
    const { main, w, h, d } = kit('suburban/building-type-q', 8, 'b');
    const gear = new THREE.Group();
    const disc = cyl(1.5, 1.5, 0.5, '#f2b632');
    disc.rotation.x = Math.PI / 2;
    disc.position.set(0, 0, 0);
    gear.add(disc);
    for (let i = 0; i < 8; i++) {
      const tooth = box(0.7, 0.7, 0.5, '#f2b632');
      const a = (i / 8) * Math.PI * 2;
      tooth.position.set(Math.cos(a) * 1.7, Math.sin(a) * 1.7, 0);
      tooth.rotation.z = a;
      gear.add(tooth);
    }
    const hub = cyl(0.55, 0.55, 0.7, DARK);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(0, 0, 0);
    gear.add(hub);
    gear.position.set(-w * 0.2, h + 1.6, 0.5);
    return {
      parts: [main, gear],
      size: [w, d],
      height: h + 3.6,
      tick: (t) => (gear.rotation.z = t * 0.6),
    };
  },

  // Maison et panier de basket
  'a-propos'() {
    const { main, w, h, d } = kit('suburban/building-type-d', 7, 'b');
    main.position.x = -1.4;
    const x = w / 2 + 0.6;
    const hoop = ring(0.75, 0.1, '#e0533d', [x, 3.7, d / 2 + 1.1]);
    hoop.rotation.x = Math.PI / 2;
    return {
      parts: [
        main,
        cyl(0.15, 0.15, 4.4, DARK, [x, 0, d / 2 - 0.1], 8),
        box(2.6, 1.8, 0.2, WHITE, [x, 3.5, d / 2 + 0.1]),
        hoop,
        ball(0.5, '#e88a3a', [x - 1.2, 0.5, d / 2 + 1.6], 2),
      ],
      size: [w + 2.8, d],
      height: h,
      props: [[x, d / 2, 0.4]],
    };
  },

  // Phare
  contact() {
    const beam = new THREE.Group();
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(2.2, 13, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#fff3bf',
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    cone.rotation.z = Math.PI / 2;
    cone.position.x = 6.5;
    beam.add(cone);
    beam.position.y = 12.1;
    return {
      parts: [
        cyl(4, 4.4, 1, '#c9c4b6'),
        cyl(2.6, 3, 3.4, '#d1432f', [0, 1, 0]),
        cyl(2.2, 2.6, 3.4, WHITE, [0, 4.4, 0]),
        cyl(1.85, 2.2, 3.2, '#d1432f', [0, 7.8, 0]),
        cyl(2.5, 2.5, 0.3, DARK, [0, 11, 0]),
        cyl(1.2, 1.2, 1.7, '#ffe48a', [0, 11.3, 0]),
        cyl(0.1, 1.8, 1.5, '#d1432f', [0, 13, 0]),
        box(1.4, 2.4, 0.5, '#7a4326', [0, 1, 2.8]),
        beam,
      ],
      size: [8.8, 8.8],
      height: 14.5,
      tick: (t) => (beam.rotation.y = t * 0.8),
    };
  },
};

export function createBuilding(id) {
  const { parts, ...info } = builders[id]();
  const group = new THREE.Group();
  group.add(...parts);
  return { group, ...info };
}
