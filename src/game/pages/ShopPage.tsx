import React, { useState } from "react";
import { PackageOpen } from "lucide-react";
import { PackOpeningModal } from "../components/PackOpeningModal";
import { CARD_PACKS } from "../data/campaign";
import { RARITY_COLORS, RARITY_ORDER } from "../data/cars";
import { soundEngine } from "../engine/audio";
import { useGame } from "../state/gameContext";
import { CarSpec, RarityTier } from "../types/game";

function computePackAverageOdds(
  slots: Partial<Record<RarityTier, number>>[],
): [RarityTier, number][] {
  const totals: Partial<Record<RarityTier, number>> = {};
  const count = Math.max(1, slots.length);
  for (const slot of slots) {
    for (const [rarity, pct] of Object.entries(slot) as [RarityTier, number][]) {
      if (pct > 0) {
        totals[rarity] = (totals[rarity] ?? 0) + pct / count;
      }
    }
  }
  return RARITY_ORDER.filter((r) => (totals[r] ?? 0) > 0).map((r) => [
    r,
    Math.round((totals[r] ?? 0) * 100) / 100,
  ]);
}

export const ShopPage: React.FC = () => {
  const { profile, buyPack } = useGame();
  const [openedPack, setOpenedPack] = useState<{ name: string; cards: CarSpec[] } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [packImgFailed, setPackImgFailed] = useState(false);

  const handleBuy = (packId: string, packName: string) => {
    setErrorMsg(null);
    const res = buyPack(packId);
    if (!res.ok) {
      setErrorMsg(res.error ?? "Nákup zlyhal.");
      return;
    }
    soundEngine.playPackReveal(profile.settings.soundEnabled);
    setOpenedPack({ name: packName, cards: res.cars });
  };

  return (
    <div className="space-y-6">
      {/* Full-Bleed Carbon Fiber Paddock Store Banner */}
      <div className="relative rounded-lg border border-white/10 bg-[#0D1119] overflow-hidden min-h-[210px] flex flex-col justify-between">
        {!packImgFailed && (
          <img
            src="/images/pack_carbon_fiber_1795615865325.jpg"
            alt="Carbon Fiber zberateľský balíček kariet"
            referrerPolicy="no-referrer"
            onError={() => setPackImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-50"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#080A0F] via-[#080A0F]/85 to-[#080A0F]/35" />
        <div className="relative z-10 p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-400 font-semibold">
              Zberateľské balíčky kariet · Transparentné šance
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-white">
              Obchod s balíčkami (Card Packs)
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Rozšír svoju garáž o špecialistov na sneh, blato, drag či okruhy. Každý balíček
              obsahuje 5 kariet ťahaných so stúpajúcim RQ a garantovanou minimálnou triedou pre
              poslednú kartu.
            </p>
          </div>
          <div className="shrink-0 border border-white/15 bg-[#080A0F]/85 px-4 py-3 rounded-sm tabular-nums">
            <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
              Dostupný Cash
            </div>
            <div className="font-mono text-2xl font-bold text-amber-400">
              ${profile.cash.toLocaleString("sk-SK")}
            </div>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-md border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">
          {errorMsg}
        </div>
      )}

      {/* Pack Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {CARD_PACKS.map((pack) => {
          const canAfford = profile.cash >= pack.price;
          const slots: Partial<Record<RarityTier, number>>[] =
            pack.slotOdds && pack.slotOdds.length > 0
              ? pack.slotOdds
              : Array.from({ length: pack.cardCount }, () => pack.odds);
          const avgOdds = computePackAverageOdds(slots);

          return (
            <div
              key={pack.id}
              className="rounded-lg border border-white/10 bg-[#0E131B] overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="h-1 w-full" style={{ backgroundColor: pack.accentColor }} />
                <div className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div
                        className="font-mono text-[10px] uppercase tracking-wider font-semibold"
                        style={{ color: pack.accentColor }}
                      >
                        {pack.cardCount} kariet · Min. {pack.guaranteedMinRarity}
                      </div>
                      <h2 className="font-display text-2xl font-extrabold uppercase text-white mt-0.5">
                        {pack.name}
                      </h2>
                    </div>
                    <span className="font-mono text-lg font-bold text-white tabular-nums shrink-0">
                      ${pack.price.toLocaleString("sk-SK")}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">{pack.subtitle}</p>
                  {typeof pack.maxLegendaries === "number" && pack.maxLegendaries > 0 && (
                    <div className="font-mono text-[11px] text-amber-300">
                      Max. {pack.maxLegendaries}× Legendary v jednom balíčku
                    </div>
                  )}

                  {/* Per-Card K1-K5 Visual Drop Odds Chart */}
                  <div className="pt-3 border-t border-white/10 space-y-3">
                    <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                      <span>Šance kariet K1 → K{slots.length}</span>
                      <span>100% / karta</span>
                    </div>

                    {/* Rarity Color Legend */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-mono">
                      {avgOdds.map(([rarity]) => {
                        const meta = RARITY_COLORS[rarity];
                        return (
                          <span key={rarity} className="inline-flex items-center gap-1.5">
                            <span
                              className="w-2 h-2 shrink-0"
                              style={{ backgroundColor: meta?.barHex ?? "#94A3B8" }}
                            />
                            <span className={meta?.text ?? "text-slate-300"}>{rarity}</span>
                          </span>
                        );
                      })}
                    </div>

                    {/* 5 Stacked Horizontal Bars Driven Directly by K1..K5 */}
                    <div className="space-y-2 tabular-nums">
                      {slots.map((slot, sIdx) => {
                        const entries = RARITY_ORDER.filter((r) => (slot[r] ?? 0) > 0).map(
                          (r) => [r, slot[r] ?? 0] as [RarityTier, number],
                        );
                        const isLastSlot = sIdx === slots.length - 1;
                        return (
                          <div key={sIdx} className="space-y-1">
                            <div className="flex items-baseline justify-between gap-2 text-[10px] font-mono">
                              <span
                                className={
                                  isLastSlot
                                    ? "font-bold text-amber-300 shrink-0"
                                    : "text-slate-400 shrink-0"
                                }
                              >
                                K{sIdx + 1}
                                {isLastSlot ? ` · Min. ${pack.guaranteedMinRarity}` : ""}
                              </span>
                              <span className="text-right text-slate-200 leading-snug">
                                {entries.map(([r, p], idx) => (
                                  <React.Fragment key={r}>
                                    {idx > 0 && <span className="text-slate-500"> · </span>}
                                    <span className={RARITY_COLORS[r]?.text ?? "text-slate-300"}>
                                      {r}
                                    </span>{" "}
                                    <span>{p}%</span>
                                  </React.Fragment>
                                ))}
                              </span>
                            </div>
                            <div className="h-2 w-full bg-white/5 overflow-hidden flex">
                              {entries.map(([rarity, pct]) => (
                                <div
                                  key={rarity}
                                  style={{
                                    width: `${pct}%`,
                                    backgroundColor: RARITY_COLORS[rarity]?.barHex ?? "#94A3B8",
                                  }}
                                  title={`K${sIdx + 1} · ${rarity}: ${pct}%`}
                                />
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-2 border-t border-white/10 text-[10px] font-mono text-slate-400 tabular-nums leading-relaxed">
                      Priemer na 1 kartu (z {slots.length}):{" "}
                      {avgOdds.map(([r, p]) => `${r} ${p}%`).join(" · ")}
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-5 pb-5">
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => handleBuy(pack.id, pack.name)}
                  className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                    canAfford
                      ? "bg-amber-500 hover:bg-amber-400 text-slate-950"
                      : "bg-white/5 text-slate-500 border border-white/10 cursor-not-allowed"
                  }`}
                >
                  <PackageOpen className="w-4 h-4" />
                  {canAfford ? "Kúpiť a otvoriť balíček" : "Nedostatok Cash"}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {openedPack && (
        <PackOpeningModal
          packName={openedPack.name}
          cards={openedPack.cards}
          settings={profile.settings}
          onClose={() => setOpenedPack(null)}
        />
      )}
    </div>
  );
};