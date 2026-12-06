import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Plus, Save, Shuffle, Trash2, ArrowUp, ArrowDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CAR_BY_ID, CAR_CATALOG } from '../data/cars';
import { PACK_BY_ID } from '../data/campaign';
import { TRACK_CATALOG, SURFACE_LABELS_SK } from '../data/tracks';
import { deleteRaceSeries, raceSeriesKey, saveRaceSeries, useRaceSeries } from '../data/raceSeries';
import type { RaceSeries, ThematicRace } from '../data/raceSeries';
import { randomizeAiTeam, rqPerCar } from '../engine/raceBudget';
import { useGame } from '../state/gameContext';

const field = 'w-full rounded-sm border border-input bg-background text-foreground px-2 py-1.5 text-sm';
export function RaceSeriesAdminEditor() {
  const { authUser } = useGame();
  const queryClient = useQueryClient();
  const { data: series = [], isPending, error } = useRaceSeries();
  const [draft, setDraft] = useState<RaceSeries | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const patchRace = (index: number, patch: Partial<ThematicRace>) => setDraft(current => current ? {
    ...current, races: current.races.map((race, i) => i === index ? { ...race, ...patch } : race),
  } : null);
  const persist = async (remove = false) => {
    if (!draft || !authUser?.isAdmin) return;
    if (remove && !window.confirm(`Odstrániť celú sériu „${draft.title}“?`)) return;
    setBusy(true); setMessage('');
    try {
      if (remove) await deleteRaceSeries(draft.id); else await saveRaceSeries(draft);
      await queryClient.invalidateQueries({ queryKey: raceSeriesKey });
      setMessage(remove ? 'Séria odstránená.' : 'Séria uložená pre všetkých hráčov.');
      if (remove) setDraft(null);
    } catch (err) { setMessage(err instanceof Error ? err.message : 'Uloženie zlyhalo.'); }
    finally { setBusy(false); }
  };
  if (!authUser?.isAdmin) return <p className="text-muted-foreground">Najprv odomkni režim správcu.</p>;
  return <section className="space-y-5 text-foreground">
    <h2 className="font-display text-2xl">Tematické série a závody</h2>
    {isPending && <p>Načítavam série…</p>}
    {error && <p role="alert">{error.message}</p>}
    <div className="flex flex-wrap gap-2">
      {series.map(item => <Button key={item.id} variant={draft?.id === item.id ? 'default' : 'outline'} onClick={() => { setDraft(structuredClone(item)); setMessage(''); }}>{item.title}</Button>)}
      <Button variant="outline" onClick={() => { setDraft({ id: crypto.randomUUID(), title: 'Nová tematická séria', races: [] }); setMessage(''); }}><Plus />Nová séria</Button>
    </div>
    {message && <p role="status" className="text-primary">{message}</p>}
    {draft && <div className="space-y-5">
      <label className="block max-w-lg">Názov série<input aria-label="Názov série" className={field} value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} /></label>
      {draft.races.map((race, index) => <article key={race.id} className="border border-border rounded-md p-4 space-y-4 bg-card">
        <div className="flex items-center gap-2">
          <span className="font-mono">{index + 1}.</span>
          <input aria-label={`Názov závodu ${index + 1}`} className={field} value={race.title} onChange={e => patchRace(index, { title: e.target.value })} />
          <Button variant="ghost" size="icon" title="Posunúť nahor" aria-label="Posunúť nahor" disabled={index === 0} onClick={() => { const races = [...draft.races]; [races[index - 1], races[index]] = [races[index], races[index - 1]]; setDraft({ ...draft, races }); }}><ArrowUp /></Button>
          <Button variant="ghost" size="icon" title="Posunúť nadol" aria-label="Posunúť nadol" disabled={index === draft.races.length - 1} onClick={() => { const races = [...draft.races]; [races[index + 1], races[index]] = [races[index], races[index + 1]]; setDraft({ ...draft, races }); }}><ArrowDown /></Button>
          <Button variant="destructive" size="icon" title="Odstrániť závod" aria-label="Odstrániť závod" onClick={() => { if (window.confirm(`Odstrániť závod „${race.title}“?`)) setDraft({ ...draft, races: draft.races.filter((_, i) => i !== index) }); }}><Trash2 /></Button>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
          <label>Limit hráča RQ<input type="number" min={50} step={1} className={field} value={race.rqLimit} onChange={e => patchRace(index, { rqLimit: Number(e.target.value) })} /><span className="text-muted-foreground">{rqPerCar(race.rqLimit)} RQ / auto</span></label>
          <label>Celkový rozpočet AI RQ<input aria-label={`Rozpočet AI ${index + 1}`} type="number" min={50} step={1} className={field} value={race.aiBudget} onChange={e => patchRace(index, { aiBudget: Number(e.target.value) })} /></label>
          <label>Odmena $<input type="number" min={0} step={1} className={field} value={race.cashReward} onChange={e => patchRace(index, { cashReward: Number(e.target.value) })} /></label>
          <label>Balíček za prvú výhru<select className={field} value={race.bonusPackId ?? ''} onChange={e => patchRace(index, { bonusPackId: e.target.value || undefined })}><option value="">Žiadny</option>{Object.values(PACK_BY_ID).map(pack => <option key={pack.id} value={pack.id}>{pack.name}</option>)}</select></label>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" onClick={() => { try { patchRace(index, { aiCarIds: randomizeAiTeam(CAR_CATALOG, race.aiBudget) }); setMessage(''); } catch (err) { setMessage(err instanceof Error ? err.message : 'Výber zlyhal.'); } }}><Shuffle />Randomizovať AI</Button>
          <span className="font-mono text-sm">AI: {race.aiCarIds.reduce((sum, id) => sum + (CAR_BY_ID[id]?.rq ?? 0), 0)} / {race.aiBudget} RQ</span>
        </div>
        <div className="space-y-2">{race.trackIds.map((trackId, slot) => <div key={slot} className="grid grid-cols-[20px_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2">
          <span>{slot + 1}</span>
          <select aria-label={`Trať ${index + 1}-${slot + 1}`} className={field} value={trackId} onChange={e => patchRace(index, { trackIds: race.trackIds.map((id, i) => i === slot ? e.target.value : id) })}>{TRACK_CATALOG.map(track => <option key={track.id} value={track.id}>{track.name} · {SURFACE_LABELS_SK[track.surface]}</option>)}</select>
          <select aria-label={`Súper ${index + 1}-${slot + 1}`} className={field} value={race.aiCarIds[slot]} onChange={e => patchRace(index, { aiCarIds: race.aiCarIds.map((id, i) => i === slot ? e.target.value : id) })}>{CAR_CATALOG.map(car => <option key={car.id} value={car.id}>{car.rq} RQ · {car.make} {car.model} ({car.year})</option>)}</select>
        </div>)}</div>
      </article>)}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setDraft({ ...draft, races: [...draft.races, { id: crypto.randomUUID(), title: 'Nový závod', rqLimit: 250, aiBudget: 200, cashReward: 5000, trackIds: Array.from({ length: 5 }, () => TRACK_CATALOG[0]?.id ?? ''), aiCarIds: randomizeAiTeam(CAR_CATALOG, 200) }] })}><Plus />Pridať závod</Button>
        <Button disabled={busy} onClick={() => void persist()}><Save />{busy ? 'Ukladám…' : 'Uložiť sériu'}</Button>
        {series.some(item => item.id === draft.id) && <Button variant="destructive" disabled={busy} onClick={() => void persist(true)}><Trash2 />Odstrániť sériu</Button>}
      </div>
    </div>}
  </section>;
}