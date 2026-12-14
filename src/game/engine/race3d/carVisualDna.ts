import type { BodyType, CarSpec, CarVisualPresetId, GroundClearance } from "../../types/game";

export type CarSilhouetteId = Exclude<CarVisualPresetId, "auto">;

export interface CarVisualPresetOption {
  id: CarVisualPresetId;
  labelSk: string;
  group: "auto" | "hero" | "silhouette";
}

export const CAR_VISUAL_PRESET_OPTIONS: CarVisualPresetOption[] = [
  { id: "auto", labelSk: "Automaticky (podľa DNA auta)", group: "auto" },
  // Hero modely
  { id: "hero_gwagon", labelSk: "Hero: Mercedes G-Wagon (hranatý)", group: "hero" },
  { id: "hero_gwagon_6x6", labelSk: "Hero: Mercedes G 63 6×6 (3 nápravy)", group: "hero" },
  { id: "hero_hummer", labelSk: "Hero: Hummer H2 / H3 / EV", group: "hero" },
  { id: "hero_defender_wrangler", labelSk: "Hero: Defender / Jeep Wrangler", group: "hero" },
  { id: "hero_beetle", labelSk: "Hero: VW Chrobák / Beetle", group: "hero" },
  { id: "hero_panamera", labelSk: "Hero: Porsche Panamera Fastback", group: "hero" },
  { id: "hero_911", labelSk: "Hero: Porsche 911", group: "hero" },
  { id: "hero_ferrari_ff", labelSk: "Hero: Ferrari FF / GTC4Lusso", group: "hero" },
  { id: "hero_huracan", labelSk: "Hero: Lamborghini Huracán / Aventador", group: "hero" },
  { id: "hero_countach", labelSk: "Hero: Lamborghini Countach", group: "hero" },
  { id: "hero_f40", labelSk: "Hero: Ferrari F40", group: "hero" },
  { id: "hero_bugatti", labelSk: "Hero: Bugatti Chiron / Veyron", group: "hero" },
  {
    id: "hero_charger_daytona",
    labelSk: "Hero: Charger Daytona 1969 (vysoké krídlo)",
    group: "hero",
  },
  { id: "hero_escudo", labelSk: "Hero: Suzuki Escudo Pikes Peak", group: "hero" },
  { id: "hero_jdm_legend", labelSk: "Hero: Supra / Skyline GT-R", group: "hero" },
  // Siluety
  { id: "micro_city", labelSk: "Silueta: Mikroauto / Mestský veterán", group: "silhouette" },
  { id: "compact_hatch", labelSk: "Silueta: Mestský Hatchback", group: "silhouette" },
  { id: "hot_hatch", labelSk: "Silueta: Športový Hot Hatch", group: "silhouette" },
  { id: "economy_sedan", labelSk: "Silueta: Bežný Sedan", group: "silhouette" },
  { id: "retro_boxy_sedan", labelSk: "Silueta: Hranatý 80s/90s Sedan", group: "silhouette" },
  { id: "sport_sedan", labelSk: "Silueta: Športový / Track Sedan", group: "silhouette" },
  { id: "fastback_gt", labelSk: "Silueta: 4-dverové Fastback GT", group: "silhouette" },
  { id: "shooting_brake", labelSk: "Silueta: Športový Shooting Brake", group: "silhouette" },
  { id: "wagon_combi", labelSk: "Silueta: Klasické Kombi", group: "silhouette" },
  { id: "modern_gt_coupe", labelSk: "Silueta: Moderné GT Kupé", group: "silhouette" },
  { id: "muscle_coupe", labelSk: "Silueta: Americký Muscle", group: "silhouette" },
  { id: "jdm_coupe", labelSk: "Silueta: JDM 90s Kupé", group: "silhouette" },
  { id: "roadster", labelSk: "Silueta: Otvorený Roadster / Kabrio", group: "silhouette" },
  { id: "crossover_suv", labelSk: "Silueta: Športové / Mestské SUV", group: "silhouette" },
  { id: "boxy_offroad", labelSk: "Silueta: Hranatý Offroad", group: "silhouette" },
  { id: "rally_hatch", labelSk: "Silueta: Rally Hatchback", group: "silhouette" },
  { id: "rally_sedan", labelSk: "Silueta: Rally Sedan (Evo / Impreza)", group: "silhouette" },
  { id: "pickup_classic", labelSk: "Silueta: Klasický Pickup", group: "silhouette" },
  { id: "trophy_truck", labelSk: "Silueta: Trophy Truck / Raptor Baja", group: "silhouette" },
  {
    id: "supercar_wedge",
    labelSk: "Silueta: Stredomotorový Klin (Superšport)",
    group: "silhouette",
  },
  { id: "hypercar_aero", labelSk: "Silueta: Aero Hyperauto", group: "silhouette" },
  { id: "gt_racer", labelSk: "Silueta: Okruhový GT3 / Prototyp", group: "silhouette" },
  {
    id: "open_wheel",
    labelSk: "Silueta: Otvorená Buggy / Formula (Ariel, Caterham)",
    group: "silhouette",
  },
];

