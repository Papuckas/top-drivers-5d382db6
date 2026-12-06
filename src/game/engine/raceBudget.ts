import type { CarSpec } from '../types/game';

export const rqPerCar = (limit: number): number => Math.floor(limit / 5);

/** Reserve a cheapest remaining car for every unfilled slot. Never exceed the team budget. */
export function randomizeAiTeam(catalog: CarSpec[], budget: number, random = Math.random): string[] {
  if (!Number.isFinite(budget) || budget < 0) throw new Error('Neplatný RQ rozpočet.');
  const pool = [...catalog].sort((a, b) => a.rq - b.rq);
  if (pool.length < 5 || pool.slice(0, 5).reduce((sum, car) => sum + car.rq, 0) > budget) {
    throw new Error('RQ rozpočet nestačí na päť áut.');
  }
  const result: string[] = [];
  let remaining = Math.floor(budget);
  for (let slot = 0; slot < 5; slot++) {
    const affordable = pool.filter((car, carIndex) => {
      let reserve = 0;
      let reserved = 0;
      for (let index = 0; index < pool.length && reserved < 4 - slot; index++) {
        if (index === carIndex) continue;
        const other = pool[index];
        if (!other) continue;
        reserve += other.rq;
        reserved++;
      }
      return car.rq + reserve <= remaining;
    });
    const car = affordable[Math.min(affordable.length - 1, Math.floor(random() * affordable.length))];
    if (!car) throw new Error('RQ rozpočet nestačí na päť áut.');
    result.push(car.id);
    remaining -= car.rq;
    pool.splice(pool.findIndex(other => other.id === car.id), 1);
  }
  return result;
}