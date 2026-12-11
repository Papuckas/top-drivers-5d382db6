import { describe, expect, it } from 'vitest';
import { TRACK_BY_ID, TRACK_CATALOG } from '@/game/data/tracks';
import { checkOffroadHillClimbDnf } from '@/game/engine/simulation';
import { randomizeTracksForRequirements } from '@/game/engine/trackRandomizer';

describe('admin track randomizer for thematic requirements', () => {
  it('chooses only offroad/loose-surface tracks when Off-Road tyres are required', () => {
    const res = randomizeTracksForRequirements(TRACK_CATALOG, { tyreType: 'Off-Road' });
    expect(res.trackIds).toHaveLength(5);
    for (const id of res.trackIds) {
      const track = TRACK_BY_ID[id];
      expect(track).toBeDefined();
      expect(['Gravel', 'Mud', 'Snow', 'Ice']).toContain(track.surface);
    }
  });

  it('chooses clearance-utilizing tracks when High ground clearance is required', () => {
    const res = randomizeTracksForRequirements(TRACK_CATALOG, { groundClearance: 'High' });
    expect(res.trackIds).toHaveLength(5);
    for (const id of res.trackIds) {
      const track = TRACK_BY_ID[id];
      const usesClearance =
        track.hasSpeedBumps ||
        track.isSteepClimb ||
        track.isDeepTerrain ||
        track.category === 'Offroad' ||
        ['Gravel', 'Mud', 'Snow'].includes(track.surface) ||
        track.sectors.some((s) => ['bump', 'climb', 'offroad'].includes(s.kind));
      expect(usesClearance).toBe(true);
    }
  });

  it('chooses clearance-utilizing tracks safe for Medium RWD cars without offroad hill climb DNF traps', () => {
    const res = randomizeTracksForRequirements(TRACK_CATALOG, {
      groundClearance: 'Medium',
      driveType: 'RWD',
    });
    expect(res.trackIds).toHaveLength(5);
    for (const id of res.trackIds) {
      const track = TRACK_BY_ID[id];
      const dnfCheck = checkOffroadHillClimbDnf(
        { id: 'test', driveType: 'RWD', tyreType: 'Standard', groundClearance: 'Medium' },
        track
      );
      expect(dnfCheck.dnf).toBe(false);
    }
  });

  it('chooses asphalt tracks for Slick tyres', () => {
    const res = randomizeTracksForRequirements(TRACK_CATALOG, { tyreType: 'Slick' });
    expect(res.trackIds).toHaveLength(5);
    for (const id of res.trackIds) {
      const track = TRACK_BY_ID[id];
      expect(['Dry Asphalt', 'Wet Asphalt']).toContain(track.surface);
    }
  });
});
