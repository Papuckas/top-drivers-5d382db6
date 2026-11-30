import React, { useEffect, useState } from "react";
import {
  computeEffectiveCarStats,
  formatAccel0to100,
  formatSpeed,
  RARITY_COLORS,
} from "../data/cars";
import { CarSpec, PlayerSettings, TuningLevels } from "../types/game";
import { CarIllustration } from "./CarIllustration";

interface CarCardProps {
  car: CarSpec;
  tuning?: TuningLevels;
  settings: PlayerSettings;
  selected?: boolean;
  disabled?: boolean;
  disabledReason?: string;
  compact?: boolean;
  onClick?: () => void;
  actionLabel?: string;
}

const CLEARANCE_SHORT: Record<string, string> = {
  Low: "LOW",
  Medium: "MED",
  High: "HIGH",
};

export const CarCard: React.FC<CarCardProps> = ({
  car,
  tuning = { engineLvl: 0, weightLvl: 0, chassisLvl: 0 },
  settings,
  selected = false,
  disabled = false,
  disabledReason,
  compact = false,
  onClick,
  actionLabel,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [car.id, car.imageUrl]);

  const stats = computeEffectiveCarStats(car, tuning);
  const tier = RARITY_COLORS[car.rarity];
  const isUpgraded = stats.totalUpgrades > 0;
  const driveLabel = car.driveType === "4WD" ? "4x4" : car.driveType;
  const clearanceLabel = CLEARANCE_SHORT[car.groundClearance] ?? car.groundClearance.toUpperCase();

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || !onClick}
      className={`group relative w-full text-left rounded-md border transition-all duration-150 overflow-hidden bg-[#0F141D] ${
        selected
          ? "border-amber-400 ring-1 ring-amber-400/60"
          : `${tier.border} hover:border-slate-300/60`
      } ${disabled ? "opacity-45 cursor-not-allowed" : onClick ? "cursor-pointer" : "cursor-default"}`}
    >
      {/* Top Rarity Homologation Strip */}
      <div className="h-0.5 w-full" style={{ backgroundColor: tier.barHex }} />
      <div
        className={`flex items-center justify-between px-2.5 py-1.5 border-b border-white/10 ${tier.headerBg}`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={`font-mono text-[10px] font-bold uppercase tracking-wider whitespace-nowrap ${tier.text}`}
          >
            {car.rarity}
          </span>
          {isUpgraded && (
            <span className="font-mono text-[10px] font-semibold text-amber-300 tabular-nums whitespace-nowrap">
              · {stats.buildCode}
            </span>
          )}
        </div>
        <div className="flex items-baseline gap-1 shrink-0">
          <span className="font-mono text-[9px] text-slate-400 uppercase tracking-wider">RQ</span>
          <span className="font-display text-lg font-extrabold leading-none text-white tabular-nums">
            {car.rq}
          </span>
        </div>
      </div>

      {/* Studio Photography / Silhouette Stage */}
      <div
        className={`relative w-full aspect-[16/10] ${
          compact ? "max-h-28" : "max-h-36"
        } bg-gradient-to-b from-[#131A26] via-[#0E141E] to-[#090C12] overflow-hidden flex items-center justify-center`}
      >
        {car.imageUrl && !imgFailed ? (
          <img
            src={car.imageUrl}
            alt={`${car.make} ${car.model}`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center group-hover:scale-[1.03] transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full px-2.5 pt-2 pb-1">
            <CarIllustration bodyType={car.bodyType} accentColor={car.accentColor} />
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#0F141D] to-transparent" />
        <div className="absolute top-1.5 right-1.5 text-[10px] font-mono text-slate-200 bg-[#080B10]/85 border border-white/10 px-1.5 py-0.5 tabular-nums">
          {car.year} · {car.country}
        </div>
      </div>

      {/* Identity & Motorsport Spec Sheet */}
      <div className="px-2.5 pt-1.5 pb-2.5 space-y-2">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400 truncate">
            {car.make}
          </div>
          <div className="font-display text-base sm:text-lg font-bold text-white leading-tight truncate mt-0.5">
            {car.model}
          </div>
        </div>

        <div className="grid grid-cols-3 divide-x divide-white/10 pt-1.5 border-t border-white/10 tabular-nums">
          <div className="pr-1.5">
            <div className="text-[10px] text-slate-400 leading-none">Max rýchl.</div>
            <div className="font-mono text-[11px] sm:text-xs font-semibold text-white mt-1">
              {formatSpeed(stats.topSpeedMph, settings)}
            </div>
          </div>
          <div className="px-1.5">
            <div className="text-[10px] text-slate-400 leading-none">0–100 km/h</div>
            <div className="font-mono text-[11px] sm:text-xs font-semibold text-white mt-1">
              {formatAccel0to100(stats.accel0to60)}
            </div>
          </div>
          <div className="pl-1.5">
            <div className="text-[10px] text-slate-400 leading-none">Handling</div>
            <div className="font-mono text-[11px] sm:text-xs font-semibold text-white mt-1">
              {stats.handling}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/10 text-[10px] font-mono">
          <span className="text-slate-300 whitespace-nowrap truncate">
            {car.tyreType} · {driveLabel} · {clearanceLabel}
          </span>
          {actionLabel && (
            <span className="text-amber-400 font-semibold whitespace-nowrap shrink-0">
              {actionLabel}
            </span>
          )}
        </div>

        {disabled && disabledReason && (
          <div className="text-[10px] text-rose-400 font-medium pt-0.5 truncate">
            {disabledReason}
          </div>
        )}
      </div>
    </button>
  );
};