export type RqTier = "budget" | "sport" | "elite";
export type CarEra = "classic" | "retro" | "modern" | "nextgen";
export type BrandSign =
  | "porsche"
  | "bmw"
  | "ferrari"
  | "lambo"
  | "bugatti"
  | "muscle"
  | "jdm"
  | "rally"
  | "mercedes"
  | "none";

export type TireStyle = "slick" | "performance" | "standard" | "all_surface" | "offroad";
export type RimStyle =
  "steel_classic" | "multi_spoke" | "rally_gold_white" | "beadlock" | "forged_elite";
export type ExhaustMode = "none" | "single" | "dual" | "quad" | "side";
export type WingMode =
  | "none"
  | "lip"
  | "hatch_roof"
  | "gt_mid"
  | "gt_swan"
  | "daytona_bridge"
  | "escudo_twin"
  | "f40_integrated"
  | "countach_v";

export interface ResolvedCarDna {
  silhouette: CarSilhouetteId;
  detectedAutoPreset: CarSilhouetteId;
  presetLabelSk: string;
  isHero: boolean;
  rqTier: RqTier;
  era: CarEra;
  brandSign: BrandSign;
  hasOffroadKit: boolean;
  hasRoofSnorkel: boolean;
  hasRoofRack: boolean;
  hasHoodScoop: boolean;
  hasRacingStripes: boolean;
  hasPopUpLook: boolean;
  tireStyle: TireStyle;
  rimStyle: RimStyle;
  wheelCount: 4 | 6;
  isElectric: boolean;
  isOpenTop: boolean;
  hasRearLightBar: boolean;
  exhaustMode: ExhaustMode;
  wingMode: WingMode;
  dimensions: {
    length: number;
    width: number;
    wheelRadius: number;
    wheelWidth: number;
    rimRatio: number;
    clearanceY: number;
  };
}

const PRESET_LABEL_MAP = new Map<CarVisualPresetId, string>(
  CAR_VISUAL_PRESET_OPTIONS.map((o) => [o.id, o.labelSk]),
);

function hasTag(tags: string[], target: string): boolean {
  const low = target.toLowerCase();
  return tags.some((t) => t.trim().toLowerCase() === low);
}

function getBaseClearance(
  clearance: GroundClearance,
  silhouette: CarSilhouetteId,
  bodyType: BodyType,
): number {
  const isTruckOrSuv =
    silhouette === "hero_gwagon" ||
    silhouette === "hero_gwagon_6x6" ||
    silhouette === "hero_hummer" ||
    silhouette === "hero_defender_wrangler" ||
    silhouette === "boxy_offroad" ||
    silhouette === "crossover_suv" ||
    silhouette === "pickup_classic" ||
    silhouette === "trophy_truck" ||
    bodyType === "SUV" ||
    bodyType === "Pickup";

  const isLowAero =
    silhouette === "supercar_wedge" ||
    silhouette === "hypercar_aero" ||
    silhouette === "gt_racer" ||
    silhouette === "hero_huracan" ||
    silhouette === "hero_countach" ||
    silhouette === "hero_f40" ||
    silhouette === "hero_bugatti" ||
    silhouette === "hero_911" ||
    silhouette === "hero_panamera" ||
    silhouette === "hero_ferrari_ff" ||
    silhouette === "fastback_gt" ||
    silhouette === "open_wheel";

  if (clearance === "High") {
    if (silhouette === "hero_gwagon_6x6" || silhouette === "trophy_truck") return 0.52;
    if (isTruckOrSuv) return 0.45;
    if (isLowAero) return 0.34;
    return 0.38;
  }
  if (clearance === "Low") {
    if (isTruckOrSuv) return 0.25;
    if (isLowAero) return 0.14;
    return 0.17;
  }
  // Medium
  if (silhouette === "hero_gwagon_6x6") return 0.48;
  if (isTruckOrSuv) return 0.38;
  if (
    silhouette === "rally_hatch" ||
    silhouette === "rally_sedan" ||
    silhouette === "hero_escudo"
  ) {
    return 0.29;
  }
  if (isLowAero) return 0.18;
  return 0.23;
}

