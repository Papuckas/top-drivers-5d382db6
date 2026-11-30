import React, { useEffect, useState } from "react";
import { Wrench, X, Trash2 } from "lucide-react";
import {
  BODY_TYPE_LABELS_SK,
  CAR_BY_ID,
  computeEffectiveCarStats,
  formatAccel0to100,
  formatSpeed,
  formatWeight,
  getCarSellValue,
  getUpgradeCost,
  MAX_BRANCH_LEVEL,
  MAX_TOTAL_UPGRADES,
  RARITY_COLORS,
} from "../data/cars";
import { soundEngine } from "../engine/audio";
import { useGame } from "../state/gameStore";
import { CarSpec, PlayerCar } from "../types/game";
import { CarIllustration } from "./CarIllustration";
import { CarEditorModal } from "./CarEditorModal";
import { Button } from "@/components/ui/button";

interface CarDetailModalProps {
  playerCar?: PlayerCar;
  catalogCar?: CarSpec;
  onClose: () => void;
}

export const CarDetailModal: React.FC<CarDetailModalProps> = ({
  playerCar,
  catalogCar,
  onClose,
}) => {
  const { profile, authUser, upgradeCar, sellCar } = useGame();
  const [editing, setEditing] = useState(false);
  const [confirmSell, setConfirmSell] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const liveCar = playerCar
    ? (profile.garage.find((g) => g.instanceId === playerCar.instanceId) ?? playerCar)
    : undefined;
  const spec = liveCar
    ? CAR_BY_ID[liveCar.carId]
    : catalogCar
      ? CAR_BY_ID[catalogCar.id]
      : undefined;

  useEffect(() => {
    setImgFailed(false);
  }, [spec?.id, spec?.imageUrl]);

  if (!spec) return null;
  if (editing) return <CarEditorModal car={spec} onClose={() => setEditing(false)} />;

  const isOwnedInstance = Boolean(liveCar);
  const ownedCount = profile.garage.filter((g) => g.carId === spec.id).length;
  const stats = computeEffectiveCarStats(
    spec,
    liveCar ?? { engineLvl: 0, weightLvl: 0, chassisLvl: 0 },
  );
  const tier = RARITY_COLORS[spec.rarity];
  const sellValue = liveCar ? getCarSellValue(spec, liveCar) : 0;
  const canSell = isOwnedInstance && profile.garage.length > 5;

  const handleUpgrade = (branch: "engineLvl" | "weightLvl" | "chassisLvl") => {
    if (!liveCar) return;
    const ok = upgradeCar(liveCar.instanceId, branch);
    if (ok) {
      soundEngine.playUpgrade(profile.settings.soundEnabled);
    }
  };

  const handleSell = () => {
    if (!liveCar) return;
    if (!confirmSell) {
      setConfirmSell(true);
      return;
    }
    const ok = sellCar(liveCar.instanceId);
    if (ok) {
      onClose();
    }
  };

  const branches: {
    key: "engineLvl" | "weightLvl" | "chassisLvl";
    title: string;
    effect: string;
    level: number;
  }[] = [
    {
      key: "engineLvl",
      title: "Motor (Engine)",
      effect: "+Max rýchlosť · −Čas 0–100 · +MRA",
      level: liveCar?.engineLvl ?? 0,
    },
    {
      key: "weightLvl",
      title: "Hmotnosť (Weight)",
      effect: "−Váha (kg) · −Čas 0–100 · +Obratnosť",
      level: liveCar?.weightLvl ?? 0,
    },
    {
      key: "chassisLvl",
      title: "Podvozok (Chassis)",
      effect: "+Handling · +Priľnavosť v zákrutách",
      level: liveCar?.chassisLvl ?? 0,
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${spec.make} ${spec.model}`}
    >
      <div className="w-full max-w-3xl rounded-lg border border-white/15 bg-[#0C1018] shadow-2xl overflow-hidden max-h-[94dvh] flex flex-col">
        <div className="h-1 w-full" style={{ backgroundColor: tier.barHex }} />
        <div
          className={`flex items-center justify-between px-4 py-3 sm:px-6 sm:py-4 border-b border-white/10 ${tier.headerBg}`}
        >
          <div>
            <div className="font-mono text-[11px] uppercase tracking-wider text-slate-300">
              <span className={`font-bold ${tier.text}`}>{spec.rarity}</span> · RQ {spec.rq} ·{" "}
              {spec.year} · {spec.country} · {BODY_TYPE_LABELS_SK[spec.bodyType]}
            </div>
            <h2 className="font-display text-3xl font-extrabold uppercase text-white leading-tight mt-0.5">
              {spec.make} {spec.model}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-sm text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Zavrieť detail auta"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-5 aspect-[16/10] rounded-sm border border-white/10 bg-[#080B10] overflow-hidden flex items-center justify-center">
              {spec.imageUrl && !imgFailed ? (
                <img
                  src={spec.imageUrl}
                  alt={`${spec.make} ${spec.model}`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full p-4">
                  <CarIllustration bodyType={spec.bodyType} accentColor={spec.accentColor} />
                </div>
              )}
            </div>

            <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3 tabular-nums">
              <div className="border border-white/10 bg-[#101520] px-3 py-2 rounded-sm">
                <div className="font-mono text-[10px] uppercase text-slate-400">Max rýchlosť</div>
                <div className="font-mono text-base font-bold text-white mt-0.5">
                  {formatSpeed(stats.topSpeedMph, profile.settings)}
                </div>
              </div>
              <div className="border border-white/10 bg-[#101520] px-3 py-2 rounded-sm">
                <div className="font-mono text-[10px] uppercase text-slate-400">
                  Zrýchlenie 0–100
                </div>
                <div className="font-mono text-base font-bold text-white mt-0.5">
                  {formatAccel0to100(stats.accel0to60)}
                </div>
              </div>
              <div className="border border-white/10 bg-[#101520] px-3 py-2 rounded-sm">
                <div className="font-mono text-[10px] uppercase text-slate-400">Handling</div>
                <div className="font-mono text-base font-bold text-white mt-0.5">
                  {stats.handling}
                </div>
              </div>
              <div className="border border-white/10 bg-[#101520] px-3 py-2 rounded-sm">
                <div className="font-mono text-[10px] uppercase text-slate-400">MRA (100–160)</div>
                <div className="font-mono text-base font-bold text-amber-300 mt-0.5">
                  {stats.mra.toFixed(1)}
                </div>
              </div>
              <div className="border border-white/10 bg-[#101520] px-3 py-2 rounded-sm">
                <div className="font-mono text-[10px] uppercase text-slate-400">Hmotnosť</div>
                <div className="font-mono text-base font-bold text-slate-200 mt-0.5">
                  {formatWeight(stats.weightLbs, profile.settings)}
                </div>
              </div>
              <div className="border border-white/10 bg-[#101520] px-3 py-2 rounded-sm">
                <div className="font-mono text-[10px] uppercase text-slate-400">OLA (0–50)</div>
                <div className="font-mono text-base font-bold text-slate-200 mt-0.5">
                  {stats.ola.toFixed(2)}×
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 py-2.5 border-y border-white/10 text-xs text-slate-300">
            <div className="font-mono">
              Pohon: <strong className="text-white">{spec.driveType}</strong> · Pneu:{" "}
              <strong className="text-white">{spec.tyreType}</strong> · Výška:{" "}
              <strong className="text-white">{spec.groundClearance}</strong> · ABS:{" "}
              <strong className="text-white">{spec.hasAbs ? "Áno" : "Nie"}</strong> · TC:{" "}
              <strong className="text-white">{spec.hasTc ? "Áno" : "Nie"}</strong>
            </div>
            <div className="font-mono text-[11px] text-slate-400">{spec.tags.join(" · ")}</div>
          </div>

          {isOwnedInstance ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-xl font-bold uppercase text-white">
                    Lineárny Tuning vozidla
                  </h3>
                  <p className="text-xs text-slate-400">
                    Špecializácia (323 univerzál, 233 okruh, 332 drag). Limit:{" "}
                    <span className="font-mono text-amber-300 tabular-nums">
                      {stats.totalUpgrades} / {MAX_TOTAL_UPGRADES}
                    </span>{" "}
                    vylepšení.
                  </p>
                </div>
                <div className="font-mono text-sm text-slate-200 tabular-nums">
                  Zostatok:{" "}
                  <strong className="text-amber-400">
                    ${profile.cash.toLocaleString("sk-SK")}
                  </strong>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {branches.map((br) => {
                  const cost = getUpgradeCost(spec, br.level);
                  const maxedBranch = br.level >= MAX_BRANCH_LEVEL;
                  const maxedTotal = stats.totalUpgrades >= MAX_TOTAL_UPGRADES;
                  const canAfford = profile.cash >= cost;
                  const disabled = maxedBranch || maxedTotal || !canAfford;

                  return (
                    <div
                      key={br.key}
                      className="rounded-md border border-white/10 bg-[#101520] p-4 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-white">{br.title}</span>
                          <span className="font-mono text-xs text-amber-400 tabular-nums">
                            {br.level}/{MAX_BRANCH_LEVEL}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">{br.effect}</p>
                        <div className="grid grid-cols-9 gap-1 mt-3">
                          {Array.from({ length: MAX_BRANCH_LEVEL }, (_, i) => (
                            <div
                              key={i}
                              className={`h-1.5 ${i < br.level ? "bg-amber-400" : "bg-white/10"}`}
                            />
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => handleUpgrade(br.key)}
                        className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-sm text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                          disabled
                            ? "bg-white/5 text-slate-500 border border-white/10 cursor-not-allowed"
                            : "bg-amber-500 hover:bg-amber-400 text-slate-950"
                        }`}
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        {maxedBranch
                          ? "Maximum (9/9)"
                          : maxedTotal
                            ? "Limit 24/24"
                            : `Vylepšiť ($${cost.toLocaleString("sk-SK")})`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-md border border-white/10 bg-[#101520] p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-white">
                  Katalógový náhľad (Sériové hodnoty)
                </div>
                <p className="text-xs text-slate-400 mt-0.5">
                  {ownedCount > 0
                    ? `Toto vozidlo už máš v garáži (${ownedCount}×). Na tuning ho otvor v záložke Moja garáž.`
                    : "Toto vozidlo zatiaľ nevlastníš. Môžeš ho získať v Obchode v balíčkoch alebo ako odmenu za preteky."}
                </p>
              </div>
              <span
                className={`px-3 py-1 rounded-sm text-xs font-mono font-semibold ${
                  ownedCount > 0
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                    : "bg-white/5 text-slate-300 border border-white/10"
                }`}
              >
                {ownedCount > 0 ? `Vlastníš (${ownedCount}×)` : "Nevlastnené"}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-6 border-t border-white/10 bg-[#101520]">
          <div className="flex items-center gap-3">
            {authUser?.isAdmin && (
              <Button type="button" variant="secondary" size="sm" onClick={() => setEditing(true)}>
                <Wrench />
                Upraviť vozidlo
              </Button>
            )}
            {isOwnedInstance ? (
              canSell ? (
                <button
                  type="button"
                  onClick={handleSell}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-sm text-xs font-semibold transition-colors cursor-pointer ${
                    confirmSell
                      ? "bg-rose-600 hover:bg-rose-500 text-white"
                      : "border border-white/15 text-slate-300 hover:text-rose-300 hover:border-rose-500/50"
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {confirmSell
                    ? `Potvrdiť predaj (+$${sellValue.toLocaleString("sk-SK")})`
                    : `Predať auto (+$${sellValue.toLocaleString("sk-SK")})`}
                </button>
              ) : (
                <span className="text-xs text-slate-500">
                  V garáži musí zostať minimálne 5 vozidiel na preteky.
                </span>
              )
            ) : (
              <span className="text-xs font-mono text-slate-400">
                Sériový model v hernom katalógu
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-sm border border-white/15 bg-white/5 hover:bg-white/10 text-xs font-bold uppercase tracking-wider text-white transition-colors cursor-pointer"
          >
            Hotovo
          </button>
        </div>
      </div>
    </div>
  );
};