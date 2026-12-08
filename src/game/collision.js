import { MAP_BOUNDS } from '../data/mapData.js';

export function clampToBounds(pos, radius = 0, bounds = MAP_BOUNDS) {
  const minX = bounds.minX + radius;
  const maxX = bounds.maxX - radius;
  const minZ = bounds.minZ + radius;
  const maxZ = bounds.maxZ - radius;
  pos.x = Math.min(maxX, Math.max(minX, pos.x));
  pos.z = Math.min(maxZ, Math.max(minZ, pos.z));
  return pos;
}

export function resolveCircle(pos, radius, ox, oz, orad) {
  const minD = radius + orad;
  let dx = pos.x - ox;
  let dz = pos.z - oz;
  let d2 = dx * dx + dz * dz;
  if (d2 >= minD * minD) return false;
  let d = Math.sqrt(d2);
  if (d < 1e-5) {
    dx = 1;
    dz = 0;
    d = 1;
  }
  pos.x = ox + (dx / d) * minD;
  pos.z = oz + (dz / d) * minD;
  return true;
}

export function resolveStaticCollisions(pos, radius, structures = [], obstacles = [], bounds = MAP_BOUNDS) {
  for (const structure of structures) {
    if (!structure || !structure.alive) continue;
    resolveCircle(pos, radius, structure.pos.x, structure.pos.z, structure.radius * 0.92);
  }
  for (const obstacle of obstacles) {
    resolveCircle(pos, radius * 0.85, obstacle.x, obstacle.z, obstacle.r);
  }
  clampToBounds(pos, radius, bounds);
  return pos;
}

export function isInsideObstacle(pos, radius, obstacles = []) {
  for (const o of obstacles) {
    const minD = radius * 0.85 + o.r;
    if ((pos.x - o.x) ** 2 + (pos.z - o.z) ** 2 < minD * minD - 1e-4) return true;
  }
  return false;
}
