import React, { useEffect, useState } from "react";
import { CheckCircle2, Play } from "lucide-react";
import { RaceMatchFlow } from "../components/RaceMatchFlow";
import { ThematicRaceCard } from "../components/ThematicRaceCard";
import { useRaceSeries } from "../data/raceSeries";
import { countRaceContent } from "../engine/raceCounts";
import { ThematicSeriesList } from "../components/ThematicSeriesList";
import { rqPerCar } from "../engine/raceBudget";
import { matchesRaceRequirements, summarizeRaceRequirements } from "../engine/raceRequirements";
import type { ThematicRace } from "../data/raceSeries";
import { getCampaignStages, PACK_BY_ID, THEMATIC_CHALLENGES } from "../data/campaign";
import { getCampaignAiTuning } from "../data/campaignExpansion";
import { CAR_BY_ID, CAR_CATALOG } from "../data/cars";
import { SURFACE_LABELS_SK, TRACK_BY_ID } from "../data/tracks";
import { useGame } from "../state/gameStore";
import { CampaignRegion, CampaignStage, CarSpec, ChallengeSpec, RaceScenario } from "../types/game";

interface CampaignPageProps {
  initialTab?: "campaign" | "challenges";
}

export const CampaignPage: React.FC<CampaignPageProps> = ({ initialTab = "campaign" }) => {
  const { profile } = useGame();
  const CAMPAIGN_STAGES = getCampaignStages();
  const { data: series = [], isPending: seriesPending, error: seriesError } = useRaceSeries();
  const counts = countRaceContent(
    CAMPAIGN_STAGES,
    THEMATIC_CHALLENGES,
    series,
    profile.completedCampaignIds,
    profile.completedChallengeIds,
  );
  const [tab, setTab] = useState<"campaign" | "challenges">(initialTab);
  const [region, setRegion] = useState<CampaignRegion>("USA");
  const [expandedSeries, setExpandedSeries] = useState<Record<string, boolean>>({});
  const [focusedRaceId, setFocusedRaceId] = useState<string | null>(null);
  const [focusedRaceLabel, setFocusedRaceLabel] = useState<string>("");
  const [activeScenario, setActiveScenario] = useState<{
    scenario: RaceScenario;
    filterCheck?: (car: CarSpec) => boolean;
    filterLabel?: string;
    sourceKind: "campaign" | "challenge" | "series";
    seriesId?: string;
  } | null>(null);
  const [bannerImgFailed, setBannerImgFailed] = useState(false);

  const toggleSeries = (seriesId: string) =>
    setExpandedSeries((prev) => ({ ...prev, [seriesId]: !prev[seriesId] }));

  useEffect(() => {
    if (activeScenario || !focusedRaceId) return;
    const rafId = window.requestAnimationFrame(() => {
      const target = Array.from(document.querySelectorAll<HTMLElement>("[data-race-id]")).find(
        (el) => el.dataset.raceId === focusedRaceId,
      );
      target?.scrollIntoView?.({ behavior: "smooth", block: "center" });
    });
    const timerId = window.setTimeout(() => {
      setFocusedRaceId((cur) => (cur === focusedRaceId ? null : cur));
    }, 5000);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
    };
  }, [activeScenario, focusedRaceId]);

  const regions: CampaignRegion[] = ["USA", "Európa", "Ázia"];

  const startStage = (stage: CampaignStage) => {
    const alreadyCleared = profile.completedCampaignIds.includes(stage.id);
    const scenario: RaceScenario = {
      id: `camp_${stage.id}_${Date.now()}`,
      mode: "campaign",
      title: `${stage.region} · Etapa ${stage.stageNumber}: ${stage.title}`,
      subtitle: `Limit ${stage.rqLimit} RQ · ${stage.subtitle}`,
      sourceId: stage.id,
      rqLimit: stage.rqLimit,
      cashRewardBase: stage.cashReward,
      bonusPackId: !alreadyCleared ? stage.firstClearPackId : undefined,
      rounds: stage.trackIds.map((trackId, idx) => ({
        roundNumber: idx + 1,
        trackId,
        aiCarId: stage.aiCarIds[idx],
        aiTuning: getCampaignAiTuning(stage.stageNumber, trackId, stage.aiCarIds[idx]),
      })),
    };
    setActiveScenario({ scenario, sourceKind: "campaign" });
  };

  const startChallenge = (chal: ChallengeSpec) => {
    const alreadyCleared = profile.completedChallengeIds.includes(chal.id);
    const scenario: RaceScenario = {
      id: `chal_${chal.id}_${Date.now()}`,
      mode: "challenge",
      title: `Výzva: ${chal.title}`,
      subtitle: chal.ruleSummary,
      sourceId: chal.id,
      rqLimit: chal.rqLimit,
      cashRewardBase: chal.cashReward,
      bonusPackId: !alreadyCleared ? chal.bonusPackId : undefined,
      rounds: chal.trackIds.map((trackId, idx) => ({
        roundNumber: idx + 1,
        trackId,
        aiCarId:
          CAR_BY_ID[chal.aiCarIds[idx]]?.id ??
          CAR_CATALOG.find(chal.filterCheck)?.id ??
          CAR_CATALOG[0]?.id ??
          "",
        aiTuning: { engineLvl: 3, weightLvl: 3, chassisLvl: 3 },
      })),
    };
    setActiveScenario({
      scenario,
      filterCheck: chal.filterCheck,
      filterLabel: chal.ruleSummary,
      sourceKind: "challenge",
    });
  };

  const startThematicRace = (race: ThematicRace, title: string, bypassLockCheck = false) => {
    const ownerSeries = series.find((s) => s.races.some((r) => r.id === race.id));
    if (ownerSeries && !bypassLockCheck) {
      const idx = ownerSeries.races.findIndex((r) => r.id === race.id);
      if (idx > 0 && !profile.completedChallengeIds.includes(ownerSeries.races[idx - 1]!.id)) {
        return;
      }
    }
    if (ownerSeries) {
      const idx = ownerSeries.races.findIndex((r) => r.id === race.id);
      if (idx >= 2) {
        setExpandedSeries((prev) => ({ ...prev, [ownerSeries.id]: true }));
      }
    }
    const ruleSummary = summarizeRaceRequirements(race.requirements);
    setActiveScenario({
      scenario: {
        id: `series_${race.id}_${Date.now()}`,
        mode: "challenge",
        title: `${title} · ${race.title}`,
        subtitle: "Tematická séria",
        sourceId: race.id,
        rqLimit: race.rqLimit,
        cashRewardBase: race.cashReward,
        bonusPackId: profile.completedChallengeIds.includes(race.id) ? undefined : race.bonusPackId,
        rounds: race.trackIds.map((trackId, index) => ({
          roundNumber: index + 1,
          trackId,
          aiCarId: race.aiCarIds[index],
          aiTuning: { engineLvl: 0, weightLvl: 0, chassisLvl: 0 },
        })),
      },
      filterCheck: race.requirements
        ? (car: CarSpec) => matchesRaceRequirements(car, race.requirements)
        : undefined,
      filterLabel: ruleSummary || undefined,
      sourceKind: "series",
      seriesId: ownerSeries?.id,
    });
  };

  if (activeScenario) {
    const sourceId = activeScenario.scenario.sourceId;
    let nextRaceLabel: string | undefined;
    let onNextRace: (() => void) | undefined;

    if (activeScenario.sourceKind === "series" && sourceId) {
      const ownerSeries =
        (activeScenario.seriesId
          ? series.find((s) => s.id === activeScenario.seriesId)
          : undefined) ?? series.find((s) => s.races.some((r) => r.id === sourceId));
      if (ownerSeries) {
        const idx = ownerSeries.races.findIndex((r) => r.id === sourceId);
        const nextRace =
          idx >= 0 && idx + 1 < ownerSeries.races.length ? ownerSeries.races[idx + 1] : null;
        if (nextRace) {
          nextRaceLabel = nextRace.title;
          onNextRace = () => startThematicRace(nextRace, ownerSeries.title, true);
        }
      }
    } else if (activeScenario.sourceKind === "campaign" && sourceId) {
      const regionStages = CAMPAIGN_STAGES.filter((s) => s.region === region);
      const idx = regionStages.findIndex((s) => s.id === sourceId);
      const nextStage = idx >= 0 && idx + 1 < regionStages.length ? regionStages[idx + 1] : null;
      if (nextStage) {
        nextRaceLabel = `Etapa ${nextStage.stageNumber}: ${nextStage.title}`;
        onNextRace = () => startStage(nextStage);
      }
    }

    const handleExitScenario = () => {
      if (activeScenario.sourceKind === "series" && sourceId) {
        const ownerSeries =
          (activeScenario.seriesId
            ? series.find((s) => s.id === activeScenario.seriesId)
            : undefined) ?? series.find((s) => s.races.some((r) => r.id === sourceId));
        if (ownerSeries) {
          const idx = ownerSeries.races.findIndex((r) => r.id === sourceId);
          const clearedCurrent = profile.completedChallengeIds.includes(sourceId);
          const nextRace =
            clearedCurrent && idx >= 0 && idx + 1 < ownerSeries.races.length
              ? ownerSeries.races[idx + 1]
              : null;
          const targetIdx = nextRace ? idx + 1 : Math.max(0, idx);
          const targetRaceId = nextRace ? nextRace.id : sourceId;
          if (targetIdx >= 2) {
            setExpandedSeries((prev) => ({ ...prev, [ownerSeries.id]: true }));
          }
          setFocusedRaceId(targetRaceId);
          setFocusedRaceLabel(
            nextRace ? "Ďalší na rade" : clearedCurrent ? "Séria dokončená" : "Posledný hraný",
          );
        } else {
          setFocusedRaceId(sourceId);
          setFocusedRaceLabel("Posledný hraný");
        }
      } else if (activeScenario.sourceKind === "challenge" && sourceId) {
        setFocusedRaceId(sourceId);
        setFocusedRaceLabel(
          profile.completedChallengeIds.includes(sourceId) ? "Splnená výzva" : "Posledný hraný",
        );
      } else if (activeScenario.sourceKind === "campaign" && sourceId) {
        const regionStages = CAMPAIGN_STAGES.filter((s) => s.region === region);
        const idx = regionStages.findIndex((s) => s.id === sourceId);
        const clearedCurrent = profile.completedCampaignIds.includes(sourceId);
        const nextStage =
          clearedCurrent && idx >= 0 && idx + 1 < regionStages.length
            ? regionStages[idx + 1]
            : null;
        setFocusedRaceId(nextStage ? nextStage.id : sourceId);
        setFocusedRaceLabel(nextStage ? "Ďalšia etapa" : "Posledná etapa");
      }
      setActiveScenario(null);
    };

    return (
      <RaceMatchFlow
        key={activeScenario.scenario.id}
        scenario={activeScenario.scenario}
        filterCheck={activeScenario.filterCheck}
        filterLabel={activeScenario.filterLabel}
        nextRaceLabel={nextRaceLabel}
        onNextRace={onNextRace}
        onExit={handleExitScenario}
      />
    );
  }

  const stagesInRegion = CAMPAIGN_STAGES.filter((s) => s.region === region);

  return (
    <div className="space-y-6">
      {/* Full-Bleed Alpine Circuit Championship Banner */}
      <div className="relative rounded-lg border border-white/10 bg-[#0D1119] overflow-hidden min-h-[210px] flex flex-col justify-between">
        {!bannerImgFailed && (
          <img
            src="/images/track_aerial_circuit_1795615865105.jpg"
            alt="Letecký pohľad na alpský okruh"
            referrerPolicy="no-referrer"
            onError={() => setBannerImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-45"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#080A0F] via-[#080A0F]/85 to-[#080A0F]/35" />

        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-400 font-semibold">
              Singleplayer progresia · Odohratých zápasov: {profile.matchesPlayed}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-white">
              {tab === "campaign" ? "Svetová kampaň" : "Tematické výzvy"}
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              {tab === "campaign"
                ? "Porážaj tímy súperov v USA, Európe a Ázii. Prvé víťazstvo v každej etape ti odomkne bonusový balíček kariet a každá jazda sa počíta do odomknutia Random Race."
                : "Špecializované série s pevnými obmedzeniami na pôvod, dekádu, pohon alebo hmotnosť vozidla."}
            </p>
          </div>

          <div className="inline-flex items-center p-1 rounded-sm bg-[#080A0F]/90 border border-white/15 w-fit shrink-0">
            <button
              type="button"
              onClick={() => setTab("campaign")}
              className={`px-4 py-1.5 rounded-sm text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                tab === "campaign"
                  ? "bg-amber-500 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Kampaň ({counts.campaignTotal} závodov)
            </button>
            <button
              type="button"
              onClick={() => setTab("challenges")}
              className={`px-4 py-1.5 rounded-sm text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                tab === "challenges"
                  ? "bg-amber-500 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Tematické výzvy ({counts.thematicTotal})
            </button>
          </div>
        </div>
      </div>

      {tab === "campaign" ? (
        <div className="space-y-4">
          {/* Region Selector Strip */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {regions.map((r) => {
              const cleared = CAMPAIGN_STAGES.filter(
                (s) => s.region === r && profile.completedCampaignIds.includes(s.id),
              ).length;
              const total = CAMPAIGN_STAGES.filter((s) => s.region === r).length;
              const active = region === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRegion(r)}
                  className={`rounded-md border p-3 sm:px-4 sm:py-3 text-left transition-colors cursor-pointer ${
                    active
                      ? "border-amber-400 bg-[#141A26]"
                      : "border-white/10 bg-[#0E131B] hover:border-white/25"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-display text-lg sm:text-xl font-bold uppercase ${
                        active ? "text-amber-400" : "text-white"
                      }`}
                    >
                      {r}
                    </span>
                    <span className="font-mono text-xs text-slate-300 tabular-nums">
                      {cleared}/{total}
                    </span>
                  </div>
                  <div className="h-1 w-full bg-white/10 mt-2 overflow-hidden">
                    <div
                      className={`h-full ${active ? "bg-amber-400" : "bg-slate-500"}`}
                      style={{ width: `${(cleared / Math.max(1, total)) * 100}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Stages Schedule */}
          <div className="rounded-lg border border-white/10 bg-[#0E131B] divide-y divide-white/10">
            {stagesInRegion.map((stage) => {
              const cleared = profile.completedCampaignIds.includes(stage.id);
              const firstPack = stage.firstClearPackId ? PACK_BY_ID[stage.firstClearPackId] : null;
              const isStageFocused = focusedRaceId === stage.id;
              return (
                <div
                  key={stage.id}
                  data-race-id={stage.id}
                  className={`p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors ${
                    isStageFocused
                      ? "bg-amber-500/10 ring-1 ring-inset ring-amber-400/70"
                      : "hover:bg-white/[0.02]"
                  }`}
                >
                  <div className="flex items-start gap-4 flex-1 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-sm border flex flex-col items-center justify-center shrink-0 font-mono tabular-nums ${
                        cleared
                          ? "border-emerald-500/40 bg-emerald-950/30 text-emerald-400"
                          : "border-white/15 bg-[#080A0F] text-amber-400"
                      }`}
                    >
                      <span className="text-[9px] uppercase text-slate-400 leading-none">
                        ETAPA
                      </span>
                      <span className="text-base font-bold leading-tight">
                        {String(stage.stageNumber).padStart(2, "0")}
                      </span>
                    </div>

                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                        <span className="text-slate-200 font-semibold">
                          Limit {Math.min(profile.rqLevel, stage.rqLimit)} RQ
                          {" · "}
                          {rqPerCar(Math.min(profile.rqLevel, stage.rqLimit))} RQ / auto
                        </span>
                        {profile.rqLevel < stage.rqLimit && (
                          <span className="text-[11px] text-amber-400">
                            (etapa max {stage.rqLimit}, tvoj strop {profile.rqLevel})
                          </span>
                        )}
                        {cleared && (
                          <>
                            <span className="text-slate-600">·</span>
                            <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Dokončené
                            </span>
                          </>
                        )}
                      </div>

                      <h2 className="font-display text-xl sm:text-2xl font-bold uppercase text-white leading-none">
                        {stage.title}
                      </h2>
                      <p className="text-xs text-slate-400">{stage.subtitle}</p>

                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-mono text-slate-400 pt-1">
                        {stage.trackIds.map((tid, idx) => {
                          const tr = TRACK_BY_ID[tid];
                          if (!tr) return null;
                          return (
                            <span key={`${tid}-${idx}`}>
                              {idx + 1}. {tr.name} ({SURFACE_LABELS_SK[tr.surface]})
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-4 shrink-0 pl-15 lg:pl-0">
                    <div className="text-left lg:text-right tabular-nums">
                      <div className="font-mono text-sm font-bold text-amber-400">
                        +${stage.cashReward.toLocaleString("sk-SK")}
                      </div>
                      {firstPack && !cleared && (
                        <div className="font-mono text-[11px] text-emerald-400">
                          1. výhra: +{firstPack.name}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => startStage(stage)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Pretekať
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="col-span-full text-xs font-mono text-muted-foreground">
            {counts.themeTotal} tém · {counts.thematicCompleted} / {counts.thematicTotal} splnených
            závodov
          </div>
          {seriesPending && <p className="col-span-full">Načítavam tematické série…</p>}
          {seriesError && (
            <p className="col-span-full" role="alert">
              {seriesError.message}
            </p>
          )}
          {THEMATIC_CHALLENGES.map((chal) => (
            <ThematicRaceCard
              key={chal.id}
              raceId={chal.id}
              title={chal.title}
              subtitle={chal.subtitle}
              ruleSummary={chal.ruleSummary}
              limit={Math.min(profile.rqLevel, chal.rqLimit)}
              cashReward={chal.cashReward}
              bonusPackId={chal.bonusPackId}
              trackIds={chal.trackIds}
              cleared={profile.completedChallengeIds.includes(chal.id)}
              highlighted={focusedRaceId === chal.id}
              focusLabel={focusedRaceId === chal.id ? focusedRaceLabel : undefined}
              onStart={() => startChallenge(chal)}
            />
          ))}
          <ThematicSeriesList
            series={series}
            onStart={startThematicRace}
            expandedSeries={expandedSeries}
            onToggleSeries={toggleSeries}
            highlightedRaceId={focusedRaceId}
            highlightedRaceLabel={focusedRaceLabel}
          />
        </div>
      )}
    </div>
  );
};
