import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { RaceSeries, ThematicRace } from "../data/raceSeries";
import { ThematicRaceCard } from "./ThematicRaceCard";
import { useGame } from "../state/gameContext";
import { summarizeRaceRequirements } from "../engine/raceRequirements";

const INITIAL_VISIBLE_RACES = 2;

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
  const { profile } = useGame();
  const [internalExpanded, setInternalExpanded] = useState<Record<string, boolean>>({});
  const expandedMap = controlledExpanded ?? internalExpanded;

  const toggleSeries = (seriesId: string) => {
    if (onToggleSeries) {
      onToggleSeries(seriesId);
      return;
    }
    setInternalExpanded((prev) => ({ ...prev, [seriesId]: !prev[seriesId] }));
  };

  return (
    <div className="col-span-full space-y-6 text-foreground">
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
    </div>
  );
}