const OPEN_TOP_TAG_RE =
  /^(roadster|cabrio|cabriolet|convertible|spyder|spider|speedster|targa|barchetta|open[\s_-]*top)$/i;

function isCarOpenTop(car: CarSpec): boolean {
  const tags = car.tags ?? [];
  if (tags.some((t) => OPEN_TOP_TAG_RE.test(t.trim()))) {
    return true;
  }
  const model = car.model.trim();
  if (/\b(Coup[eé]|Hardtop|Berlinetta|GT4|Shooting Brake)\b/i.test(model)) {
    return false;
  }
  return /\b(Roadster|Cabrio(?:let)?|Convertible|Spyder|Spider|Speedster|Barchetta|Drophead|Aperta|Volante|Cielo|GranCabrio|Mistral|812 GTS|Boxster|SLK|SLC|MX-5|Miata|S2000|Z3|Z4|Z8|Elise|VX220|Copen|124 Spider|Del Sol)\b/i.test(
    model,
  );
}

export function detectAutoCarSilhouette(car: CarSpec): CarSilhouetteId {
  const make = car.make.trim();
  const model = car.model.trim();
  const full = `${make} ${model}`;
  const tags = car.tags ?? [];

  // 1. Specific Hero overrides first (take precedence over generic bodyType like 'Rally' or 'Combi')
  if (/\b6x6\b/i.test(full) && /(Mercedes|G\s?63|G-?Class|Brabus)/i.test(full)) {
    return "hero_gwagon_6x6";
  }
  if (
    /Mercedes/i.test(make) &&
    /\bG\s?(?:500|55|63|65|320|350|400|Class|Wagen)\b|\bW46[0-5]\b/i.test(model)
  ) {
    return "hero_gwagon";
  }
  if (/Hummer/i.test(make) || /\bHummer\b/i.test(model)) {
    return "hero_hummer";
  }
  if (
    /\b(Defender|Wrangler)\b/i.test(model) &&
    (car.bodyType === "SUV" || car.bodyType === "Rally")
  ) {
    return "hero_defender_wrangler";
  }
  if (/Volkswagen/i.test(make) && /\bBeetle\b/i.test(model)) {
    return "hero_beetle";
  }
  if (/Porsche/i.test(make) && /\bPanamera\b/i.test(model)) {
    return "hero_panamera";
  }
  if (
    /Porsche/i.test(make) &&
    /\b911\b|\b992\b|\b991\b|\b997\b|\b996\b|\b993\b|\b964\b|\b930\b|\bGT3\b|\bGT2\b/i.test(
      model,
    ) &&
    car.bodyType !== "SUV"
  ) {
    return "hero_911";
  }
  if (/Ferrari/i.test(make) && /\bFF\b|\bGTC4\s?Lusso\b/i.test(model)) {
    return "hero_ferrari_ff";
  }
  if (/Ferrari/i.test(make) && /\bF40\b/i.test(model)) {
    return "hero_f40";
  }
  if (/Lamborghini/i.test(make) && /\bCountach\b/i.test(model)) {
    return "hero_countach";
  }
  if (
    /Lamborghini/i.test(make) &&
    /\b(Hurac[aá]n|Aventador|Gallardo|Murci[eé]lago|Revuelto|Diablo)\b/i.test(model)
  ) {
    return "hero_huracan";
  }
  if (/Bugatti/i.test(make) && /\b(Chiron|Veyron|Divo|Mistral|Bolide)\b/i.test(model)) {
    return "hero_bugatti";
  }
  if (
    car.year <= 1972 &&
    /\b(Daytona|Superbird)\b/i.test(model) &&
    /(Dodge|Plymouth)/i.test(make)
  ) {
    return "hero_charger_daytona";
  }
  if (/Suzuki/i.test(make) && /\bEscudo\b/i.test(model)) {
    return "hero_escudo";
  }
  if (
    (/\b(Raptor|TRX|RHO|Ranger Raptor|Bronco DR)\b/i.test(model) ||
      (/\bF-?150\b|\bRAM 1500\b/i.test(model) && hasTag(tags, "Off-Road"))) &&
    (car.bodyType === "Pickup" || car.bodyType === "Rally")
  ) {
    return "trophy_truck";
  }
  if (
    (/Ariel/i.test(make) && /\b(Atom|Nomad)\b/i.test(model)) ||
    /Caterham/i.test(make) ||
    /\b(BAC Mono|KTM X-Bow|Polaris Slingshot|Buggy Dakar)\b/i.test(full)
  ) {
    return "open_wheel";
  }
  if (
    /\b(Supra|Skyline|GT-R)\b/i.test(model) &&
    (car.bodyType === "Coupe" || car.bodyType === "Supercar" || car.bodyType === "Track")
  ) {
    return "hero_jdm_legend";
  }

  // 2. Exotic/SUV-raid Rally overrides (when bodyType === 'Rally' in DB, preserve true shell!)
  if (car.bodyType === "Rally") {
    if (/(Cayenne|Pajero|Land Cruiser|Bronco|Tahoe|Cherokee|Samara T3)/i.test(model)) {
      return "boxy_offroad";
    }
    if (/(Stratos|037|RS200)/i.test(model)) {
      return "supercar_wedge";
    }
    if (
      /(Impreza|WRX|Lancer|Evo|Legacy|Galant|Octavia|Pikes Peak)/i.test(model) ||
      (car.year >= 1990 && /\b(Sedan|Saloon)\b/i.test(model))
    ) {
      return "rally_sedan";
    }
    return "rally_hatch";
  }

  // 3. BodyType sub-silhouettes driven by RQ, tags, era, and weight
  if (car.bodyType === "Hatchback") {
    if (
      /\b(Twizy|500|Mini|2CV\d*|Matiz|Smart|Panda|Twingo|Up!|Citigo|A112)\b/i.test(model) ||
      (car.weightLbs > 0 && car.weightLbs < 2050 && car.rq < 30)
    ) {
      return "micro_city";
    }
    if (
      car.rq >= 32 ||
      hasTag(tags, "Hot Hatch") ||
      /\b(GTI|Type R|RS|AMG|OPC|ST|MPS|VTS|Cupra|N|JCW|Abarth|S3|Golf R)\b/i.test(model)
    ) {
      return "hot_hatch";
    }
    return "compact_hatch";
  }

  if (car.bodyType === "Sedan") {
    if (/\b(2CV\d*|Mini|Trabant)\b/i.test(model)) {
      return "micro_city";
    }
    if (
      /\b(RS7|A7|CLS|AMG GT 4|Taycan|Model S|E-Tron GT|Stinger|Arteon|Ghibli|Quattroporte|Rapide)\b/i.test(
        model,
      ) ||
      (car.rq >= 64 && car.year >= 2012)
    ) {
      return "fastback_gt";
    }
    if (
      car.rq >= 45 ||
      /\b(M3|M5|C63|E63|RS4|RS6|Evo|STI|Quadrifoglio|CTS-V|Blackwing|Hellcat|Scat Pack)\b/i.test(
        model,
      )
    ) {
      return "sport_sedan";
    }
    if (car.year <= 1997) {
      return "retro_boxy_sedan";
    }
    return "economy_sedan";
  }

  if (car.bodyType === "Combi") {
    if (
      car.rq >= 58 ||
      /\b(Sport Turismo|Shooting Brake|RS6|RS4|RS2|M3 Touring|M5 Touring|CLS Shooting|Panamera)\b/i.test(
        model,
      )
    ) {
      return "shooting_brake";
    }
    return "wagon_combi";
  }

  if (car.bodyType === "Coupe") {
    if (isCarOpenTop(car)) {
      return "roadster";
    }
    if (
      hasTag(tags, "Muscle") ||
      /\b(Mustang|Camaro|Challenger|Charger|Firebird|Trans Am|Corvette|GTO|Barracuda|Cuda|Chevelle|Viper)\b/i.test(
        model,
      )
    ) {
      return "muscle_coupe";
    }
    if (
      car.country === "JPN" &&
      (car.year <= 2004 ||
        hasTag(tags, "90s JDM") ||
        /\b(RX-7|Silvia|180SX|240SX|300ZX|NSX|Integra|Celica|MR2|86)\b/i.test(model))
    ) {
      return "jdm_coupe";
    }
    return "modern_gt_coupe";
  }

  if (car.bodyType === "SUV") {
    if (
      /\b(Bronco|Land Cruiser|G-?Class|Patrol|Jimny|Cherokee|Grand Cherokee|Pajero|Niva|Samurai|Tahoe|Suburban)\b/i.test(
        model,
      ) ||
      (car.year <= 1998 && car.groundClearance === "High")
    ) {
      return "boxy_offroad";
    }
    return "crossover_suv";
  }

  if (car.bodyType === "Pickup") {
    if (car.rq >= 45 || hasTag(tags, "Off-Road")) {
      return "trophy_truck";
    }
    return "pickup_classic";
  }

  if (car.bodyType === "Supercar") {
    if (
      hasTag(tags, "Hypercar") ||
      car.rq >= 92 ||
      /\b(Jesko|Regera|Agera|Gemera|Valkyrie|P1|Senna|Speedtail|F1|LaFerrari|Enzo|Zonda|Huayra|Rimac|Nevera|Venom|Tuatara)\b/i.test(
        model,
      )
    ) {
      return "hypercar_aero";
    }
    if (isCarOpenTop(car)) {
      return "roadster";
    }
    return "supercar_wedge";
  }

  // Track
  if (car.bodyType === "Track" && /\b(Cayenne|Urus|X5|Macan)\b/i.test(model)) {
    return "crossover_suv";
  }
  return "gt_racer";
}

