import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Copy,
  Plus,
  Save,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Wand2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  BODY_TYPE_LABELS_SK,
  CAR_BY_ID,
  CAR_CATALOG,
  formatAccel0to100,
  RARITY_ORDER,
} from "../data/cars";
import { CARD_PACKS, PACK_BY_ID } from "../data/campaign";
import { resolveRecommendedPackForSeries } from "../engine/recommendedPack";
import { SURFACE_LABELS_SK, TRACK_BY_ID, TRACK_CATALOG } from "../data/tracks";
import { deleteRaceSeries, raceSeriesKey, saveRaceSeries, useRaceSeries } from "../data/raceSeries";
import type { RaceSeries, ThematicRace } from "../data/raceSeries";
import { MAX_AUTO_AI_CAR_RQ, randomizeAiTeam, rqPerCar } from "../engine/raceBudget";
import {
  generateThematicSeriesRaces,
  interpretSeriesKeyword,
  randomizeTracksForRequirements,
} from "../engine/trackRandomizer";
import {
  getRequirementLists,
  hasRaceRequirements,
  matchesRaceRequirements,
  normalizeRaceRequirements,
  summarizeRaceRequirements,
  toggleRequirementOption,
} from "../engine/raceRequirements";
import type { MultiReqCategoryKey } from "../engine/raceRequirements";
import { useGame } from "../state/gameContext";
import type {
  BodyType,
  CountryCode,
  DriveType,
  GroundClearance,
  RaceRequirements,
  RarityTier,
  TyreType,
} from "../types/game";

const field =
  "w-full rounded-sm border border-input bg-background text-foreground px-2.5 py-1.5 text-sm";
const BODY_TYPES = Object.keys(BODY_TYPE_LABELS_SK) as BodyType[];
const DRIVE_OPTIONS: DriveType[] = ["FWD", "RWD", "4WD"];
const TYRE_OPTIONS: TyreType[] = ["Slick", "Performance", "Standard", "All-Surface", "Off-Road"];
const CLEARANCE_OPTIONS: GroundClearance[] = ["Low", "Medium", "High"];
const KEYWORD_EXAMPLES = [
  "Finland Overpass",
  "American Dream",
  "American Offroad",
  "Alpine Rally",
  "Tokyo Night",
  "German Autobahn",
  "Sahara Raid",
];

function carOptionLabel(car: (typeof CAR_CATALOG)[number]): string {
  const bossTag = car.rq > MAX_AUTO_AI_CAR_RQ ? " [100+ RQ]" : "";
  return `${car.rq} RQ${bossTag} · ${car.make} ${car.model} (${car.year}) · ${car.country} · ${car.topSpeedMph} mph · ${formatAccel0to100(car.accel0to60)} · H ${car.handling} · ${car.tyreType} · ${car.driveType === "4WD" ? "4x4" : car.driveType} · ${car.groundClearance}`;
}

interface MultiChipGroupProps<T extends string> {
  label: string;
  options: T[];
  selected: T[];
  formatLabel?: (value: T) => string;
  onToggle: (value: T) => void;
}

