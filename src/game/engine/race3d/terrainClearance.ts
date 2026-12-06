export interface RoadPoint { x: number; y: number; z: number }

/** Lower every vertex in the road's triangle-sized envelope below the lowest nearby road. */
export function roadEnvelope(x: number, z: number, points: RoadPoint[], radius: number) {
  let distance = Infinity;
  let nearestY = 0;
  let ceiling = Infinity;
  for (let index = 1; index < points.length; index++) {
    const a = points[index - 1];
    const b = points[index];
    if (!a || !b) continue;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const length = dx * dx + dz * dz;
    const t = length > 0 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / length)) : 0;
    const d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
    if (d < distance) { distance = d; nearestY = a.y + (b.y - a.y) * t; }
    if (d <= radius) ceiling = Math.min(ceiling, a.y, b.y);
  }
  return { distance, nearestY, ceiling };
}