// Obstacles : cercles { x, z, r } ou bâtiments orientés { x, z, w, d, rot }.
// Appelle onHit(nx, nz, push) pour chaque obstacle touché par le disque body.
export function collide(colliders, body, radius, onHit) {
  for (const c of colliders) {
    const dx = body.x - c.x;
    const dz = body.z - c.z;
    if (c.r) {
      const dist = Math.hypot(dx, dz) || 0.001;
      const push = c.r + radius - dist;
      if (push > 0) onHit(dx / dist, dz / dist, push);
      continue;
    }
    // Repère local du bâtiment
    const cos = Math.cos(c.rot);
    const sin = Math.sin(c.rot);
    const lx = dx * cos - dz * sin;
    const lz = dx * sin + dz * cos;
    let ox = lx - Math.max(-c.w / 2, Math.min(c.w / 2, lx));
    let oz = lz - Math.max(-c.d / 2, Math.min(c.d / 2, lz));
    const dist = Math.hypot(ox, oz);
    if (dist >= radius) continue;
    let push = radius - dist;
    if (dist < 0.001) {
      // Centre à l'intérieur : on sort par l'avant
      ox = 0;
      oz = 1;
      push = c.d / 2 - lz + radius;
    } else {
      ox /= dist;
      oz /= dist;
    }
    onHit(ox * cos + oz * sin, -ox * sin + oz * cos, push);
  }
}
