import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { CAR_CATALOG, RARITY_ORDER } from '../data/cars';
import { PACK_BY_ID } from '../data/campaign';
import { ADVENT_DAY_COUNT, DEFAULT_ADVENT_DAYS } from '../engine/advent';
import { useGame } from '../state/gameContext';
import type { AdventDays, AdventReward, RarityTier } from '../types/game';

const DAYS = Array.from({ length: ADVENT_DAY_COUNT }, (_, i) => i + 1);
const PACKS = Object.values(PACK_BY_ID);
const TYPE_LABELS: Record<AdventReward['type'], string> = {
  cash: 'Cash',
  pack: 'Balíček',
  random_car: 'Náhodné auto',
  car: 'Konkrétne auto',
};
const inputCls =
  'px-2 py-1.5 rounded-md border border-slate-700 bg-[#0E1219] text-xs text-white min-w-0';

function defaultReward(type: AdventReward['type']): AdventReward {
  if (type === 'pack') return { type, packId: PACKS[0]?.id ?? 'plastics' };
  if (type === 'random_car') return { type, rarity: 'Rare' };
  if (type === 'car') return { type, carId: CAR_CATALOG[0]?.id ?? '' };
  return { type: 'cash', amount: 5000 };
}

export const AdventAdminEditor: React.FC = () => {
  const { authUser, adventDays, saveAdventDays } = useGame();
  const [draft, setDraft] = useState<AdventDays>(adventDays);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const isAdmin = !!authUser?.isAdmin;
  const sortedCars = [...CAR_CATALOG].sort((a, b) =>
    `${a.make} ${a.model}`.localeCompare(`${b.make} ${b.model}`)
  );

  useEffect(() => setDraft(adventDays), [adventDays]);

  const setDay = (day: number, rewards: AdventReward[]) => {
    setMsg(null);
    setDraft((prev) => ({ ...prev, [String(day)]: rewards }));
  };
  const updateReward = (day: number, idx: number, reward: AdventReward) =>
    setDay(day, (draft[String(day)] ?? []).map((r, i) => (i === idx ? reward : r)));

  const save = async (days: AdventDays | null) => {
    setBusy(true);
    const res = await saveAdventDays(days);
    setBusy(false);
    setMsg(
      res.ok
        ? { ok: true, text: days ? 'Kalendár je uložený pre všetkých hráčov.' : 'Kalendár je obnovený na pôvodné odmeny.' }
        : { ok: false, text: res.error ?? 'Uloženie zlyhalo.' }
    );
  };

  return (
    <section className="space-y-4" aria-label="Úprava adventného kalendára">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Odmeny adventného kalendára</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Každý deň môže mať viac odmien. Deň bez odmeny zostane pre hráčov prázdny.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!isAdmin || busy}
            onClick={() => {
              if (window.confirm('Obnoviť pôvodné odmeny pre všetkých 24 dní?')) {
                setDraft(DEFAULT_ADVENT_DAYS);
                void save(null);
              }
            }}
            className="px-3 py-2 rounded-lg border border-slate-700 text-xs font-semibold text-slate-200 hover:text-white disabled:opacity-50 cursor-pointer"
          >
            Obnoviť pôvodné
          </button>
          <button
            type="button"
            disabled={!isAdmin || busy}
            onClick={() => void save(draft)}
            className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            {busy ? 'Ukladám...' : 'Uložiť kalendár'}
          </button>
        </div>
      </div>

      {!isAdmin && (
        <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          Na úpravu kalendára najprv zadaj heslo správcu vyššie.
        </div>
      )}
      {msg && (
        <div
          role="status"
          className={`rounded-lg border px-3 py-2 text-xs ${
            msg.ok
              ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
              : 'border-rose-500/40 bg-rose-950/35 text-rose-200'
          }`}
        >
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {DAYS.map((day) => {
          const rewards = draft[String(day)] ?? [];
          return (
            <fieldset
              key={day}
              disabled={!isAdmin}
              data-testid={`advent-day-${day}`}
              className="rounded-lg border border-slate-800 bg-[#141922] p-3 space-y-2 min-w-0"
            >
              <legend className="px-1 font-mono text-xs font-semibold text-amber-400">
                {day}. december
              </legend>
              {rewards.length === 0 && (
                <div className="text-xs text-slate-500">Žiadna odmena.</div>
              )}
              {rewards.map((reward, idx) => (
                <div key={idx} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
                  <select
                    aria-label={`Typ odmeny ${idx + 1}, deň ${day}`}
                    value={reward.type}
                    onChange={(e) =>
                      updateReward(day, idx, defaultReward(e.target.value as AdventReward['type']))
                    }
                    className={inputCls}
                  >
                    {(Object.keys(TYPE_LABELS) as AdventReward['type'][]).map((t) => (
                      <option key={t} value={t}>
                        {TYPE_LABELS[t]}
                      </option>
                    ))}
                  </select>

                  {reward.type === 'cash' && (
                    <input
                      type="number"
                      min={1}
                      step={100}
                      aria-label={`Suma, deň ${day}`}
                      value={reward.amount}
                      onChange={(e) =>
                        updateReward(day, idx, { type: 'cash', amount: Math.max(0, Math.floor(Number(e.target.value) || 0)) })
                      }
                      className={inputCls}
                    />
                  )}
                  {reward.type === 'pack' && (
                    <select
                      aria-label={`Balíček, deň ${day}`}
                      value={reward.packId}
                      onChange={(e) => updateReward(day, idx, { type: 'pack', packId: e.target.value })}
                      className={inputCls}
                    >
                      {PACKS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  )}
                  {reward.type === 'random_car' && (
                    <select
                      aria-label={`Rarita auta, deň ${day}`}
                      value={reward.rarity}
                      onChange={(e) =>
                        updateReward(day, idx, { type: 'random_car', rarity: e.target.value as RarityTier })
                      }
                      className={inputCls}
                    >
                      {RARITY_ORDER.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  )}
                  {reward.type === 'car' && (
                    <select
                      aria-label={`Auto, deň ${day}`}
                      value={reward.carId}
                      onChange={(e) => updateReward(day, idx, { type: 'car', carId: e.target.value })}
                      className={inputCls}
                    >
                      {sortedCars.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.make} {c.model} ({c.rq} RQ)
                        </option>
                      ))}
                    </select>
                  )}

                  <button
                    type="button"
                    aria-label={`Odstrániť odmenu ${idx + 1}, deň ${day}`}
                    onClick={() => setDay(day, rewards.filter((_, i) => i !== idx))}
                    className="p-1.5 rounded-md text-slate-400 hover:text-rose-300 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
              {rewards.length < 6 && (
                <button
                  type="button"
                  onClick={() => setDay(day, [...rewards, defaultReward('cash')])}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-sky-300 hover:text-sky-200 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Pridať odmenu
                </button>
              )}
            </fieldset>
          );
        })}
      </div>
    </section>
  );
};
