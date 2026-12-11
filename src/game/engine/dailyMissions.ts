import type {
  CarSpec,
  DailyMissionKind,
  DailyMissionProgress,
  DailyMissionState,
  MatchSimulationResult,
  SurfaceType,
  Track,
} from '../types/game';

interface MissionTemplate {
  id: string;
  title: string;
  description: string;
  kind: DailyMissionKind;
  target: number;
  filterParam?: string;
  rewardCash: number;
  rewardPackId?: string;
}

const SLOT_1_POOL: MissionTemplate[] = [
  {
    id: 'play_3',
    title: 'Rozohriatie na trati',
    description: 'Odohraj 3 ľubovoľné zápasy (Kampaň, Výzvy alebo Náhodný závod).',
    kind: 'play_matches',
    target: 3,
    rewardCash: 2500,
  },
  {
    id: 'win_2',
    title: 'Prvé dnešné víťazstvá',
    description: 'Vyhraj 2 zápasy v ľubovoľnom hernom režime.',
    kind: 'win_matches',
    target: 2,
    rewardCash: 3200,
  },
  {
    id: 'upgrade_3',
    title: 'Dielňa v plnom prúde',
    description: 'Vylepši ľubovoľné auto v garáži 3-krát (Motor, Hmotnosť alebo Podvozok).',
    kind: 'upgrade_cars',
    target: 3,
    rewardCash: 2400,
  },
];

const SLOT_2_POOL: MissionTemplate[] = [
  {
    id: 'drive_rwd_4',
    title: 'Špecialista na zadný náhon',
    description: 'Vyhraj 4 jednotlivé kolá s autami s pohonom RWD.',
    kind: 'win_rounds_drive',
    target: 4,
    filterParam: 'RWD',
    rewardCash: 3600,
  },
  {
    id: 'drive_fwd_4',
    title: 'Predný pohon v akcii',
    description: 'Vyhraj 4 jednotlivé kolá s autami s pohonom FWD.',
    kind: 'win_rounds_drive',
    target: 4,
    filterParam: 'FWD',
    rewardCash: 3600,
  },
  {
    id: 'drive_4wd_4',
    title: 'Trakcia 4x4',
    description: 'Vyhraj 4 jednotlivé kolá s vozidlami s pohonom 4WD / 4x4.',
    kind: 'win_rounds_drive',
    target: 4,
    filterParam: '4WD',
    rewardCash: 3800,
  },
  {
    id: 'surface_wet_4',
    title: 'Kráľ mokrého asfaltu',
    description: 'Vyhraj 4 kolá na mokrom asfalte.',
    kind: 'win_rounds_surface',
    target: 4,
    filterParam: 'wet',
    rewardCash: 4000,
  },
  {
    id: 'surface_offroad_4',
    title: 'Expedícia do terénu',
    description: 'Vyhraj 4 kolá na nespevnenom povrchu (Štrk, Blato, Sneh alebo Ľad).',
    kind: 'win_rounds_surface',
    target: 4,
    filterParam: 'offroad',
    rewardCash: 4200,
  },
  {
    id: 'surface_dry_5',
    title: 'Suchá ideálna stopa',
    description: 'Vyhraj 5 kôl na suchom asfalte.',
    kind: 'win_rounds_surface',
    target: 5,
    filterParam: 'dry',
    rewardCash: 3500,
  },
];

const SLOT_3_POOL: MissionTemplate[] = [
  {
    id: 'win_4_pack',
    title: 'Šampión dňa',
    description: 'Vyhraj 4 zápasy a získaj bonusový Steel Pack.',
    kind: 'win_matches',
    target: 4,
    rewardCash: 5000,
    rewardPackId: 'steel',
  },
  {
    id: 'play_5_pack',
    title: 'Vytrvalostný jazdec',
    description: 'Odohraj 5 kompletných zápasov a získaj Plastics Pack.',
    kind: 'play_matches',
    target: 5,
    rewardCash: 4200,
    rewardPackId: 'plastics',
  },
  {
    id: 'open_2_pack',
    title: 'Zberateľská horúčka',
    description: 'Otvor 2 balíčky kariet v obchode alebo z odmien.',
    kind: 'open_packs',
    target: 2,
    rewardCash: 4800,
    rewardPackId: 'steel',
  },
];

