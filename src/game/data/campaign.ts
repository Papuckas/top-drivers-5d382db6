import { matchesRaceRequirements } from "../engine/raceRequirements";
import {
  CampaignStage,
  CardPack,
  CarSpec,
  ChallengeSpec,
  PackSlotOdds,
  RarityTier,
} from "../types/game";
import { expandAndBalanceCampaign } from "./campaignExpansion";

const RARITY_RANK: Record<RarityTier, number> = {
  Common: 0,
  Uncommon: 1,
  Rare: 2,
  "Super Rare": 3,
  "Ultra Rare": 4,
  Epic: 5,
  Legendary: 6,
};

export const CARD_PACKS: CardPack[] = [
  {
    id: "plastics",
    name: "Plastics Pack",
    subtitle: "5 kariet · stúpajúce RQ od Common po garantované Uncommon / Rare",
    price: 3200,
    cardCount: 5,
    guaranteedMinRarity: "Uncommon",
    odds: {
      Common: 62.8,
      Uncommon: 34.0,
      Rare: 3.2,
    },
    slotOdds: [
      { Common: 100 },
      { Common: 88, Uncommon: 12 },
      { Common: 74, Uncommon: 26 },
      { Common: 52, Uncommon: 44, Rare: 4 },
      { Uncommon: 88, Rare: 12 },
    ],
    maxLegendaries: 0,
    accentColor: "#94A3B8",
  },
  {
    id: "steel",
    name: "Steel Pack",
    subtitle: "5 kariet · od Common/Uncommon až po garantované Rare / Super Rare",
    price: 7500,
    cardCount: 5,
    guaranteedMinRarity: "Rare",
    odds: {
      Common: 32.0,
      Uncommon: 40.8,
      Rare: 24.4,
      "Super Rare": 2.8,
    },
    slotOdds: [
      { Common: 75, Uncommon: 25 },
      { Common: 55, Uncommon: 45 },
      { Common: 30, Uncommon: 62, Rare: 8 },
      { Uncommon: 72, Rare: 28 },
      { Rare: 86, "Super Rare": 14 },
    ],
    maxLegendaries: 0,
    accentColor: "#10B981",
  },
  {
    id: "aluminum",
    name: "Aluminum Pack",
    subtitle: "5 kariet · silný základ s garanciou Rare a šancou na Ultra Rare",
    price: 14000,
    cardCount: 5,
    guaranteedMinRarity: "Rare",
    odds: {
      Common: 10,
      Uncommon: 38,
      Rare: 38,
      "Super Rare": 12.8,
      "Ultra Rare": 1.2,
    },
    slotOdds: [
      { Common: 50, Uncommon: 50 },
      { Uncommon: 82, Rare: 18 },
      { Uncommon: 58, Rare: 42 },
      { Rare: 78, "Super Rare": 22 },
      { Rare: 52, "Super Rare": 42, "Ultra Rare": 6 },
    ],
    maxLegendaries: 0,
    accentColor: "#38BDF8",
  },
  {
    id: "ceramic",
    name: "Ceramic Pack",
    subtitle: "5 kariet · od Uncommon cez Super Rare až po šancu na Epic a Legendary",
    price: 32000,
    cardCount: 5,
    guaranteedMinRarity: "Super Rare",
    odds: {
      Uncommon: 29,
      Rare: 32.6,
      "Super Rare": 31.2,
      "Ultra Rare": 6.2,
      Epic: 0.9,
      Legendary: 0.1,
    },
    slotOdds: [
      { Uncommon: 100 },
      { Uncommon: 45, Rare: 55 },
      { Rare: 76, "Super Rare": 24 },
      { Rare: 32, "Super Rare": 58, "Ultra Rare": 10 },
      { "Super Rare": 74, "Ultra Rare": 21, Epic: 4.5, Legendary: 0.5 },
    ],
    maxLegendaries: 1,
    accentColor: "#F59E0B",
  },
  {
    id: "carbon_fiber",
    name: "Carbon Fiber Pack",
    subtitle: "5 kariet · prémiový balíček s garanciou Ultra Rare alebo vyššou",
    price: 54000,
    cardCount: 5,
    guaranteedMinRarity: "Ultra Rare",
    odds: {
      Rare: 29.6,
      "Super Rare": 26.4,
      "Ultra Rare": 36.7,
      Epic: 6.64,
      Legendary: 0.66,
    },
    slotOdds: [
      { Rare: 100 },
      { Rare: 48, "Super Rare": 52 },
      { "Super Rare": 62, "Ultra Rare": 38 },
      { "Super Rare": 18, "Ultra Rare": 66, Epic: 15.2, Legendary: 0.8 },
      { "Ultra Rare": 79.5, Epic: 18, Legendary: 2.5 },
    ],
    maxLegendaries: 3,
    accentColor: "#A78BFA",
  },
];

const CERAMIC_ODDS: Partial<Record<RarityTier, number>> = {
  Uncommon: 29,
  Rare: 32.6,
  "Super Rare": 31.2,
  "Ultra Rare": 6.2,
  Epic: 0.9,
  Legendary: 0.1,
};

