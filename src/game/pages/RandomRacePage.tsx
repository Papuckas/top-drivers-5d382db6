import React, { useState } from "react";
import { Lock, Shuffle, Play, AlertCircle } from "lucide-react";
import { RaceMatchFlow } from "../components/RaceMatchFlow";
import { AI_RQ_CAP, DIFFICULTY_CONFIGS } from "../engine/randomizer";
import { rqPerCar } from '../engine/raceBudget';
import { useGame } from "../state/gameStore";
import { AppRoute, DifficultyLevel, RaceScenario } from "../types/game";

interface RandomRacePageProps {
  onNavigate: (route: AppRoute) => void;
}

export const RandomRacePage: React.FC<RandomRacePageProps> = ({ onNavigate }) => {
  const { profile, randomRaceUnlocked, startRandomRace } = useGame();
  const [activeScenario, setActiveScenario] = useState<RaceScenario | null>(
    () => profile.activeRandomScenario,
  );

  const handleLaunchDifficulty = (diff: DifficultyLevel) => {
    const scenario = startRandomRace(diff);
    setActiveScenario(scenario);
  };

  if (!randomRaceUnlocked) {
    const remaining = Math.max(0, 10 - profile.matchesPlayed);
    return (
      <div className="max-w-2xl mx-auto rounded-lg border border-white/10 bg-[#0E131B] p-8 text-center space-y-5 mt-6">
        <div className="w-12 h-12 rounded-sm border border-white/15 bg-[#080A0F] flex items-center justify-center mx-auto text-amber-400">
          <Lock className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <div className="text-xs font-mono uppercase tracking-wider text-amber-400">
            Progres odomknutia: {profile.matchesPlayed} / 10 zápasov
          </div>
          <h1 className="font-display text-3xl font-extrabold uppercase text-white">
            Režim Random Race je zatiaľ uzamknutý
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            Aby si mal v garáži dostatok vozidiel rôznych typov a povrchov, Random Race sa odomkne
            po odohratí minimálne 10 zápasov v základnom singleplayeri (Kampaň alebo Výzvy). Zostáva
            ti ešte <strong className="text-white">{remaining}</strong> zápasov.
          </p>
        </div>

        <div className="h-2 w-full max-w-md mx-auto bg-white/10 overflow-hidden">
          <div
            className="h-full bg-amber-500"
            style={{ width: `${Math.min(100, profile.matchesPlayed * 10)}%` }}
          />
        </div>

        <div className="pt-2">
          <a
            href="/campaign.php"
            onClick={(e) => {
              e.preventDefault();
              onNavigate("/campaign.php");
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-sm bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold uppercase tracking-wider transition-colors"
          >
            Prejsť do Kampane a Výziev
          </a>
        </div>
      </div>
    );
  }

  if (activeScenario) {
    return (
      <RaceMatchFlow
        scenario={activeScenario}
        onExit={() => setActiveScenario(null)}
        onPlayAgain={() => {
          const next = startRandomRace(activeScenario.difficulty ?? "Medium");
          setActiveScenario(next);
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-emerald-400 font-semibold">
            Režim odomknutý · Výhier: {profile.randomRaceWins}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-white mt-1">
            Náhodný závod (Random Race)
          </h1>
          <p className="text-sm text-slate-300 mt-1 max-w-2xl">
            Vyber si náročnosť série 5 tratí. Obtiažnosť automaticky nastavuje strop RQ súpera aj
            podiel mokrých a extrémnych povrchov.
          </p>
        </div>
        <div className="font-mono text-xs text-slate-300 border border-white/10 bg-[#0E131B] px-3 py-2 rounded-sm">
          Aktuálny limit garáže: <strong className="text-amber-400">{profile.rqLevel} RQ</strong>
          <span> · {rqPerCar(profile.rqLevel)} RQ / auto</span>
        </div>
      </div>

      {profile.activeRandomScenario && (
        <div className="rounded-lg border border-amber-500/40 bg-[#14140E] p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <div className="text-sm font-semibold text-white">
                Rozohraný závod: {profile.activeRandomScenario.title}
              </div>
              <div className="text-xs text-slate-300">{profile.activeRandomScenario.subtitle}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveScenario(profile.activeRandomScenario)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-sm bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            Pokračovať v závode
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {DIFFICULTY_CONFIGS.map((cfg, idx) => {
          const dryPct = Math.round(cfg.drySurfaceChance * 100);
          const wetPct = Math.round(cfg.wetSurfaceChance * 100);
          const extremePct = Math.max(0, 100 - dryPct - wetPct);
          return (
            <div
              key={cfg.level}
              className="rounded-lg border border-white/10 bg-[#0E131B] p-5 flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="text-amber-400 font-bold uppercase">
                    Úroveň {idx + 1} · {cfg.level}
                  </span>
                  <span className="text-slate-200 font-semibold tabular-nums">
                    +${cfg.cashReward.toLocaleString("sk-SK")}
                  </span>
                </div>

                <h2 className="font-display text-2xl font-extrabold uppercase text-white">
                  {cfg.labelSk}
                </h2>
                <p className="text-xs text-slate-400 leading-relaxed">{cfg.description}</p>

                <div className="pt-3 border-t border-white/10 space-y-2.5 text-xs tabular-nums">
                  <div className="flex items-center justify-between font-mono">
                    <span className="text-slate-400">Strop súpera</span>
                    <strong className="text-amber-300">max. {AI_RQ_CAP[cfg.level]} RQ</strong>
                  </div>

                  {/* Surface Probability Visual Bar */}
                  <div className="space-y-1.5">
                    <div className="h-1.5 w-full bg-white/5 overflow-hidden flex">
                      <div style={{ width: `${dryPct}%` }} className="bg-amber-400" />
                      <div style={{ width: `${wetPct}%` }} className="bg-sky-400" />
                      <div style={{ width: `${extremePct}%` }} className="bg-emerald-400" />
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-300">
                      <span className="text-amber-300">{dryPct}% suchý</span>
                      <span className="text-sky-300">{wetPct}% mokrý</span>
                      <span className="text-emerald-300">{extremePct}% terén</span>
                    </div>
                  </div>

                  {cfg.bonusPackId && (
                    <div className="font-mono text-[11px] text-emerald-400">
                      Bonusový balíček: {Math.round(cfg.bonusPackChance * 100)}% šanca
                    </div>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleLaunchDifficulty(cfg.level)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                <Shuffle className="w-4 h-4" />
                Vygenerovať a pretekať
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};