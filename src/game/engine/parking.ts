import type { PlayerProfile } from '../types/game';
import { CAR_BY_ID, getCarSellValue } from '../data/cars';

export function acceptParkedCar(profile: PlayerProfile, instanceId: string): PlayerProfile {
  const item = profile.parking.find((car) => car.instanceId === instanceId);
  if (!item || !CAR_BY_ID[item.carId]) return profile;
  return { ...profile, parking: profile.parking.filter((car) => car.instanceId !== instanceId), garage: [item, ...profile.garage] };
}

export function sellParkedCar(profile: PlayerProfile, instanceId: string): PlayerProfile {
  const item = profile.parking.find((car) => car.instanceId === instanceId);
  const spec = item ? CAR_BY_ID[item.carId] : undefined;
  if (!item || !spec) return profile;
  return { ...profile, cash: profile.cash + getCarSellValue(spec, item), parking: profile.parking.filter((car) => car.instanceId !== instanceId) };
}