export function resolveCarVisualDna(car: CarSpec): ResolvedCarDna {
  const detectedAutoPreset = detectAutoCarSilhouette(car);
  const explicit = car.visualPreset && car.visualPreset !== "auto" ? car.visualPreset : undefined;
  const silhouette: CarSilhouetteId = explicit ?? detectedAutoPreset;
  const isHero = silhouette.startsWith("hero_") || silhouette === "open_wheel";

  const make = car.make.trim();
  const model = car.model.trim();
  const full = `${make} ${model}`;
  const tags = car.tags ?? [];

  const rqTier: RqTier = car.rq < 30 ? "budget" : car.rq < 65 ? "sport" : "elite";
  const era: CarEra =
    car.year <= 1984
      ? "classic"
      : car.year <= 2001
        ? "retro"
        : car.year <= 2014
          ? "modern"
          : "nextgen";

  // Brand DNA
  let brandSign: BrandSign = "none";
  if (/Porsche/i.test(make)) brandSign = "porsche";
  else if (/BMW/i.test(make)) brandSign = "bmw";
  else if (/Ferrari/i.test(make)) brandSign = "ferrari";
  else if (/Lamborghini/i.test(make)) brandSign = "lambo";
  else if (/Bugatti/i.test(make)) brandSign = "bugatti";
  else if (/Mercedes/i.test(make)) brandSign = "mercedes";
  else if (silhouette === "muscle_coupe" || hasTag(tags, "Muscle")) brandSign = "muscle";
  else if (
    car.country === "JPN" &&
    (silhouette === "jdm_coupe" || silhouette === "hero_jdm_legend")
  ) {
    brandSign = "jdm";
  } else if (car.bodyType === "Rally" || hasTag(tags, "Rally")) {
    brandSign = "rally";
  }

  // Offroad / Rally Kit condition (strict: NEVER blindly on All-Surface or 4x4, NEVER requires High)
  const hasOffroadKit =
    car.tyreType === "Off-Road" ||
    car.bodyType === "Rally" ||
    hasTag(tags, "Off-Road") ||
    hasTag(tags, "Rally") ||
    /\b(Sterrato|Dakar|Safari|Raid|Baja|Rally|Extreme E|TRX|Raptor|Trailcat|Rubicon|Transsyberia|Bowler|Off-?Road|Nomad)\b/i.test(
      model,
    );

  // Tire tread style
  let tireStyle: TireStyle = "standard";
  if (car.tyreType === "Off-Road") tireStyle = "offroad";
  else if (car.tyreType === "All-Surface") tireStyle = "all_surface";
  else if (car.tyreType === "Slick") tireStyle = "slick";
  else if (car.tyreType === "Performance") tireStyle = "performance";

  // Electric detection (note: excludes Hybrids so Panamera/Ferrari hybrids keep exhausts)
  const isElectric =
    (hasTag(tags, "EV") ||
      hasTag(tags, "Electric") ||
      /Tesla|Rimac|Lucid|Rivian|Polestar/i.test(make) ||
      /\b(Taycan|E-Tron|Hummer EV|Twizy|Nevera|Evija|Battista|Ioniq 5|EV6|ID\.)\b/i.test(model)) &&
    !/Hybrid|PHEV/i.test(model);

  const wheelCount: 4 | 6 = silhouette === "hero_gwagon_6x6" || /\b6x6\b/i.test(full) ? 6 : 4;
  const isOpenTop = isCarOpenTop(car) || silhouette === "roadster" || silhouette === "open_wheel";

  // Specific visual details
  const hasRoofSnorkel =
    hasOffroadKit && (silhouette === "hero_huracan" || silhouette === "supercar_wedge");
  const hasRoofRack =
    hasOffroadKit &&
    (silhouette === "hero_911" ||
      silhouette === "hero_gwagon" ||
      silhouette === "hero_defender_wrangler" ||
      silhouette === "boxy_offroad");
  const hasHoodScoop =
    silhouette === "muscle_coupe" ||
    (/\b(Impreza|WRX|STI|Lancer|Evo|Mustang|Challenger|Charger|TRX|Raptor)\b/i.test(model) &&
      rqTier !== "budget");
  const hasRacingStripes =
    silhouette === "hero_charger_daytona" ||
    (silhouette === "muscle_coupe" &&
      (rqTier === "elite" || /\b(GT500|GT350|Viper|Boss|Z\/28|ZL1|Demon)\b/i.test(model)));
  const hasPopUpLook =
    era === "retro" &&
    (silhouette === "jdm_coupe" ||
      silhouette === "hero_countach" ||
      silhouette === "hero_f40" ||
      /\b(Miata|MX-5|RX-7|NSX|MR2|180SX|Testarossa|348|355)\b/i.test(model));

  const hasRearLightBar =
    era === "nextgen" &&
    (brandSign === "porsche" ||
      silhouette === "hero_panamera" ||
      silhouette === "hero_911" ||
      silhouette === "hero_bugatti" ||
      isElectric ||
      /\b(A7|RS7|e-tron|Charger|Stinger)\b/i.test(model));

  // Rim style
  let rimStyle: RimStyle = "multi_spoke";
  if (hasOffroadKit || silhouette === "boxy_offroad" || silhouette === "trophy_truck") {
    rimStyle = "beadlock";
  } else if (era === "classic" || (rqTier === "budget" && era !== "nextgen")) {
    rimStyle = "steel_classic";
  } else if (car.bodyType === "Rally" || (brandSign === "jdm" && hasOffroadKit)) {
    rimStyle = "rally_gold_white";
  } else if (rqTier === "elite" || silhouette === "gt_racer" || silhouette === "hypercar_aero") {
    rimStyle = "forged_elite";
  }

  // Exhaust mode
  let exhaustMode: ExhaustMode = "dual";
  if (isElectric) {
    exhaustMode = "none";
  } else if (silhouette === "hero_gwagon" || silhouette === "hero_gwagon_6x6") {
    exhaustMode = "side";
  } else if (
    rqTier === "elite" ||
    silhouette === "hero_panamera" ||
    silhouette === "hero_ferrari_ff" ||
    silhouette === "hero_huracan" ||
    silhouette === "hero_countach" ||
    silhouette === "hero_f40" ||
    silhouette === "hero_bugatti" ||
    silhouette === "supercar_wedge" ||
    silhouette === "hypercar_aero"
  ) {
    exhaustMode = "quad";
  } else if (rqTier === "budget") {
    exhaustMode = "single";
  }

  // Wing mode
  let wingMode: WingMode = "none";
  if (silhouette === "hero_charger_daytona") wingMode = "daytona_bridge";
  else if (silhouette === "hero_escudo") wingMode = "escudo_twin";
  else if (silhouette === "hero_f40") wingMode = "f40_integrated";
  else if (silhouette === "hero_countach") wingMode = "countach_v";
  else if (silhouette === "gt_racer") wingMode = "gt_swan";
  else if (
    silhouette === "rally_hatch" ||
    silhouette === "hot_hatch" ||
    silhouette === "hero_ferrari_ff" ||
    silhouette === "shooting_brake"
  ) {
    wingMode = silhouette === "hero_ferrari_ff" || isOpenTop ? "lip" : "hatch_roof";
  } else if (
    silhouette === "hero_jdm_legend" ||
    silhouette === "rally_sedan" ||
    (silhouette === "hero_911" && /\b(GT3|GT2|RS)\b/i.test(model)) ||
    (silhouette === "hero_huracan" && /\b(STO|Performante|SVJ|Superveloce)\b/i.test(model)) ||
    (silhouette === "supercar_wedge" && rqTier === "elite") ||
    (silhouette === "hypercar_aero" && /\b(Senna|Jesko Attack|P1|Valkyrie)\b/i.test(model))
  ) {
    wingMode = "gt_mid";
  } else if (
    rqTier !== "budget" &&
    (silhouette === "hero_panamera" ||
      silhouette === "sport_sedan" ||
      silhouette === "modern_gt_coupe" ||
      silhouette === "fastback_gt" ||
      silhouette === "muscle_coupe" ||
      silhouette === "jdm_coupe")
  ) {
    wingMode = "lip";
  }

  // Dimensions calibrated by silhouette + RQ tier + weight + offroad tires
  let length = 4.4;
  let width = 1.92;
  if (silhouette === "micro_city") {
    length = 3.36;
    width = 1.66;
  } else if (
    silhouette === "compact_hatch" ||
    silhouette === "hot_hatch" ||
    silhouette === "rally_hatch"
  ) {
    length = 3.92;
    width = silhouette === "rally_hatch" ? 1.96 : 1.84;
  } else if (silhouette === "hero_beetle") {
    length = 4.02;
    width = 1.78;
  } else if (silhouette === "open_wheel") {
    length = 3.68;
    width = 1.94;
  } else if (silhouette === "roadster") {
    length = 4.08;
    width = 1.88;
  } else if (silhouette === "hero_gwagon_6x6") {
    length = 5.38;
    width = 2.18;
  } else if (silhouette === "hero_hummer") {
    length = 4.86;
    width = 2.22;
  } else if (silhouette === "trophy_truck") {
    length = 5.05;
    width = 2.18;
  } else if (silhouette === "pickup_classic") {
    length = 4.84;
    width = 2.02;
  } else if (silhouette === "hero_panamera" || silhouette === "fastback_gt") {
    length = 4.92;
    width = 2.04;
  } else if (silhouette === "hero_ferrari_ff" || silhouette === "shooting_brake") {
    length = 4.78;
    width = 2.02;
  } else if (silhouette === "wagon_combi") {
    length = 4.62;
    width = 1.9;
  } else if (
    silhouette === "hero_gwagon" ||
    silhouette === "hero_defender_wrangler" ||
    silhouette === "boxy_offroad"
  ) {
    length = 4.54;
    width = 2.02;
  } else if (silhouette === "crossover_suv") {
    length = 4.62;
    width = 2.0;
  } else if (
    silhouette === "hypercar_aero" ||
    silhouette === "hero_bugatti" ||
    silhouette === "gt_racer"
  ) {
    length = 4.56;
    width = 2.12;
  } else if (
    silhouette === "supercar_wedge" ||
    silhouette === "hero_huracan" ||
    silhouette === "hero_countach" ||
    silhouette === "hero_f40"
  ) {
    length = 4.46;
    width = 2.08;
  } else if (silhouette === "hero_911") {
    length = 4.38;
    width = 1.98;
  } else if (silhouette === "hero_charger_daytona") {
    length = 4.96;
    width = 1.98;
  } else if (silhouette === "muscle_coupe") {
    length = 4.64;
    width = 1.98;
  }

  // Subtle RQ width differentiation (budget RQ20 looks noticeably narrower than RQ80-100!)
  if (rqTier === "budget" && !isHero) {
    width *= 0.94;
  } else if (rqTier === "elite" && silhouette !== "micro_city") {
    width *= 1.04;
  }

  const clearanceY = getBaseClearance(car.groundClearance, silhouette, car.bodyType);

  const isOffroadTire = tireStyle === "offroad" || tireStyle === "all_surface";
  let wheelRadius = 0.325;
  if (
    silhouette === "hero_gwagon" ||
    silhouette === "hero_gwagon_6x6" ||
    silhouette === "hero_hummer" ||
    silhouette === "hero_defender_wrangler" ||
    silhouette === "boxy_offroad" ||
    silhouette === "trophy_truck" ||
    silhouette === "pickup_classic" ||
    silhouette === "crossover_suv"
  ) {
    wheelRadius = silhouette === "hero_gwagon_6x6" || silhouette === "trophy_truck" ? 0.44 : 0.4;
  } else if (silhouette === "micro_city" || silhouette === "hero_beetle") {
    wheelRadius = 0.295;
  } else if (rqTier === "budget") {
    wheelRadius = 0.305;
  } else if (rqTier === "elite") {
    wheelRadius = 0.34;
  }

  if (hasOffroadKit && isOffroadTire) {
    wheelRadius += 0.025;
  }
  // Keep tire radius well-proportioned when car has Low ground clearance (e.g., low offroad Porsche!)
  if (car.groundClearance === "Low") {
    wheelRadius = Math.min(wheelRadius, 0.34);
  }

  let wheelWidth = rqTier === "budget" ? 0.21 : rqTier === "elite" ? 0.34 : 0.26;
  if (
    silhouette === "hero_hummer" ||
    silhouette === "hero_gwagon_6x6" ||
    silhouette === "trophy_truck" ||
    tireStyle === "slick"
  ) {
    wheelWidth = Math.max(wheelWidth, 0.35);
  } else if (hasOffroadKit) {
    wheelWidth = Math.max(wheelWidth, 0.3);
  }

  // Smaller rim / thicker tire wall for budget / classic / offroad; huge forged rim for elite street cars
  let rimRatio = 0.64;
  if (tireStyle === "offroad" || hasOffroadKit) rimRatio = 0.52;
  else if (era === "classic" || rqTier === "budget") rimRatio = 0.54;
  else if (rqTier === "elite") rimRatio = 0.72;

  const autoBaseLabel = PRESET_LABEL_MAP.get(detectedAutoPreset) ?? detectedAutoPreset;
  const presetLabelSk = explicit
    ? (PRESET_LABEL_MAP.get(explicit) ?? explicit)
    : `Automaticky (${autoBaseLabel.replace(/^(Hero|Silueta):\s*/, "")})`;

  return {
    silhouette,
    detectedAutoPreset,
    presetLabelSk,
    isHero,
    rqTier,
    era,
    brandSign,
    hasOffroadKit,
    hasRoofSnorkel,
    hasRoofRack,
    hasHoodScoop,
    hasRacingStripes,
    hasPopUpLook,
    tireStyle,
    rimStyle,
    wheelCount,
    isElectric,
    isOpenTop,
    hasRearLightBar,
    exhaustMode,
    wingMode,
    dimensions: {
      length,
      width,
      wheelRadius,
      wheelWidth,
      rimRatio,
      clearanceY,
    },
  };
}
