import React, { useState } from "react";
import { ArrowRight, CheckCircle2, ClipboardCheck, Flag, Gift, Lock, PackageOpen, Shuffle, Trophy } from "lucide-react";
import { PackOpeningModal } from "../components/PackOpeningModal";
import { syncDailyMissions } from "../engine/dailyMissions";
import { countAvailableAdventDays, isAdventSeason } from "../engine/advent";
import { getCampaignStages, PACK_BY_ID, THEMATIC_CHALLENGES } from '../data/campaign';
import { useRaceSeries } from '../data/raceSeries';
import { countRaceContent } from '../engine/raceCounts';
import { CAR_CATALOG } from "../data/cars";
import { computeDeckRqSample, getLevelProgress } from "../engine/progression";
import { useGame } from "../state/gameContext";
import { AppRoute, CarSpec } from "../types/game";

interface MainMenuPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const MainMenuPage: React.FC<MainMenuPageProps> = ({ onNavigate }) => {
  const { profile, randomRaceUnlocked, adventDays, claimDailyMission } = useGame();
  const { data: series = [], isPending: seriesPending, error: seriesError } = useRaceSeries();
  const counts = countRaceContent(getCampaignStages(), THEMATIC_CHALLENGES, series, profile.completedCampaignIds, profile.completedChallengeIds);
  const adventNow = new Date();
  const dailyState = syncDailyMissions(profile.dailyMissions, adventNow);
  const [dailyRewardPack, setDailyRewardPack] = useState<{ name: string; cards: CarSpec[] } | null>(null);
  const [dailyBannerMsg, setDailyBannerMsg] = useState<string>("");
  const adventOpen = isAdventSeason(adventNow);
  const adventWaiting = countAvailableAdventDays(profile, adventDays, adventNow);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [campaignImgFailed, setCampaignImgFailed] = useState(false);
  const progressToUnlock = Math.min(10, profile.matchesPlayed);
  const lvlInfo = getLevelProgress(profile.xp ?? 0);
  const deckRqSample = computeDeckRqSample(profile.garage, profile.rqLevel);

  const handleLink = (e: React.MouseEvent<HTMLAnchorElement>, route: AppRoute) => {
    e.preventDefault();
    onNavigate(route);
  };

