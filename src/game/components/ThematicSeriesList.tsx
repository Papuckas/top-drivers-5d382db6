import type { RaceSeries, ThematicRace } from '../data/raceSeries';
import { ThematicRaceCard } from './ThematicRaceCard';
import { useGame } from '../state/gameContext';
import { summarizeRaceRequirements } from '../engine/raceRequirements';

export function ThematicSeriesList({ series, onStart }: { series: RaceSeries[]; onStart: (race: ThematicRace, title: string) => void }) {
  const { profile } = useGame();
  return <div className="col-span-full space-y-6 text-foreground">
    {series.filter(section => section.races.length > 0).map(section => <section key={section.id} className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-2xl">{section.title}</h2>
        <span className="text-xs font-mono text-muted-foreground">{section.races.filter(race => profile.completedChallengeIds.includes(race.id)).length} / {section.races.length} splnených</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{section.races.map(race => <ThematicRaceCard key={race.id}
        title={race.title} subtitle={section.title} limit={Math.min(profile.rqLevel, race.rqLimit)}
        ruleSummary={summarizeRaceRequirements(race.requirements)}
        cashReward={race.cashReward} bonusPackId={race.bonusPackId} trackIds={race.trackIds}
        cleared={profile.completedChallengeIds.includes(race.id)} onStart={() => onStart(race, section.title)} />)}</div>
    </section>)}
  </div>;
}