const CERAMIC_SLOTS: PackSlotOdds = [
  { Uncommon: 100 },
  { Uncommon: 45, Rare: 55 },
  { Rare: 76, "Super Rare": 24 },
  { Rare: 32, "Super Rare": 58, "Ultra Rare": 10 },
  { "Super Rare": 74, "Ultra Rare": 21, Epic: 4.5, Legendary: 0.5 },
];

const CARBON_ODDS: Partial<Record<RarityTier, number>> = {
  Rare: 29.6,
  "Super Rare": 26.4,
  "Ultra Rare": 36.7,
  Epic: 6.64,
  Legendary: 0.66,
};

const CARBON_SLOTS: PackSlotOdds = [
  { Rare: 100 },
  { Rare: 48, "Super Rare": 52 },
  { "Super Rare": 62, "Ultra Rare": 38 },
  { "Super Rare": 18, "Ultra Rare": 66, Epic: 15.2, Legendary: 0.8 },
  { "Ultra Rare": 79.5, Epic: 18, Legendary: 2.5 },
];

const THEMED_SLOT_WEIGHTS: Partial<Record<number, number>> = { 3: 60, 4: 40 };

const SPECIAL_CARD_PACKS: CardPack[] = [
  // ================= TIRES & TRACKS =================
  {
    id: "standard_tires",
    name: "Standard Rain Ceramic",
    subtitle: "1× Standard pneu (K4 60% / K5 40%) · špecialisti do dažďa a na mokrý mestský asfalt",
    category: "tires",
    poolFilter: { tyreType: "Standard" },
    filterLabel: "1× Standard pneu (K4 60% / K5 40%)",
    themedSlotWeights: THEMED_SLOT_WEIGHTS,
    price: 36000,
    cardCount: 5,
    guaranteedMinRarity: "Super Rare",
    odds: CERAMIC_ODDS,
    slotOdds: CERAMIC_SLOTS,
    maxLegendaries: 1,
    accentColor: "#38BDF8",
  },
  {
    id: "offroad_tires",
    name: "Off-Road & Rally Ceramic",
    subtitle: "1× Off-Road / All-Surface (K4 60% / K5 40%) · istota na sneh, blato, štrk a ľad",
    category: "tires",
    poolFilter: { tyreTypes: ["Off-Road", "All-Surface"] },
    filterLabel: "1× Off-Road / All-Surface (K4 60% / K5 40%)",
    themedSlotWeights: THEMED_SLOT_WEIGHTS,
    price: 38000,
    cardCount: 5,
    guaranteedMinRarity: "Super Rare",
    odds: CERAMIC_ODDS,
    slotOdds: CERAMIC_SLOTS,
    maxLegendaries: 1,
    accentColor: "#D97706",
  },
  {
    id: "city_high",
    name: "City & Clearance Ceramic",
    subtitle: "1× Medium / High svetlá výška (K4 60% / K5 40%) · mestské trate a spomaľovače",
    category: "tires",
    poolFilter: { groundClearances: ["Medium", "High"] },
    filterLabel: "1× Medium/High výška (K4 60% / K5 40%)",
    themedSlotWeights: THEMED_SLOT_WEIGHTS,
    price: 35000,
    cardCount: 5,
    guaranteedMinRarity: "Super Rare",
    odds: CERAMIC_ODDS,
    slotOdds: CERAMIC_SLOTS,
    maxLegendaries: 1,
    accentColor: "#10B981",
  },
  {
    id: "track_slick",
    name: "Track & Slick Carbon",
    subtitle: "1× Slick / Performance Low (K4 60% / K5 40%) · okruhové rakety a drag beštie",
    category: "tires",
    poolFilter: { tyreTypes: ["Slick", "Performance"], groundClearance: "Low" },
    filterLabel: "1× Slick / Perf Low (K4 60% / K5 40%)",
    themedSlotWeights: THEMED_SLOT_WEIGHTS,
    price: 64000,
    cardCount: 5,
    guaranteedMinRarity: "Ultra Rare",
    odds: CARBON_ODDS,
    slotOdds: CARBON_SLOTS,
    maxLegendaries: 2,
    accentColor: "#EF4444",
  },

  // ================= REGIONS =================
  {
    id: "region_usa",
    name: "USA Stars & Muscle Ceramic",
    subtitle: "1× USA vozidlo (K4 60% / K5 40%) · americké V8 muscle, drag špeciály aj pick-upy",
    category: "regions",
    poolFilter: { country: "USA" },
    filterLabel: "1× USA auto (K4 60% / K5 40%)",
    themedSlotWeights: THEMED_SLOT_WEIGHTS,
    price: 37000,
    cardCount: 5,
    guaranteedMinRarity: "Super Rare",
    odds: CERAMIC_ODDS,
    slotOdds: CERAMIC_SLOTS,
    maxLegendaries: 1,
    accentColor: "#2563EB",
  },
  {
    id: "region_uk",
    name: "UK Heritage Ceramic",
    subtitle: "1× UK / GBR (K4 60% / K5 40%) · ľahké okruhové autá, GT a britské rally legendy",
    category: "regions",
    poolFilter: { country: "GBR" },
    filterLabel: "1× Britské auto (K4 60% / K5 40%)",
    themedSlotWeights: THEMED_SLOT_WEIGHTS,
    price: 37000,
    cardCount: 5,
    guaranteedMinRarity: "Super Rare",
    odds: CERAMIC_ODDS,
    slotOdds: CERAMIC_SLOTS,
    maxLegendaries: 1,
    accentColor: "#059669",
  },
  {
    id: "region_europe",
    name: "European Grand Tour Ceramic",
    subtitle: "1× Európa (K4 60% / K5 40%) · nemecký Autobahn, talianske superšporty aj hothatche",
    category: "regions",
    poolFilter: { countries: ["GER", "ITA", "FRA", "GBR", "SWE", "CZE"] },
    filterLabel: "1× Európske auto (K4 60% / K5 40%)",
    themedSlotWeights: THEMED_SLOT_WEIGHTS,
    price: 39000,
    cardCount: 5,
    guaranteedMinRarity: "Super Rare",
    odds: CERAMIC_ODDS,
    slotOdds: CERAMIC_SLOTS,
    maxLegendaries: 1,
    accentColor: "#0284C7",
  },
  {
    id: "region_asia",
    name: "Asia JDM & K-Spec Ceramic",
    subtitle: "1× Japonsko & Kórea (K4 60% / K5 40%) · JDM ikony, rally 4×4 a moderné stroje",
    category: "regions",
    poolFilter: { countries: ["JPN", "KOR"] },
    filterLabel: "1× Ázijské auto (K4 60% / K5 40%)",
    themedSlotWeights: THEMED_SLOT_WEIGHTS,
    price: 37000,
    cardCount: 5,
    guaranteedMinRarity: "Super Rare",
    odds: CERAMIC_ODDS,
    slotOdds: CERAMIC_SLOTS,
    maxLegendaries: 1,
    accentColor: "#E11D48",
  },

  // ================= SPECIAL EDITIONS =================
  {
    id: "awd_4x4",
    name: "4×4 All-Drive Ceramic",
    subtitle: "1× pohon 4WD (K4 60% / K5 40%) · maximálna trakcia na mokro, zimu aj štrk",
    category: "special",
    poolFilter: { driveType: "4WD" },
    filterLabel: "1× Pohon 4WD (K4 60% / K5 40%)",
    themedSlotWeights: THEMED_SLOT_WEIGHTS,
    price: 39000,
    cardCount: 5,
    guaranteedMinRarity: "Super Rare",
    odds: CERAMIC_ODDS,
    slotOdds: CERAMIC_SLOTS,
    maxLegendaries: 1,
    accentColor: "#14B8A6",
  },
  {
    id: "rwd_purist",
    name: "RWD Drift & Muscle Ceramic",
    subtitle: "1× pohon RWD (K4 60% / K5 40%) · zadný náhon pre čistokrvnú zábavu a šprinty",
    category: "special",
    poolFilter: { driveType: "RWD" },
    filterLabel: "1× Pohon RWD (K4 60% / K5 40%)",
    themedSlotWeights: THEMED_SLOT_WEIGHTS,
    price: 37000,
    cardCount: 5,
    guaranteedMinRarity: "Super Rare",
    odds: CERAMIC_ODDS,
    slotOdds: CERAMIC_SLOTS,
    maxLegendaries: 1,
    accentColor: "#F97316",
  },
  {
    id: "featherweight",
    name: "Featherweight Slalom Ceramic",
    subtitle: "1× ľahké auto ≤ 1 150 kg (K4 60% / K5 40%) · králi slalomu, G-Force a kartingu",
    category: "special",
    poolFilter: { maxWeightKg: 1150 },
    filterLabel: "1× Váha ≤ 1150 kg (K4 60% / K5 40%)",
    themedSlotWeights: THEMED_SLOT_WEIGHTS,
    price: 38000,
    cardCount: 5,
    guaranteedMinRarity: "Super Rare",
    odds: CERAMIC_ODDS,
    slotOdds: CERAMIC_SLOTS,
    maxLegendaries: 1,
    accentColor: "#06B6D4",
  },
  {
    id: "oldschool_classics",
    name: "Oldschool Classics Pack",
    subtitle: "1× klasika do r. 1999 (K4 60% / K5 40%) · ideálne na dekády 70s, 80s a 90s",
    category: "special",
    poolFilter: { maxYear: 1999 },
    filterLabel: "1× Klasika ≤ 1999 (K4 60% / K5 40%)",
    themedSlotWeights: THEMED_SLOT_WEIGHTS,
    price: 19000,
    cardCount: 5,
    guaranteedMinRarity: "Rare",
    odds: {
      Common: 6,
      Uncommon: 34,
      Rare: 39,
      "Super Rare": 18.6,
      "Ultra Rare": 2.2,
      Epic: 0.2,
    },
    slotOdds: [
      { Common: 30, Uncommon: 70 },
      { Uncommon: 78, Rare: 22 },
      { Uncommon: 22, Rare: 68, "Super Rare": 10 },
      { Rare: 65, "Super Rare": 32, "Ultra Rare": 3 },
      { Rare: 40, "Super Rare": 51, "Ultra Rare": 8, Epic: 1 },
    ],
    maxLegendaries: 0,
    accentColor: "#F59E0B",
  },
  {
    id: "millennium_2000s",
    name: "2000s Millennium Ceramic",
    subtitle: "1× auto z rokov 2000–2009 (K4 60% / K5 40%) · zlatá éra Need for Speed a DTM",
    category: "special",
    poolFilter: { minYear: 2000, maxYear: 2009 },
    filterLabel: "1× Éra 2000–2009 (K4 60% / K5 40%)",
    themedSlotWeights: THEMED_SLOT_WEIGHTS,
    price: 36000,
    cardCount: 5,
    guaranteedMinRarity: "Super Rare",
    odds: CERAMIC_ODDS,
    slotOdds: CERAMIC_SLOTS,
    maxLegendaries: 1,
    accentColor: "#EC4899",
  },
  {
    id: "modern_hyper",
    name: "Modern Hyper & EV Carbon",
    subtitle: "1× novinka 2020+ (K4 60% / K5 40%) · elektrické rakety a moderné okruhové stroje",
    category: "special",
    poolFilter: { minYear: 2020 },
    filterLabel: "1× Auto 2020+ (K4 60% / K5 40%)",
    themedSlotWeights: THEMED_SLOT_WEIGHTS,
    price: 65000,
    cardCount: 5,
    guaranteedMinRarity: "Ultra Rare",
    odds: CARBON_ODDS,
    slotOdds: CARBON_SLOTS,
    maxLegendaries: 2,
    accentColor: "#8B5CF6",
  },
];

