import React from "react";
import { X } from "lucide-react";
import { CarSpec, PlayerSettings } from "../types/game";
import { CarCard } from "./CarCard";

interface PackOpeningModalProps {
  packName: string;
  cards: CarSpec[];
  settings: PlayerSettings;
  onClose: () => void;
}

export const PackOpeningModal: React.FC<PackOpeningModalProps> = ({
  packName,
  cards,
  settings,
  onClose,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Otvorenie balíčka ${packName}`}
    >
      <div className="w-full max-w-6xl rounded-lg border border-white/15 bg-[#0C1018] shadow-2xl overflow-hidden max-h-[94dvh] flex flex-col">
        <div className="h-1 w-full bg-gradient-to-r from-amber-500 via-amber-300 to-sky-400" />
        <div className="flex items-center justify-between px-4 py-3 sm:px-6 sm:py-4 border-b border-white/10 bg-[#101520]">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-amber-400 font-semibold">
              Nové autá na parkovisku
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-white leading-tight">
              {packName}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-sm text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Zavrieť"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 sm:p-5 overflow-y-auto">
          <div className="font-mono text-[11px] text-slate-400 mb-3">
            Karty zoradené od najvzácnejšej po najbežnejšiu ({cards.length}):
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
            {cards.map((car, index) => (
              <CarCard key={`${car.id}-${index}`} car={car} settings={settings} compact />
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6 sm:py-4 border-t border-white/10 bg-[#101520]">
          <span className="font-mono text-xs text-slate-400">
            Získané vozidlá ({cards.length}) čakajú na parkovisku.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-sm bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
          >
            Pokračovať
          </button>
        </div>
      </div>
    </div>
  );
};