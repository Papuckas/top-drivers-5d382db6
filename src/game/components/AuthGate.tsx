import React, { useState } from "react";
import { LogIn, UserPlus, Car, ShieldCheck } from "lucide-react";
import { useGame } from "../state/gameStore";

export const AuthGate: React.FC = () => {
  const { login, register } = useGame();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bgFailed, setBgFailed] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res =
        mode === "login" ? await login(username, password) : await register(username, password);
      if (!res.ok) {
        setError(res.error ?? "Nepodarilo sa prihlásiť.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#080A0F] text-slate-100 flex items-center justify-center p-4 overflow-hidden">
      {!bgFailed && (
        <img
          src="/images/hero_paddock_garage_1795615863310.jpg"
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setBgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover opacity-30"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-[#080A0F]/80 via-[#080A0F]/85 to-[#080A0F]" />

      <div className="relative z-10 w-full max-w-md rounded-lg border border-white/15 bg-[#0C1018]/95 shadow-2xl overflow-hidden">
        <div className="h-1 w-full bg-amber-500" />
        <div className="px-6 py-5 border-b border-white/10 bg-[#101520]">
          <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-amber-400 font-semibold">
            <Car className="w-3.5 h-3.5" />
            Taktická automobilová kartová hra
          </div>
          <h1 className="font-display text-4xl font-extrabold uppercase tracking-tight text-white mt-1">
            Top <span className="text-amber-400">Drivers</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            Prihlás sa do svojho účtu alebo si vytvor nový profil jazdca. Postup, garáž aj balíčky
            sa bezpečne ukladajú na serveri.
          </p>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 p-1 rounded-sm bg-[#080A0F] border border-white/10">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`py-2 rounded-sm text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                mode === "login" ? "bg-amber-500 text-slate-950" : "text-slate-300 hover:text-white"
              }`}
            >
              Prihlásenie
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`py-2 rounded-sm text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                mode === "register"
                  ? "bg-amber-500 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              Registrácia
            </button>
          </div>

          {error && (
            <div className="rounded-sm border border-rose-500/50 bg-rose-950/50 px-3.5 py-2.5 text-xs text-rose-200">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                className="block font-mono text-[11px] uppercase tracking-wider text-slate-400 mb-1.5"
                htmlFor="auth-username"
              >
                Používateľské meno
              </label>
              <input
                id="auth-username"
                type="text"
                required
                minLength={3}
                maxLength={24}
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="napr. PeterRS"
                className="w-full px-3.5 py-2.5 rounded-sm border border-white/15 bg-[#080A0F] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label
                className="block font-mono text-[11px] uppercase tracking-wider text-slate-400 mb-1.5"
                htmlFor="auth-password"
              >
                Heslo
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimálne 6 znakov"
                className="w-full px-3.5 py-2.5 rounded-sm border border-white/15 bg-[#080A0F] text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-sm bg-amber-500 hover:bg-amber-400 disabled:bg-slate-700 disabled:text-slate-400 text-slate-950 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
            >
              {mode === "login" ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              {submitting
                ? "Spracúvam..."
                : mode === "login"
                  ? "Prihlásiť sa do Top Drivers"
                  : "Vytvoriť účet (6 áut + Plastics Pack)"}
            </button>
          </form>

          <div className="pt-3 border-t border-white/10 flex items-center gap-2 text-[11px] text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              Nový hráč automaticky získa 6 štartovacích áut, $5 000 Cash a 1 neotvorený Plastics
              Pack v garáži.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};