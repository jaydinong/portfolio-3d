import * as THREE from 'three';

// Petites aides pour construire des formes simples.
const materials = new Map();
export function mat(color) {
  if (!materials.has(color)) {
    materials.set(color, new THREE.MeshLambertMaterial({ color, flatShading: true }));
  }
  return materials.get(color);
}

function mesh(geometry, color, [x, y, z] = [0, 0, 0]) {
  const m = new THREE.Mesh(geometry, mat(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// Les boîtes et cylindres sont posés sur leur base : y = bas de la forme.
export const box = (w, h, d, color, [x = 0, y = 0, z = 0] = []) =>
  mesh(new THREE.BoxGeometry(w, h, d), color, [x, y + h / 2, z]);

export const cyl = (rTop, rBottom, h, color, [x = 0, y = 0, z = 0] = [], sides = 20) =>
  mesh(new THREE.CylinderGeometry(rTop, rBottom, h, sides), color, [x, y + h / 2, z]);

export const ball = (r, color, pos, detail = 1) => mesh(new THREE.IcosahedronGeometry(r, detail), color, pos);

export const ring = (r, tube, color, pos, arc = Math.PI * 2) =>
  mesh(new THREE.TorusGeometry(r, tube, 8, 20, arc), color, pos);

// Toit à deux pentes, pignon vers l'avant (+z).
export function gable(w, h, d, color, [x = 0, y = 0, z = 0] = []) {
  const shape = new THREE.Shape([
    new THREE.Vector2(-w / 2, 0),
    new THREE.Vector2(w / 2, 0),
    new THREE.Vector2(0, h),
  ]);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
  return mesh(geometry, color, [x, y, z - d / 2]);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

// Texture de panneau routier : fond coloré, liseré blanc.
export function signTexture(text, color, { check = false } = {}) {
  const font = '800 64px "Overpass Variable", sans-serif';
  const canvas = document.createElement('canvas');
  let ctx = canvas.getContext('2d');
  ctx.font = font;
  const label = check ? `${text}  ✓` : text;
  canvas.width = Math.ceil(ctx.measureText(label).width) + 88;
  canvas.height = 128;
  ctx = canvas.getContext('2d');
  ctx.fillStyle = color;
  roundRect(ctx, 0, 0, canvas.width, canvas.height, 26);
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, 6, 6, canvas.width - 12, canvas.height - 12, 21);
  ctx.fillStyle = color;
  roundRect(ctx, 12, 12, canvas.width - 24, canvas.height - 24, 16);
  ctx.fillStyle = '#ffffff';
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, canvas.width / 2, canvas.height / 2 + 6);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { texture, ratio: canvas.width / canvas.height };
}
