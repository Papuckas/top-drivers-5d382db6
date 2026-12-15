import type { CarSpec } from "../types/game";

export const MAX_INLINE_IMAGE_CHARS = 85_000;
const TARGET_INLINE_IMAGE_CHARS = 68_000;
const MAX_IMAGE_WIDTH = 640;
const MAX_IMAGE_HEIGHT = 420;

function loadImageElement(src: string, timeoutMs = 3500): Promise<HTMLImageElement | null> {
  if (typeof Image === "undefined" || typeof document === "undefined") {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    const img = new Image();
    let settled = false;
    const finish = (result: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(result);
    };
    const timer = window.setTimeout(() => finish(null), timeoutMs);
    img.onload = () => finish(img);
    img.onerror = () => finish(null);
    img.src = src;
  });
}

function encodeCanvasToTarget(img: HTMLImageElement, targetMaxChars: number): string | null {
  if (typeof document === "undefined") return null;
  const srcW = img.naturalWidth || img.width || MAX_IMAGE_WIDTH;
  const srcH = img.naturalHeight || img.height || MAX_IMAGE_HEIGHT;
  if (srcW <= 0 || srcH <= 0) return null;

  const scale = Math.min(1, MAX_IMAGE_WIDTH / srcW, MAX_IMAGE_HEIGHT / srcH);
  const w = Math.max(1, Math.round(srcW * scale));
  const h = Math.max(1, Math.round(srcH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.drawImage(img, 0, 0, w, h);

  const attempts: Array<[string, number]> = [
    ["image/webp", 0.82],
    ["image/webp", 0.68],
    ["image/webp", 0.54],
    ["image/jpeg", 0.8],
    ["image/jpeg", 0.65],
    ["image/jpeg", 0.5],
  ];

  let smallest: string | null = null;
  for (const [mime, quality] of attempts) {
    try {
      const encoded = canvas.toDataURL(mime, quality);
      if (!encoded.startsWith("data:image/")) continue;
      if (!smallest || encoded.length < smallest.length) {
        smallest = encoded;
      }
      if (encoded.length <= targetMaxChars) {
        return encoded;
      }
    } catch {
      // Try next encoder
    }
  }
  return smallest;
}

export async function compressOversizedDataUrl(
  url: string | undefined,
  maxChars = MAX_INLINE_IMAGE_CHARS,
): Promise<string | undefined> {
  if (!url) return url;
  const trimmed = url.trim();
  if (!trimmed.startsWith("data:image/") || trimmed.length <= maxChars) {
    return trimmed;
  }
  const img = await loadImageElement(trimmed);
  if (!img) return trimmed;
  const compressed = encodeCanvasToTarget(img, TARGET_INLINE_IMAGE_CHARS);
  if (compressed && compressed.length < trimmed.length) {
    return compressed;
  }
  return trimmed;
}

export async function compressCarImageFile(file: File): Promise<string> {
  const readAsDataUrlFallback = (): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") resolve(reader.result);
        else reject(new Error("Nepodarilo sa načítať obrázok."));
      };
      reader.onerror = () => reject(new Error("Nepodarilo sa načítať obrázok."));
      reader.readAsDataURL(file);
    });

  if (
    typeof URL !== "undefined" &&
    typeof URL.createObjectURL === "function" &&
    typeof document !== "undefined"
  ) {
    const objectUrl = URL.createObjectURL(file);
    try {
      const img = await loadImageElement(objectUrl);
      if (img) {
        const compressed = encodeCanvasToTarget(img, TARGET_INLINE_IMAGE_CHARS);
        if (compressed && compressed.length <= MAX_INLINE_IMAGE_CHARS) {
          return compressed;
        }
      }
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  }

  const raw = await readAsDataUrlFallback();
  const compacted = await compressOversizedDataUrl(raw, MAX_INLINE_IMAGE_CHARS);
  if (compacted && compacted.length <= MAX_INLINE_IMAGE_CHARS * 1.4) {
    return compacted;
  }
  throw new Error("Obrázok je príliš veľký pre databázu. Použi menší obrázok alebo odkaz URL.");
}

export async function compactCarImage(car: CarSpec): Promise<CarSpec> {
  if (
    !car.imageUrl ||
    !car.imageUrl.startsWith("data:image/") ||
    car.imageUrl.length <= MAX_INLINE_IMAGE_CHARS
  ) {
    return car;
  }
  const nextUrl = await compressOversizedDataUrl(car.imageUrl, MAX_INLINE_IMAGE_CHARS);
  if (!nextUrl || nextUrl === car.imageUrl) return car;
  return { ...car, imageUrl: nextUrl };
}

export async function compactCatalogPayload(
  customCars: CarSpec[],
  carOverrides: Record<string, CarSpec>,
  mode: "customCars" | "carOverrides" | "both" = "both",
): Promise<{ customCars: CarSpec[]; carOverrides: Record<string, CarSpec> }> {
  const nextCustom =
    mode === "customCars" || mode === "both"
      ? await Promise.all(customCars.map((c) => compactCarImage(c)))
      : customCars;

  let nextOverrides = carOverrides;
  if (mode === "carOverrides" || mode === "both") {
    const entries = await Promise.all(
      Object.entries(carOverrides).map(async ([k, c]) => [k, await compactCarImage(c)] as const),
    );
    nextOverrides = Object.fromEntries(entries);
  }

  return { customCars: nextCustom, carOverrides: nextOverrides };
}
