import React, { useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, Lock, Sparkles, X } from "lucide-react";
import { CARD_PACKS } from "../data/campaign";
import {
  formatAccel0to100,
  formatSpeed,
  RARITY_COLORS,
  RARITY_ORDER,
} from "../data/cars";
import { soundEngine } from "../engine/audio";
import { CarSpec, PlayerSettings, RarityTier } from "../types/game";
import { CarCard } from "./CarCard";
import { CarIllustration } from "./CarIllustration";

interface PackOpeningModalProps {
  packName: string;
  cards: CarSpec[];
  settings: PlayerSettings;
  onClose: () => void;
  packAccentColor?: string;
}

const RARITY_RANK_ASC: Record<RarityTier, number> = Object.fromEntries(
  RARITY_ORDER.map((r, idx) => [r, idx]),
) as Record<RarityTier, number>;

function getRevealDelayMs(rarity: RarityTier): number {
  if (rarity === "Legendary") return 420;
  if (rarity === "Epic") return 360;
  if (rarity === "Ultra Rare") return 300;
  if (rarity === "Super Rare") return 240;
  return 180;
}

export const PackOpeningModal: React.FC<PackOpeningModalProps> = ({
  packName,
  cards,
  settings,
  onClose,
  packAccentColor,
}) => {
  // Always reveal from lowest RQ / commonest card (1) up to the rarest/best card last (5)
  const orderedCards = useMemo(() => {
    return [...cards].sort((a, b) => {
      const rankDiff = RARITY_RANK_ASC[a.rarity] - RARITY_RANK_ASC[b.rarity];
      if (rankDiff !== 0) return rankDiff;
      return a.rq - b.rq;
    });
  }, [cards]);

  const accentHex = useMemo(() => {
    if (packAccentColor) return packAccentColor;
    const match = CARD_PACKS.find(
      (p) => p.name.toLowerCase() === packName.toLowerCase(),
    );
    return match?.accentColor ?? "#F59E0B";
  }, [packAccentColor, packName]);

  const [phase, setPhase] = useState<"sealed" | "revealing">("sealed");
  const [activeIdx, setActiveIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [thumbFailed, setThumbFailed] = useState<Record<string, boolean>>({});
  const flipTimerRef = useRef<number | null>(null);

  const clearFlipTimer = () => {
    if (flipTimerRef.current !== null) {
      window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearFlipTimer();
  }, []);

  const scheduleCardFlip = (idx: number) => {
    clearFlipTimer();
    const targetCard = orderedCards[idx];
    if (!targetCard) return;
    const delay = getRevealDelayMs(targetCard.rarity);
    flipTimerRef.current = window.setTimeout(() => {
      setIsFlipped(true);
      soundEngine.playCardFlip(settings.soundEnabled, targetCard.rarity);
      flipTimerRef.current = null;
    }, delay);
  };

  const handleOpenPack = () => {
    if (phase !== "sealed" || orderedCards.length === 0) return;
    soundEngine.playPackOpen(settings.soundEnabled);
    setPhase("revealing");
    setActiveIdx(0);
    setIsFlipped(false);
    scheduleCardFlip(0);
  };

  const handleAdvance = () => {
    if (phase !== "revealing" || !isFlipped) return;
    if (activeIdx < orderedCards.length - 1) {
      const nextIdx = activeIdx + 1;
      setActiveIdx(nextIdx);
      setIsFlipped(false);
      scheduleCardFlip(nextIdx);
      return;
    }
    onClose();
  };

  const currentCard = orderedCards[activeIdx];
  const currentTier = currentCard ? RARITY_COLORS[currentCard.rarity] : RARITY_COLORS.Common;
  const isLastCard = activeIdx === orderedCards.length - 1;
  const revealedCount =
    phase === "sealed" ? 0 : isFlipped ? activeIdx + 1 : activeIdx;
  const isHighTension =
    phase === "revealing" &&
    !isFlipped &&
    currentCard &&
    (currentCard.rarity === "Super Rare" ||
      currentCard.rarity === "Ultra Rare" ||
      currentCard.rarity === "Epic" ||
      currentCard.rarity === "Legendary");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/88 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Otvorenie balíčka ${packName}`}
    >
      <div className="w-full max-w-5xl rounded-lg border border-white/15 bg-[#0C1018] shadow-2xl overflow-hidden max-h-[95dvh] flex flex-col">
        <div
          className="h-1 w-full"
          style={{
            background: `linear-gradient(90deg, ${accentHex}, #FACC15, #38BDF8)`,
          }}
        />

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2.5 sm:px-6 sm:py-3.5 border-b border-white/10 bg-[#101520] shrink-0">
          <div className="min-w-0">
            <div
              className="font-mono text-[10px] uppercase tracking-[0.2em] font-semibold"
              style={{ color: accentHex }}
            >
              {phase === "sealed"
                ? "Pripravený na rozbalenie"
                : `Odhalené karty ${revealedCount} / ${orderedCards.length}`}
            </div>
            <h2 className="font-display text-xl sm:text-3xl font-extrabold uppercase text-white leading-tight truncate">
              {packName}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-sm text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label="Zavrieť"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main 2-column stage: center active reveal + right vertical stack */}
        <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_295px] lg:grid-cols-[minmax(0,1fr)_350px]">
          {/* Left / Center Reveal Stage */}
          <div className="relative flex flex-col items-center justify-center p-4 sm:p-6 min-h-[340px] bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.045),transparent_70%)]">
            {phase === "sealed" ? (
              <div className="flex flex-col items-center gap-4 text-center">
                <button
                  type="button"
                  onClick={handleOpenPack}
                  className="group relative w-56 sm:w-64 aspect-[3/4] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-lg"
                  aria-label={`Otvoriť balíček ${packName}`}
                >
                  {/* Layered cards stacked behind the main pack */}
                  <div className="absolute inset-0 translate-x-2.5 translate-y-2.5 rounded-lg border border-white/10 bg-[#0D131E] opacity-65" />
                  <div className="absolute inset-0 translate-x-1.5 translate-y-1.5 rounded-lg border border-white/15 bg-[#101725] opacity-80" />

                  {/* Main Sealed Foil Pack Back */}
                  <div
                    className="pack-float relative w-full h-full rounded-lg border-2 bg-gradient-to-br from-[#161E2E] via-[#0D121C] to-[#080B12] p-5 flex flex-col justify-between overflow-hidden shadow-2xl transition-transform duration-200 group-hover:scale-[1.03]"
                    style={{
                      borderColor: accentHex,
                      boxShadow: `0 18px 45px -12px ${accentHex}44`,
                    }}
                  >
                    <div
                      className="pointer-events-none absolute -top-12 -right-12 w-40 h-40 rounded-full blur-2xl opacity-25"
                      style={{ backgroundColor: accentHex }}
                    />
                    <div
                      className="pointer-events-none absolute inset-0 opacity-15"
                      style={{
                        backgroundImage:
                          "repeating-linear-gradient(-35deg, rgba(255,255,255,0.14) 0px, rgba(255,255,255,0.14) 1px, transparent 1px, transparent 10px)",
                      }}
                    />

                    <div className="relative z-10 flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-slate-300">
                      <span>TOP DRIVERS</span>
                      <span style={{ color: accentHex }}>{orderedCards.length} KARIET</span>
                    </div>

                    <div className="relative z-10 my-auto flex flex-col items-center gap-3">
                      <div
                        className="w-16 h-16 rounded-full border-2 flex items-center justify-center bg-[#090D15]/90"
                        style={{ borderColor: accentHex }}
                      >
                        <Sparkles className="w-7 h-7" style={{ color: accentHex }} />
                      </div>
                      <div>
                        <div className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-white leading-none">
                          {packName}
                        </div>
                        <div className="mt-1.5 font-mono text-[11px] text-slate-400">
                          Od najslabšej po top kartu
                        </div>
                      </div>
                    </div>

                    <div className="relative z-10 pt-3 border-t border-white/10">
                      <span
                        className="inline-flex w-full items-center justify-center rounded-sm px-3 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 transition-opacity group-hover:opacity-95"
                        style={{ backgroundColor: accentHex }}
                      >
                        Otvoriť balíček
                      </span>
                    </div>
                  </div>
                </button>

                <p className="font-mono text-xs text-slate-400">
                  Klikni na balíček a postupne otáčaj kartu po karte.
                </p>
              </div>
            ) : currentCard ? (
              <div className="w-full max-w-[300px] sm:max-w-[320px] flex flex-col items-center gap-4">
                {/* Step indicator */}
                <div className="flex items-center justify-between w-full text-xs font-mono">
                  <span className="text-slate-400">
                    Karta <strong className="text-white">{activeIdx + 1}</strong> /{" "}
                    {orderedCards.length}
                  </span>
                  {isFlipped ? (
                    <span className={`font-bold uppercase ${currentTier.text}`}>
                      {currentCard.rarity} · RQ {currentCard.rq}
                    </span>
                  ) : (
                    <span className="text-amber-300 animate-pulse">Otáčanie...</span>
                  )}
                </div>

                {/* 3D Card Flip Container */}
                <div className="pack-perspective w-full">
                  <div
                    key={activeIdx}
                    className={`pack-card-inner w-full ${isFlipped ? "is-flipped" : ""} ${
                      isHighTension ? "pack-teaser-shake" : ""
                    }`}
                  >
                    {/* Card Back (face down before flip completes) */}
                    <div
                      className={`pack-card-face pack-card-back absolute inset-0 rounded-md border-2 bg-gradient-to-br from-[#141C2B] via-[#0B1019] to-[#070A10] p-4 flex flex-col items-center justify-between overflow-hidden ${
                        isFlipped ? "pointer-events-none" : ""
                      }`}
                      style={{
                        borderColor: isHighTension ? currentTier.barHex : accentHex,
                        boxShadow: isHighTension
                          ? `0 0 34px ${currentTier.barHex}55`
                          : `0 12px 30px -10px ${accentHex}33`,
                      }}
                    >
                      <div
                        className="pointer-events-none absolute inset-0 opacity-20"
                        style={{
                          backgroundImage:
                            "repeating-linear-gradient(45deg, rgba(255,255,255,0.12) 0px, rgba(255,255,255,0.12) 1px, transparent 1px, transparent 9px)",
                        }}
                      />
                      <div className="relative z-10 w-full flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-slate-400">
                        <span>TOP DRIVERS</span>
                        <span>
                          K{activeIdx + 1}/{orderedCards.length}
                        </span>
                      </div>
                      <div className="relative z-10 flex flex-col items-center gap-2 text-center">
                        <div
                          className="w-14 h-14 rounded-full border flex items-center justify-center bg-black/40"
                          style={{
                            borderColor: isHighTension ? currentTier.barHex : accentHex,
                          }}
                        >
                          <Sparkles
                            className="w-6 h-6"
                            style={{
                              color: isHighTension ? currentTier.barHex : accentHex,
                            }}
                          />
                        </div>
                        <span className="font-display text-2xl font-extrabold uppercase tracking-wider text-white">
                          {isLastCard ? "Finálna karta" : `Karta #${activeIdx + 1}`}
                        </span>
                      </div>
                      <div className="relative z-10 font-mono text-[10px] uppercase tracking-widest text-slate-400">
                        {packName}
                      </div>
                    </div>

                    {/* Card Front (Full CarCard) */}
                    <div
                      className={`pack-card-face pack-card-front w-full ${
                        isFlipped ? "" : "pointer-events-none"
                      }`}
                      style={
                        isFlipped
                          ? {
                              boxShadow: `0 0 32px -6px ${currentTier.barHex}66`,
                            }
                          : undefined
                      }
                    >
                      <CarCard
                        car={currentCard}
                        settings={settings}
                        onClick={isFlipped ? handleAdvance : undefined}
                        actionLabel={
                          isFlipped
                            ? isLastCard
                              ? "Dokončiť →"
                              : `Ďalšia (${activeIdx + 2}/${orderedCards.length}) →`
                            : undefined
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* Primary advance / close action */}
                <button
                  type="button"
                  onClick={handleAdvance}
                  disabled={!isFlipped}
                  className={`w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-sm text-xs font-bold uppercase tracking-wider transition-colors ${
                    isFlipped
                      ? "bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
                      : "bg-white/10 text-slate-500 cursor-wait"
                  }`}
                >
                  {!isFlipped ? (
                    <span>Odkrývanie karty...</span>
                  ) : isLastCard ? (
                    <span>Dokončiť a vrátiť sa</span>
                  ) : (
                    <>
                      <span>Otočiť ďalšiu kartu ({activeIdx + 2}/{orderedCards.length})</span>
                      <ChevronRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2 rounded-sm bg-amber-500 text-slate-950 text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Zavrieť
              </button>
            )}
          </div>

          {/* Right Sidebar: Vertical Stack of Revealed Cards (Top to Bottom) */}
          <aside className="border-t sm:border-t-0 sm:border-l border-white/10 bg-[#090D14] p-3 sm:p-4 flex flex-col gap-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 pb-1 border-b border-white/10">
              <span className="uppercase tracking-wider">Karty v balíčku</span>
              <span className="tabular-nums text-white font-semibold">
                {revealedCount}/{orderedCards.length}
              </span>
            </div>

            <div className="flex flex-col gap-2">
              {orderedCards.map((car, idx) => {
                const isRevealed =
                  phase === "revealing" &&
                  (idx < activeIdx || (idx === activeIdx && isFlipped));
                const isActive = phase === "revealing" && idx === activeIdx;
                const tier = RARITY_COLORS[car.rarity];

                if (!isRevealed) {
                  return (
                    <div
                      key={`${car.id}-slot-${idx}`}
                      className={`flex items-center justify-between gap-3 rounded-md border px-3 py-2.5 ${
                        isActive
                          ? "border-amber-400/50 bg-amber-500/10 text-amber-200"
                          : "border-white/10 bg-[#0E1420]/70 text-slate-500"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-[10px] font-bold w-5 text-center shrink-0">
                          K{idx + 1}
                        </span>
                        <Lock className="w-3.5 h-3.5 shrink-0 opacity-75" />
                        <span className="font-mono text-xs truncate">
                          {idx === orderedCards.length - 1
                            ? "Finálna karta (najvyššie RQ)"
                            : "Skrytá karta"}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] shrink-0">?</span>
                    </div>
                  );
                }

                return (
                  <div
                    key={`${car.id}-revealed-${idx}`}
                    className={`relative flex items-center gap-2.5 rounded-md border overflow-hidden pr-2.5 py-1.5 pl-0 transition-colors ${
                      isActive
                        ? "border-amber-400 bg-[#141B29]"
                        : "border-white/10 bg-[#0F1521]"
                    }`}
                  >
                    <div
                      className="w-1 self-stretch shrink-0"
                      style={{ backgroundColor: tier.barHex }}
                    />

                    <div className="w-14 h-10 rounded-sm bg-[#090C12] border border-white/10 overflow-hidden shrink-0 flex items-center justify-center">
                      {car.imageUrl && !thumbFailed[car.id] ? (
                        <img
                          src={car.imageUrl}
                          alt={`${car.make} ${car.model}`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setThumbFailed((prev) => ({ ...prev, [car.id]: true }))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full p-0.5">
                          <CarIllustration
                            bodyType={car.bodyType}
                            accentColor={car.accentColor}
                          />
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[10px] font-mono leading-none">
                        <span className="text-slate-500">K{idx + 1}</span>
                        <span className={`font-bold uppercase ${tier.text}`}>
                          {car.rarity}
                        </span>
                      </div>
                      <div className="text-xs font-bold text-white truncate mt-0.5">
                        {car.make} {car.model}
                      </div>
                      <div className="font-mono text-[10px] text-slate-400 tabular-nums truncate">
                        {formatSpeed(car.topSpeedMph, settings)} ·{" "}
                        {formatAccel0to100(car.accel0to60)} · H {car.handling} ·{" "}
                        {car.tyreType}
                      </div>
                    </div>

                    <div className="text-right shrink-0 pl-1">
                      <div className="font-mono text-[9px] uppercase text-slate-500 leading-none">
                        RQ
                      </div>
                      <div className="font-display text-lg font-extrabold leading-none text-white tabular-nums mt-0.5">
                        {car.rq}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6 border-t border-white/10 bg-[#101520] shrink-0">
          <span className="font-mono text-[11px] text-slate-400">
            Získané autá ({orderedCards.length}) sú bezpečne uložené na parkovisku.
          </span>
          <span className="font-mono text-[11px] text-slate-500">
            {phase === "sealed"
              ? "Klikni na balíček"
              : !isFlipped
                ? "Odkrývanie..."
                : isLastCard
                  ? "Klikni na kartu pre zatvorenie"
                  : "Klikni na kartu pre ďalšiu"}
          </span>
        </div>
      </div>
    </div>
  );
};