CARD_PACKS.push(...SPECIAL_CARD_PACKS);

export const PACK_BY_ID: Record<string, CardPack> = Object.fromEntries(
  CARD_PACKS.map((p) => [p.id, p]),
);

const BASE_CAMPAIGN_STAGES: CampaignStage[] = [
  // ================= USA =================
  {
    id: "usa_1",
    region: "USA",
    stageNumber: 1,
    title: "Detroit Boulevard",
    subtitle: "Úvodný mestský duel na suchom aj mokrom asfalte",
    rqLimit: 165,
    trackIds: [
      "1_4_mile_drag_dry_asphalt",
      "city_streets_dry_asphalt",
      "slalom_test_dry_asphalt",
      "fast_circuit_wet_asphalt",
      "1_2_mile_drag_dry_asphalt",
    ],
    aiCarIds: [
      "ford_crown_vic",
      "honda_civic_eg",
      "vw_golf_mk3_tdi",
      "subaru_gl_wagon",
      "fiat_panda_4x4",
    ],
    cashReward: 2400,
    firstClearPackId: "plastics",
  },
  {
    id: "usa_2",
    region: "USA",
    stageNumber: 2,
    title: "Route 66 Muscle",
    subtitle: "Dlhé rovinky a štrkové okresky juhozápadu",
    rqLimit: 175,
    trackIds: [
      "1_mile_drag_dry_asphalt",
      "twisty_road_gravel",
      "test_bowl_dry_asphalt",
      "city_streets_wet_asphalt",
      "g_force_test_dry_asphalt",
    ],
    aiCarIds: [
      "chevy_camaro_z28",
      "ford_f150_svt",
      "dodge_charger_rt",
      "bmw_e30_325is",
      "mazda_miata_na",
    ],
    cashReward: 2600,
    firstClearPackId: "steel",
  },
  {
    id: "usa_3",
    region: "USA",
    stageNumber: 3,
    title: "Moab Canyon Trail",
    subtitle: "Náročný terén, blato a prudké stúpania",
    rqLimit: 175,
    trackIds: [
      "motocross_track_mud",
      "hill_climb_gravel",
      "1_4_mile_drag_dry_asphalt",
      "forest_road_gravel",
      "city_streets_dry_asphalt",
    ],
    aiCarIds: [
      "jeep_grand_cherokee_59",
      "ford_f150_raptor",
      "chevy_camaro_z28",
      "toyota_hilux_arctic",
      "renault_clio_cup",
    ],
    cashReward: 3800,
    firstClearPackId: "aluminum",
  },
  {
    id: "usa_4",
    region: "USA",
    stageNumber: 4,
    title: "Bonneville & Laguna",
    subtitle: "Súboj maximálnej rýchlosti a okruhovej presnosti",
    rqLimit: 245,
    trackIds: [
      "test_bowl_dry_asphalt",
      "fast_circuit_dry_asphalt",
      "1_mile_drag_dry_asphalt",
      "karting_circuit_dry_asphalt",
      "city_streets_wet_asphalt",
    ],
    aiCarIds: [
      "dodge_challenger_hellcat",
      "caterham_r500",
      "ford_mustang_mach1",
      "bmw_m3_e46",
      "volvo_v60_polestar",
    ],
    cashReward: 5600,
    firstClearPackId: "ceramic",
  },
  {
    id: "usa_5",
    region: "USA",
    stageNumber: 5,
    title: "Amerika Finále: Pikes Peak",
    subtitle: "Elitná skúška cez asfalt, sneh a rekordné rovinky",
    rqLimit: 325,
    trackIds: [
      "hill_climb_snow",
      "1_mile_drag_dry_asphalt",
      "fast_circuit_dry_asphalt",
      "motocross_track_gravel",
      "city_streets_dry_asphalt",
    ],
    aiCarIds: [
      "ram_trx",
      "hennessey_venom_f5",
      "ford_gt_race",
      "ford_f150_raptor",
      "ford_mustang_mach1",
    ],
    cashReward: 9500,
    firstClearPackId: "carbon_fiber",
  },

  // ================= EURÓPA =================
  {
    id: "eur_1",
    region: "Európa",
    stageNumber: 1,
    title: "Alpský štart",
    subtitle: "Úvod do európskych zákrut a premávkových ulíc",
    rqLimit: 165,
    trackIds: [
      "karting_circuit_dry_asphalt",
      "city_streets_dry_asphalt",
      "forest_road_wet_asphalt",
      "1_4_mile_drag_dry_asphalt",
      "slalom_test_wet_asphalt",
    ],
    aiCarIds: [
      "peugeot_205_gti",
      "vw_golf_mk3_tdi",
      "fiat_panda_4x4",
      "bmw_e30_325is",
      "land_rover_defender",
    ],
    cashReward: 2100,
    firstClearPackId: "plastics",
  },
  {
    id: "eur_2",
    region: "Európa",
    stageNumber: 2,
    title: "Britský dážď",
    subtitle: "Klzké asfaltové okruhy a lesné šotoliny",
    rqLimit: 175,
    trackIds: [
      "twisty_road_wet_asphalt",
      "g_force_test_wet_asphalt",
      "forest_road_gravel",
      "1_2_mile_drag_wet_asphalt",
      "karting_circuit_dry_asphalt",
    ],
    aiCarIds: [
      "renault_clio_cup",
      "lotus_elise_s1",
      "ford_escort_rs_cosworth",
      "land_rover_defender",
      "subaru_forester_xt",
    ],
    cashReward: 3200,
    firstClearPackId: "steel",
  },
  {
    id: "eur_3",
    region: "Európa",
    stageNumber: 3,
    title: "Škandinávsky ľad",
    subtitle: "Snehové a ľadové pasáže preveria 4WD aj hmotnosť",
    rqLimit: 205,
    trackIds: [
      "forest_road_snow",
      "slalom_test_ice",
      "hill_climb_snow",
      "city_streets_snow",
      "1_4_mile_drag_snow",
    ],
    aiCarIds: [
      "audi_quattro_ur",
      "volvo_v60_polestar",
      "lancia_delta_s4",
      "toyota_hilux_arctic",
      "fiat_panda_4x4",
    ],
    cashReward: 4600,
    firstClearPackId: "aluminum",
  },
  {
    id: "eur_4",
    region: "Európa",
    stageNumber: 4,
    title: "Nürburgring & Autobahny",
    subtitle: "Technické okruhy a vysokorýchlostné prejazdy",
    rqLimit: 270,
    trackIds: [
      "fast_circuit_dry_asphalt",
      "test_bowl_dry_asphalt",
      "slalom_test_dry_asphalt",
      "twisty_road_wet_asphalt",
      "city_streets_dry_asphalt",
    ],
    aiCarIds: [
      "porsche_911_gt3_997",
      "bmw_m3_e46",
      "audi_rs4_b9",
      "ariel_atom_v8",
      "lotus_elise_s1",
    ],
    cashReward: 6800,
    firstClearPackId: "ceramic",
  },
  {
    id: "eur_5",
    region: "Európa",
    stageNumber: 5,
    title: "Európa Finále: Le Mans & Dakar",
    subtitle: "Hyperšporty na okruhu a rally monštrá v blate",
    rqLimit: 360,
    trackIds: [
      "1_mile_drag_dry_asphalt",
      "fast_circuit_dry_asphalt",
      "motocross_track_mud",
      "g_force_test_dry_asphalt",
      "hill_climb_gravel",
    ],
    aiCarIds: [
      "mclaren_720s",
      "porsche_718_gt4_rs",
      "porsche_959_dakar",
      "ariel_atom_v8",
      "ford_fiesta_wrc",
    ],
    cashReward: 11500,
    firstClearPackId: "carbon_fiber",
  },

  // ================= ÁZIA =================
  {
    id: "asia_1",
    region: "Ázia",
    stageNumber: 1,
    title: "Osaka Kanjo",
    subtitle: "Ľahké japonské hatchbacky v uliciach mesta",
    rqLimit: 170,
    trackIds: [
      "tokyo_loop_dry_asphalt",
      "city_streets_dry_asphalt",
      "karting_circuit_dry_asphalt",
      "1_4_mile_drag_dry_asphalt",
      "slalom_test_dry_asphalt",
    ],
    aiCarIds: [
      "honda_civic_eg",
      "honda_crx_vtec",
      "mazda_miata_na",
      "suzuki_jimny",
      "subaru_gl_wagon",
    ],
    cashReward: 2300,
    firstClearPackId: "plastics",
  },
  {
    id: "asia_2",
    region: "Ázia",
    stageNumber: 2,
    title: "Hakone Touge",
    subtitle: "Nočné horské zákruty na suchom i mokrom povrchu",
    rqLimit: 175,
    trackIds: [
      "twisty_road_dry_asphalt",
      "twisty_road_wet_asphalt",
      "hill_climb_dry_asphalt",
      "g_force_test_dry_asphalt",
      "tokyo_loop_wet_asphalt",
    ],
    aiCarIds: [
      "honda_integra_type_r",
      "mazda_miata_na",
      "honda_crx_vtec",
      "subaru_forester_xt",
      "toyota_supra_mk4",
    ],
    cashReward: 3600,
    firstClearPackId: "steel",
  },
  {
    id: "asia_3",
    region: "Ázia",
    stageNumber: 3,
    title: "Hokkaido Rally",
    subtitle: "Sneh, štrk a horský les v severnom Japonsku",
    rqLimit: 225,
    trackIds: [
      "forest_road_gravel",
      "hill_climb_snow",
      "motocross_track_snow",
      "1_4_mile_drag_wet_asphalt",
      "city_streets_snow",
    ],
    aiCarIds: [
      "subaru_impreza_22b",
      "mitsubishi_evo_vi",
      "toyota_hilux_arctic",
      "suzuki_jimny",
      "subaru_forester_xt",
    ],
    cashReward: 5200,
    firstClearPackId: "aluminum",
  },
  {
    id: "asia_4",
    region: "Ázia",
    stageNumber: 4,
    title: "Wangan Midnight",
    subtitle: "Vysokorýchlostná mestská diaľnica a šprint na 1,6 km",
    rqLimit: 280,
    trackIds: [
      "tokyo_loop_dry_asphalt",
      "1_mile_drag_dry_asphalt",
      "fast_circuit_wet_asphalt",
      "1_2_mile_drag_dry_asphalt",
      "city_streets_dry_asphalt",
    ],
    aiCarIds: [
      "nissan_skyline_r34",
      "toyota_supra_mk4",
      "honda_nsx_r",
      "nissan_gtr_nismo",
      "mitsubishi_evo_vi",
    ],
    cashReward: 7500,
    firstClearPackId: "ceramic",
  },
  {
    id: "asia_5",
    region: "Ázia",
    stageNumber: 5,
    title: "Ázia Finále: Suzuka Masters",
    subtitle: "Vrcholná kombinácia japonských legiend a prototypov",
    rqLimit: 350,
    trackIds: [
      "fast_circuit_dry_asphalt",
      "tokyo_loop_wet_asphalt",
      "1_2_mile_drag_dry_asphalt",
      "hill_climb_mud",
      "slalom_test_dry_asphalt",
    ],
    aiCarIds: [
      "mazda_787b",
      "nissan_gtr_nismo",
      "subaru_impreza_22b",
      "toyota_hilux_arctic",
      "honda_nsx_r",
    ],
    cashReward: 11000,
    firstClearPackId: "carbon_fiber",
  },
];

