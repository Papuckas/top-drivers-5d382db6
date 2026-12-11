import { describe, expect, it } from 'vitest';
import { CAR_BY_ID, computeEffectiveCarStats } from '@/game/data/cars';
import { TRACK_BY_ID } from '@/game/data/tracks';
import {
  applyActionToDailyMissions,
  applyMatchToDailyMissions,
  countClaimableDailyMissions,
  generateDailyMissions,
  getTodayKey,
  syncDailyMissions,
} from '@/game/engine/dailyMissions';
import type { DailyMissionState, MatchSimulationResult } from '@/game/types/game';

describe('daily missions engine', () => {
  it('generates three deterministic missions for a day and resets on a new day', () => {
    const day1 = generateDailyMissions('2026-12-11');
    const day1Again = syncDailyMissions(day1, new Date(2026, 11, 11, 15, 0));
    expect(day1.missions).toHaveLength(3);
    expect(day1Again.dateKey).toBe('2026-12-11');
    expect(day1Again.missions.map((m) => m.id)).toEqual(day1.missions.map((m) => m.id));

    const day2 = syncDailyMissions(day1, new Date(2026, 11, 12, 8, 0));
    expect(day2.dateKey).toBe('2026-12-12');
    expect(day2.missions.every((m) => m.progress === 0 && !m.claimed)).toBe(true);
  });

  it('tracks match wins, drive wins, surface wins, and upgrades', () => {
    const now = new Date(2026, 11, 11, 12, 0);
    const customState: DailyMissionState = {
      dateKey: getTodayKey(now),
      missions: [
        {
          id: 'drive_rwd_2',
          title: 'RWD test',
          description: 'desc',
          kind: 'win_rounds_drive',
          filterParam: 'RWD',
          target: 2,
          progress: 0,
          rewardCash: 3000,
          claimed: false,
        },
        {
          id: 'surface_offroad_2',
          title: 'Offroad test',
          description: 'desc',
          kind: 'win_rounds_surface',
          filterParam: 'offroad',
          target: 2,
          progress: 0,
          rewardCash: 3500,
          claimed: false,
        },
        {
          id: 'upgrade_2',
          title: 'Upgrade test',
          description: 'desc',
          kind: 'upgrade_cars',
          target: 2,
          progress: 0,
          rewardCash: 2000,
          claimed: false,
        },
      ],
    };

    const rwdCar = Object.values(CAR_BY_ID).find((c) => c.driveType === 'RWD')!;
    const stats = computeEffectiveCarStats(rwdCar);
    const tuning = { engineLvl: 0, weightLvl: 0, chassisLvl: 0 };
    const offroadTrack = Object.values(TRACK_BY_ID).find((t) => t.surface === 'Gravel')!;
    const dryTrack = Object.values(TRACK_BY_ID).find((t) => t.surface === 'Dry Asphalt')!;

    const matchResult: MatchSimulationResult = {
      scenarioId: 'test',
      mode: 'campaign',
      title: 'Test',
      playerTotalScore: 100,
      aiTotalScore: 0,
      playerWon: true,
      cashEarned: 1000,
      xpEarned: 15,
      rounds: [
        {
          roundNumber: 1,
          track: offroadTrack,
          playerCar: rwdCar,
          playerTuning: tuning,
          playerStats: stats,
          aiCar: rwdCar,
          aiTuning: tuning,
          aiStats: stats,
          playerTime: 30,
          aiTime: 32,
          playerPeakSpeedMs: 44,
          aiPeakSpeedMs: 42,
          playerDnf: false,
          aiDnf: false,
          playerDnfAtProgress: 1,
          aiDnfAtProgress: 1,
          playerPoints: 50,
          aiPoints: 0,
          winner: 'player',
          sectors: [],
          timeline: [],
        },
        {
          roundNumber: 2,
          track: dryTrack,
          playerCar: rwdCar,
          playerTuning: tuning,
          playerStats: stats,
          aiCar: rwdCar,
          aiTuning: tuning,
          aiStats: stats,
          playerTime: 20,
          aiTime: 22,
          playerPeakSpeedMs: 55,
          aiPeakSpeedMs: 52,
          playerDnf: false,
          aiDnf: false,
          playerDnfAtProgress: 1,
          aiDnfAtProgress: 1,
          playerPoints: 50,
          aiPoints: 0,
          winner: 'player',
          sectors: [],
          timeline: [],
        },
      ],
    };

    let next = applyMatchToDailyMissions(customState, matchResult, CAR_BY_ID, TRACK_BY_ID, now);
    expect(next.missions[0].progress).toBe(2);
    expect(next.missions[1].progress).toBe(1);
    expect(countClaimableDailyMissions(next, now)).toBe(1);

    next = applyActionToDailyMissions(next, 'upgrade_cars', 2, now);
    expect(next.missions[2].progress).toBe(2);
    expect(countClaimableDailyMissions(next, now)).toBe(2);
  });
});
