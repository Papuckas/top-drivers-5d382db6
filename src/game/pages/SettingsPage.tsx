import React, { useState } from "react";
import { Check, RotateCcw, Save, Shield } from "lucide-react";
import { CAR_CATALOG } from "../data/cars";
import { useGame } from "../state/gameContext";
import { AppRoute } from "../types/game";

interface SettingsPageProps {
  onNavigate?: (route: AppRoute) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ onNavigate }) => {
  const { profile, updateSettings, saveNow, resetProgress } = useGame();
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleSave = () => {
    saveNow();
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2000);
  };

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 4000);
      return;
    }
    resetProgress();
    setConfirmReset(false);
  };

  return (
    <div className="max-w-4xl space-y-5">
      <div className="pb-4 border-b border-white/10">
        <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-400 font-semibold">
          Predvoľby zobrazenia, simulácie a uloženia hry
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-white mt-0.5">
          Nastavenia (Settings)
        </h1>
      </div>

      <section className="rounded-lg border border-white/10 bg-[#0E131B] p-5 sm:p-6 space-y-3">
        <h2 className="font-display text-xl font-bold uppercase text-white">Jednotky merania</h2>
        <p className="text-xs text-slate-400">
          Celá hra používa výhradne metrickú sústavu bez imperiálnych jednotiek.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="rounded-sm border border-white/10 bg-[#080A0F] px-4 py-3">
            <div className="font-mono text-[10px] uppercase text-slate-400">
              Rýchlosť a zrýchlenie
            </div>
            <div className="font-mono text-sm font-semibold text-amber-400 mt-0.5">
              km/h · 0–100 km/h
            </div>
          </div>
          <div className="rounded-sm border border-white/10 bg-[#080A0F] px-4 py-3">
            <div className="font-mono text-[10px] uppercase text-slate-400">Vzdialenosť tratí</div>
            <div className="font-mono text-sm font-semibold text-amber-400 mt-0.5">
              Metre (m) · Kilometre (km)
            </div>
          </div>
          <div className="rounded-sm border border-white/10 bg-[#080A0F] px-4 py-3">
            <div className="font-mono text-[10px] uppercase text-slate-400">Hmotnosť vozidiel</div>
            <div className="font-mono text-sm font-semibold text-amber-400 mt-0.5">
              Kilogramy (kg)
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-white/10 bg-[#0E131B] p-5 sm:p-6 space-y-5">
        <h2 className="font-display text-xl font-bold uppercase text-white">
          Simulácia pretekov a zvuk
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="space-y-2">
            <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
              Rýchlosť animácie 3D
            </div>
            <div className="flex items-center gap-1 p-1 rounded-sm bg-[#080A0F] border border-white/10 w-fit">
              <button
                type="button"
                onClick={() => updateSettings({ animSpeed: 1 })}
                className={`px-3.5 py-1.5 rounded-sm text-xs font-bold transition-colors cursor-pointer ${
                  profile.settings.animSpeed === 1
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                1× Štandard
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ animSpeed: 2 })}
                className={`px-3.5 py-1.5 rounded-sm text-xs font-bold transition-colors cursor-pointer ${
                  profile.settings.animSpeed === 2
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                2× Zrýchlená
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
              Snímková frekvencia (FPS)
            </div>
            <div className="flex items-center gap-1 p-1 rounded-sm bg-[#080A0F] border border-white/10 w-fit">
              <button
                type="button"
                onClick={() => updateSettings({ fps: 30 })}
                className={`px-3.5 py-1.5 rounded-sm text-xs font-bold transition-colors cursor-pointer ${
                  profile.settings.fps === 30
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                30 FPS
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ fps: 60 })}
                className={`px-3.5 py-1.5 rounded-sm text-xs font-bold transition-colors cursor-pointer ${
                  profile.settings.fps === 60
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                60 FPS
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
              Zvukové efekty
            </div>
            <div className="flex items-center gap-1 p-1 rounded-sm bg-[#080A0F] border border-white/10 w-fit">
              <button
                type="button"
                onClick={() => updateSettings({ soundEnabled: true })}
                className={`px-3.5 py-1.5 rounded-sm text-xs font-bold transition-colors cursor-pointer ${
                  profile.settings.soundEnabled
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Zapnuté
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ soundEnabled: false })}
                className={`px-3.5 py-1.5 rounded-sm text-xs font-bold transition-colors cursor-pointer ${
                  !profile.settings.soundEnabled
                    ? "bg-amber-500 text-slate-950"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                Vypnuté
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-lg border border-white/10 bg-[#0E131B] p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-xl font-bold uppercase text-white">
          Správa singleplayer postupu
        </h2>
        <p className="text-xs text-slate-400">
          Postup sa automaticky ukladá na server pod tvojím účtom. Môžeš vykonať manuálne uloženie
          alebo resetovať účet do počiatočného stavu (6 štartovacích áut, $5 000 Cash, 1 Plastics
          Pack).
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-sm bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
          >
            {savedFeedback ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            {savedFeedback ? "Uložené" : "Uložiť postup"}
          </button>

          <button
            type="button"
            onClick={handleReset}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-sm text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
              confirmReset
                ? "bg-rose-600 hover:bg-rose-500 text-white"
                : "border border-white/15 bg-white/5 hover:bg-white/10 text-slate-200"
            }`}
          >
            <RotateCcw className="w-4 h-4" />
            {confirmReset ? "Klikni znova pre potvrdenie resetu" : "Resetovať postup"}
          </button>
        </div>
      </section>

      <section className="rounded-lg border border-white/10 bg-[#0E131B] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold uppercase text-white">
            Administrácia vozidiel ({CAR_CATALOG.length})
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Pridávanie nových vozidiel s vlastnými fotkami, hromadný CSV/JSON import a MySQL export.
          </p>
        </div>
        <a
          href="/admin.php"
          onClick={(e) => {
            if (onNavigate) {
              e.preventDefault();
              onNavigate("/admin.php");
            }
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-sm border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 text-xs font-bold uppercase tracking-wider transition-colors whitespace-nowrap"
        >
          <Shield className="w-4 h-4" />
          Otvoriť Admin (admin.php)
        </a>
      </section>
    </div>
  );
};