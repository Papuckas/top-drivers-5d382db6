import React, { useEffect, useRef, useState } from "react";
import { GameContext } from "./gameContext";
export { useGame } from "./gameContext";
import {
  CAR_BY_ID,
  CAR_CATALOG,
  getCarSellValue,
  getUpgradeCost,
  MAX_BRANCH_LEVEL,
  MAX_TOTAL_UPGRADES,
  syncCustomCars,
} from "../data/cars";
import { PACK_BY_ID, rollPackCards, STARTER_GARAGE_CAR_IDS } from "../data/campaign";
import { TRACK_BY_ID } from "../data/tracks";
import {
  applyActionToDailyMissions,
  applyMatchToDailyMissions,
  syncDailyMissions,
} from "../engine/dailyMissions";
import { computeMatchXp, getLevelProgress } from "../engine/progression";
import { acceptParkedCar, sellParkedCar } from "../engine/parking";
import {
  applyAdventGrant,
  DEFAULT_ADVENT_DAYS,
  getAdventDayStatus,
  getClaimedAdventDays,
  normalizeAdventDays,
  rollAdventRewards,
} from "../engine/advent";
import { generateRandomRaceScenario } from "../engine/randomizer";
import { compactCatalogPayload } from "../lib/imageCompression";
import {
  claimAdminPasscode,
  fetchAdventCalendar,
  saveAdventCalendar,
  fetchAdminStatus,
  fetchCurrentSession,
  fetchGlobalCatalog,
  loginAccount,
  loginAdminPasscode,
  logoutAccount,
  registerAccount,
  resetProfileOnServer,
  saveGlobalCatalog,
  removeCatalogCar,
  saveProfileToServer,
} from "../lib/api";
import {
  AdventDays,
  AdventGrant,
  AuthUser,
  CarSpec,
  DailyMissionClaimGrant,
  DifficultyLevel,
  MatchSimulationResult,
  PlayerCar,
  PlayerProfile,
  PlayerSettings,
  RaceScenario,
} from "../types/game";

