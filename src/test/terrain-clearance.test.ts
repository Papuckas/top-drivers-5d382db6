import { describe, expect, it } from 'vitest';
import { roadEnvelope } from '@/game/engine/race3d/terrainClearance';

describe('road terrain clearance', () => {
  it('projects onto the segment rather than a sparse sample center', () => {
    const envelope = roadEnvelope(0, 50, [{ x: 0, y: 2, z: 0 }, { x: 0, y: 12, z: 100 }], 16);
    expect(envelope.distance).toBe(0);
    expect(envelope.nearestY).toBe(7);
    expect(envelope.ceiling).toBe(2);
  });
  it('uses the lower road at overlapping alpine hairpins', () => {
    const envelope = roadEnvelope(0, 0, [{ x: -10, y: 20, z: 0 }, { x: 10, y: 20, z: 0 }, { x: 10, y: 3, z: 4 }, { x: -10, y: 3, z: 4 }], 16);
    expect(envelope.ceiling).toBe(3);
  });
  it('covers every vertex of a terrain triangle intersecting the full-width road', () => {
    const points = [{ x: -100, y: 0.3, z: 0 }, { x: 100, y: 0.5, z: 0 }];
    for (const [x, z] of [[0, 7.2], [5.5, 12.7], [-5.5, 1.7]]) {
      expect(roadEnvelope(x, z, points, 8.2 + Math.SQRT2 * 5.5).ceiling).toBe(0.3);
    }
  });
});