import { RARITY_ORDER } from '../data/cars';
import { PACK_BY_ID } from '../data/campaign';
import type { AdventDays, AdventGrant, AdventReward, CarSpec, PlayerCar, PlayerProfile } from '../types/game';

export const ADVENT_DAY_COUNT = 24;
const MAX_REWARDS_PER_DAY = 6;
const MAX_CASH_REWARD = 10_000_000;

const cash = (amount: number): AdventReward => ({ type: 'cash', amount });
const pack = (packId: string): AdventReward => ({ type: 'pack', packId });
const randomCar = (rarity: CarSpec['rarity']): AdventReward => ({ type: 'random_car', rarity });

/** Starting calendar, used until an admin saves their own. */
export const DEFAULT_ADVENT_DAYS: AdventDays = {
  '1': [cash(2000)],
  '2': [pack('plastics')],
  '3': [cash(3000)],
  '4': [randomCar('Uncommon')],
  '5': [cash(4000)],
  '6': [pack('steel'), cash(5000)],
  '7': [cash(5000)],
  '8': [randomCar('Rare')],
  '9': [cash(6000)],
  '10': [pack('steel')],
  '11': [cash(7000)],
  '12': [randomCar('Super Rare')],
  '13': [cash(8000)],
  '14': [pack('aluminum')],
  '15': [cash(9000)],
  '16': [randomCar('Super Rare')],
  '17': [cash(10000)],
  '18': [pack('aluminum')],
  '19': [cash(12000)],
  '20': [randomCar('Ultra Rare')],
  '21': [cash(15000)],
  '22': [pack('ceramic')],
  '23': [randomCar('Epic')],
  '24': [pack('carbon_fiber'), cash(25000), randomCar('Legendary')],
};

function normalizeReward(raw: unknown): AdventReward | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (r.type === 'cash') {
    const amount = Math.floor(Number(r.amount));
    if (!Number.isFinite(amount) || amount <= 0) return null;
    return { type: 'cash', amount: Math.min(amount, MAX_CASH_REWARD) };
  }
  if (r.type === 'pack' && typeof r.packId === 'string' && r.packId) {
    return { type: 'pack', packId: r.packId };
  }
  if (r.type === 'car' && typeof r.carId === 'string' && r.carId) {
    return { type: 'car', carId: r.carId };
  }
  if (r.type === 'random_car' && RARITY_ORDER.includes(r.rarity as CarSpec['rarity'])) {
    return { type: 'random_car', rarity: r.rarity as CarSpec['rarity'] };
  }
  return null;
}

/** Saved calendar -> safe calendar. Nothing saved yet means the starting calendar. */
export function normalizeAdventDays(raw: unknown): AdventDays {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return DEFAULT_ADVENT_DAYS;
  const src = raw as Record<string, unknown>;
  const out: AdventDays = {};
  for (let day = 1; day <= ADVENT_DAY_COUNT; day++) {
    const list = src[String(day)];
    out[String(day)] = Array.isArray(list)
      ? list
          .map(normalizeReward)
          .filter((r): r is AdventReward => r !== null)
          .slice(0, MAX_REWARDS_PER_DAY)
      : [];
  }
  return out;
}

export function isAdventSeason(now: Date): boolean {
  return now.getMonth() === 11;
}

export type AdventDayStatus = 'claimed' | 'available' | 'locked';

/** A door opens on its own December day and stays open until the end of December. */
export function getAdventDayStatus(day: number, now: Date, claimedDays: number[]): AdventDayStatus {
  if (claimedDays.includes(day)) return 'claimed';
  if (!Number.isInteger(day) || day < 1 || day > ADVENT_DAY_COUNT) return 'locked';
  if (!isAdventSeason(now)) return 'locked';
  return day <= now.getDate() ? 'available' : 'locked';
}

export function getClaimedAdventDays(profile: PlayerProfile, year: number): number[] {
  return profile.adventClaims?.[String(year)] ?? [];
}

export function countAvailableAdventDays(profile: PlayerProfile, days: AdventDays, now: Date): number {
  const claimed = getClaimedAdventDays(profile, now.getFullYear());
  let n = 0;
  for (let day = 1; day <= ADVENT_DAY_COUNT; day++) {
    if ((days[String(day)]?.length ?? 0) > 0 && getAdventDayStatus(day, now, claimed) === 'available') n++;
  }
  return n;
}

/** Turns a day's rewards into what the player actually gets; random cars are drawn here. */
export function rollAdventRewards(
  rewards: AdventReward[],
  catalog: CarSpec[],
  rng: () => number = Math.random
): AdventGrant {
  const grant: AdventGrant = { cash: 0, packIds: [], carIds: [] };
  for (const reward of rewards) {
    if (reward.type === 'cash') {
      grant.cash += reward.amount;
    } else if (reward.type === 'pack') {
      if (PACK_BY_ID[reward.packId]) grant.packIds.push(reward.packId);
    } else if (reward.type === 'car') {
      if (catalog.some((c) => c.id === reward.carId)) grant.carIds.push(reward.carId);
    } else {
      // Fall back to the nearest lower rarity when the catalog has no car of the asked one.
      for (let rank = RARITY_ORDER.indexOf(reward.rarity); rank >= 0; rank--) {
        const pool = catalog.filter((c) => c.rarity === RARITY_ORDER[rank]);
        if (pool.length > 0) {
          grant.carIds.push(pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))].id);
          break;
        }
      }
    }
  }
  return grant;
}

/** Adds the rewards to the profile once; a day that is already claimed changes nothing. */
export function applyAdventGrant(
  profile: PlayerProfile,
  year: number,
  day: number,
  grant: AdventGrant,
  makeInstanceId: (carId: string) => string,
  nowMs: number = Date.now()
): PlayerProfile {
  const claimed = getClaimedAdventDays(profile, year);
  if (claimed.includes(day)) return profile;
  const newCars: PlayerCar[] = grant.carIds.map((carId) => ({
    instanceId: makeInstanceId(carId),
    carId,
    engineLvl: 0,
    weightLvl: 0,
    chassisLvl: 0,
    acquiredAt: nowMs,
  }));
  return {
    ...profile,
    cash: profile.cash + grant.cash,
    unopenedPacks: [...(profile.unopenedPacks ?? []), ...grant.packIds],
    parking: [...newCars, ...(profile.parking ?? [])],
    adventClaims: { ...(profile.adventClaims ?? {}), [String(year)]: [...claimed, day] },
  };
}
