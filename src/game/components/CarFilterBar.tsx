import React, { useState } from "react";
import { ChevronDown, ChevronUp, RotateCcw, Search, SlidersHorizontal } from "lucide-react";
import { BODY_TYPE_LABELS_SK, RARITY_ORDER } from "../data/cars";
import {
  CarFilterState,
  CarSortKey,
  countActiveCarFilters,
  toggleFilterValue,
} from "../engine/carFilters";
import type {
  BodyType,
  CountryCode,
  DriveType,
  GroundClearance,
  TyreType,
} from "../types/game";

const BODY_FILTER_OPTIONS: BodyType[] = [
  "Combi",
  "SUV",
  "Supercar",
  "Sedan",
  "Hatchback",
  "Coupe",
  "Rally",
  "Pickup",
  "Track",
];

const DRIVE_OPTIONS: { value: DriveType; label: string }[] = [
  { value: "FWD", label: "FWD" },
  { value: "RWD", label: "RWD" },
  { value: "4WD", label: "4WD / 4x4" },
];

const TYRE_OPTIONS: TyreType[] = [
  "Slick",
  "Performance",
  "Standard",
  "All-Surface",
  "Off-Road",
];

const CLEARANCE_OPTIONS: { value: GroundClearance; label: string }[] = [
  { value: "Low", label: "Low" },
  { value: "Medium", label: "Medium" },
  { value: "High", label: "High" },
];

const DECADE_OPTIONS = ["1960", "1970", "1980", "1990", "2000", "2010", "2020"];

interface CarFilterBarProps {
  filters: CarFilterState;
  countries: CountryCode[];
  onChange: (next: CarFilterState) => void;
  onReset: () => void;
  searchPlaceholder?: string;
}

function chipClass(active: boolean): string {
  return `px-2.5 py-1 rounded-sm border text-[11px] font-semibold transition-colors cursor-pointer select-none whitespace-nowrap ${
    active
      ? "border-amber-400 bg-amber-500/20 text-amber-300"
      : "border-white/15 bg-[#080A0F] text-slate-300 hover:border-white/30 hover:text-white"
  }`;
}

export const CarFilterBar: React.FC<CarFilterBarProps> = ({
  filters,
  countries,
  onChange,
  onReset,
  searchPlaceholder = "Hľadať značku, model, krajinu alebo tag (napr. 90s JDM)...",
}) => {
  const [showMore, setShowMore] = useState(false);
  const totalActive = countActiveCarFilters(filters);
  const extraActive =
    filters.rarities.length +
    filters.bodyTypes.length +
    filters.countries.length +
    filters.decades.length;

  return (
    <div className="rounded-lg border border-white/10 bg-[#0E131B] p-3.5 space-y-3">
      {/* Search + Sort + Actions */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[210px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.query}
            onChange={(e) => onChange({ ...filters, query: e.target.value })}
            placeholder={searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 rounded-sm border border-white/15 bg-[#080A0F] text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
          />
        </div>

        <div className="flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-slate-400 hidden sm:block" />
          <select
            value={filters.sortBy}
            onChange={(e) => onChange({ ...filters, sortBy: e.target.value as CarSortKey })}
            aria-label="Triediť vozidlá"
            className="px-3 py-2 rounded-sm border border-white/15 bg-[#080A0F] text-xs text-slate-200"
          >
            <option value="rq">Triediť: RQ (najvyššie)</option>
            <option value="speed">Triediť: Max rýchlosť (km/h)</option>
            <option value="accel">Triediť: Zrýchlenie 0–100</option>
            <option value="handling">Triediť: Handling</option>
            <option value="weight">Triediť: Najľahšie (kg)</option>
          </select>
        </div>

        <button
          type="button"
          onClick={() => setShowMore((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-sm border text-xs font-semibold transition-colors cursor-pointer ${
            showMore || extraActive > 0
              ? "border-sky-400/60 bg-sky-500/15 text-sky-300"
              : "border-white/15 bg-[#080A0F] text-slate-300 hover:text-white"
          }`}
        >
          <span>Ďalšie filtre{extraActive > 0 ? ` (${extraActive})` : ""}</span>
          {showMore ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {totalActive > 0 && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-sm border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-xs font-semibold text-amber-300 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Resetovať ({totalActive})
          </button>
        )}
      </div>

      {/* Primary Quick Multi-Select Rows (Drive, Tyres, Clearance) */}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-0.5">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter pohonu">
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400 mr-1">
            Pohon:
          </span>
          {DRIVE_OPTIONS.map((opt) => {
            const active = filters.driveTypes.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onChange({
                    ...filters,
                    driveTypes: toggleFilterValue(filters.driveTypes, opt.value),
                  })
                }
                className={chipClass(active)}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter pneumatík">
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400 mr-1">
            Pneu:
          </span>
          {TYRE_OPTIONS.map((tyre) => {
            const active = filters.tyreTypes.includes(tyre);
            return (
              <button
                key={tyre}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onChange({
                    ...filters,
                    tyreTypes: toggleFilterValue(filters.tyreTypes, tyre),
                  })
                }
                className={chipClass(active)}
              >
                {tyre}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter svetlej výšky">
          <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400 mr-1">
            Výška:
          </span>
          {CLEARANCE_OPTIONS.map((opt) => {
            const active = filters.clearances.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  onChange({
                    ...filters,
                    clearances: toggleFilterValue(filters.clearances, opt.value),
                  })
                }
                className={chipClass(active)}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Secondary Multi-Select Drawer (Rarity, Body, Country, Decade) */}
      {showMore && (
        <div className="pt-2.5 border-t border-white/10 space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter rarity">
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400 w-20 shrink-0">
              Rarita:
            </span>
            {RARITY_ORDER.map((rarity) => {
              const active = filters.rarities.includes(rarity);
              return (
                <button
                  key={rarity}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onChange({
                      ...filters,
                      rarities: toggleFilterValue(filters.rarities, rarity),
                    })
                  }
                  className={chipClass(active)}
                >
                  {rarity}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter karosérie">
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400 w-20 shrink-0">
              Karoséria:
            </span>
            {BODY_FILTER_OPTIONS.map((body) => {
              const active = filters.bodyTypes.includes(body);
              return (
                <button
                  key={body}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onChange({
                      ...filters,
                      bodyTypes: toggleFilterValue(filters.bodyTypes, body),
                    })
                  }
                  className={chipClass(active)}
                >
                  {BODY_TYPE_LABELS_SK[body]}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter krajiny">
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400 w-20 shrink-0">
              Krajina:
            </span>
            {countries.map((country) => {
              const active = filters.countries.includes(country);
              return (
                <button
                  key={country}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onChange({
                      ...filters,
                      countries: toggleFilterValue(filters.countries, country),
                    })
                  }
                  className={chipClass(active)}
                >
                  {country}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter dekády">
            <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400 w-20 shrink-0">
              Roky:
            </span>
            {DECADE_OPTIONS.map((dec) => {
              const active = filters.decades.includes(dec);
              return (
                <button
                  key={dec}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onChange({
                      ...filters,
                      decades: toggleFilterValue(filters.decades, dec),
                    })
                  }
                  className={chipClass(active)}
                >
                  {dec}s
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
