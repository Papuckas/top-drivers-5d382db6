import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Plus, Save, Shuffle, Trash2, ArrowUp, ArrowDown, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BODY_TYPE_LABELS_SK, CAR_BY_ID, CAR_CATALOG, RARITY_ORDER } from '../data/cars';
import { PACK_BY_ID } from '../data/campaign';
import { TRACK_CATALOG, SURFACE_LABELS_SK } from '../data/tracks';
import { deleteRaceSeries, raceSeriesKey, saveRaceSeries, useRaceSeries } from '../data/raceSeries';
import type { RaceSeries, ThematicRace } from '../data/raceSeries';
import { randomizeAiTeam, rqPerCar } from '../engine/raceBudget';
import { randomizeTracksForRequirements } from '../engine/trackRandomizer';
import { hasRaceRequirements, matchesRaceRequirements, summarizeRaceRequirements } from '../engine/raceRequirements';
import { useGame } from '../state/gameContext';
import type { BodyType, CountryCode, DriveType, GroundClearance, RaceRequirements, RarityTier, TyreType } from '../types/game';

const field = 'w-full rounded-sm border border-input bg-background text-foreground px-2 py-1.5 text-sm';
const BODY_TYPES = Object.keys(BODY_TYPE_LABELS_SK) as BodyType[];

function carOptionLabel(car: (typeof CAR_CATALOG)[number]): string {
  return `${car.rq} RQ · ${car.make} ${car.model} (${car.year}) · ${car.topSpeedMph} mph · ${car.accel0to60.toFixed(1)} s · H ${car.handling} · ${car.tyreType} · ${car.driveType === '4WD' ? '4x4' : car.driveType} · ${car.groundClearance}`;
}

