import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { CAR_BY_ID } from "./cars";
import { PACK_BY_ID } from "./campaign";
import { TRACK_BY_ID } from "./tracks";
import { validateRaceRequirements } from "../engine/raceRequirements";
import type { RaceRequirements } from "../types/game";

export interface ThematicRace {
  id: string;
  title: string;
  rqLimit: number;
  aiBudget: number;
  cashReward: number;
  bonusPackId?: string;
  recommendedPackId?: string;
  trackIds: string[];
  aiCarIds: string[];
  requirements?: RaceRequirements;
}
export interface RaceSeries {
  id: string;
  title: string;
  races: ThematicRace[];
  recommendedPackId?: string;
}
export const raceSeriesKey = ["game-race-series"];
export function validateSeries(series: RaceSeries): void {
  if (!series.title.trim()) throw new Error("Zadaj názov série.");
  if (series.recommendedPackId && !PACK_BY_ID[series.recommendedPackId])
    throw new Error("Neplatný odporúčaný balíček.");
  const ids = new Set<string>();
  for (const race of series.races) {
    if (ids.has(race.id)) throw new Error("Duplicitný závod.");
    ids.add(race.id);
    if (
      !race.title.trim() ||
      !Number.isInteger(race.rqLimit) ||
      race.rqLimit < 50 ||
      !Number.isInteger(race.aiBudget) ||
      race.aiBudget < 50 ||
      !Number.isInteger(race.cashReward) ||
      race.cashReward < 0
    )
      throw new Error("Skontroluj názov, RQ a odmenu.");
    if (race.trackIds.length !== 5 || race.trackIds.some((id) => !TRACK_BY_ID[id]))
      throw new Error("Vyber päť platných tratí.");
    if (race.aiCarIds.length !== 5 || race.aiCarIds.some((id) => !CAR_BY_ID[id]))
      throw new Error("Vyber päť platných súperov.");
    if (race.aiCarIds.reduce((sum, id) => sum + (CAR_BY_ID[id]?.rq ?? 0), 0) > race.aiBudget)
      throw new Error("Súperi prekračujú RQ rozpočet.");
    if (race.bonusPackId && !PACK_BY_ID[race.bonusPackId]) throw new Error("Neplatný balíček.");
    if (race.recommendedPackId && !PACK_BY_ID[race.recommendedPackId])
      throw new Error("Neplatný odporúčaný balíček.");
    if (!validateRaceRequirements(race.requirements))
      throw new Error("Skontroluj podmienky pre autá.");
  }
}
export function useRaceSeries() {
  return useQuery({
    queryKey: raceSeriesKey,
    queryFn: async (): Promise<RaceSeries[]> => {
      const { data, error } = await supabase
        .from("race_series")
        .select("id, title, races")
        .order("title");
      if (error) throw new Error("Tematické série sa nepodarilo načítať.");
      return (data ?? []).map((row) => {
        const races = row.races as unknown as ThematicRace[];
        const recommendedPackId = races.find((r) => r.recommendedPackId)?.recommendedPackId;
        return { id: row.id, title: row.title, races, recommendedPackId };
      });
    },
  });
}
export async function saveRaceSeries(series: RaceSeries) {
  validateSeries(series);
  const normalizedRaces = series.races.map((race, idx) => {
    const rest = { ...race };
    if (idx === 0 && series.recommendedPackId) {
      rest.recommendedPackId = series.recommendedPackId;
    } else {
      delete rest.recommendedPackId;
    }
    return rest;
  });
  const { data, error } = await supabase
    .from("race_series")
    .upsert({
      id: series.id,
      title: series.title.trim(),
      races: normalizedRaces as unknown as NonNullable<Json>,
      updated_at: new Date().toISOString(),
    })
    .select("id");
  if (error || !data?.length) throw new Error("Uloženie série zlyhalo; over oprávnenie správcu.");
}
export async function deleteRaceSeries(id: string) {
  const { data, error } = await supabase.from("race_series").delete().eq("id", id).select("id");
  if (error || !data?.length)
    throw new Error("Odstránenie série zlyhalo; over oprávnenie správcu.");
}
