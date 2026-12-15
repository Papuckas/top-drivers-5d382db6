import { useMemo, useState } from "react";
import { Save, Upload, X } from "lucide-react";
import { compressCarImageFile } from "../lib/imageCompression";
import { Button } from "@/components/ui/button";
import type { CarSpec, CarVisualPresetId } from "../types/game";
import { useGame } from "../state/gameContext";
import { RARITY_ORDER } from "../data/cars";
import { CAR_VISUAL_PRESET_OPTIONS, resolveCarVisualDna } from "../engine/race3d/carVisualDna";
import { Car3DPreview } from "./Car3DPreview";

export function CarEditorModal({ car, onClose }: { car: CarSpec; onClose: () => void }) {
  const { authUser, updateCarSpec } = useGame();
  const [draft, setDraft] = useState<CarSpec>(() => {
    if (car.visualPreset) return car;
    const d = resolveCarVisualDna(car);
    return d.isHero ? { ...car, visualPreset: d.detectedAutoPreset } : car;
  });
  const [accelInput, setAccelInput] = useState(() => (car.accel0to60 * 1.038).toFixed(2));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const resolvedDna = useMemo(() => resolveCarVisualDna(draft), [draft]);
  if (!authUser?.isAdmin) return null;

  const inputClass =
    "w-full rounded-md border border-input bg-background px-3 py-2 text-foreground";
  const patch = <K extends keyof CarSpec>(key: K, value: CarSpec[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const numbers: { key: keyof CarSpec; label: string; value: number; factor?: number }[] = [
    { key: "year", label: "Rok", value: draft.year },
    { key: "rq", label: "RQ", value: draft.rq },
    {
      key: "topSpeedMph",
      label: "Max. rýchlosť (km/h)",
      value: draft.topSpeedMph * 1.609344,
      factor: 1.609344,
    },
    {
      key: "accel0to60",
      label: "Zrýchlenie 0–100 (s)",
      value: draft.accel0to60 * 1.038,
      factor: 1.038,
    },
    { key: "handling", label: "Ovládateľnosť", value: draft.handling },
    { key: "mra", label: "MRA", value: draft.mra },
    {
      key: "weightLbs",
      label: "Hmotnosť (kg)",
      value: draft.weightLbs * 0.45359237,
      factor: 0.45359237,
    },
    { key: "ola", label: "OLA", value: draft.ola },
  ];

  const choices: { key: keyof CarSpec; label: string; values: string[] }[] = [
    { key: "rarity", label: "Rarita", values: RARITY_ORDER },
    { key: "driveType", label: "Pohon", values: ["FWD", "RWD", "4WD"] },
    {
      key: "tyreType",
      label: "Pneumatiky",
      values: ["Slick", "Performance", "Standard", "All-Surface", "Off-Road"],
    },
    { key: "groundClearance", label: "Svetlá výška", values: ["Low", "Medium", "High"] },
    {
      key: "country",
      label: "Krajina",
      values: ["USA", "JPN", "GER", "GBR", "ITA", "FRA", "SWE", "KOR", "CZE", "AUS"],
    },
    {
      key: "bodyType",
      label: "Karoséria",
      values: [
        "Hatchback",
        "Coupe",
        "Sedan",
        "Combi",
        "Supercar",
        "SUV",
        "Rally",
        "Pickup",
        "Track",
      ],
    },
  ];

  const heroOptions = CAR_VISUAL_PRESET_OPTIONS.filter((o) => o.group === "hero");
  const silhouetteOptions = CAR_VISUAL_PRESET_OPTIONS.filter((o) => o.group === "silhouette");

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-overlay p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Upraviť vozidlo"
    >
      <form
        className="flex max-h-[94dvh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-border bg-card text-foreground"
        onSubmit={async (event) => {
          event.preventDefault();
          const parsedAccel = Number(accelInput.trim().replace(",", "."));
          if (!Number.isFinite(parsedAccel) || parsedAccel < 1.5 || parsedAccel > 35) {
            setError(
              "Zadaj platné zrýchlenie 0–100 km/h v rozsahu 1.50 až 35.00 s (napr. 3.85 alebo 5,52).",
            );
            return;
          }
          const nextDraft: CarSpec = {
            ...draft,
            accel0to60: Number((parsedAccel / 1.038).toFixed(3)),
          };
          setBusy(true);
          setError("");
          const result = await updateCarSpec(nextDraft);
          setBusy(false);
          if (result.ok) onClose();
          else setError(result.error ?? "Uloženie zlyhalo.");
        }}
      >
        <header className="flex items-center justify-between border-b border-border px-5 py-3">
          <h2 className="font-display text-2xl font-bold">
            Upraviť {car.make} {car.model}
          </h2>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            aria-label="Zavrieť úpravy"
            onClick={onClose}
          >
            <X />
          </Button>
        </header>
        <div className="overflow-y-auto p-5 space-y-4">
          <Car3DPreview car={draft} heightClass="h-52" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {(["make", "model"] as const).map((key) => (
              <label key={key} className="text-xs">
                {key === "make" ? "Značka" : "Model"}
                <input
                  required
                  className={inputClass}
                  value={draft[key]}
                  onChange={(e) => patch(key, e.target.value)}
                />
              </label>
            ))}
            {numbers.map(({ key, label, value, factor = 1 }) => {
              if (key === "accel0to60") {
                return (
                  <label key={key} className="text-xs">
                    {label}
                    <input
                      required
                      type="text"
                      inputMode="decimal"
                      placeholder="napr. 3.85 alebo 5,52"
                      className={inputClass}
                      value={accelInput}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/[^0-9.,]/g, "");
                        setAccelInput(raw);
                        const num = Number(raw.replace(",", "."));
                        if (Number.isFinite(num) && num >= 1.5 && num <= 35) {
                          patch(key, Number((num / factor).toFixed(3)));
                        }
                      }}
                    />
                  </label>
                );
              }
              return (
                <label key={key} className="text-xs">
                  {label}
                  <input
                    required
                    min="0.01"
                    type="number"
                    step="any"
                    className={inputClass}
                    value={Number(value.toFixed(3))}
                    onChange={(e) => patch(key, Number(e.target.value) / factor)}
                  />
                </label>
              );
            })}
            {choices.map(({ key, label, values }) => (
              <label key={key} className="text-xs">
                {label}
                <select
                  className={inputClass}
                  value={String(draft[key])}
                  onChange={(e) => patch(key, e.target.value as CarSpec[typeof key])}
                >
                  {values.map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              </label>
            ))}
            <label className="col-span-2 text-xs sm:col-span-2">
              3D Vizuálny štýl
              <select
                className={inputClass}
                value={draft.visualPreset ?? "auto"}
                onChange={(e) => {
                  const val = e.target.value as CarVisualPresetId;
                  patch("visualPreset", val === "auto" ? undefined : val);
                }}
              >
                <option value="auto">
                  Automaticky ({resolvedDna.presetLabelSk.replace(/^Automaticky \(|\)$/g, "")})
                </option>
                <optgroup label="Hero modely">
                  {heroOptions.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.labelSk}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Siluety karosérie">
                  {silhouetteOptions.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.labelSk}
                    </option>
                  ))}
                </optgroup>
              </select>
            </label>
            <label className="text-xs">
              Farba karosérie
              <input
                type="color"
                className="h-10 w-full"
                value={draft.accentColor}
                onChange={(e) => patch("accentColor", e.target.value)}
              />
            </label>
            {(["hasAbs", "hasTc"] as const).map((key) => (
              <label key={key} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={draft[key]}
                  onChange={(e) => patch(key, e.target.checked)}
                />
                {key === "hasAbs" ? "ABS" : "Kontrola trakcie"}
              </label>
            ))}
            <div className="col-span-2 grid gap-2 sm:col-span-3 sm:grid-cols-[1fr_auto] sm:items-end">
              <label className="text-xs">
                Fotka (URL alebo nahraný obrázok)
                <input
                  type="text"
                  className={inputClass}
                  placeholder="https://..."
                  value={draft.imageUrl ?? ""}
                  onChange={(e) => patch("imageUrl", e.target.value)}
                />
              </label>
              <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md border border-input bg-secondary px-3 text-xs font-medium text-secondary-foreground hover:bg-secondary/80">
                <Upload className="h-3.5 w-3.5" />
                Nahrať fotku
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    try {
                      const compressed = await compressCarImageFile(file);
                      patch("imageUrl", compressed);
                      setError("");
                    } catch (err) {
                      setError(
                        err instanceof Error ? err.message : "Fotku sa nepodarilo spracovať.",
                      );
                    }
                  }}
                />
              </label>
            </div>
            <label className="col-span-2 text-xs sm:col-span-3">
              Tagy
              <input
                className={inputClass}
                value={draft.tags.join(", ")}
                onChange={(e) =>
                  patch(
                    "tags",
                    e.target.value
                      .split(",")
                      .map((tag) => tag.trim())
                      .filter(Boolean),
                  )
                }
              />
            </label>
          </div>
        </div>
        <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-border px-5 py-3">
          {error && (
            <p role="alert" className="mr-auto text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="button" variant="secondary" onClick={onClose}>
            Zrušiť
          </Button>
          <Button type="submit" disabled={busy}>
            <Save />
            {busy ? "Ukladám…" : "Uložiť zmeny"}
          </Button>
        </footer>
      </form>
    </div>
  );
}