export const getCampaignStages = () => expandAndBalanceCampaign(BASE_CAMPAIGN_STAGES);
export const CAMPAIGN_STAGES = getCampaignStages();

export const THEMATIC_CHALLENGES: ChallengeSpec[] = [
  {
    id: "chal_90s_jdm",
    title: "90s JDM Legendy",
    subtitle: "Iba japonské vozidlá z rokov 1990–1999",
    ruleSummary: "Krajina: JPN · Rok výroby: 1990–1999 · Limit 210 RQ",
    rqLimit: 210,
    trackIds: [
      "tokyo_loop_dry_asphalt",
      "twisty_road_wet_asphalt",
      "1_4_mile_drag_dry_asphalt",
      "karting_circuit_dry_asphalt",
      "hill_climb_dry_asphalt",
    ],
    aiCarIds: [
      "nissan_skyline_r34",
      "mitsubishi_evo_vi",
      "honda_integra_type_r",
      "honda_crx_vtec",
      "mazda_miata_na",
    ],
    cashReward: 5500,
    bonusPackId: "aluminum",
    filterCheck: (car) => car.country === "JPN" && car.year >= 1990 && car.year <= 1999,
  },
  {
    id: "chal_4wd_expedition",
    title: "Expedícia 4x4",
    subtitle: "Náročný terén, sneh a ľad pre pohon všetkých kolies",
    ruleSummary: "Pohon: iba 4WD · Limit 230 RQ",
    rqLimit: 230,
    trackIds: [
      "motocross_track_mud",
      "hill_climb_snow",
      "slalom_test_ice",
      "forest_road_gravel",
      "city_streets_snow",
    ],
    aiCarIds: [
      "audi_quattro_ur",
      "jeep_wrangler_rubicon",
      "toyota_hilux_arctic",
      "subaru_forester_xt",
      "fiat_panda_4x4",
    ],
    cashReward: 6200,
    bonusPackId: "ceramic",
    filterCheck: (car) => car.driveType === "4WD",
  },
  {
    id: "chal_featherweight",
    title: "Mušia váha",
    subtitle: "Technické trate pre extrémne ľahké vozidlá",
    ruleSummary: "Hmotnosť (séria): pod 1 180 kg · Limit 220 RQ",
    rqLimit: 220,
    trackIds: [
      "slalom_test_dry_asphalt",
      "g_force_test_dry_asphalt",
      "karting_circuit_dry_asphalt",
      "twisty_road_dry_asphalt",
      "alpine_pass_dry_asphalt",
    ],
    aiCarIds: [
      "caterham_r500",
      "lotus_elise_s1",
      "honda_integra_type_r",
      "peugeot_205_gti",
      "mazda_miata_na",
    ],
    cashReward: 5800,
    bonusPackId: "aluminum",
    filterCheck: (car) => car.weightLbs <= 2600,
  },
  {
    id: "chal_city_sprint",
    title: "Mestský šprint",
    subtitle: "Spomaľovače a mokré ulice bez áut s nízkou svetlou výškou",
    ruleSummary: "Svetlá výška: Medium alebo High · Limit 230 RQ",
    rqLimit: 230,
    trackIds: [
      "city_streets_dry_asphalt",
      "city_streets_wet_asphalt",
      "city_streets_snow",
      "city_streets_wet_asphalt",
      "city_streets_dry_asphalt",
    ],
    aiCarIds: [
      "volvo_v60_polestar",
      "ford_escort_rs_cosworth",
      "subaru_impreza_22b",
      "renault_clio_cup",
      "vw_golf_mk3_tdi",
    ],
    cashReward: 5400,
    bonusPackId: "steel",
    filterCheck: (car) => car.groundClearance !== "Low",
  },
];

