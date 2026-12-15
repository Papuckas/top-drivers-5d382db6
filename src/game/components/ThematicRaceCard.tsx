import { CheckCircle2, Lock, Play, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PACK_BY_ID } from "../data/campaign";
import { SURFACE_LABELS_SK, TRACK_BY_ID } from "../data/tracks";
import { rqPerCar } from "../engine/raceBudget";

interface Props {
  title: string;
  subtitle: string;
  ruleSummary?: string;
  limit: number;
  cashReward: number;
  bonusPackId?: string;
  trackIds: string[];
  cleared: boolean;
  locked?: boolean;
  unlockHint?: string;
  stepLabel?: string;
  onStart: () => void;
}

export function ThematicRaceCard({
  title,
  subtitle,
  ruleSummary,
  limit,
  cashReward,
  bonusPackId,
  trackIds,
  cleared,
  locked = false,
  unlockHint,
  stepLabel,
  onStart,
}: Props) {
  const bonusPack = bonusPackId ? PACK_BY_ID[bonusPackId] : undefined;

  return (
    <article
      className={`rounded-lg border p-6 flex flex-col justify-between gap-5 text-card-foreground transition-opacity ${
        locked ? "border-border/60 bg-card/55 opacity-75" : "border-border bg-card"
      }`}
    >
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
          <span
            className={`inline-flex items-center gap-1.5 ${
              locked ? "text-muted-foreground" : "text-primary"
            }`}
          >
            {locked ? <Lock size={14} /> : <Trophy size={14} />}
            {stepLabel ? `${stepLabel} · ` : ""}
            {locked ? "Zamknuté" : "Špeciálna výzva"}
          </span>
          {cleared && (
            <span className="inline-flex items-center gap-1 text-primary">
              <CheckCircle2 size={14} />
              Splnené
            </span>
          )}
        </div>
        <h2 className="font-display text-2xl font-extrabold uppercase break-words">{title}</h2>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
        {ruleSummary && <p className="text-xs font-mono text-primary">{ruleSummary}</p>}
        <p className="text-xs font-mono text-muted-foreground">
          Limit {limit} RQ · {rqPerCar(limit)} RQ / auto
        </p>
        <div className="space-y-1 text-xs text-muted-foreground">
          {trackIds.map((id, index) => {
            const track = TRACK_BY_ID[id];
            return track ? (
              <p key={`${id}-${index}`}>
                {index + 1}. {track.name} ({SURFACE_LABELS_SK[track.surface]})
              </p>
            ) : null;
          })}
        </div>
        {locked && unlockHint && (
          <p className="text-xs text-amber-400/90 font-medium pt-1">{unlockHint}</p>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border">
        <p className="text-xs font-mono text-primary">
          +${cashReward.toLocaleString("sk-SK")}
          {bonusPack && !cleared && <> · +{bonusPack.name}</>}
        </p>
        <Button disabled={locked} onClick={onStart}>
          {locked ? <Lock size={14} /> : <Play size={14} />}
          {locked ? "Zamknuté" : "Vstúpiť do výzvy"}
        </Button>
      </div>
    </article>
  );
}
