import React, { useState } from 'react';
import { Check, Gift, Lock, X } from 'lucide-react';
import { CarCard } from '../components/CarCard';
import { CAR_BY_ID } from '../data/cars';
import { PACK_BY_ID } from '../data/campaign';
import {
  ADVENT_DAY_COUNT,
  getAdventDayStatus,
  getClaimedAdventDays,
  isAdventSeason,
} from '../engine/advent';
import { useGame } from '../state/gameContext';
import type { AdventGrant, AppRoute } from '../types/game';

interface AdventPageProps {
  onNavigate: (route: AppRoute) => void;
}

const DAYS = Array.from({ length: ADVENT_DAY_COUNT }, (_, i) => i + 1);

export const AdventPage: React.FC<AdventPageProps> = ({ onNavigate }) => {
  const { profile, adventDays, claimAdventDay } = useGame();
  const [opened, setOpened] = useState<{ day: number; grant: AdventGrant } | null>(null);

  const now = new Date();
  const inSeason = isAdventSeason(now);
  const claimed = getClaimedAdventDays(profile, now.getFullYear());

  const handleOpen = (day: number) => {
    const grant = claimAdventDay(day);
    if (grant) setOpened({ day, grant });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3 pb-4 border-b border-white/10">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-rose-300 font-semibold">
            December {now.getFullYear()} · 24 okienok
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-white mt-1">
            Adventný kalendár
          </h1>
          <p className="text-sm text-slate-300 mt-1 max-w-xl">
            {inSeason
              ? 'Každý decembrový deň sa odomkne jedno okienko s odmenou. Zmeškané dni môžeš otvoriť aj neskôr, do konca decembra.'
              : 'Kalendár sa otvára 1. decembra. Okienka sú zatiaľ zamknuté.'}
          </p>
        </div>
        <div className="font-mono text-xs text-slate-400 tabular-nums">
          Otvorené: <strong className="text-emerald-300">{claimed.length}</strong> / {ADVENT_DAY_COUNT}
        </div>
      </div>

      <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-2 sm:gap-3">
        {DAYS.map((day) => {
          const hasRewards = (adventDays[String(day)]?.length ?? 0) > 0;
          const status = getAdventDayStatus(day, now, claimed);
          const canOpen = status === 'available' && hasRewards;
          const isToday = inSeason && now.getDate() === day;
          return (
            <button
              key={day}
              type="button"
              disabled={!canOpen}
              onClick={() => handleOpen(day)}
              aria-label={
                status === 'claimed'
                  ? `Deň ${day} – otvorené`
                  : canOpen
                    ? `Otvoriť deň ${day}`
                    : `Deň ${day} – zamknuté`
              }
              className={`relative aspect-square rounded-md border flex flex-col items-center justify-center gap-1 transition-colors ${
                status === 'claimed'
                  ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                  : canOpen
                    ? 'border-rose-400/70 bg-linear-to-br from-[#5A1220] to-[#2A0C12] text-white hover:border-amber-300 cursor-pointer'
                    : 'border-white/10 bg-[#0E131B] text-slate-500'
              } ${isToday && status !== 'claimed' ? 'ring-2 ring-amber-400/70' : ''}`}
            >
              <span className="font-display text-2xl sm:text-3xl font-extrabold tabular-nums leading-none">
                {day}
              </span>
              {status === 'claimed' ? (
                <Check className="w-4 h-4" />
              ) : canOpen ? (
                <Gift className="w-4 h-4 text-amber-300" />
              ) : (
                <Lock className="w-3.5 h-3.5" />
              )}
              <span className="font-mono text-[9px] uppercase tracking-wider">
                {status === 'claimed'
                  ? 'Otvorené'
                  : canOpen
                    ? 'Otvoriť'
                    : !hasRewards && status === 'available'
                      ? 'Prázdne'
                      : 'Zamknuté'}
              </span>
            </button>
          );
        })}
      </div>

      {opened && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Odmena za deň ${opened.day}`}
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3 overflow-y-auto"
        >
          <div className="w-full max-w-2xl max-h-full overflow-y-auto rounded-lg border border-rose-400/40 bg-[#0E131B] p-4 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-wider text-rose-300">
                  {opened.day}. december
                </div>
                <h2 className="font-display text-2xl font-extrabold uppercase text-white">
                  Tvoja odmena
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpened(null)}
                aria-label="Zavrieť"
                className="p-1.5 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <ul className="space-y-2 text-sm text-slate-200">
              {opened.grant.cash > 0 && (
                <li className="rounded-md border border-amber-400/30 bg-amber-500/10 px-3 py-2 font-mono font-semibold text-amber-300">
                  +${opened.grant.cash.toLocaleString('sk-SK')} Cash
                </li>
              )}
              {opened.grant.packIds.map((packId, i) => (
                <li
                  key={`${packId}_${i}`}
                  className="rounded-md border border-sky-400/30 bg-sky-500/10 px-3 py-2"
                >
                  Balíček <strong className="text-white">{PACK_BY_ID[packId]?.name ?? packId}</strong>{' '}
                  – čaká neotvorený v garáži
                </li>
              ))}
            </ul>

            {opened.grant.carIds.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs text-slate-400">Nové autá čakajú na parkovisku v garáži:</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {opened.grant.carIds.map((carId, i) => {
                    const car = CAR_BY_ID[carId];
                    return car ? (
                      <CarCard key={`${carId}_${i}`} car={car} settings={profile.settings} compact />
                    ) : null;
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-2 pt-1">
              {(opened.grant.packIds.length > 0 || opened.grant.carIds.length > 0) && (
                <button
                  type="button"
                  onClick={() => onNavigate('/garage.php')}
                  className="px-4 py-2 rounded-sm border border-white/20 text-xs font-semibold uppercase tracking-wider text-white hover:bg-white/10 cursor-pointer"
                >
                  Do garáže
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpened(null)}
                className="px-4 py-2 rounded-sm bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Pokračovať
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