export const STARTER_GARAGE_CAR_IDS = [
  "honda_civic_eg",
  "mazda_miata_na",
  "fiat_panda_4x4",
  "ford_crown_vic",
  "peugeot_205_gti",
  "subaru_forester_xt",
];

export function rollRarityFromWeights(
  weights: Partial<Record<RarityTier, number>>,
  fallback: RarityTier,
): RarityTier {
  const entries = (Object.entries(weights) as [RarityTier, number][]).filter(([, w]) => w > 0);
  if (entries.length === 0) return fallback;
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let roll = Math.random() * total;
  for (const [rarity, weight] of entries) {
    roll -= weight;
    if (roll <= 0) return rarity;
  }
  return entries[entries.length - 1][0];
}

export function rollRarityFromPack(pack: CardPack, forceMinGuaranteed: boolean): RarityTier {
  const order: RarityTier[] = [
    "Common",
    "Uncommon",
    "Rare",
    "Super Rare",
    "Ultra Rare",
    "Epic",
    "Legendary",
  ];
  const minIdx = order.indexOf(pack.guaranteedMinRarity);

  if (forceMinGuaranteed) {
    const eligible = order
      .slice(minIdx)
      .map((r) => ({ r, w: pack.odds[r] ?? (r === pack.guaranteedMinRarity ? 40 : 0) }));
    const total = eligible.reduce((s, e) => s + e.w, 0);
    let roll = Math.random() * total;
    for (const item of eligible) {
      roll -= item.w;
      if (roll <= 0) return item.r;
    }
    return pack.guaranteedMinRarity;
  }

  return rollRarityFromWeights(pack.odds, pack.guaranteedMinRarity);
}

