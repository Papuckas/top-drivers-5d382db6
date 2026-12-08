import { CheckCircle2, Play, Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PACK_BY_ID } from '../data/campaign';
import { SURFACE_LABELS_SK, TRACK_BY_ID } from '../data/tracks';
import { rqPerCar } from '../engine/raceBudget';

interface Props {
  title: string;
  subtitle: string;
  ruleSummary?: string;
  limit: number;
  cashReward: number;
  bonusPackId?: string;
  trackIds: string[];
  cleared: boolean;
  onStart: () => void;
}

export function ThematicRaceCard({ title, subtitle, ruleSummary, limit, cashReward, bonusPackId, trackIds, cleared, onStart }: Props) {
  const bonusPack = bonusPackId ? PACK_BY_ID[bonusPackId] : undefined;
  return <article className="rounded-lg border border-border bg-card p-6 flex flex-col justify-between gap-5 text-card-foreground">
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
        <span className="inline-flex items-center gap-1.5 text-primary"><Trophy size={14} />Špeciálna výzva</span>
        {cleared && <span className="inline-flex items-center gap-1 text-primary"><CheckCircle2 size={14} />Splnené</span>}
      </div>
      <h2 className="font-display text-2xl font-extrabold uppercase break-words">{title}</h2>
      <p className="text-sm text-muted-foreground">{subtitle}</p>
      {ruleSummary && <p className="text-xs font-mono text-primary">{ruleSummary}</p>}
      <p className="text-xs font-mono text-muted-foreground">Limit {limit} RQ · {rqPerCar(limit)} RQ / auto</p>
      <div className="space-y-1 text-xs text-muted-foreground">{trackIds.map((id, index) => {
        const track = TRACK_BY_ID[id];
        return track ? <p key={`${id}-${index}`}>{index + 1}. {track.name} ({SURFACE_LABELS_SK[track.surface]})</p> : null;
      })}</div>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border">
      <p className="text-xs font-mono text-primary">+${cashReward.toLocaleString('sk-SK')}{bonusPack && !cleared && <> · +{bonusPack.name}</>}</p>
      <Button onClick={onStart}><Play size={14} />Vstúpiť do výzvy</Button>
    </div>
  </article>;
}