  return (
    <div className="space-y-6">
      {/* Full-Bleed Atmospheric Paddock Hero */}
      <section className="relative rounded-lg border border-white/10 bg-[#0B0F17] overflow-hidden min-h-[340px] sm:min-h-[390px] flex flex-col justify-between">
        {!heroImgFailed ? (
          <img
            src="/images/hero_paddock_garage_1795615863310.jpg"
            alt="Motorsport paddock garáž so športovým kupé"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#0B101A] via-[#131B2A] to-[#1E1409]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-[#080A0F] via-[#080A0F]/85 to-[#080A0F]/25" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080A0F] via-transparent to-black/25" />

        <div className="relative z-10 p-6 sm:p-10 max-w-2xl space-y-4">
          <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-amber-400 font-semibold">
            Taktická automobilová simulácia · 5-kolové duely
          </div>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold uppercase text-white leading-[0.98] tracking-tight text-balance">
            Zostav tím pod RQ limit a ovládni trať správnou stratégiou
          </h1>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
            Každý zápas tvorí 5 samostatných súbojov 1v1. Sleduj povrch trate, dážď, sneh aj
            spomaľovače v meste, priraď vhodné autá zo svojej garáže a dolaď výkon lineárnym
            tuningom motora, hmotnosti a podvozku.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <a
              href="/campaign.php"
              onClick={(e) => handleLink(e, "/campaign.php")}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-sm bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-bold uppercase tracking-wider transition-colors whitespace-nowrap"
            >
              Spustiť Kampaň
              <ArrowRight className="w-4 h-4" />
            </a>
            <a
              href="/garage.php"
              onClick={(e) => handleLink(e, "/garage.php")}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-sm border border-white/20 bg-[#0C1018]/85 hover:bg-white/10 text-white text-xs sm:text-sm font-semibold uppercase tracking-wider transition-colors whitespace-nowrap"
            >
              Otvoriť Garáž ({profile.garage.length})
            </a>
          </div>
        </div>

        <div className="relative z-10 px-6 sm:px-10 py-3 border-t border-white/10 bg-[#080A0F]/80 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-300">
          <span>
            {CAR_CATALOG.length} VOZIDIEL V KATALÓGU · 14 ARCHETYPOV TRATÍ · METRICKÁ TELEMETRIA
          </span>
          <span className="text-amber-400 font-semibold">3D FYZIKÁLNA SIMULÁCIA</span>
        </div>
      </section>

      {adventOpen && (
        <a
          href="/advent.php"
          onClick={(e) => handleLink(e, "/advent.php")}
          className="group rounded-lg border border-rose-400/40 hover:border-rose-300 bg-linear-to-r from-[#3A0E16] via-[#1A1118] to-[#0E1B14] px-4 sm:px-6 py-3.5 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 sm:gap-4 transition-colors"
        >
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-sm bg-rose-500/20 border border-rose-400/40 shrink-0">
            <Gift className="w-5 h-5 text-rose-200" />
          </span>
          <span className="min-w-0">
            <span className="block font-display text-lg sm:text-xl font-extrabold uppercase text-white truncate">
              Adventný kalendár
            </span>
            <span className="block text-xs text-slate-300 truncate">
              {adventWaiting > 0
                ? `Čakajú na teba neotvorené okienka: ${adventWaiting}`
                : "Dnešné okienko je otvorené. Ďalšia odmena príde zajtra."}
            </span>
          </span>
          <span className="font-mono text-xs font-semibold text-rose-200 whitespace-nowrap shrink-0">
            Otvoriť →
          </span>
        </a>
      )}

      {/* Unified Pit-Wall 4-Column Stat Strip */}
      <section className="rounded-lg border border-white/10 bg-[#0E131B] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-white/10 tabular-nums">
        <div className="p-4 sm:p-5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Herná mena (Cash)
          </div>
          <div className="font-mono text-2xl sm:text-3xl font-bold text-amber-400 mt-1">
            ${profile.cash.toLocaleString("sk-SK")}
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-slate-400">
            <span>Level {lvlInfo.level} · RQ Strop</span>
            {!lvlInfo.isMaxRq && (
              <span className="text-sky-400">→ {lvlInfo.nextLevelRqLimit} RQ</span>
            )}
          </div>
          <div className="font-mono text-2xl sm:text-3xl font-bold text-white mt-1">
            {deckRqSample} / {profile.rqLevel} <span className="text-sm text-slate-400">RQ</span>
          </div>
          {!lvlInfo.isMaxRq && (
            <div className="mt-2 flex items-center gap-2">
              <div className="h-1 flex-1 bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-sky-400 transition-all"
                  style={{ width: `${lvlInfo.progressPct}%` }}
                />
              </div>
              <span className="text-[10px] font-mono text-slate-400">
                {lvlInfo.currentLevelXp}/{lvlInfo.nextLevelXp} XP
              </span>
            </div>
          )}
        </div>

        <div className="p-4 sm:p-5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Odohraté zápasy
          </div>
          <div className="font-mono text-2xl sm:text-3xl font-bold text-white mt-1">
            {randomRaceUnlocked ? (
              <span className="text-emerald-400">{profile.matchesPlayed} · Odomknuté</span>
            ) : (
              <span>{progressToUnlock} / 10</span>
            )}
          </div>
        </div>

        <div className="p-4 sm:p-5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
            Vozidlá v garáži
          </div>
          <div className="font-mono text-2xl sm:text-3xl font-bold text-white mt-1">
            {profile.garage.length} áut
          </div>
        </div>
      </section>

      {/* Daily Missions Panel */}
      <section className="rounded-lg border border-white/10 bg-[#0E131B] p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-amber-400" />
            <h2 className="font-display text-xl font-bold uppercase tracking-wide text-white">
              Denné úlohy ({dailyState.dateKey})
            </h2>
          </div>
          <span className="font-mono text-xs text-slate-400">
            Splnené: {dailyState.missions.filter((m) => m.claimed).length} / {dailyState.missions.length} · Obnovia sa o polnoci
          </span>
        </div>

        {dailyBannerMsg && (
          <div className="rounded-sm border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300 font-medium">
            {dailyBannerMsg}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {dailyState.missions.map((mission) => {
            const pct = Math.min(100, Math.round((mission.progress / Math.max(1, mission.target)) * 100));
            const ready = !mission.claimed && mission.progress >= mission.target;
            const packMeta = mission.rewardPackId ? PACK_BY_ID[mission.rewardPackId] : null;
            return (
              <div
                key={mission.id}
                className={`rounded-md border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                  mission.claimed
                    ? "border-emerald-500/25 bg-emerald-950/15 opacity-75"
                    : ready
                      ? "border-amber-400/70 bg-amber-500/10"
                      : "border-white/10 bg-[#080B10]"
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-display text-base font-bold uppercase text-white leading-tight">
                      {mission.title}
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-300 tabular-nums shrink-0">
                      {mission.progress}/{mission.target}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{mission.description}</p>
                </div>

                <div className="space-y-2.5">
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        mission.claimed ? "bg-emerald-400" : ready ? "bg-amber-400" : "bg-sky-400"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                      <span className="px-1.5 py-0.5 rounded-sm bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold">
                        +${mission.rewardCash.toLocaleString("sk-SK")}
                      </span>
                      {packMeta && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-sky-500/15 text-sky-300 border border-sky-500/30 font-semibold">
                          <PackageOpen className="w-3 h-3" />
                          {packMeta.name}
                        </span>
                      )}
                    </div>

                    {mission.claimed ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Vyzdvihnuté
                      </span>
                    ) : ready ? (
                      <button
                        type="button"
                        onClick={() => {
                          const grant = claimDailyMission(mission.id);
                          if (!grant) return;
                          setDailyBannerMsg(
                            grant.packName
                              ? `Odmena vyzdvihnutá: +${grant.cashEarned.toLocaleString("sk-SK")} a ${grant.packName}!`
                              : `Odmena vyzdvihnutá: +${grant.cashEarned.toLocaleString("sk-SK")}!`
                          );
                          if (grant.cars.length > 0) {
                            setDailyRewardPack({
                              name: grant.packName ?? "Denný balíček",
                              cards: grant.cars,
                            });
                          }
                        }}
                        className="px-2.5 py-1 rounded-sm bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-colors"
                      >
                        Vyzdvihnúť
                      </button>
                    ) : (
                      <span className="text-[11px] font-mono text-slate-500">Prebieha</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {dailyRewardPack && (
        <PackOpeningModal
          packName={dailyRewardPack.name}
          cards={dailyRewardPack.cards}
          settings={profile.settings}
          onClose={() => setDailyRewardPack(null)}
        />
      )}

      {/* Asymmetric Race Mode Grid */}
      <section className="space-y-3.5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
            Výber herného režimu
          </h2>
          <span className="font-mono text-xs text-slate-400">
            Kampaň: {counts.campaignCompleted} / {counts.campaignTotal} závodov
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Featured Campaign Block */}
          <a
            href="/campaign.php"
            onClick={(e) => handleLink(e, "/campaign.php")}
            className="lg:col-span-6 group relative rounded-lg border border-white/10 hover:border-amber-400/70 bg-[#0E131B] overflow-hidden p-6 flex flex-col justify-between gap-6 transition-colors min-h-[220px]"
          >
            {!campaignImgFailed && (
              <img
                src="/images/track_aerial_circuit_1795615865105.jpg"
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                onError={() => setCampaignImgFailed(true)}
                className="absolute inset-0 w-full h-full object-cover opacity-25 group-hover:opacity-35 transition-opacity"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-r from-[#0B0F17] via-[#0B0F17]/90 to-[#0B0F17]/65" />

            <div className="relative z-10 space-y-2.5">
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-amber-400">
                <span>Základný singleplayer · {counts.regionTotal} regióny</span>
                <Flag className="w-4 h-4" />
              </div>
              <h3 className="font-display text-3xl font-extrabold uppercase text-white group-hover:text-amber-300 transition-colors">
                Kampaň (USA · Európa · Ázia)
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed max-w-md">
                {counts.campaignTotal} závodov v {counts.regionTotal} svetových regiónoch. Získavaj Cash a prvé balíčky kariet za
                víťazstvo v každom regióne.
              </p>
            </div>

            <div className="relative z-10 space-y-2 pt-3 border-t border-white/10">
              <div className="h-1 bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-amber-400"
                  style={{ width: `${(counts.campaignCompleted / Math.max(1, counts.campaignTotal)) * 100}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs font-mono font-semibold text-amber-400">
                <span>{counts.campaignCompleted} / {counts.campaignTotal} dokončených</span>
                <span>Vstúpiť →</span>
              </div>
            </div>
          </a>

          {/* Thematic Challenges Block */}
          <a
            href="/challenges.php"
            onClick={(e) => handleLink(e, "/challenges.php")}
            className="lg:col-span-3 group rounded-lg border border-white/10 hover:border-sky-400/70 bg-[#0E131B] p-6 flex flex-col justify-between gap-5 transition-colors"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-sky-400">
                <span>Špeciálne série · {seriesPending ? "…" : counts.themeTotal} tém</span>
                <Trophy className="w-4 h-4" />
              </div>
              <h3 className="font-display text-2xl font-extrabold uppercase text-white group-hover:text-sky-300 transition-colors">
                Tematické výzvy
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Súboje s prísnymi vstupnými podmienkami: 90s JDM Legendy, Expedícia 4x4, Mušia váha
                či Mestský šprint.
              </p>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-white/10 text-xs font-mono font-semibold text-sky-400">
              <span>{seriesError ? "Počty nedostupné" : seriesPending ? "Načítavam počty…" : `${counts.thematicCompleted} / ${counts.thematicTotal} splnených závodov`}</span>
              <span>Vstúpiť →</span>
            </div>
          </a>

          {/* Random Race Block */}
          <a
            href="/random_race.php"
            onClick={(e) => handleLink(e, "/random_race.php")}
            className={`lg:col-span-3 group rounded-lg border p-6 flex flex-col justify-between gap-5 transition-colors ${
              randomRaceUnlocked
                ? "border-emerald-500/40 hover:border-emerald-400 bg-[#0D1615]"
                : "border-white/10 bg-[#0C1017] opacity-85 hover:border-white/25"
            }`}
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider">
                <span
                  className={
                    randomRaceUnlocked ? "text-emerald-400 font-semibold" : "text-slate-400"
                  }
                >
                  {randomRaceUnlocked ? "Odomknuté" : `Zamknuté (${progressToUnlock}/10)`}
                </span>
                {randomRaceUnlocked ? (
                  <Shuffle className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Lock className="w-4 h-4 text-slate-500" />
                )}
              </div>
              <h3 className="font-display text-2xl font-extrabold uppercase text-white">
                Náhodný závod
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                5 úrovní obtiažnosti (Peaceful až Impossible). Algoritmicky vygenerovaných 5 tratí a
                súper podľa tvojho RQ.
              </p>
            </div>
            <div className="pt-3 border-t border-white/10 space-y-2">
              {!randomRaceUnlocked ? (
                <>
                  <div className="h-1 w-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-amber-500"
                      style={{ width: `${progressToUnlock * 10}%` }}
                    />
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Odohraj ešte {10 - progressToUnlock} zápasov v Kampani alebo Výzvach
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-between text-xs font-mono font-semibold text-emerald-400">
                  <span>{profile.randomRaceWins} výhier</span>
                  <span>Generovať →</span>
                </div>
              )}
            </div>
          </a>
        </div>
      </section>
    </div>
  );
};