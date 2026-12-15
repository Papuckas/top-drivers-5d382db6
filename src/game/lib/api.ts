import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { AdventDays, AuthUser, CarSpec, PlayerProfile } from "../types/game";

// Accounts use a username + password. Lovable Cloud auth needs an email, so each
// username maps to an internal address that is never shown or emailed.
const USER_EMAIL_DOMAIN = "players.apexdeck.app";
const usernameToEmail = (u: string) => `${u.trim().toLowerCase()}@${USER_EMAIL_DOMAIN}`;

const STARTER_CAR_IDS = [
  "honda_civic_eg",
  "mazda_miata_na",
  "fiat_panda_4x4",
  "ford_crown_vic",
  "peugeot_205_gti",
  "subaru_forester_xt",
];

function rid() {
  return Math.random().toString(16).slice(2, 6);
}

function createServerInitialProfile(username: string): Record<string, unknown> {
  const now = Date.now();
  return {
    username,
    cash: 5000,
    rqLevel: 175,
    xp: 0,
    level: 1,
    matchesPlayed: 0,
    randomRaceWins: 0,
    completedCampaignIds: [],
    completedChallengeIds: [],
    unopenedPacks: ["plastics"],
    parking: [],
    garage: STARTER_CAR_IDS.map((carId, idx) => ({
      instanceId: `${carId}_${now}_${idx}_${rid()}`,
      carId,
      engineLvl: 0,
      weightLvl: 0,
      chassisLvl: 0,
      acquiredAt: now,
    })),
    customCars: [],
    carOverrides: {},
    activeRandomScenario: null,
    settings: { speedUnit: "kmh", weightUnit: "kg", animSpeed: 1, fps: 60, soundEnabled: true },
  };
}

function sanitizeProfile(input: Record<string, unknown> | null, username: string): PlayerProfile {
  const base = createServerInitialProfile(username);
  const src = input ?? {};
  return {
    ...base,
    ...src,
    username,
    customCars: [],
    carOverrides: {},
    unopenedPacks: Array.isArray(src.unopenedPacks)
      ? (src.unopenedPacks as unknown[])
          .filter((x): x is string => typeof x === "string")
          .slice(0, 100)
      : base.unopenedPacks,
    garage: Array.isArray(src.garage) ? src.garage : base.garage,
    parking: Array.isArray(src.parking) ? src.parking : [],
  } as unknown as PlayerProfile;
}

export function setAuthToken(_token: string | null): void {
  // Sessions are handled by Lovable Cloud auth.
}

export interface GlobalCatalogPayload {
  deletedCarIds?: string[];
  customCars: CarSpec[];
  carOverrides: Record<string, CarSpec>;
  changed?: "customCars" | "carOverrides" | "both";
}

export interface AuthSessionResponse {
  token?: string;
  user: AuthUser;
  profile: PlayerProfile;
}

function validateUsername(raw: string): string {
  const t = raw.trim();
  if (t.length < 3 || t.length > 24) throw new Error("Používateľské meno musí mať 3 až 24 znakov.");
  if (!/^[a-zA-Z0-9_.-]+$/.test(t))
    throw new Error("Meno môže obsahovať len písmená, čísla a znaky _ . -");
  return t;
}

async function loadSession(): Promise<AuthSessionResponse | null> {
  const { data: u } = await supabase.auth.getUser();
  const user = u.user;
  if (!user) return null;
  const { data: row } = await supabase
    .from("profiles")
    .select("username, data")
    .eq("user_id", user.id)
    .maybeSingle();
  const username =
    row?.username ??
    (user.user_metadata?.["username"] as string | undefined) ??
    user.email?.split("@")[0] ??
    "player";
  const status = await fetchAdminStatus().catch(() => ({ configured: false, isAdmin: false }));
  return {
    user: { username, isAdmin: status.isAdmin },
    profile: sanitizeProfile((row?.data as Record<string, unknown> | null) ?? null, username),
  };
}

export async function fetchGlobalCatalog(): Promise<GlobalCatalogPayload> {
  // Fetch each JSONB column separately so large catalogs never hit combined PostgREST statement_timeout.
  const [metaRes, customRes, overridesRes] = await Promise.all([
    supabase.from("catalog").select("deleted_car_ids").eq("id", 1).maybeSingle(),
    supabase.from("catalog").select("custom_cars").eq("id", 1).maybeSingle(),
    supabase.from("catalog").select("car_overrides").eq("id", 1).maybeSingle(),
  ]);
  if (metaRes.error) throw new Error(metaRes.error.message);
  if (customRes.error) throw new Error(customRes.error.message);
  if (overridesRes.error) throw new Error(overridesRes.error.message);
  return {
    deletedCarIds: (metaRes.data?.deleted_car_ids as string[] | undefined) ?? [],
    customCars: (customRes.data?.custom_cars as unknown as CarSpec[]) ?? [],
    carOverrides: (overridesRes.data?.car_overrides as unknown as Record<string, CarSpec>) ?? {},
  };
}

