import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, PackageOpen } from "lucide-react";
import { PackOpeningModal } from "../components/PackOpeningModal";
import { CARD_PACKS } from "../data/campaign";
import { RARITY_COLORS, RARITY_ORDER } from "../data/cars";
import { useGame } from "../state/gameContext";
import { CarSpec, PackCategory, RarityTier } from "../types/game";

type ShopFilterTab = "all" | PackCategory;

const SHOP_TABS: Array<{ id: ShopFilterTab; label: string }> = [
  { id: "all", label: "Všetky" },
  { id: "base", label: "Základné" },
  { id: "tires", label: "Pneumatiky & Trate" },
  { id: "regions", label: "Regióny" },
  { id: "special", label: "Špeciálne" },
];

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
  const [activeTab, setActiveTab] = useState<ShopFilterTab>("all");
  const [expandedOdds, setExpandedOdds] = useState<Record<string, boolean>>({});
  const [openedPack, setOpenedPack] = useState<{
    name: string;
    cards: CarSpec[];
    accentColor?: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [packImgFailed, setPackImgFailed] = useState(false);

  const visiblePacks = useMemo(() => {
    if (activeTab === "all") return CARD_PACKS;
    return CARD_PACKS.filter((p) => (p.category ?? "base") === activeTab);
  }, [activeTab]);

  const tabCounts = useMemo(() => {
    const counts: Record<ShopFilterTab, number> = {
      all: CARD_PACKS.length,
      base: 0,
      tires: 0,
      regions: 0,
      special: 0,
    };
    for (const pack of CARD_PACKS) {
      const cat = pack.category ?? "base";
      counts[cat]++;
    }
    return counts;
  }, []);

  const handleBuy = (packId: string, packName: string, accentColor?: string) => {
    setErrorMsg(null);
    const res = buyPack(packId);
    if (!res.ok) {
      setErrorMsg(res.error ?? "Nákup zlyhal.");
      return;
    }
    setOpenedPack({ name: packName, cards: res.cars, accentColor });
  };

  const toggleOddsDetail = (packId: string) =>
    setExpandedOdds((prev) => ({ ...prev, [packId]: !prev[packId] }));

  return (
    <div className="space-y-6">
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
              Zberateľské balíčky kariet · Základné, Pneu &amp; Regióny
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-white">
              Obchod s balíčkami (Card Packs)
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Vyber si základné balíčky alebo cielené špeciály podľa pneumatík, pohonu, dekády a
              regiónu (USA, UK, Európa, Ázia). Tematické balíčky garantujú 1 cielenú kartu na K4 (60
              %) alebo K5 (40 %).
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

      <div className="flex flex-wrap items-center gap-2">
        {SHOP_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-sm text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap border ${
                active
                  ? "bg-amber-500 text-slate-950 border-amber-400"
                  : "bg-[#0E131B] text-slate-300 border-white/10 hover:border-white/25 hover:text-white"
              }`}
            >
              {tab.label} ({tabCounts[tab.id]})
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div className="rounded-md border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {visiblePacks.map((pack) => {
          const canAfford = profile.cash >= pack.price;
          const slots: Partial<Record<RarityTier, number>>[] =
            pack.slotOdds && pack.slotOdds.length > 0
              ? pack.slotOdds
              : Array.from({ length: pack.cardCount }, () => pack.odds);
          const avgOdds = computePackAverageOdds(slots);
          const showDetail = Boolean(expandedOdds[pack.id]);

          return (
            <div
              key={pack.id}
              className="rounded-lg border border-white/10 bg-[#0E131B] overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="h-1 w-full" style={{ backgroundColor: pack.accentColor }} />
                <div className="p-5 space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div
                        className="font-mono text-[10px] uppercase tracking-wider font-semibold"
                        style={{ color: pack.accentColor }}
                      >
                        {pack.cardCount} kariet · Min. {pack.guaranteedMinRarity}
                      </div>
                      <h2 className="font-display text-2xl font-extrabold uppercase text-white mt-0.5 leading-tight">
                        {pack.name}
                      </h2>
                    </div>
                    <span className="font-mono text-lg font-bold text-white tabular-nums shrink-0">
                      ${pack.price.toLocaleString("sk-SK")}
                    </span>
                  </div>

                  {pack.filterLabel && (
                    <div className="inline-flex items-center rounded-sm border border-white/15 bg-white/5 px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-200">
                      {pack.filterLabel}
                    </div>
                  )}

                  <p className="text-xs text-slate-400 leading-relaxed">{pack.subtitle}</p>
                  {typeof pack.maxLegendaries === "number" && pack.maxLegendaries > 0 && (
                    <div className="font-mono text-[11px] text-amber-300">
                      Max. {pack.maxLegendaries}× Legendary v jednom balíčku
                    </div>
                  )}

                  <div className="pt-3 border-t border-white/10 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-mono tabular-nums">
                      {avgOdds.map(([rarity, pct]) => {
                        const meta = RARITY_COLORS[rarity];
                        return (
                          <span key={rarity} className="inline-flex items-center gap-1">
                            <span
                              className="w-2 h-2 shrink-0"
                              style={{ backgroundColor: meta?.barHex ?? "#94A3B8" }}
                            />
                            <span className={meta?.text ?? "text-slate-300"}>{rarity}</span>
                            <span className="text-slate-400">{pct}%</span>
                          </span>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleOddsDetail(pack.id)}
                      className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-400 hover:text-white transition-colors cursor-pointer"
                    >
                      {showDetail ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                      {showDetail ? "Skryť šance K1–K5" : "Detail šancí kariet K1 → K5"}
                    </button>

                    {showDetail && (
                      <div className="space-y-2 tabular-nums pt-1">
                        {slots.map((slot, sIdx) => {
                          const entries = RARITY_ORDER.filter((r) => (slot[r] ?? 0) > 0).map(
                            (r) => [r, slot[r] ?? 0] as [RarityTier, number],
                          );
                          const isLastSlot = sIdx === slots.length - 1;
                          const themeSlotPct = pack.themedSlotWeights?.[sIdx];
                          return (
                            <div key={sIdx} className="space-y-1">
                              <div className="flex items-baseline justify-between gap-2 text-[10px] font-mono">
                                <span
                                  className={
                                    isLastSlot
                                      ? "text-amber-300 font-semibold shrink-0"
                                      : themeSlotPct
                                        ? "text-sky-300 font-semibold shrink-0"
                                        : "text-slate-400 shrink-0"
                                  }
                                >
                                  Karta {sIdx + 1}
                                  {isLastSlot ? " ★" : ""}
                                  {themeSlotPct ? ` · ${themeSlotPct}% téma` : ""}
                                </span>
                                <span className="text-slate-300 text-right leading-tight">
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
                    )}
                  </div>
                </div>
              </div>

              <div className="px-5 pb-5">
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => handleBuy(pack.id, pack.name, pack.accentColor)}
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
          packAccentColor={openedPack.accentColor}
          settings={profile.settings}
          onClose={() => setOpenedPack(null)}
        />
      )}
    </div>
  );
};
