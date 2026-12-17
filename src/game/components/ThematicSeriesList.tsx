import { useState } from "react";
import { ChevronDown, ChevronUp, PackageOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { RaceSeries, ThematicRace } from "../data/raceSeries";
import { ThematicRaceCard } from "./ThematicRaceCard";
import { PackOpeningModal } from "./PackOpeningModal";
import { useGame } from "../state/gameContext";
import { summarizeRaceRequirements } from "../engine/raceRequirements";
import { resolveRecommendedPackForSeries } from "../engine/recommendedPack";
import type { CarSpec, PlayerSettings } from "../types/game";

const INITIAL_VISIBLE_RACES = 2;

const DEFAULT_MODAL_SETTINGS: PlayerSettings = {
  speedUnit: "kmh",
  weightUnit: "kg",
  animSpeed: 1,
  fps: 60,
  soundEnabled: false,
};

export function ThematicSeriesList({
  series,
  onStart,
  expandedSeries: controlledExpanded,
  onToggleSeries,
  highlightedRaceId,
  highlightedRaceLabel,
}: {
  series: RaceSeries[];
  onStart: (race: ThematicRace, title: string) => void;
  expandedSeries?: Record<string, boolean>;
  onToggleSeries?: (seriesId: string) => void;
  highlightedRaceId?: string | null;
  highlightedRaceLabel?: string;
}) {
  const game = useGame();
  const { profile } = game;
  const [internalExpanded, setInternalExpanded] = useState<Record<string, boolean>>({});
  const [openedPack, setOpenedPack] = useState<{
    name: string;
    cards: CarSpec[];
    accentColor?: string;
  } | null>(null);
  const [packError, setPackError] = useState<string | null>(null);
  const expandedMap = controlledExpanded ?? internalExpanded;

  const toggleSeries = (seriesId: string) => {
    if (onToggleSeries) {
      onToggleSeries(seriesId);
      return;
    }
    setInternalExpanded((prev) => ({ ...prev, [seriesId]: !prev[seriesId] }));
  };

  const handleQuickBuyPack = (packId: string, packName: string, accentColor?: string) => {
    if (!game.buyPack) return;
    setPackError(null);
    const res = game.buyPack(packId);
    if (!res.ok) {
      setPackError(res.error ?? "Nedostatok financií na nákup balíčka.");
      return;
    }
    setOpenedPack({ name: packName, cards: res.cars, accentColor });
  };

  const playerCash = profile.cash ?? 0;

  return (
    <div className="col-span-full space-y-6 text-foreground">
      {packError && (
        <div
          role="alert"
          className="rounded-md border border-rose-500/40 bg-rose-950/40 px-4 py-2.5 text-xs text-rose-200"
        >
          {packError}
        </div>
      )}

      {series
        .filter((section) => section.races.length > 0)
        .map((section) => {
          const focusIndex = highlightedRaceId
            ? section.races.findIndex((race) => race.id === highlightedRaceId)
            : -1;
          const isExpanded =
            Boolean(expandedMap[section.id]) || focusIndex >= INITIAL_VISIBLE_RACES;
          const hasHidden = section.races.length > INITIAL_VISIBLE_RACES;
          const visibleRaces = isExpanded
            ? section.races
            : section.races.slice(0, INITIAL_VISIBLE_RACES);
          const hiddenCount = Math.max(0, section.races.length - INITIAL_VISIBLE_RACES);
          const completedCount = section.races.filter((race) =>
            profile.completedChallengeIds.includes(race.id),
          ).length;
          const recommended = resolveRecommendedPackForSeries(section);
          const canAffordPack = recommended ? playerCash >= recommended.pack.price : false;

          return (
            <section
              key={section.id}
              data-series-id={section.id}
              className="space-y-3 rounded-lg border border-border/70 bg-card/30 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-2xl">{section.title}</h2>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs font-mono text-muted-foreground">
                    {completedCount} / {section.races.length} splnených
                  </span>
                  {hasHidden && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => toggleSeries(section.id)}
                    >
                      {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      {isExpanded ? "Zbaliť na prvé 2" : `Rozbaliť ďalšie (+${hiddenCount})`}
                    </Button>
                  )}
                </div>
              </div>

              {recommended && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-white/10 bg-[#0B1018]/80 px-3.5 py-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-1.5 h-7 rounded-full shrink-0"
                      style={{ backgroundColor: recommended.pack.accentColor }}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-white">
                        <span>{recommended.pack.name}</span>
                        {recommended.pack.filterLabel && (
                          <span className="font-mono text-[10px] text-amber-300">
                            · {recommended.pack.filterLabel}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 truncate">{recommended.reason}</p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant={canAffordPack ? "default" : "outline"}
                    disabled={!canAffordPack || !game.buyPack}
                    onClick={() =>
                      handleQuickBuyPack(
                        recommended.pack.id,
                        recommended.pack.name,
                        recommended.pack.accentColor,
                      )
                    }
                    className="shrink-0 text-xs font-mono"
                  >
                    <PackageOpen size={14} />
                    {canAffordPack
                      ? `Kúpiť ($${recommended.pack.price.toLocaleString("sk-SK")})`
                      : `Potrebuješ $${recommended.pack.price.toLocaleString("sk-SK")}`}
                  </Button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {visibleRaces.map((race, idx) => {
                  const prevRace = idx > 0 ? section.races[idx - 1] : undefined;
                  const unlocked =
                    idx === 0 ||
                    (prevRace ? profile.completedChallengeIds.includes(prevRace.id) : true);
                  const cleared = profile.completedChallengeIds.includes(race.id);
                  const isHighlighted = highlightedRaceId === race.id;

                  return (
                    <ThematicRaceCard
                      key={race.id}
                      raceId={race.id}
                      title={race.title}
                      subtitle={section.title}
                      limit={Math.min(profile.rqLevel, race.rqLimit)}
                      ruleSummary={summarizeRaceRequirements(race.requirements)}
                      cashReward={race.cashReward}
                      bonusPackId={race.bonusPackId}
                      trackIds={race.trackIds}
                      cleared={cleared}
                      locked={!unlocked}
                      highlighted={isHighlighted}
                      focusLabel={isHighlighted ? highlightedRaceLabel : undefined}
                      stepLabel={`Závod ${idx + 1}/${section.races.length}`}
                      unlockHint={
                        !unlocked && prevRace ? `Najprv dokonči: ${prevRace.title}` : undefined
                      }
                      onStart={() => {
                        if (unlocked) onStart(race, section.title);
                      }}
                    />
                  );
                })}
              </div>

              {hasHidden && !isExpanded && (
                <div className="pt-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="w-full border border-dashed border-border text-xs text-muted-foreground hover:text-foreground"
                    onClick={() => toggleSeries(section.id)}
                  >
                    <ChevronDown size={14} />
                    Zobraziť ďalšie závody v sérii (+{hiddenCount} zbalených)
                  </Button>
                </div>
              )}
            </section>
          );
        })}

      {openedPack && (
        <PackOpeningModal
          packName={openedPack.name}
          cards={openedPack.cards}
          packAccentColor={openedPack.accentColor}
          settings={profile.settings ?? DEFAULT_MODAL_SETTINGS}
          onClose={() => setOpenedPack(null)}
        />
      )}
    </div>
  );
}