export async function fetchCurrentSession(): Promise<AuthSessionResponse | null> {
  try {
    return await loadSession();
  } catch {
    return null;
  }
}

export async function registerAccount(
  username: string,
  password: string,
): Promise<AuthSessionResponse> {
  const name = validateUsername(username);
  if (password.length < 6) throw new Error("Heslo musí mať aspoň 6 znakov.");
  const { data, error } = await supabase.auth.signUp({
    email: usernameToEmail(name),
    password,
    options: { data: { username: name } },
  });
  if (error) {
    if (/registered|exists/i.test(error.message))
      throw new Error("Účet s týmto menom už existuje.");
    throw new Error(error.message);
  }
  if (!data.session) throw new Error("Registrácia zlyhala, skúste sa prihlásiť.");
  const profile = createServerInitialProfile(name);
  await supabase
    .from("profiles")
    .update({ data: profile as unknown as Json })
    .eq("user_id", data.session.user.id);
  const s = await loadSession();
  if (!s) throw new Error("Registrácia zlyhala.");
  return s;
}

export async function loginAccount(
  username: string,
  password: string,
): Promise<AuthSessionResponse> {
  const name = validateUsername(username);
  const { error } = await supabase.auth.signInWithPassword({
    email: usernameToEmail(name),
    password,
  });
  if (error) throw new Error("Nesprávne meno alebo heslo.");
  const s = await loadSession();
  if (!s) throw new Error("Prihlásenie zlyhalo.");
  return s;
}

export async function logoutAccount(): Promise<void> {
  await supabase.auth.signOut();
}

export async function saveProfileToServer(profile: PlayerProfile): Promise<void> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("Neprihlásený používateľ.");
  const clean = {
    ...(profile as unknown as Record<string, unknown>),
    customCars: [],
    carOverrides: {},
  };
  const { error } = await supabase
    .from("profiles")
    .update({ data: clean as unknown as Json, updated_at: new Date().toISOString() })
    .eq("user_id", u.user.id);
  if (error) throw new Error(error.message);
}

export async function resetProfileOnServer(): Promise<PlayerProfile> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("Neprihlásený používateľ.");
  const { data: row } = await supabase
    .from("profiles")
    .select("username")
    .eq("user_id", u.user.id)
    .maybeSingle();
  const username = row?.username ?? "player";
  const fresh = createServerInitialProfile(username);
  await supabase
    .from("profiles")
    .update({ data: fresh as unknown as Json })
    .eq("user_id", u.user.id);
  return sanitizeProfile(fresh, username);
}

export async function fetchAdminStatus(): Promise<{ configured: boolean; isAdmin: boolean }> {
  const { data, error } = await supabase.rpc("admin_status");
  if (error) return { configured: false, isAdmin: false };
  const d = data as { configured?: boolean; isAdmin?: boolean } | null;
  return { configured: !!d?.configured, isAdmin: !!d?.isAdmin };
}

export async function claimAdminPasscode(passcode: string): Promise<{ isAdmin: boolean }> {
  const { error } = await supabase.rpc("claim_admin", { passcode });
  if (error) throw new Error(error.message);
  return { isAdmin: true };
}

export async function loginAdminPasscode(passcode: string): Promise<{ isAdmin: boolean }> {
  const { error } = await supabase.rpc("login_admin", { passcode });
  if (error) throw new Error(error.message);
  return { isAdmin: true };
}

export async function saveGlobalCatalog(payload: GlobalCatalogPayload): Promise<void> {
  const mode = payload.changed ?? "both";
  const patch: {
    updated_at: string;
    custom_cars?: NonNullable<Json>;
    car_overrides?: NonNullable<Json>;
  } = {
    updated_at: new Date().toISOString(),
  };
  if (mode === "customCars" || mode === "both") {
    patch.custom_cars = payload.customCars as unknown as NonNullable<Json>;
  }
  if (mode === "carOverrides" || mode === "both") {
    patch.car_overrides = payload.carOverrides as unknown as NonNullable<Json>;
  }
  const { error } = await supabase.from("catalog").update(patch).eq("id", 1);
  if (error) throw new Error(error.message);
}

export async function removeCatalogCar(carId: string): Promise<void> {
  const { error } = await supabase.rpc("remove_catalog_car", { car_id: carId });
  if (error) throw new Error(error.message);
}

/** Raw saved calendar; null means no admin has saved one yet. */
export async function fetchAdventCalendar(): Promise<unknown> {
  const { data, error } = await supabase
    .from("advent_calendar")
    .select("days")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data?.days ?? null;
}

export async function saveAdventCalendar(days: AdventDays | null): Promise<void> {
  const { data, error } = await supabase
    .from("advent_calendar")
    .update({ days: days as unknown as Json, updated_at: new Date().toISOString() })
    .eq("id", 1)
    .select("id");
  if (error) throw new Error(error.message);
  if (!data || data.length === 0) throw new Error("Kalendár môže meniť iba správca.");
}
