import { Play, Lock, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRaceSeries } from '../data/raceSeries';
import type { ThematicRace } from '../data/raceSeries';
import { rqPerCar } from '../engine/raceBudget';
import { useGame } from '../state/gameContext';

export function ThematicSeriesList({ onStart }: { onStart: (race: ThematicRace, title: string) => void }) {
  const { profile } = useGame();
  const { data = [], isPending, error } = useRaceSeries();
  return <div className="col-span-full space-y-6 text-foreground">
    {isPending && <p>Načítavam tematické série…</p>}
    {error && <p role="alert">{error.message}</p>}
    {data.map(series => <section key={series.id} className="space-y-3">
      <h2 className="font-display text-2xl">{series.title}</h2>
      <div className="divide-y divide-border">{series.races.map((race, index) => {
        const cleared = profile.completedChallengeIds.includes(race.id);
        const previous = series.races[index - 1];
        const locked = Boolean(previous && !profile.completedChallengeIds.includes(previous.id));
        const limit = Math.min(profile.rqLevel, race.rqLimit);
        return <div key={race.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
          <div className="space-y-1 min-w-0">
            <h3 className="font-display text-xl">{index + 1}. {race.title}</h3>
            <p className="font-mono text-xs text-muted-foreground">Limit {limit} RQ · {rqPerCar(limit)} RQ / auto · +${race.cashReward.toLocaleString('sk-SK')}</p>
            {cleared && <span className="inline-flex items-center gap-1 text-primary text-xs"><CheckCircle2 size={14} />Dokončené</span>}
          </div>
          <Button disabled={locked} onClick={() => onStart(race, series.title)}>{locked ? <Lock /> : <Play />}{locked ? 'Dokonči predchádzajúci závod' : 'Pretekať'}</Button>
        </div>;
      })}</div>
    </section>)}
  </div>;
}