function makeInstanceId(carId: string): string {
  return `${carId}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createInitialProfile(username = "Jazdec"): PlayerProfile {
  return {
    username,
    cash: 5000,
    rqLevel: 175,
    xp: 0,
    level: 1,
    matchesPlayed: 0,
    randomRaceWins: 0,
    completedCampaignIds: [],
    completedChallengeIds: [],
    unopenedPacks: ["plastics"],
    parking: [],
    garage: STARTER_GARAGE_CAR_IDS.map((carId) => ({
      instanceId: makeInstanceId(carId),
      carId,
      engineLvl: 0,
      weightLvl: 0,
      chassisLvl: 0,
      acquiredAt: Date.now(),
    })),
    dailyMissions: syncDailyMissions(undefined),
    customCars: [],
    carOverrides: {},
    activeRandomScenario: null,
    settings: {
      speedUnit: "kmh",
      weightUnit: "kg",
      animSpeed: 1,
      fps: 60,
      soundEnabled: true,
    },
  };
}

function normalizeLoadedProfile(
  raw: Partial<PlayerProfile> | null | undefined,
  globalCustomCars: CarSpec[],
  globalCarOverrides: Record<string, CarSpec>,
  fallbackUsername = "Jazdec",
): PlayerProfile {
  const base = createInitialProfile(fallbackUsername);
  if (!raw || !Array.isArray(raw.garage) || false) {
    return {
      ...base,
      customCars: globalCustomCars,
      carOverrides: globalCarOverrides,
    };
  }

  const existingXp =
    typeof raw.xp === "number" && raw.xp >= 0 ? raw.xp : Math.max(0, (raw.matchesPlayed ?? 0) * 20);
  const lvlInfo = getLevelProgress(existingXp);

  return {
    ...base,
    ...raw,
    username: raw.username || fallbackUsername,
    garage: raw.garage.filter((car) => Boolean(CAR_BY_ID[car.carId])),
    parking: (raw.parking ?? []).filter((car) => Boolean(CAR_BY_ID[car.carId])),
    activeRandomScenario: raw.activeRandomScenario?.rounds.every(
      (round) => CAR_BY_ID[round.aiCarId],
    )
      ? raw.activeRandomScenario
      : null,
    xp: existingXp,
    level: lvlInfo.level,
    rqLevel: Math.max(175, lvlInfo.rqLimit),
    unopenedPacks: Array.isArray(raw.unopenedPacks) ? raw.unopenedPacks : [],
    dailyMissions: syncDailyMissions(raw.dailyMissions),
    customCars: globalCustomCars,
    carOverrides: globalCarOverrides,
    settings: {
      ...base.settings,
      ...(raw.settings ?? {}),
      speedUnit: "kmh",
      weightUnit: "kg",
    },
  };
}

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [adminConfigured, setAdminConfigured] = useState<boolean>(false);
  const [globalCatalog, setGlobalCatalog] = useState<{
    customCars: CarSpec[];
    carOverrides: Record<string, CarSpec>;
    deletedCarIds?: string[];
  }>({ customCars: [], carOverrides: {} });

  const [adventDays, setAdventDays] = useState<AdventDays>(DEFAULT_ADVENT_DAYS);
  const [profile, setProfile] = useState<PlayerProfile>(() => createInitialProfile());
  const skipNextAutoSaveRef = useRef(true);
  const saveTimerRef = useRef<number | null>(null);
  const catalogLoadedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    async function bootstrap() {
      let loadedCustom: CarSpec[] = [];
      let loadedOverrides: Record<string, CarSpec> = {};
      let loadedDeleted: string[] = [];
      try {
        const cat = await fetchGlobalCatalog();
        loadedDeleted = cat.deletedCarIds ?? [];
        loadedCustom = Array.isArray(cat.customCars) ? cat.customCars : [];
        loadedOverrides =
          cat.carOverrides && typeof cat.carOverrides === "object" ? cat.carOverrides : {};
        catalogLoadedRef.current = true;
      } catch {
        // Fallback to empty global catalog; catalogLoadedRef stays false so saves re-sync before writing
      }

      if (cancelled) return;
      syncCustomCars(loadedCustom, loadedOverrides, loadedDeleted);
      setGlobalCatalog({
        customCars: loadedCustom,
        carOverrides: loadedOverrides,
        deletedCarIds: loadedDeleted,
      });

      try {
        const savedAdvent = await fetchAdventCalendar();
        if (!cancelled) setAdventDays(normalizeAdventDays(savedAdvent));
      } catch {
        // Keep the starting calendar
      }

      try {
        const adm = await fetchAdminStatus();
        if (!cancelled) setAdminConfigured(adm.configured);
      } catch {
        // Ignore
      }

      const session = await fetchCurrentSession();
      if (cancelled) return;
      if (session) {
        skipNextAutoSaveRef.current = true;
        setAuthUser(session.user);
        setProfile(
          normalizeLoadedProfile(
            session.profile,
            loadedCustom,
            loadedOverrides,
            session.user.username,
          ),
        );
      }
      setAuthLoading(false);
    }
    bootstrap();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    syncCustomCars(
      globalCatalog.customCars,
      globalCatalog.carOverrides,
      globalCatalog.deletedCarIds ?? [],
    );
  }, [globalCatalog]);

  // Debounced server save for authenticated user profile
  useEffect(() => {
    if (!authUser) return;
    if (skipNextAutoSaveRef.current) {
      skipNextAutoSaveRef.current = false;
      return;
    }
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      saveProfileToServer(profile).catch(() => {
        // Silent retry on next mutation
      });
    }, 400);

    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [profile, authUser]);

  const randomRaceUnlocked = profile.matchesPlayed >= 10;

  const login = async (
    username: string,
    password: string,
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const cat = await fetchGlobalCatalog().catch(() => globalCatalog);
      syncCustomCars(cat.customCars ?? [], cat.carOverrides ?? {}, cat.deletedCarIds ?? []);
      setGlobalCatalog({
        customCars: cat.customCars ?? [],
        carOverrides: cat.carOverrides ?? {},
        deletedCarIds: cat.deletedCarIds ?? [],
      });

      const res = await loginAccount(username, password);
      skipNextAutoSaveRef.current = true;
      setAuthUser(res.user);
      setProfile(
        normalizeLoadedProfile(
          res.profile,
          cat.customCars ?? [],
          cat.carOverrides ?? {},
          res.user.username,
        ),
      );
      const adm = await fetchAdminStatus().catch(() => ({
        configured: adminConfigured,
        isAdmin: false,
      }));
      setAdminConfigured(adm.configured);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "Prihlásenie zlyhalo." };
    }
  };

  const register = async (
    username: string,
    password: string,
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const cat = await fetchGlobalCatalog().catch(() => globalCatalog);
      syncCustomCars(cat.customCars ?? [], cat.carOverrides ?? {}, cat.deletedCarIds ?? []);
      setGlobalCatalog({
        customCars: cat.customCars ?? [],
        carOverrides: cat.carOverrides ?? {},
        deletedCarIds: cat.deletedCarIds ?? [],
      });

      const res = await registerAccount(username, password);
      skipNextAutoSaveRef.current = true;
      setAuthUser(res.user);
      setProfile(
        normalizeLoadedProfile(
          res.profile,
          cat.customCars ?? [],
          cat.carOverrides ?? {},
          res.user.username,
        ),
      );
      const adm = await fetchAdminStatus().catch(() => ({
        configured: adminConfigured,
        isAdmin: false,
      }));
      setAdminConfigured(adm.configured);
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "Registrácia zlyhala." };
    }
  };

  const logout = async () => {
    if (authUser) {
      await saveProfileToServer(profile).catch(() => {});
    }
    await logoutAccount();
    setAuthUser(null);
    skipNextAutoSaveRef.current = true;
    setProfile(createInitialProfile());
  };

  const claimAdmin = async (passcode: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      await claimAdminPasscode(passcode);
      setAdminConfigured(true);
      setAuthUser((prev) => (prev ? { ...prev, isAdmin: true } : prev));
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Nepodarilo sa nastaviť heslo.",
      };
    }
  };

  const unlockAdmin = async (passcode: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      await loginAdminPasscode(passcode);
      setAuthUser((prev) => (prev ? { ...prev, isAdmin: true } : prev));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "Nesprávne heslo správcu." };
    }
  };

  const upgradeCar = (
    instanceId: string,
    branch: "engineLvl" | "weightLvl" | "chassisLvl",
  ): boolean => {
    let success = false;
    setProfile((prev) => {
      const idx = prev.garage.findIndex((g) => g.instanceId === instanceId);
      if (idx === -1) return prev;
      const item = prev.garage[idx];
      const spec = CAR_BY_ID[item.carId];
      if (!spec) return prev;

      const total = item.engineLvl + item.weightLvl + item.chassisLvl;
      const currentVal = item[branch];
      if (currentVal >= MAX_BRANCH_LEVEL || total >= MAX_TOTAL_UPGRADES) return prev;

      const cost = getUpgradeCost(spec, currentVal);
      if (prev.cash < cost) return prev;

      success = true;
      const nextGarage = [...prev.garage];
      nextGarage[idx] = { ...item, [branch]: currentVal + 1 };
      return {
        ...prev,
        cash: prev.cash - cost,
        garage: nextGarage,
        dailyMissions: applyActionToDailyMissions(prev.dailyMissions, "upgrade_cars", 1),
      };
    });
    return success;
  };

  const sellCar = (instanceId: string): boolean => {
    let sold = false;
    setProfile((prev) => {
      if (prev.garage.length <= 5) return prev;
      const item = prev.garage.find((g) => g.instanceId === instanceId);
      if (!item) return prev;
      const spec = CAR_BY_ID[item.carId];
      if (!spec) return prev;
      const value = getCarSellValue(spec, item);
      sold = true;
      return {
        ...prev,
        cash: prev.cash + value,
        garage: prev.garage.filter((g) => g.instanceId !== instanceId),
      };
    });
    return sold;
  };

  const buyPack = (packId: string): { ok: boolean; cars: CarSpec[]; error?: string } => {
    const pack = PACK_BY_ID[packId];
    if (!pack) return { ok: false, cars: [], error: "Balíček neexistuje." };
    if (profile.cash < pack.price) {
      return { ok: false, cars: [], error: "Nedostatok financií (Cash)." };
    }

    const cars = rollPackCards(packId, CAR_CATALOG);
    const newItems: PlayerCar[] = cars.map((car) => ({
      instanceId: makeInstanceId(car.id),
      carId: car.id,
      engineLvl: 0,
      weightLvl: 0,
      chassisLvl: 0,
      acquiredAt: Date.now(),
    }));

    setProfile((prev) => ({
      ...prev,
      cash: prev.cash - pack.price,
      parking: [...newItems, ...prev.parking],
      dailyMissions: applyActionToDailyMissions(prev.dailyMissions, "open_packs", 1),
    }));

    return { ok: true, cars };
  };

  const openRewardPack = (packId: string): CarSpec[] => {
    const cars = rollPackCards(packId, CAR_CATALOG);
    if (cars.length === 0) return [];
    const newItems: PlayerCar[] = cars.map((car) => ({
      instanceId: makeInstanceId(car.id),
      carId: car.id,
      engineLvl: 0,
      weightLvl: 0,
      chassisLvl: 0,
      acquiredAt: Date.now(),
    }));
    setProfile((prev) => {
      const nextUnopened = [...(prev.unopenedPacks ?? [])];
      const removeIdx = nextUnopened.lastIndexOf(packId);
      if (removeIdx !== -1) nextUnopened.splice(removeIdx, 1);
      return {
        ...prev,
        unopenedPacks: nextUnopened,
        parking: [...newItems, ...prev.parking],
        dailyMissions: applyActionToDailyMissions(prev.dailyMissions, "open_packs", 1),
      };
    });
    return cars;
  };

  const openUnopenedPack = (packIndex: number): { packId: string; cars: CarSpec[] } | null => {
    const list = profile.unopenedPacks ?? [];
    if (packIndex < 0 || packIndex >= list.length) return null;
    const packId = list[packIndex];
    const cars = rollPackCards(packId, CAR_CATALOG);
    if (cars.length === 0) return null;
    const newItems: PlayerCar[] = cars.map((car) => ({
      instanceId: makeInstanceId(car.id),
      carId: car.id,
      engineLvl: 0,
      weightLvl: 0,
      chassisLvl: 0,
      acquiredAt: Date.now(),
    }));
    setProfile((prev) => {
      const nextUnopened = [...(prev.unopenedPacks ?? [])];
      nextUnopened.splice(packIndex, 1);
      return {
        ...prev,
        unopenedPacks: nextUnopened,
        parking: [...newItems, ...prev.parking],
        dailyMissions: applyActionToDailyMissions(prev.dailyMissions, "open_packs", 1),
      };
    });
    return { packId, cars };
  };

  const recordMatchResult = (result: MatchSimulationResult, sourceId: string) => {
    setProfile((prev) => {
      const nextMatches = prev.matchesPlayed + 1;
      const nextXp = (prev.xp ?? 0) + computeMatchXp(result);
      const lvlInfo = getLevelProgress(nextXp);
      const completedCampaignIds =
        result.mode === "campaign" &&
        result.playerWon &&
        !prev.completedCampaignIds.includes(sourceId)
          ? [...prev.completedCampaignIds, sourceId]
          : prev.completedCampaignIds;

      const completedChallengeIds =
        result.mode === "challenge" &&
        result.playerWon &&
        !prev.completedChallengeIds.includes(sourceId)
          ? [...prev.completedChallengeIds, sourceId]
          : prev.completedChallengeIds;

      const nextUnopened =
        result.playerWon && result.bonusPackId
          ? [...(prev.unopenedPacks ?? []), result.bonusPackId]
          : (prev.unopenedPacks ?? []);

      return {
        ...prev,
        cash: prev.cash + result.cashEarned,
        matchesPlayed: nextMatches,
        xp: nextXp,
        level: lvlInfo.level,
        rqLevel: lvlInfo.rqLimit,
        completedCampaignIds,
        completedChallengeIds,
        unopenedPacks: nextUnopened,
        randomRaceWins:
          result.mode === "random_race" && result.playerWon
            ? prev.randomRaceWins + 1
            : prev.randomRaceWins,
        activeRandomScenario: result.mode === "random_race" ? null : prev.activeRandomScenario,
        dailyMissions: applyMatchToDailyMissions(
          prev.dailyMissions,
          result,
          CAR_BY_ID,
          TRACK_BY_ID,
        ),
      };
    });
  };

  const startRandomRace = (difficulty: DifficultyLevel): RaceScenario => {
    if (profile.activeRandomScenario && profile.activeRandomScenario.difficulty === difficulty) {
      return profile.activeRandomScenario;
    }
    const scenario = generateRandomRaceScenario(difficulty, profile.garage, profile.rqLevel);
    setProfile((prev) => ({
      ...prev,
      activeRandomScenario: scenario,
    }));
    return scenario;
  };

  const clearActiveRandomRace = () => {
    setProfile((prev) => ({
      ...prev,
      activeRandomScenario: null,
    }));
  };

  const updateSettings = (patch: Partial<PlayerSettings>) => {
    setProfile((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ...patch,
      },
    }));
  };

  const persistGlobalCatalogState = async (
    nextCustom: CarSpec[],
    nextOverrides: Record<string, CarSpec>,
    changed: "customCars" | "carOverrides" | "both" = "both",
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const { customCars: compactedCustom, carOverrides: compactedOverrides } =
        await compactCatalogPayload(nextCustom, nextOverrides, changed);
      await saveGlobalCatalog({
        customCars: compactedCustom,
        carOverrides: compactedOverrides,
        changed,
      });
      catalogLoadedRef.current = true;
      syncCustomCars(compactedCustom, compactedOverrides, globalCatalog.deletedCarIds ?? []);
      setGlobalCatalog((prev) => ({
        ...prev,
        customCars: compactedCustom,
        carOverrides: compactedOverrides,
      }));
      setProfile((prev) => ({
        ...prev,
        customCars: compactedCustom,
        carOverrides: compactedOverrides,
      }));
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Uloženie katalógu zlyhalo.",
      };
    }
  };

  const ensureFreshCatalog = async () => {
    if (catalogLoadedRef.current) return globalCatalog;
    const cat = await fetchGlobalCatalog();
    catalogLoadedRef.current = true;
    syncCustomCars(cat.customCars ?? [], cat.carOverrides ?? {}, cat.deletedCarIds ?? []);
    const normalized = {
      customCars: cat.customCars ?? [],
      carOverrides: cat.carOverrides ?? {},
      deletedCarIds: cat.deletedCarIds ?? [],
    };
    setGlobalCatalog(normalized);
    return normalized;
  };

  const addCustomCar = async (
    car: CarSpec,
    alsoAddToGarage: boolean,
  ): Promise<{ ok: boolean; error?: string }> => {
    let base = globalCatalog;
    try {
      base = await ensureFreshCatalog();
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Nepodarilo sa načítať katalóg.",
      };
    }
    const nextCustom = [car, ...base.customCars.filter((c) => c.id !== car.id)];
    const res = await persistGlobalCatalogState(nextCustom, base.carOverrides, "customCars");
    if (!res.ok) return res;
    if (alsoAddToGarage) {
      setProfile((prev) => ({
        ...prev,
        garage: [
          {
            instanceId: makeInstanceId(car.id),
            carId: car.id,
            engineLvl: 0,
            weightLvl: 0,
            chassisLvl: 0,
            acquiredAt: Date.now(),
          },
          ...prev.garage,
        ],
      }));
    }
    return { ok: true };
  };

  const importCustomCars = async (
    cars: CarSpec[],
    alsoAddToGarage: boolean,
  ): Promise<{ ok: boolean; count: number; error?: string }> => {
    if (cars.length === 0) return { ok: true, count: 0 };
    let base = globalCatalog;
    try {
      base = await ensureFreshCatalog();
    } catch (err) {
      return {
        ok: false,
        count: 0,
        error: err instanceof Error ? err.message : "Nepodarilo sa načítať katalóg.",
      };
    }
    const incomingIds = new Set(cars.map((c) => c.id));
    const nextCustom = [...cars, ...base.customCars.filter((c) => !incomingIds.has(c.id))];
    const res = await persistGlobalCatalogState(nextCustom, base.carOverrides, "customCars");
    if (!res.ok) return { ok: false, count: 0, error: res.error };

    if (alsoAddToGarage) {
      setProfile((prev) => ({
        ...prev,
        garage: [
          ...cars.map((car) => ({
            instanceId: makeInstanceId(car.id),
            carId: car.id,
            engineLvl: 0,
            weightLvl: 0,
            chassisLvl: 0,
            acquiredAt: Date.now(),
          })),
          ...prev.garage,
        ],
      }));
    }
    return { ok: true, count: cars.length };
  };

  const updateCarSpec = async (car: CarSpec): Promise<{ ok: boolean; error?: string }> => {
    let base = globalCatalog;
    try {
      base = await ensureFreshCatalog();
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Nepodarilo sa načítať katalóg.",
      };
    }
    const isCustom = base.customCars.some((c) => c.id === car.id);
    if (isCustom) {
      const nextCustom = base.customCars.map((c) => (c.id === car.id ? car : c));
      if (car.id in base.carOverrides) {
        const nextOverrides = { ...base.carOverrides };
        delete nextOverrides[car.id];
        return persistGlobalCatalogState(nextCustom, nextOverrides, "both");
      }
      return persistGlobalCatalogState(nextCustom, base.carOverrides, "customCars");
    }
    const nextOverrides = {
      ...base.carOverrides,
      [car.id]: car,
    };
    return persistGlobalCatalogState(base.customCars, nextOverrides, "carOverrides");
  };

  const resetCarOverride = async (carId: string): Promise<{ ok: boolean; error?: string }> => {
    let base = globalCatalog;
    try {
      base = await ensureFreshCatalog();
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Nepodarilo sa načítať katalóg.",
      };
    }
    const nextOverrides = { ...base.carOverrides };
    delete nextOverrides[carId];
    return persistGlobalCatalogState(base.customCars, nextOverrides, "carOverrides");
  };

  const deleteCustomCar = async (carId: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      await removeCatalogCar(carId);
      const cat = await fetchGlobalCatalog();
      syncCustomCars(cat.customCars, cat.carOverrides, cat.deletedCarIds ?? []);
      setGlobalCatalog(cat);
      setProfile((prev) => ({
        ...prev,
        customCars: cat.customCars,
        carOverrides: cat.carOverrides,
        garage: prev.garage.filter((car) => car.carId !== carId),
        parking: prev.parking.filter((car) => car.carId !== carId),
        activeRandomScenario: null,
      }));
      return { ok: true };
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : "Odstránenie zlyhalo." };
    }
  };

  const acceptParkingCar = (instanceId: string) =>
    setProfile((prev) => acceptParkedCar(prev, instanceId));
  const sellParkingCar = (instanceId: string) =>
    setProfile((prev) => sellParkedCar(prev, instanceId));

  const claimDailyMission = (missionId: string): DailyMissionClaimGrant | null => {
    const synced = syncDailyMissions(profile.dailyMissions);
    const targetMission = synced.missions.find((m) => m.id === missionId);
    if (!targetMission || targetMission.claimed || targetMission.progress < targetMission.target) {
      return null;
    }
    const cars = targetMission.rewardPackId
      ? rollPackCards(targetMission.rewardPackId, CAR_CATALOG)
      : [];
    const packName = targetMission.rewardPackId
      ? PACK_BY_ID[targetMission.rewardPackId]?.name
      : undefined;
    const newItems: PlayerCar[] = cars.map((car) => ({
      instanceId: makeInstanceId(car.id),
      carId: car.id,
      engineLvl: 0,
      weightLvl: 0,
      chassisLvl: 0,
      acquiredAt: Date.now(),
    }));
    setProfile((prev) => {
      const currentSynced = syncDailyMissions(prev.dailyMissions);
      const nextMissions = currentSynced.missions.map((m) =>
        m.id === missionId ? { ...m, claimed: true } : m,
      );
      let nextDaily = { ...currentSynced, missions: nextMissions };
      if (cars.length > 0) {
        nextDaily = applyActionToDailyMissions(nextDaily, "open_packs", 1);
      }
      return {
        ...prev,
        cash: prev.cash + targetMission.rewardCash,
        parking: newItems.length > 0 ? [...newItems, ...prev.parking] : prev.parking,
        dailyMissions: nextDaily,
      };
    });
    return {
      cashEarned: targetMission.rewardCash,
      packId: targetMission.rewardPackId,
      packName,
      cars,
    };
  };

  const claimAdventDay = (day: number): AdventGrant | null => {
    const now = new Date();
    const year = now.getFullYear();
    if (getAdventDayStatus(day, now, getClaimedAdventDays(profile, year)) !== "available")
      return null;
    const rewards = adventDays[String(day)] ?? [];
    if (rewards.length === 0) return null;
    const grant = rollAdventRewards(rewards, CAR_CATALOG);
    setProfile((prev) => applyAdventGrant(prev, year, day, grant, makeInstanceId));
    return grant;
  };

  const saveAdventDays = async (
    days: AdventDays | null,
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const clean = days ? normalizeAdventDays(days) : null;
      await saveAdventCalendar(clean);
      setAdventDays(clean ?? DEFAULT_ADVENT_DAYS);
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Uloženie kalendára zlyhalo.",
      };
    }
  };

  const grantCarToGarage = (carId: string) => {
    if (!CAR_BY_ID[carId]) return;
    setProfile((prev) => ({
      ...prev,
      garage: [
        {
          instanceId: makeInstanceId(carId),
          carId,
          engineLvl: 0,
          weightLvl: 0,
          chassisLvl: 0,
          acquiredAt: Date.now(),
        },
        ...prev.garage,
      ],
    }));
  };

  const resetProgress = async () => {
    if (authUser) {
      try {
        const fresh = await resetProfileOnServer();
        skipNextAutoSaveRef.current = true;
        setProfile(
          normalizeLoadedProfile(
            fresh,
            globalCatalog.customCars,
            globalCatalog.carOverrides,
            authUser.username,
          ),
        );
        return;
      } catch {
        // Fallback below
      }
    }
    skipNextAutoSaveRef.current = true;
    setProfile(
      normalizeLoadedProfile(
        createInitialProfile(authUser?.username ?? "Jazdec"),
        globalCatalog.customCars,
        globalCatalog.carOverrides,
        authUser?.username ?? "Jazdec",
      ),
    );
  };

  const saveNow = async () => {
    if (!authUser) return;
    await saveProfileToServer(profile).catch(() => {});
  };

  return (
    <GameContext.Provider
      value={{
        profile,
        authUser,
        authLoading,
        adminConfigured,
        randomRaceUnlocked,
        login,
        register,
        logout,
        claimAdmin,
        unlockAdmin,
        upgradeCar,
        sellCar,
        acceptParkingCar,
        sellParkingCar,
        buyPack,
        openRewardPack,
        openUnopenedPack,
        recordMatchResult,
        startRandomRace,
        clearActiveRandomRace,
        updateSettings,
        addCustomCar,
        importCustomCars,
        updateCarSpec,
        resetCarOverride,
        deleteCustomCar,
        grantCarToGarage,
        adventDays,
        claimAdventDay,
        claimDailyMission,
        saveAdventDays,
        resetProgress,
        saveNow,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};