export function getTodayKey(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function hashDateKey(dateKey: string): number {
  let h = 2166136261;
  for (let i = 0; i < dateKey.length; i++) {
    h ^= dateKey.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function toMission(tpl: MissionTemplate): DailyMissionProgress {
  return {
    ...tpl,
    progress: 0,
    claimed: false,
  };
}

export function generateDailyMissions(dateKey: string): DailyMissionState {
  const seed = hashDateKey(dateKey);
  const m1 = SLOT_1_POOL[seed % SLOT_1_POOL.length];
  const m2 = SLOT_2_POOL[(seed >>> 4) % SLOT_2_POOL.length];
  const m3 = SLOT_3_POOL[(seed >>> 8) % SLOT_3_POOL.length];
  return {
    dateKey,
    missions: [toMission(m1), toMission(m2), toMission(m3)],
  };
}

export function syncDailyMissions(
  raw: DailyMissionState | undefined | null,
  now: Date = new Date()
): DailyMissionState {
  const today = getTodayKey(now);
  if (raw && raw.dateKey === today && Array.isArray(raw.missions) && raw.missions.length > 0) {
    const valid = raw.missions.every(
      (m) =>
        m &&
        typeof m.id === 'string' &&
        typeof m.title === 'string' &&
        typeof m.kind === 'string' &&
        typeof m.target === 'number' &&
        m.target > 0
    );
    if (valid) {
      return {
        dateKey: today,
        missions: raw.missions.map((m) => ({
          ...m,
          progress: Math.max(0, Math.min(m.target, Number(m.progress) || 0)),
          claimed: Boolean(m.claimed),
        })),
      };
    }
  }
  return generateDailyMissions(today);
}

const OFFROAD_SURFACES: SurfaceType[] = ['Gravel', 'Mud', 'Snow', 'Ice'];

function matchesSurfaceGroup(surface: SurfaceType, group?: string): boolean {
  if (group === 'wet') return surface === 'Wet Asphalt';
  if (group === 'dry') return surface === 'Dry Asphalt';
  if (group === 'offroad') return OFFROAD_SURFACES.includes(surface);
  return false;
}

export function applyMatchToDailyMissions(
  rawState: DailyMissionState | undefined,
  result: MatchSimulationResult,
  carLookup: Record<string, CarSpec>,
  trackLookup: Record<string, Track>,
  now: Date = new Date()
): DailyMissionState {
  const state = syncDailyMissions(rawState, now);
  const nextMissions = state.missions.map((mission) => {
    if (mission.claimed || mission.progress >= mission.target) return mission;
    let delta = 0;
    if (mission.kind === 'play_matches') {
      delta = 1;
    } else if (mission.kind === 'win_matches') {
      delta = result.playerWon ? 1 : 0;
    } else if (mission.kind === 'win_rounds_drive') {
      delta = result.rounds.filter((round) => {
        if (round.winner !== 'player') return false;
        const spec = round.playerCar ?? carLookup[(round as unknown as { playerCarId?: string }).playerCarId ?? ''];
        return spec?.driveType === mission.filterParam;
      }).length;
    } else if (mission.kind === 'win_rounds_surface') {
      delta = result.rounds.filter((round) => {
        if (round.winner !== 'player') return false;
        const track = round.track ?? trackLookup[(round as unknown as { trackId?: string }).trackId ?? ''];
        return track ? matchesSurfaceGroup(track.surface, mission.filterParam) : false;
      }).length;
    }
    if (delta <= 0) return mission;
    return {
      ...mission,
      progress: Math.min(mission.target, mission.progress + delta),
    };
  });
  return { ...state, missions: nextMissions };
}

export function applyActionToDailyMissions(
  rawState: DailyMissionState | undefined,
  kind: 'upgrade_cars' | 'open_packs',
  amount = 1,
  now: Date = new Date()
): DailyMissionState {
  const state = syncDailyMissions(rawState, now);
  if (amount <= 0) return state;
  const nextMissions = state.missions.map((mission) => {
    if (mission.claimed || mission.kind !== kind || mission.progress >= mission.target) {
      return mission;
    }
    return {
      ...mission,
      progress: Math.min(mission.target, mission.progress + amount),
    };
  });
  return { ...state, missions: nextMissions };
}

export function countClaimableDailyMissions(
  rawState: DailyMissionState | undefined,
  now: Date = new Date()
): number {
  const state = syncDailyMissions(rawState, now);
  return state.missions.filter((m) => !m.claimed && m.progress >= m.target).length;
}
