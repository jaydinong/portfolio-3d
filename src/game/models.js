import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';

// Modèles Kenney (kenney.nl, licence CC0), servis depuis public/models.
const BASE = `${import.meta.env.BASE_URL}models/`;
const gltfLoader = new GLTFLoader().setPath(BASE);
const textureLoader = new THREE.TextureLoader().setPath(BASE);
const cache = new Map();
const skins = new Map();
const materials = new Map();

// skinPaths : palettes de couleurs de rechange, ex. « commercial/a ».
export async function loadModels(paths, skinPaths = []) {
  await Promise.all([
    ...[...new Set(paths)].map(async (path) => {
      const { scene, animations } = await gltfLoader.loadAsync(`${path}.glb`);
      scene.traverse((o) => {
        if (o.isMesh) o.castShadow = o.receiveShadow = true;
      });
      scene.animations = animations;
      cache.set(path, scene);
    }),
    ...skinPaths.map(async (key) => {
      const [kit, letter] = key.split('/');
      skins.set(key, await textureLoader.loadAsync(`${kit}/Textures/variation-${letter}.png`));
    }),
  ]);
}

function withSkin(material, key) {
  const id = `${key}|${material.uuid}`;
  if (!materials.has(id)) {
    const from = material.map;
    const map = skins.get(key).clone();
    for (const k of ['flipY', 'colorSpace', 'wrapS', 'wrapT', 'magFilter', 'minFilter', 'channel']) map[k] = from[k];
    map.offset.copy(from.offset);
    map.repeat.copy(from.repeat);
    map.rotation = from.rotation;
    map.needsUpdate = true;
    const copy = material.clone();
    copy.map = map;
    materials.set(id, copy);
  }
  return materials.get(id);
}

// Copie d'un modèle déjà chargé (géométries et textures partagées).
export function model(path, { scale = 1, at = [0, 0, 0], turn = 0, skin } = {}) {
  const copy = cache.get(path).clone();
  copy.scale.setScalar(scale);
  copy.position.set(...at);
  copy.rotation.y = turn;
  if (skin) {
    const key = `${path.split('/')[0]}/${skin}`;
    copy.traverse((o) => {
      if (o.isMesh) o.material = withSkin(o.material, key);
    });
  }
  return copy;
}

// Copie d'un modèle animé, avec ses animations.
export function animated(path, scale) {
  const source = cache.get(path);
  const object = cloneSkinned(source);
  object.scale.setScalar(scale);
  return { object, clips: source.animations };
}

export function sizeOf(object) {
  return new THREE.Box3().setFromObject(object).getSize(new THREE.Vector3());
}