function MultiChipGroup<T extends string>({
  label,
  options,
  selected,
  formatLabel,
  onToggle,
}: MultiChipGroupProps<T>) {
  return (
    <div className="space-y-1">
      <div className="text-[11px] font-medium text-muted-foreground">{label}</div>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => {
          const active = selected.includes(opt);
          return (
            <button
              key={opt}
              type="button"
              onClick={() => onToggle(opt)}
              aria-pressed={active}
              className={`px-2 py-1 rounded text-xs font-medium border transition-colors cursor-pointer ${
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background/70 text-foreground/80 hover:border-primary/50 hover:text-foreground"
              }`}
            >
              {formatLabel ? formatLabel(opt) : opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

interface RequirementsEditorPanelProps {
  title: string;
  subtitle: string;
  requirements?: RaceRequirements;
  countries: CountryCode[];
  onChange: (next?: RaceRequirements) => void;
  extraActions?: React.ReactNode;
}

function RequirementsEditorPanel({
  title,
  subtitle,
  requirements,
  countries,
  onChange,
  extraActions,
}: RequirementsEditorPanelProps) {
  const lists = getRequirementLists(requirements);
  const matchingTotal = CAR_CATALOG.filter((car) =>
    matchesRaceRequirements(car, requirements),
  ).length;
  const matchingAutoAi = CAR_CATALOG.filter(
    (car) => car.rq <= MAX_AUTO_AI_CAR_RQ && matchesRaceRequirements(car, requirements),
  ).length;

  const toggle = <K extends MultiReqCategoryKey>(
    key: K,
    val: ReturnType<typeof getRequirementLists>[K][number],
  ) => {
    onChange(toggleRequirementOption(requirements, key, val));
  };

  const patchScalar = (patch: Partial<RaceRequirements>) => {
    onChange(normalizeRaceRequirements({ ...requirements, ...patch }));
  };

  return (
    <div className="rounded-md border border-primary/35 bg-primary/5 p-4 space-y-3.5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-base sm:text-lg font-semibold">{title}</h3>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <div className="text-xs font-mono text-right">
          <span className="text-primary font-semibold">{matchingTotal}</span> modelov v katalógu (
          {matchingAutoAi} do 100 RQ)
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        <MultiChipGroup
          label="Pohon (viac možností)"
          options={DRIVE_OPTIONS}
          selected={lists.driveTypes}
          formatLabel={(v) => (v === "4WD" ? "4x4" : v)}
          onToggle={(v) => toggle("driveTypes", v)}
        />
        <MultiChipGroup
          label="Pneumatiky (napr. Off-Road + All-Surface)"
          options={TYRE_OPTIONS}
          selected={lists.tyreTypes}
          onToggle={(v) => toggle("tyreTypes", v)}
        />
        <MultiChipGroup
          label="Svetlá výška"
          options={CLEARANCE_OPTIONS}
          selected={lists.groundClearances}
          onToggle={(v) => toggle("groundClearances", v)}
        />
        <MultiChipGroup
          label="Karoséria"
          options={BODY_TYPES}
          selected={lists.bodyTypes}
          formatLabel={(v) => BODY_TYPE_LABELS_SK[v]}
          onToggle={(v) => toggle("bodyTypes", v)}
        />
        <MultiChipGroup
          label="Rarita"
          options={RARITY_ORDER}
          selected={lists.rarities}
          onToggle={(v) => toggle("rarities", v)}
        />
        <MultiChipGroup
          label="Krajina pôvodu"
          options={countries}
          selected={lists.countries}
          onToggle={(v) => toggle("countries", v)}
        />
      </div>

      <div className="grid grid-cols-3 max-w-lg gap-2.5 text-xs">
        <label className="space-y-1">
          <span className="text-muted-foreground">Rok od</span>
          <input
            type="number"
            min={1900}
            max={2200}
            className={field}
            value={requirements?.minYear ?? ""}
            onChange={(e) =>
              patchScalar({ minYear: e.target.value ? Number(e.target.value) : undefined })
            }
          />
        </label>
        <label className="space-y-1">
          <span className="text-muted-foreground">Rok do</span>
          <input
            type="number"
            min={1900}
            max={2200}
            className={field}
            value={requirements?.maxYear ?? ""}
            onChange={(e) =>
              patchScalar({ maxYear: e.target.value ? Number(e.target.value) : undefined })
            }
          />
        </label>
        <label className="space-y-1">
          <span className="text-muted-foreground">Max. hmotnosť (kg)</span>
          <input
            type="number"
            min={1}
            step={1}
            className={field}
            value={requirements?.maxWeightKg ?? ""}
            onChange={(e) =>
              patchScalar({ maxWeightKg: e.target.value ? Number(e.target.value) : undefined })
            }
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60 text-xs">
        <span className="font-mono text-primary">
          {summarizeRaceRequirements(requirements) || "Zatiaľ bez obmedzení"}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {extraActions}
          <Button
            size="sm"
            variant="ghost"
            disabled={!hasRaceRequirements(requirements)}
            onClick={() => onChange(undefined)}
          >
            Vymazať výber
          </Button>
        </div>
      </div>
    </div>
  );
}

export function RaceSeriesAdminEditor() {
  const { authUser } = useGame();
  const adminCars = useMemo(
    () =>
      [...CAR_CATALOG].sort(
        (a, b) => a.rq - b.rq || a.make.localeCompare(b.make) || a.model.localeCompare(b.model),
      ),
    [],
  );
  const countries = useMemo(
    () => [...new Set(CAR_CATALOG.map((car) => car.country))].sort() as CountryCode[],
    [],
  );
  const queryClient = useQueryClient();
  const { data: series = [], isPending, error } = useRaceSeries();

  const [draft, setDraft] = useState<RaceSeries | null>(null);
  const [seriesConditions, setSeriesConditions] = useState<RaceRequirements | undefined>(undefined);
  const [showSeriesConditions, setShowSeriesConditions] = useState(false);
  const [showGenerator, setShowGenerator] = useState(true);

  // Generator controls
  const [genKeyword, setGenKeyword] = useState("");
  const [genCount, setGenCount] = useState(5);
  const [genRqStart, setGenRqStart] = useState(250);
  const [genRqEnd, setGenRqEnd] = useState(350);
  const [genAiBudgetStart, setGenAiBudgetStart] = useState(250);
  const [genAiBudgetEnd, setGenAiBudgetEnd] = useState(325);
  const [genAiFilter, setGenAiFilter] = useState<RaceRequirements | undefined>(undefined);

  // Per-race UI state
  const [expandedRaceIds, setExpandedRaceIds] = useState<Record<string, boolean>>({});
  const [conditionRaceId, setConditionRaceId] = useState<string | null>(null);
  const [aiFilterRaceId, setAiFilterRaceId] = useState<string | null>(null);
  const [raceAiFilterMap, setRaceAiFilterMap] = useState<
    Record<string, RaceRequirements | undefined>
  >({});
  const [raceSearchMap, setRaceSearchMap] = useState<Record<string, string>>({});

  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const keywordPreview = useMemo(() => interpretSeriesKeyword(genKeyword), [genKeyword]);

  const selectSeriesDraft = (nextSeries: RaceSeries) => {
    setDraft(structuredClone(nextSeries));
    setConditionRaceId(null);
    setAiFilterRaceId(null);
    const expanded: Record<string, boolean> = {};
    if (nextSeries.races[0]) expanded[nextSeries.races[0].id] = true;
    setExpandedRaceIds(expanded);
    setSeriesConditions(nextSeries.races[0]?.requirements);
    setMessage("");
  };

  const patchRace = (index: number, patch: Partial<ThematicRace>) =>
    setDraft((current) =>
      current
        ? {
            ...current,
            races: current.races.map((race, i) => (i === index ? { ...race, ...patch } : race)),
          }
        : null,
    );

  const toggleRaceExpanded = (id: string) =>
    setExpandedRaceIds((prev) => ({ ...prev, [id]: !prev[id] }));

  const expandAllRaces = (open: boolean) => {
    if (!draft) return;
    const next: Record<string, boolean> = {};
    for (const r of draft.races) next[r.id] = open;
    setExpandedRaceIds(next);
  };

  const applySeriesConditionsToAll = (reqs: RaceRequirements | undefined) => {
    if (!draft) return;
    setDraft({
      ...draft,
      races: draft.races.map((r) => ({
        ...r,
        requirements: reqs ? structuredClone(reqs) : undefined,
      })),
    });
    setMessage(
      reqs
        ? `Podmienky (${summarizeRaceRequirements(reqs)}) použité na všetkých ${draft.races.length} závodov.`
        : "Podmienky boli zrušené vo všetkých závodoch série.",
    );
  };

  const runGenerateSeries = (mode: "replace" | "append") => {
    if (!draft) return;
    try {
      const effectiveKeyword = genKeyword.trim() || draft.title;
      const res = generateThematicSeriesRaces(TRACK_CATALOG, CAR_CATALOG, {
        raceCount: genCount,
        keyword: effectiveKeyword,
        playerRequirements: seriesConditions,
        aiFilterRequirements: genAiFilter,
        rqLimitStart: genRqStart,
        rqLimitEnd: genRqEnd,
        aiBudgetStart: genAiBudgetStart,
        aiBudgetEnd: genAiBudgetEnd,
      });

      const nextRaces = mode === "replace" ? res.races : [...draft.races, ...res.races];
      setDraft({ ...draft, races: nextRaces });
      const expanded: Record<string, boolean> = mode === "append" ? { ...expandedRaceIds } : {};
      if (res.races[0]) expanded[res.races[0].id] = true;
      setExpandedRaceIds(expanded);
      setMessage(res.note);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Generovanie série zlyhalo.");
    }
  };

  const buildAiPoolForRace = (race: ThematicRace) => {
    const customAiFilter = raceAiFilterMap[race.id];
    const reqFilter = hasRaceRequirements(customAiFilter)
      ? customAiFilter
      : hasRaceRequirements(race.requirements)
        ? race.requirements
        : undefined;

    let pool = reqFilter
      ? CAR_CATALOG.filter((car) => matchesRaceRequirements(car, reqFilter))
      : CAR_CATALOG;
    let usedFallback = false;

    if (pool.filter((c) => c.rq <= MAX_AUTO_AI_CAR_RQ).length < 5) {
      if (hasRaceRequirements(race.requirements) && reqFilter !== race.requirements) {
        pool = CAR_CATALOG.filter((car) => matchesRaceRequirements(car, race.requirements));
      }
      if (pool.filter((c) => c.rq <= MAX_AUTO_AI_CAR_RQ).length < 5) {
        pool = CAR_CATALOG;
        usedFallback = true;
      }
    }
    return { pool, hasFilter: Boolean(reqFilter), usedFallback };
  };

  const handleRandomizeAi = (index: number) => {
    const race = draft?.races[index];
    if (!race) return;
    try {
      const preferredTracks = race.trackIds.map((id) => TRACK_BY_ID[id]).filter(Boolean);
      const { pool, hasFilter, usedFallback } = buildAiPoolForRace(race);
      let aiCarIds: string[];
      let note = "";

      try {
        aiCarIds = randomizeAiTeam(pool, race.aiBudget, { preferredTracks });
        const sumRq = aiCarIds.reduce((s, id) => s + (CAR_BY_ID[id]?.rq ?? 0), 0);
        note = usedFallback
          ? `AI doplnené z celého katalógu (${sumRq}/${race.aiBudget} RQ, max 100 RQ/auto).`
          : hasFilter
            ? `Súperi vybraní podľa filtra (${sumRq}/${race.aiBudget} RQ, max 100 RQ/auto).`
            : `Vygenerovaný vyvážený AI tím (${sumRq}/${race.aiBudget} RQ, max 100 RQ/auto).`;
      } catch {
        aiCarIds = randomizeAiTeam(CAR_CATALOG, race.aiBudget, { preferredTracks });
        const sumRq = aiCarIds.reduce((s, id) => s + (CAR_BY_ID[id]?.rq ?? 0), 0);
        note = `Podmienkam nevyhovuje 5 áut v rozpočte; doplnené z celého katalógu (${sumRq}/${race.aiBudget} RQ).`;
      }

      patchRace(index, { aiCarIds });
      setMessage(note);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Výber AI zlyhal.");
    }
  };

  const handleRandomizeTracks = (index: number) => {
    const race = draft?.races[index];
    if (!race) return;
    try {
      const kw = genKeyword.trim() || draft?.title;
      const res = randomizeTracksForRequirements(TRACK_CATALOG, race.requirements, Math.random, kw);
      patchRace(index, { trackIds: res.trackIds });
      setMessage(res.summary);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Randomizácia tratí zlyhala.");
    }
  };

  const handleRandomizeWholeRace = (index: number) => {
    const race = draft?.races[index];
    if (!race) return;
    try {
      const kw = genKeyword.trim() || draft?.title;
      const trackRes = randomizeTracksForRequirements(
        TRACK_CATALOG,
        race.requirements,
        Math.random,
        kw,
      );
      const preferredTracks = trackRes.trackIds.map((id) => TRACK_BY_ID[id]).filter(Boolean);
      const { pool, usedFallback } = buildAiPoolForRace(race);
      let aiCarIds: string[];
      let aiNote = usedFallback ? " (AI doplnené mimo filtra kvôli rozpočtu)" : "";
      try {
        aiCarIds = randomizeAiTeam(pool, race.aiBudget, { preferredTracks });
      } catch {
        aiCarIds = randomizeAiTeam(CAR_CATALOG, race.aiBudget, { preferredTracks });
        aiNote = " (AI doplnené mimo filtra kvôli rozpočtu)";
      }
      const sumRq = aiCarIds.reduce((s, id) => s + (CAR_BY_ID[id]?.rq ?? 0), 0);
      patchRace(index, { trackIds: trackRes.trackIds, aiCarIds });
      setMessage(`${trackRes.summary} AI: ${sumRq}/${race.aiBudget} RQ.${aiNote}`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Randomizácia závodu zlyhala.");
    }
  };

  const persist = async (remove = false) => {
    if (!draft || !authUser?.isAdmin) return;
    if (remove && !window.confirm(`Odstrániť celú sériu „${draft.title}“?`)) return;
    setBusy(true);
    setMessage("");
    try {
      if (remove) await deleteRaceSeries(draft.id);
      else await saveRaceSeries(draft);
      await queryClient.invalidateQueries({ queryKey: raceSeriesKey });
      setMessage(remove ? "Séria odstránená." : "Séria uložená pre všetkých hráčov.");
      if (remove) setDraft(null);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Uloženie zlyhalo.");
    } finally {
      setBusy(false);
    }
  };

  if (!authUser?.isAdmin)
    return <p className="text-muted-foreground">Najprv odomkni režim správcu.</p>;

  return (
    <section className="space-y-5 text-foreground">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl">Tematické série a závody</h2>
          <p className="text-xs text-muted-foreground">
            Viacnásobné podmienky (napr. Off-Road + All-Surface), sériové pravidlá, chytré AI do 100
            RQ v presnom rozpočte (±20 RQ) a generovanie podľa témy.
          </p>
        </div>
      </div>

      {isPending && <p>Načítavam série…</p>}
      {error && <p role="alert">{error.message}</p>}

      <div className="flex flex-wrap gap-2">
        {series.map((item) => (
          <Button
            key={item.id}
            variant={draft?.id === item.id ? "default" : "outline"}
            onClick={() => selectSeriesDraft(item)}
          >
            {item.title} ({item.races.length})
          </Button>
        ))}
        <Button
          variant="outline"
          onClick={() =>
            selectSeriesDraft({
              id: crypto.randomUUID(),
              title: "Nová tematická séria",
              races: [],
            })
          }
        >
          <Plus />
          Nová séria
        </Button>
      </div>

      {message && (
        <p
          role="status"
          className="rounded-md border border-primary/40 bg-primary/10 px-3 py-2 text-sm text-primary"
        >
          {message}
        </p>
      )}

      {draft && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex-1 min-w-[220px] max-w-md text-sm">
              Názov série
              <input
                aria-label="Názov série"
                className={field}
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              />
            </label>
            <label className="min-w-[220px] max-w-xs text-sm">
              Odporúčaný balíček do série
              <select
                aria-label="Odporúčaný balíček série"
                className={field}
                value={draft.recommendedPackId ?? ""}
                onChange={(e) =>
                  setDraft({ ...draft, recommendedPackId: e.target.value || undefined })
                }
              >
                <option value="">
                  Auto (
                  {resolveRecommendedPackForSeries({ ...draft, recommendedPackId: undefined })?.pack
                    .name ?? "Ceramic"}
                  )
                </option>
                {CARD_PACKS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (${p.price.toLocaleString("sk-SK")})
                  </option>
                ))}
              </select>
            </label>
            <Button
              type="button"
              variant={showSeriesConditions ? "default" : "outline"}
              onClick={() => setShowSeriesConditions((v) => !v)}
            >
              <SlidersHorizontal />
              Podmienky celej série{hasRaceRequirements(seriesConditions) ? " •" : ""}
            </Button>
            <Button
              type="button"
              variant={showGenerator ? "default" : "outline"}
              onClick={() => setShowGenerator((v) => !v)}
            >
              <Wand2 />
              Generátor série
            </Button>
          </div>

          {showSeriesConditions && (
            <RequirementsEditorPanel
              title="Podmienky pre celú sériu"
              subtitle="Vyber ľubovoľnú kombináciu (napr. Off-Road + All-Surface, viac krajín či výšok) a použi ju na všetky závody."
              requirements={seriesConditions}
              countries={countries}
              onChange={setSeriesConditions}
              extraActions={
                <>
                  <Button
                    size="sm"
                    variant="default"
                    disabled={draft.races.length === 0}
                    onClick={() => applySeriesConditionsToAll(seriesConditions)}
                  >
                    Použiť na všetky závody ({draft.races.length})
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={draft.races.length === 0}
                    onClick={() => {
                      setSeriesConditions(undefined);
                      applySeriesConditionsToAll(undefined);
                    }}
                  >
                    Zrušiť všade
                  </Button>
                </>
              }
            />
          )}

          {showGenerator && (
            <div className="rounded-md border border-border bg-card/80 p-4 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-semibold flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-primary" />
                    Rýchly generátor závodov podľa témy alebo podmienok
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Zadaj kľúčové slovo (napr. Finland Overpass, American Dream, American Offroad),
                    počet závodov a RQ rozpätie. Všetko potom môžeš ručne doladiť.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-sm">
                  Kľúčové slovo / Téma tratí
                  <input
                    aria-label="Kľúčové slovo témy"
                    placeholder="Napr. Finland Overpass, American Dream, American Offroad… (prázdne = podľa názvu série)"
                    className={field}
                    value={genKeyword}
                    onChange={(e) => setGenKeyword(e.target.value)}
                  />
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-muted-foreground mr-1">Rýchle témy:</span>
                  {KEYWORD_EXAMPLES.map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => setGenKeyword(ex)}
                      className="px-2 py-0.5 rounded border border-border bg-background/60 hover:border-primary text-[11px] text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    >
                      {ex}
                    </button>
                  ))}
                  {genKeyword && (
                    <button
                      type="button"
                      onClick={() => setGenKeyword("")}
                      className="px-2 py-0.5 text-[11px] text-muted-foreground hover:text-foreground underline cursor-pointer"
                    >
                      Vymazať
                    </button>
                  )}
                </div>
                {keywordPreview && (
                  <p className="text-xs font-mono text-primary">
                    Rozpoznaná téma: {keywordPreview.labelSk}
                    {keywordPreview.suggestedCountries.length > 0 &&
                      ` · Odporúčané AI autá: ${keywordPreview.suggestedCountries.join(", ")}`}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
                <div className="space-y-1">
                  <span className="text-muted-foreground block">Počet závodov (1–15)</span>
                  <div className="flex items-center gap-1">
                    <input
                      aria-label="Počet generovaných závodov"
                      type="number"
                      min={1}
                      max={15}
                      className={field}
                      value={genCount}
                      onChange={(e) =>
                        setGenCount(Math.max(1, Math.min(15, Number(e.target.value) || 1)))
                      }
                    />
                    {[3, 5, 8].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setGenCount(n)}
                        className={`px-2 py-1.5 rounded border text-xs font-mono cursor-pointer ${
                          genCount === n
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background hover:border-primary/50"
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="space-y-1">
                  <span className="text-muted-foreground">Hráč limit RQ (od)</span>
                  <input
                    type="number"
                    min={50}
                    className={field}
                    value={genRqStart}
                    onChange={(e) => setGenRqStart(Number(e.target.value) || 50)}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-muted-foreground">Hráč limit RQ (do)</span>
                  <input
                    type="number"
                    min={50}
                    className={field}
                    value={genRqEnd}
                    onChange={(e) => setGenRqEnd(Number(e.target.value) || 50)}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-muted-foreground">AI rozpočet RQ (od)</span>
                  <input
                    type="number"
                    min={50}
                    className={field}
                    value={genAiBudgetStart}
                    onChange={(e) => setGenAiBudgetStart(Number(e.target.value) || 50)}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-muted-foreground">AI rozpočet RQ (do)</span>
                  <input
                    type="number"
                    min={50}
                    className={field}
                    value={genAiBudgetEnd}
                    onChange={(e) => setGenAiBudgetEnd(Number(e.target.value) || 50)}
                  />
                </label>
              </div>

              <div className="rounded border border-border/70 bg-background/40 p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold">
                    Aké AI autá sa majú doplniť (voliteľné · auto výber max. 100 RQ)
                  </span>
                  {hasRaceRequirements(genAiFilter) && (
                    <button
                      type="button"
                      onClick={() => setGenAiFilter(undefined)}
                      className="text-muted-foreground hover:text-foreground underline cursor-pointer"
                    >
                      Zrušiť AI filter ({summarizeRaceRequirements(genAiFilter)})
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  <MultiChipGroup
                    label="Krajina AI áut"
                    options={countries}
                    selected={getRequirementLists(genAiFilter).countries}
                    onToggle={(v) =>
                      setGenAiFilter(toggleRequirementOption(genAiFilter, "countries", v))
                    }
                  />
                  <MultiChipGroup
                    label="Pneu AI áut"
                    options={TYRE_OPTIONS}
                    selected={getRequirementLists(genAiFilter).tyreTypes}
                    onToggle={(v) =>
                      setGenAiFilter(toggleRequirementOption(genAiFilter, "tyreTypes", v))
                    }
                  />
                  <MultiChipGroup
                    label="Pohon AI áut"
                    options={DRIVE_OPTIONS}
                    selected={getRequirementLists(genAiFilter).driveTypes}
                    formatLabel={(v) => (v === "4WD" ? "4x4" : v)}
                    onToggle={(v) =>
                      setGenAiFilter(toggleRequirementOption(genAiFilter, "driveTypes", v))
                    }
                  />
                  <MultiChipGroup
                    label="Karoséria AI áut"
                    options={BODY_TYPES}
                    selected={getRequirementLists(genAiFilter).bodyTypes}
                    formatLabel={(v) => BODY_TYPE_LABELS_SK[v]}
                    onToggle={(v) =>
                      setGenAiFilter(toggleRequirementOption(genAiFilter, "bodyTypes", v))
                    }
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <Button type="button" onClick={() => runGenerateSeries("replace")}>
                  <Wand2 />
                  Vygenerovať {genCount} závodov do série
                </Button>
                <Button type="button" variant="outline" onClick={() => runGenerateSeries("append")}>
                  <Plus />
                  Pridať +{genCount} závodov
                </Button>
              </div>
            </div>
          )}

          {draft.races.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>Závody v sérii: {draft.races.length}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => expandAllRaces(true)}
                  className="hover:text-foreground underline cursor-pointer"
                >
                  Rozbaliť všetky
                </button>
                <span>·</span>
                <button
                  type="button"
                  onClick={() => expandAllRaces(false)}
                  className="hover:text-foreground underline cursor-pointer"
                >
                  Zbaliť všetky
                </button>
              </div>
            </div>
          )}

          {draft.races.map((race, index) => {
            const isExpanded = Boolean(expandedRaceIds[race.id]);
            const aiSum = race.aiCarIds.reduce((sum, id) => sum + (CAR_BY_ID[id]?.rq ?? 0), 0);
            const hasBossAi = race.aiCarIds.some(
              (id) => (CAR_BY_ID[id]?.rq ?? 0) > MAX_AUTO_AI_CAR_RQ,
            );
            const rqDiff = race.aiBudget - aiSum;
            const rqHealthy = rqDiff >= 0 && (rqDiff <= 20 || race.aiBudget > 500);
            const raceAiFilter = raceAiFilterMap[race.id];
            const searchQuery = (raceSearchMap[race.id] ?? "").trim().toLowerCase();

            const filteredManualCars = searchQuery
              ? adminCars.filter((car) =>
                  `${car.make} ${car.model} ${car.rq} ${car.country} ${car.tyreType} ${car.driveType}`
                    .toLowerCase()
                    .includes(searchQuery),
                )
              : adminCars;

            return (
              <article
                key={race.id}
                className="border border-border rounded-md p-4 space-y-3 bg-card"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleRaceExpanded(race.id)}
                    aria-label={
                      isExpanded ? `Zbaliť závod ${index + 1}` : `Rozbaliť závod ${index + 1}`
                    }
                    className="p-1 rounded hover:bg-muted cursor-pointer"
                  >
                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                  <span className="font-mono text-sm font-semibold">{index + 1}.</span>
                  <input
                    aria-label={`Názov závodu ${index + 1}`}
                    className={`${field} flex-1 min-w-[180px]`}
                    value={race.title}
                    onChange={(e) => patchRace(index, { title: e.target.value })}
                  />
                  <span
                    className={`font-mono text-xs px-2 py-1 rounded border ${
                      rqHealthy
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                        : "border-amber-500/40 bg-amber-500/10 text-amber-300"
                    }`}
                  >
                    AI: {aiSum} / {race.aiBudget} RQ{hasBossAi ? " · Boss 100+" : ""}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Duplikovať závod"
                    aria-label="Duplikovať závod"
                    onClick={() => {
                      const clone: ThematicRace = {
                        ...structuredClone(race),
                        id: crypto.randomUUID(),
                        title: `${race.title} (kópia)`,
                      };
                      const next = [...draft.races];
                      next.splice(index + 1, 0, clone);
                      setDraft({ ...draft, races: next });
                      setExpandedRaceIds((prev) => ({ ...prev, [clone.id]: true }));
                    }}
                  >
                    <Copy size={15} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Posunúť nahor"
                    aria-label="Posunúť nahor"
                    disabled={index === 0}
                    onClick={() => {
                      const races = [...draft.races];
                      [races[index - 1], races[index]] = [races[index]!, races[index - 1]!];
                      setDraft({ ...draft, races });
                    }}
                  >
                    <ArrowUp />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Posunúť nadol"
                    aria-label="Posunúť nadol"
                    disabled={index === draft.races.length - 1}
                    onClick={() => {
                      const races = [...draft.races];
                      [races[index + 1], races[index]] = [races[index]!, races[index + 1]!];
                      setDraft({ ...draft, races });
                    }}
                  >
                    <ArrowDown />
                  </Button>
                  <Button
                    variant="destructive"
                    size="icon"
                    title="Odstrániť závod"
                    aria-label="Odstrániť závod"
                    onClick={() => {
                      if (window.confirm(`Odstrániť závod „${race.title}“?`)) {
                        setDraft({
                          ...draft,
                          races: draft.races.filter((_, i) => i !== index),
                        });
                      }
                    }}
                  >
                    <Trash2 />
                  </Button>
                </div>

                {!isExpanded && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground pl-7">
                    <span>Limit hráča: {race.rqLimit} RQ</span>
                    <span>·</span>
                    <span>{race.trackIds.map((id) => TRACK_BY_ID[id]?.name ?? id).join(", ")}</span>
                    {hasRaceRequirements(race.requirements) && (
                      <>
                        <span>·</span>
                        <span className="text-primary font-mono">
                          {summarizeRaceRequirements(race.requirements)}
                        </span>
                      </>
                    )}
                  </div>
                )}

                {isExpanded && (
                  <div className="space-y-4 pt-1">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
                      <label>
                        Limit hráča RQ
                        <input
                          type="number"
                          min={50}
                          step={1}
                          className={field}
                          value={race.rqLimit}
                          onChange={(e) => patchRace(index, { rqLimit: Number(e.target.value) })}
                        />
                        <span className="text-xs text-muted-foreground">
                          {rqPerCar(race.rqLimit)} RQ / auto
                        </span>
                      </label>
                      <label>
                        Celkový rozpočet AI RQ
                        <input
                          aria-label={`Rozpočet AI ${index + 1}`}
                          type="number"
                          min={50}
                          step={1}
                          className={field}
                          value={race.aiBudget}
                          onChange={(e) => patchRace(index, { aiBudget: Number(e.target.value) })}
                        />
                        <span className="text-xs text-muted-foreground">
                          {rqPerCar(race.aiBudget)} RQ / auto
                        </span>
                      </label>
                      <label>
                        Odmena $
                        <input
                          type="number"
                          min={0}
                          step={1}
                          className={field}
                          value={race.cashReward}
                          onChange={(e) => patchRace(index, { cashReward: Number(e.target.value) })}
                        />
                      </label>
                      <label>
                        Balíček za prvú výhru
                        <select
                          className={field}
                          value={race.bonusPackId ?? ""}
                          onChange={(e) =>
                            patchRace(index, { bonusPackId: e.target.value || undefined })
                          }
                        >
                          <option value="">Žiadny</option>
                          {Object.values(PACK_BY_ID).map((pack) => (
                            <option key={pack.id} value={pack.id}>
                              {pack.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Button variant="secondary" onClick={() => handleRandomizeAi(index)}>
                        <Shuffle />
                        Randomizovať AI
                      </Button>
                      <Button variant="secondary" onClick={() => handleRandomizeTracks(index)}>
                        <Shuffle />
                        Randomizovať trate
                      </Button>
                      <Button variant="outline" onClick={() => handleRandomizeWholeRace(index)}>
                        <Shuffle />
                        Randomizovať celý závod
                      </Button>
                      <Button
                        variant={conditionRaceId === race.id ? "default" : "outline"}
                        onClick={() =>
                          setConditionRaceId((cur) => (cur === race.id ? null : race.id))
                        }
                      >
                        <SlidersHorizontal />
                        Podmienky{hasRaceRequirements(race.requirements) ? " •" : ""}
                      </Button>
                      <Button
                        variant={aiFilterRaceId === race.id ? "default" : "outline"}
                        onClick={() =>
                          setAiFilterRaceId((cur) => (cur === race.id ? null : race.id))
                        }
                      >
                        <Sparkles />
                        Filter AI áut{hasRaceRequirements(raceAiFilter) ? " •" : ""}
                      </Button>
                    </div>

                    {conditionRaceId === race.id && (
                      <RequirementsEditorPanel
                        title="Podmienky pre hráčove autá (tento závod)"
                        subtitle="Môžeš zakliknúť aj viac možností naraz (napr. Off-Road + All-Surface)."
                        requirements={race.requirements}
                        countries={countries}
                        onChange={(next) => patchRace(index, { requirements: next })}
                        extraActions={
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSeriesConditions(race.requirements);
                              applySeriesConditionsToAll(race.requirements);
                            }}
                          >
                            Použiť na celú sériu
                          </Button>
                        }
                      />
                    )}

                    {aiFilterRaceId === race.id && (
                      <RequirementsEditorPanel
                        title="Filter doplnenia AI súperov (len pre tento závod)"
                        subtitle="Určuje, aké autá doplní tlačidlo Randomizovať AI (automaticky vždy max. 100 RQ). Hráčove podmienky to nemení."
                        requirements={raceAiFilter}
                        countries={countries}
                        onChange={(next) =>
                          setRaceAiFilterMap((prev) => ({ ...prev, [race.id]: next }))
                        }
                        extraActions={
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => handleRandomizeAi(index)}
                          >
                            <Shuffle />
                            Použiť a doplniť AI
                          </Button>
                        }
                      />
                    )}

                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-mono text-muted-foreground">
                          Auto randomizácia vyberá autá max. 100 RQ v pásme ±20 RQ. Autá 100+ RQ
                          vieš vybrať ručne v zozname.
                        </p>
                        <input
                          type="text"
                          placeholder="Filtrovať autá (názov, RQ, krajina…)"
                          className="rounded-sm border border-input bg-background px-2.5 py-1 text-xs w-64"
                          value={raceSearchMap[race.id] ?? ""}
                          onChange={(e) =>
                            setRaceSearchMap((prev) => ({ ...prev, [race.id]: e.target.value }))
                          }
                        />
                      </div>

                      {race.trackIds.map((trackId, slot) => {
                        const selectedCar = CAR_BY_ID[race.aiCarIds[slot] ?? ""];
                        const slotOptions =
                          selectedCar && !filteredManualCars.some((c) => c.id === selectedCar.id)
                            ? [selectedCar, ...filteredManualCars]
                            : filteredManualCars;

                        return (
                          <div
                            key={slot}
                            className="grid grid-cols-[20px_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2"
                          >
                            <span className="font-mono text-xs text-muted-foreground">
                              {slot + 1}
                            </span>
                            <select
                              aria-label={`Trať ${index + 1}-${slot + 1}`}
                              className={field}
                              value={trackId}
                              onChange={(e) =>
                                patchRace(index, {
                                  trackIds: race.trackIds.map((id, i) =>
                                    i === slot ? e.target.value : id,
                                  ),
                                })
                              }
                            >
                              {TRACK_CATALOG.map((track) => (
                                <option key={track.id} value={track.id}>
                                  {track.name} · {SURFACE_LABELS_SK[track.surface]}
                                </option>
                              ))}
                            </select>
                            <select
                              aria-label={`Súper ${index + 1}-${slot + 1}`}
                              className={field}
                              value={race.aiCarIds[slot]}
                              onChange={(e) =>
                                patchRace(index, {
                                  aiCarIds: race.aiCarIds.map((id, i) =>
                                    i === slot ? e.target.value : id,
                                  ),
                                })
                              }
                            >
                              {slotOptions.map((car) => (
                                <option key={car.id} value={car.id}>
                                  {carOptionLabel(car)}
                                </option>
                              ))}
                            </select>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </article>
            );
          })}

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => {
                const newRace: ThematicRace = {
                  id: crypto.randomUUID(),
                  title: `Nový závod ${draft.races.length + 1}`,
                  rqLimit: 250,
                  aiBudget: 250,
                  cashReward: 5000,
                  trackIds: randomizeTracksForRequirements(
                    TRACK_CATALOG,
                    seriesConditions,
                    Math.random,
                    genKeyword.trim() || draft.title,
                  ).trackIds,
                  aiCarIds: randomizeAiTeam(
                    hasRaceRequirements(seriesConditions)
                      ? CAR_CATALOG.filter((c) => matchesRaceRequirements(c, seriesConditions))
                      : CAR_CATALOG,
                    250,
                  ),
                  requirements: seriesConditions ? structuredClone(seriesConditions) : undefined,
                };
                setDraft({ ...draft, races: [...draft.races, newRace] });
                setExpandedRaceIds((prev) => ({ ...prev, [newRace.id]: true }));
              }}
            >
              <Plus />
              Pridať závod
            </Button>
            <Button disabled={busy} onClick={() => void persist()}>
              <Save />
              {busy ? "Ukladám…" : "Uložiť sériu"}
            </Button>
            {series.some((item) => item.id === draft.id) && (
              <Button variant="destructive" disabled={busy} onClick={() => void persist(true)}>
                <Trash2 />
                Odstrániť sériu
              </Button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
