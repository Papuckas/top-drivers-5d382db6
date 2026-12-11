import { createContext, useContext } from 'react';
import type { AdventDays, AdventGrant, AuthUser, CarSpec, DailyMissionClaimGrant, DifficultyLevel, MatchSimulationResult, PlayerProfile, PlayerSettings, RaceScenario } from '../types/game';

interface GameContextValue {
  profile: PlayerProfile;
  authUser: AuthUser | null;
  authLoading: boolean;
  adminConfigured: boolean;
  randomRaceUnlocked: boolean;
  login: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  claimAdmin: (passcode: string) => Promise<{ ok: boolean; error?: string }>;
  unlockAdmin: (passcode: string) => Promise<{ ok: boolean; error?: string }>;
  upgradeCar: (instanceId: string, branch: 'engineLvl' | 'weightLvl' | 'chassisLvl') => boolean;
  sellCar: (instanceId: string) => boolean;
  acceptParkingCar: (instanceId: string) => void;
  sellParkingCar: (instanceId: string) => void;
  buyPack: (packId: string) => { ok: boolean; cars: CarSpec[]; error?: string };
  openRewardPack: (packId: string) => CarSpec[];
  openUnopenedPack: (packIndex: number) => { packId: string; cars: CarSpec[] } | null;
  recordMatchResult: (result: MatchSimulationResult, sourceId: string) => void;
  startRandomRace: (difficulty: DifficultyLevel) => RaceScenario;
  clearActiveRandomRace: () => void;
  updateSettings: (patch: Partial<PlayerSettings>) => void;
  addCustomCar: (car: CarSpec, alsoAddToGarage: boolean) => Promise<{ ok: boolean; error?: string }>;
  importCustomCars: (
    cars: CarSpec[],
    alsoAddToGarage: boolean
  ) => Promise<{ ok: boolean; count: number; error?: string }>;
  updateCarSpec: (car: CarSpec) => Promise<{ ok: boolean; error?: string }>;
  resetCarOverride: (carId: string) => Promise<{ ok: boolean; error?: string }>;
  deleteCustomCar: (carId: string) => Promise<{ ok: boolean; error?: string }>;
  grantCarToGarage: (carId: string) => void;
  adventDays: AdventDays;
  claimAdventDay: (day: number) => AdventGrant | null;
  claimDailyMission: (missionId: string) => DailyMissionClaimGrant | null;
  saveAdventDays: (days: AdventDays | null) => Promise<{ ok: boolean; error?: string }>;
  resetProgress: () => Promise<void>;
  saveNow: () => Promise<void>;
}


// Keep context identity separate from the provider's hot-reloaded implementation.
export const GameContext = createContext<GameContextValue | null>(null);

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