/**
 * Rolls 5 distinct cards using each pack's exact slotOdds, strictly respecting the pack's
 * allowed rarity tiers (NEVER promoting a rolled Common/Uncommon/Rare above its rolled rarity),
 * reserving RQ headroom within repeated rarities so cards ascend cleanly in RQ,
 * and returning the revealed pack sorted rarest/highest RQ first.
 */
export function rollPackCards(packId: string, catalog: CarSpec[]): CarSpec[] {
  const pack = PACK_BY_ID[packId];
  if (!pack || catalog.length === 0) return [];

  const maxLeg = pack.maxLegendaries ?? 3;
  const count = pack.cardCount;
  const minGuaranteedRank = RARITY_RANK[pack.guaranteedMinRarity];

  // Determine the highest rarity tier this pack is ever allowed to drop
  const allowedRarities = new Set<RarityTier>();
  for (const [r, w] of Object.entries(pack.odds) as [RarityTier, number][]) {
    if (w > 0) allowedRarities.add(r);
  }
  if (pack.slotOdds) {
    for (const slot of pack.slotOdds) {
      for (const [r, w] of Object.entries(slot) as [RarityTier, number][]) {
        if (w > 0) allowedRarities.add(r);
      }
    }
  }
  const maxAllowedRank = Math.max(
    minGuaranteedRank,
    ...[...allowedRarities].map((r) => RARITY_RANK[r]),
  );

  // 1) Roll the exact rarity for each slot 1..5 first
  const rolledRarities: RarityTier[] = [];
  let legendaryCount = 0;

  for (let slot = 0; slot < count; slot++) {
    const slotWeights = pack.slotOdds?.[slot];
    let r: RarityTier = slotWeights
      ? rollRarityFromWeights(slotWeights, pack.guaranteedMinRarity)
      : rollRarityFromPack(pack, slot === count - 1);

    if (slot === count - 1 && RARITY_RANK[r] < minGuaranteedRank) {
      r = pack.guaranteedMinRarity;
    }
    if (RARITY_RANK[r] > maxAllowedRank) {
      r = pack.guaranteedMinRarity;
    }
    if (r === "Legendary" && legendaryCount >= maxLeg) {
      r = "Epic";
    }
    if (r === "Legendary") {
      legendaryCount++;
    }
    rolledRarities.push(r);
  }

  // Sort rolled rarities ascending so RQ progression never collides across tiers
  rolledRarities.sort((a, b) => RARITY_RANK[a] - RARITY_RANK[b]);

  // Choose strictly 1 themed slot index when themedSlotWeights is configured (e.g. K4 60% / K5 40%)
  const themedCatalog = pack.poolFilter
    ? catalog.filter((c) => matchesRaceRequirements(c, pack.poolFilter))
    : [];
  let chosenThemedSlot: number | null = null;
  if (pack.poolFilter && themedCatalog.length > 0 && pack.themedSlotWeights) {
    const entries = Object.entries(pack.themedSlotWeights)
      .map(([idx, weight]) => [Number(idx), weight ?? 0] as const)
      .filter(([idx, weight]) => Number.isInteger(idx) && idx >= 0 && idx < count && weight > 0);
    if (entries.length > 0) {
      const totalWeight = entries.reduce((sum, [, weight]) => sum + weight, 0);
      let weightRoll = Math.random() * totalWeight;
      chosenThemedSlot = entries[entries.length - 1]![0];
      for (const [idx, weight] of entries) {
        weightRoll -= weight;
        if (weightRoll <= 0) {
          chosenThemedSlot = idx;
          break;
        }
      }
    }
  }

  // 2) Draw distinct cars strictly matching each rolled rarity with ascending RQ
  const pulled: CarSpec[] = [];
  const usedIds = new Set<string>();
  let prevRq = 0;

  for (let slot = 0; slot < count; slot++) {
    const targetRarity = rolledRarities[slot];

    // Count how many consecutive remaining slots share this exact same rarity
    let sameTierLeft = 0;
    for (let j = slot + 1; j < count; j++) {
      if (rolledRarities[j] === targetRarity) sameTierLeft++;
    }

    const slotIsThemed =
      Boolean(pack.poolFilter) &&
      themedCatalog.length > 0 &&
      (chosenThemedSlot !== null
        ? slot === chosenThemedSlot
        : !pack.themedSlotIndices || pack.themedSlotIndices.includes(slot));
    const activeCatalog = slotIsThemed ? themedCatalog : catalog;

    let tierPool = activeCatalog.filter((c) => !usedIds.has(c.id) && c.rarity === targetRarity);
    if (tierPool.length === 0 && slotIsThemed) {
      const targetRank = RARITY_RANK[targetRarity];
      const lowerRanks = [...activeCatalog]
        .filter((c) => !usedIds.has(c.id) && RARITY_RANK[c.rarity] <= targetRank)
        .sort((a, b) => RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity]);
      if (lowerRanks.length > 0) {
        const bestFallbackRank = RARITY_RANK[lowerRanks[0]!.rarity];
        tierPool = lowerRanks.filter((c) => RARITY_RANK[c.rarity] === bestFallbackRank);
      } else {
        tierPool = activeCatalog.filter((c) => !usedIds.has(c.id));
      }
    }

    let tierMaxRq = tierPool.length > 0 ? Math.max(...tierPool.map((c) => c.rq)) : 120;
    if (
      !slotIsThemed &&
      chosenThemedSlot !== null &&
      chosenThemedSlot > slot &&
      rolledRarities[chosenThemedSlot] === targetRarity
    ) {
      const themedSameTier = themedCatalog.filter(
        (c) => !usedIds.has(c.id) && c.rarity === targetRarity,
      );
      if (themedSameTier.length > 0) {
        const themedTierMax = Math.max(...themedSameTier.map((c) => c.rq));
        tierMaxRq = Math.min(tierMaxRq, themedTierMax);
      }
    }
    const headroomCap = tierMaxRq - sameTierLeft;

    let candidates = tierPool.filter((c) => c.rq > prevRq && c.rq <= headroomCap);
    if (candidates.length === 0) {
      candidates = tierPool.filter((c) => c.rq >= prevRq && c.rq <= headroomCap);
    }
    if (candidates.length === 0) {
      candidates = tierPool.filter((c) => c.rq > prevRq);
    }
    if (candidates.length === 0) {
      candidates = tierPool.filter((c) => c.rq >= prevRq);
    }
    if (candidates.length === 0) {
      // Still stay strictly inside targetRarity (never leak into a higher rarity!)
      candidates = tierPool;
    }
    if (candidates.length === 0) {
      // Ultimate fallback only if catalog itself lacks this rarity entirely
      candidates = activeCatalog.filter(
        (c) => !usedIds.has(c.id) && RARITY_RANK[c.rarity] <= maxAllowedRank,
      );
    }
    if (candidates.length === 0) {
      candidates = catalog;
    }

    const sorted = [...candidates].sort((a, b) => a.rq - b.rq);
    // Keep early repeated slots in the lower-to-mid band so later slots ascend smoothly
    const sliceLimit =
      sameTierLeft > 0 ? Math.max(1, Math.ceil(sorted.length * 0.65)) : sorted.length;
    const picked = sorted[Math.floor(Math.random() * sliceLimit)];

    pulled.push(picked);
    usedIds.add(picked.id);
    prevRq = Math.max(prevRq, picked.rq);
  }

  // Present opened cards from rarest / highest RQ down to commonest / lowest RQ
  return [...pulled].sort((a, b) => {
    const rankDiff = RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity];
    if (rankDiff !== 0) return rankDiff;
    return b.rq - a.rq;
  });
}