export function RaceSeriesAdminEditor() {
  const { authUser } = useGame();
  const adminCars = [...CAR_CATALOG].sort((a, b) => a.rq - b.rq || a.make.localeCompare(b.make) || a.model.localeCompare(b.model));
  const countries = [...new Set(CAR_CATALOG.map(car => car.country))].sort();
  const queryClient = useQueryClient();
  const { data: series = [], isPending, error } = useRaceSeries();
  const [draft, setDraft] = useState<RaceSeries | null>(null);
  const [conditionRaceId, setConditionRaceId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const patchRace = (index: number, patch: Partial<ThematicRace>) => setDraft(current => current ? {
    ...current, races: current.races.map((race, i) => i === index ? { ...race, ...patch } : race),
  } : null);

  const patchRequirements = (index: number, patch: Partial<RaceRequirements>) => {
    const race = draft?.races[index];
    if (!race) return;
    const merged = { ...race.requirements, ...patch };
    const cleaned = Object.fromEntries(Object.entries(merged).filter(([, value]) =>
      value !== undefined && !(typeof value === 'number' && !Number.isFinite(value)),
    )) as RaceRequirements;
    patchRace(index, { requirements: Object.keys(cleaned).length > 0 ? cleaned : undefined });
  };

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
      {series.map(item => <Button key={item.id} variant={draft?.id === item.id ? 'default' : 'outline'} onClick={() => { setDraft(structuredClone(item)); setConditionRaceId(null); setMessage(''); }}>{item.title}</Button>)}
      <Button variant="outline" onClick={() => { setDraft({ id: crypto.randomUUID(), title: 'Nová tematická séria', races: [] }); setConditionRaceId(null); setMessage(''); }}><Plus />Nová séria</Button>
    </div>
    {message && <p role="status" className="text-primary">{message}</p>}
    {draft && <div className="space-y-5">
      <label className="block max-w-lg">Názov série<input aria-label="Názov série" className={field} value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} /></label>
      {draft.races.map((race, index) => {
        const requirements = race.requirements ?? {};
        const matchingCars = CAR_CATALOG.filter(car => matchesRaceRequirements(car, race.requirements)).length;
        return <article key={race.id} className="border border-border rounded-md p-4 space-y-4 bg-card">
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
          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="secondary" onClick={() => {
              try {
                const eligibleCars = hasRaceRequirements(race.requirements)
                  ? CAR_CATALOG.filter(car => matchesRaceRequirements(car, race.requirements))
                  : CAR_CATALOG;
                const pool = eligibleCars.length >= 5 ? eligibleCars : CAR_CATALOG;
                let aiCarIds: string[];
                let note = '';
                try {
                  aiCarIds = randomizeAiTeam(pool, race.aiBudget);
                  if (hasRaceRequirements(race.requirements) && eligibleCars.length >= 5) {
                    note = 'Súperi vybraní podľa stanovených podmienok.';
                  }
                } catch {
                  aiCarIds = randomizeAiTeam(CAR_CATALOG, race.aiBudget);
                  note = 'Podmienkam nevyhovuje 5 áut v rozpočte AI; doplnené z celého katalógu.';
                }
                patchRace(index, { aiCarIds });
                setMessage(note);
              } catch (err) {
                setMessage(err instanceof Error ? err.message : 'Výber zlyhal.');
              }
            }}><Shuffle />Randomizovať AI</Button>
            <Button variant="secondary" onClick={() => {
              try {
                const res = randomizeTracksForRequirements(TRACK_CATALOG, race.requirements);
                patchRace(index, { trackIds: res.trackIds });
                setMessage(res.summary);
              } catch (err) {
                setMessage(err instanceof Error ? err.message : 'Randomizácia tratí zlyhala.');
              }
            }}><Shuffle />Randomizovať trate</Button>
            <Button variant="outline" onClick={() => {
              try {
                const trackRes = randomizeTracksForRequirements(TRACK_CATALOG, race.requirements);
                const eligibleCars = hasRaceRequirements(race.requirements)
                  ? CAR_CATALOG.filter(car => matchesRaceRequirements(car, race.requirements))
                  : CAR_CATALOG;
                const pool = eligibleCars.length >= 5 ? eligibleCars : CAR_CATALOG;
                let aiCarIds: string[];
                let aiNote = '';
                try {
                  aiCarIds = randomizeAiTeam(pool, race.aiBudget);
                } catch {
                  aiCarIds = randomizeAiTeam(CAR_CATALOG, race.aiBudget);
                  aiNote = ' (AI doplnené mimo podmienok kvôli rozpočtu)';
                }
                patchRace(index, { trackIds: trackRes.trackIds, aiCarIds });
                setMessage(`${trackRes.summary}${aiNote}`);
              } catch (err) {
                setMessage(err instanceof Error ? err.message : 'Randomizácia závodu zlyhala.');
              }
            }}><Shuffle />Randomizovať celý závod</Button>
            <Button variant={conditionRaceId === race.id ? 'default' : 'outline'} onClick={() => setConditionRaceId(current => current === race.id ? null : race.id)}><SlidersHorizontal />Podmienky{hasRaceRequirements(race.requirements) ? ' •' : ''}</Button>
            <span className="font-mono text-sm">AI: {race.aiCarIds.reduce((sum, id) => sum + (CAR_BY_ID[id]?.rq ?? 0), 0)} / {race.aiBudget} RQ</span>
          </div>
          {conditionRaceId === race.id && <div className="rounded-md border border-primary/40 bg-primary/5 p-4 space-y-3">
            <div>
              <h3 className="font-display text-lg">Podmienky pre hráčove autá</h3>
              <p className="text-sm text-muted-foreground">V garáži počas tohto závodu uvidí hráč iba autá, ktoré spĺňajú všetky zadané podmienky.</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
              <label>Pohon<select aria-label={`Podmienka pohonu ${index + 1}`} className={field} value={requirements.driveType ?? ''} onChange={e => patchRequirements(index, { driveType: (e.target.value || undefined) as DriveType | undefined })}><option value="">Ľubovoľný</option><option value="FWD">FWD</option><option value="RWD">RWD</option><option value="4WD">4WD / 4x4</option></select></label>
              <label>Pneumatiky<select aria-label={`Podmienka pneumatík ${index + 1}`} className={field} value={requirements.tyreType ?? ''} onChange={e => patchRequirements(index, { tyreType: (e.target.value || undefined) as TyreType | undefined })}><option value="">Ľubovoľné</option>{['Slick', 'Performance', 'Standard', 'All-Surface', 'Off-Road'].map(value => <option key={value} value={value}>{value}</option>)}</select></label>
              <label>Svetlá výška<select aria-label={`Podmienka svetlej výšky ${index + 1}`} className={field} value={requirements.groundClearance ?? ''} onChange={e => patchRequirements(index, { groundClearance: (e.target.value || undefined) as GroundClearance | undefined })}><option value="">Ľubovoľná</option><option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option></select></label>
              <label>Karoséria<select className={field} value={requirements.bodyType ?? ''} onChange={e => patchRequirements(index, { bodyType: (e.target.value || undefined) as BodyType | undefined })}><option value="">Ľubovoľná</option>{BODY_TYPES.map(value => <option key={value} value={value}>{BODY_TYPE_LABELS_SK[value]}</option>)}</select></label>
              <label>Rarita<select className={field} value={requirements.rarity ?? ''} onChange={e => patchRequirements(index, { rarity: (e.target.value || undefined) as RarityTier | undefined })}><option value="">Ľubovoľná</option>{RARITY_ORDER.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
              <label>Krajina<select className={field} value={requirements.country ?? ''} onChange={e => patchRequirements(index, { country: (e.target.value || undefined) as CountryCode | undefined })}><option value="">Ľubovoľná</option>{countries.map(value => <option key={value} value={value}>{value}</option>)}</select></label>
              <label>Rok od<input type="number" min={1900} max={2200} className={field} value={requirements.minYear ?? ''} onChange={e => patchRequirements(index, { minYear: e.target.value ? Number(e.target.value) : undefined })} /></label>
              <label>Rok do<input type="number" min={1900} max={2200} className={field} value={requirements.maxYear ?? ''} onChange={e => patchRequirements(index, { maxYear: e.target.value ? Number(e.target.value) : undefined })} /></label>
              <label>Max. hmotnosť (kg)<input type="number" min={1} step={1} className={field} value={requirements.maxWeightKg ?? ''} onChange={e => patchRequirements(index, { maxWeightKg: e.target.value ? Number(e.target.value) : undefined })} /></label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-mono text-primary">{summarizeRaceRequirements(race.requirements) || 'Zatiaľ bez obmedzení'} · vyhovuje {matchingCars} modelov</span>
              <Button variant="ghost" disabled={!hasRaceRequirements(race.requirements)} onClick={() => patchRace(index, { requirements: undefined })}>Zrušiť podmienky</Button>
            </div>
          </div>}
          <div className="space-y-2">
            <p className="text-xs font-mono text-muted-foreground">Súperi sú zoradení vzostupne podľa RQ; každá možnosť ukazuje jazdné vlastnosti, pneumatiky, pohon a svetlú výšku.</p>
            {race.trackIds.map((trackId, slot) => <div key={slot} className="grid grid-cols-[20px_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2">
              <span>{slot + 1}</span>
              <select aria-label={`Trať ${index + 1}-${slot + 1}`} className={field} value={trackId} onChange={e => patchRace(index, { trackIds: race.trackIds.map((id, i) => i === slot ? e.target.value : id) })}>{TRACK_CATALOG.map(track => <option key={track.id} value={track.id}>{track.name} · {SURFACE_LABELS_SK[track.surface]}</option>)}</select>
              <select aria-label={`Súper ${index + 1}-${slot + 1}`} className={field} value={race.aiCarIds[slot]} onChange={e => patchRace(index, { aiCarIds: race.aiCarIds.map((id, i) => i === slot ? e.target.value : id) })}>{adminCars.map(car => <option key={car.id} value={car.id}>{carOptionLabel(car)}</option>)}</select>
            </div>)}
          </div>
        </article>;
      })}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={() => setDraft({ ...draft, races: [...draft.races, { id: crypto.randomUUID(), title: 'Nový závod', rqLimit: 250, aiBudget: 200, cashReward: 5000, trackIds: Array.from({ length: 5 }, () => TRACK_CATALOG[0]?.id ?? ''), aiCarIds: randomizeAiTeam(CAR_CATALOG, 200) }] })}><Plus />Pridať závod</Button>
        <Button disabled={busy} onClick={() => void persist()}><Save />{busy ? 'Ukladám…' : 'Uložiť sériu'}</Button>
        {series.some(item => item.id === draft.id) && <Button variant="destructive" disabled={busy} onClick={() => void persist(true)}><Trash2 />Odstrániť sériu</Button>}
      </div>
    </div>}
  </section>;
}
