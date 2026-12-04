import type { SurfaceType } from '../types/game';

interface CampaignTheme {
  subtitle: string;
  trackIds: string[];
}

const surfaceSuffix: Record<SurfaceType, string> = {
  'Dry Asphalt': 'dry_asphalt', 'Wet Asphalt': 'wet_asphalt',
  Gravel: 'gravel', Mud: 'mud', Snow: 'snow', Ice: 'ice',
};
const dry = (map: string) => `${map}_dry_asphalt`;
const wet = (map: string) => `${map}_wet_asphalt`;
const on = (map: string, surface: SurfaceType) => `${map}_${surfaceSuffix[surface]}`;
const event = (subtitle: string, ...trackIds: string[]): CampaignTheme => ({ subtitle, trackIds });
const circuit = 'fast_circuit';
const highway = 'autobahn_sprint';
const mountain = 'alpine_pass';
const forest = 'forest_road';
const city = 'city_streets';
const desert = 'desert_highway';
const nordic = 'nordic_circle';
const drag = '1_mile_drag';

/** Explicit five-round itineraries, keyed by persistent stage ID; repeats are intentional. */
export const CAMPAIGN_THEMES: Record<string, CampaignTheme> = {
  usa_1: event('Detroitské bulváre · suché ulice a dážď', dry(city), dry(city), dry('1_4_mile_drag'), wet(city), dry(city)),
  usa_2: event('Route 66 · púštne rovinky a štrkové okresky', dry(desert), dry(drag), dry(desert), on('twisty_road', 'Gravel'), dry('1_2_mile_drag')),
  usa_3: event('Moab · štrk, blato a kaňonové stúpania', on(forest, 'Gravel'), on('hill_climb', 'Gravel'), on('motocross_track', 'Mud'), on(forest, 'Gravel'), on('motocross_track', 'Gravel')),
  usa_4: event('Bonneville a Laguna · rýchlostný ovál a asfaltový okruh', dry('test_bowl'), dry(circuit), dry(drag), dry(circuit), dry('test_bowl')),
  usa_5: event('Pikes Peak · horské serpentíny a stúpanie k vrcholu', dry(mountain), dry('hill_climb'), wet(mountain), dry(mountain), on('hill_climb', 'Snow')),
  usa_6: event('Nevada · dlhé suché rovinky v púšti', dry(desert), dry('1_2_mile_drag'), dry(desert), dry(drag), dry(desert)),
  usa_7: event('Rocky Mountains · horské priesmyky a stúpania', dry(mountain), wet(mountain), dry('hill_climb'), dry(mountain), dry('twisty_road')),
  usa_8: event('Pacific Coast · pobrežné zákruty a rýchle úseky', dry('twisty_road'), dry(highway), wet('twisty_road'), dry(highway), dry('twisty_road')),
  usa_9: event('Detroit · mokré mestské bulváre', wet(city), wet(city), wet('1_4_mile_drag'), wet(city), wet(city)),
  usa_10: event('Dakota · štrkové cesty a blatisté pasáže', on(forest, 'Gravel'), on('twisty_road', 'Gravel'), on('motocross_track', 'Mud'), on(forest, 'Gravel'), on('motocross_track', 'Gravel')),
  usa_11: event('Laguna Seca · suchý okruh a rýchle zákruty', dry(circuit), dry(circuit), dry('karting_circuit'), dry(circuit), dry(circuit)),
  usa_12: event('Great Lakes · daždivé okresky a mokré rovinky', wet(forest), wet('twisty_road'), wet(highway), wet(forest), wet('1_2_mile_drag')),
  usa_13: event('Utah · rýchlostné šprinty a púštny horizont', dry(desert), dry(drag), dry('test_bowl'), dry(desert), dry(drag)),
  usa_14: event('Rallycross · štrk a blato na terénnom okruhu', on('motocross_track', 'Gravel'), on('motocross_track', 'Mud'), on('karting_circuit', 'Gravel'), on('motocross_track', 'Gravel'), on('motocross_track', 'Mud')),
  usa_15: event('Americké finále · púšť, okruh, hory a štrková rally', dry(desert), dry(circuit), dry(mountain), on(forest, 'Gravel'), dry(drag)),

  eur_1: event('Alpy · suché a mokré horské serpentíny', dry(mountain), dry('twisty_road'), wet(mountain), dry(mountain), wet('twisty_road')),
  eur_2: event('Britský dážď · mokré asfaltové okruhy a lesné cesty', wet(circuit), wet(forest), wet('karting_circuit'), wet(circuit), wet('twisty_road')),
  eur_3: event('Škandinávia · snehové lesy a ľadový okruh', on(nordic, 'Snow'), on(nordic, 'Ice'), on(forest, 'Snow'), on(nordic, 'Snow'), on('1_4_mile_drag', 'Snow')),
  eur_4: event('Nürburgring a autobahny · rýchle okruhy a diaľničné šprinty', dry(circuit), dry(highway), dry(drag), wet(highway), dry(circuit)),
  eur_5: event('Le Mans a Dakar · okruhové rovinky a štrková rally', dry(circuit), dry(drag), on(forest, 'Gravel'), dry(circuit), on('motocross_track', 'Gravel')),
  eur_6: event('Côte d’Azur · pobrežné asfaltové zákruty', dry('twisty_road'), dry(mountain), dry('twisty_road'), wet(mountain), dry('twisty_road')),
  eur_7: event('Black Forest · suché a mokré cesty v lese', dry(forest), wet(forest), dry(forest), dry('twisty_road'), wet(forest)),
  eur_8: event('Silverstone · daždivý asfaltový okruh', wet(circuit), wet(circuit), wet('karting_circuit'), wet(circuit), wet(circuit)),
  eur_9: event('Autobahn · diaľničné rovinky a maximálna rýchlosť', dry(highway), dry(drag), dry(highway), wet(highway), dry('1_2_mile_drag')),
  eur_10: event('Transfăgărășan · horské serpentíny a priesmyky', dry(mountain), wet(mountain), dry('twisty_road'), dry(mountain), wet('twisty_road')),
  eur_11: event('Monza · rýchlostné okruhy a dlhé rovinky', dry(circuit), dry(drag), dry(circuit), dry('1_2_mile_drag'), dry(circuit)),
  eur_12: event('Nordic Winter · výhradne sneh a ľad', on(nordic, 'Snow'), on(nordic, 'Ice'), on(forest, 'Snow'), on(mountain, 'Snow'), on(nordic, 'Snow')),
  eur_13: event('Monte Carlo · asfaltové ulice a technické zákruty', dry(city), dry('slalom_test'), wet(city), dry('karting_circuit'), dry(city)),
  eur_14: event('Európska rally · štrkové lesy a blatisté cesty', on(forest, 'Gravel'), on('twisty_road', 'Mud'), on('motocross_track', 'Gravel'), on(forest, 'Mud'), on('twisty_road', 'Gravel')),
  eur_15: event('Európske finále · diaľnica, okruh, Alpy a zimný sever', dry(highway), dry(circuit), wet(mountain), on(nordic, 'Snow'), dry(circuit)),

  asia_1: event('Osaka · mestské okruhy a ulice', dry('tokyo_loop'), dry(city), dry('tokyo_loop'), dry(city), dry('tokyo_loop')),
  asia_2: event('Hakone · suché a mokré horské serpentíny', dry(mountain), wet('twisty_road'), dry(mountain), dry('twisty_road'), wet(mountain)),
  asia_3: event('Hokkaido · zasnežené lesy a štrková rally', on(forest, 'Snow'), on('motocross_track', 'Snow'), on(forest, 'Gravel'), on(mountain, 'Snow'), on(forest, 'Snow')),
  asia_4: event('Wangan · mestská diaľnica a šprinty na maximálnu rýchlosť', dry('tokyo_loop'), dry(drag), dry('tokyo_loop'), dry('1_2_mile_drag'), wet('tokyo_loop')),
  asia_5: event('Suzuka · suchý a mokrý asfaltový okruh', dry(circuit), dry(circuit), wet(circuit), dry('karting_circuit'), dry(circuit)),
  asia_6: event('Shanghai · mestské bulváre bez tokijského viaduktu', dry(city), wet(city), dry(city), dry('1_4_mile_drag'), dry(city)),
  asia_7: event('Mount Fuji · horské stúpania a serpentíny', dry(mountain), dry('hill_climb'), wet(mountain), dry('twisty_road'), dry(mountain)),
  asia_8: event('Seoul · mestské asfaltové okruhy', dry(city), wet(city), dry('karting_circuit'), dry(city), wet('karting_circuit')),
  asia_9: event('Fuji Speedway · vysokorýchlostný okruh a dlhé rovinky', dry(circuit), dry(drag), dry(circuit), wet(circuit), dry('1_2_mile_drag')),
  asia_10: event('Hokkaido Winter · výhradne zasnežené lesné a horské cesty', on(forest, 'Snow'), on(mountain, 'Snow'), on('motocross_track', 'Snow'), on(forest, 'Snow'), on(mountain, 'Snow')),
  asia_11: event('Suzuka · technické a rýchle asfaltové okruhy', dry(circuit), dry('karting_circuit'), dry(circuit), wet(circuit), dry(circuit)),
  asia_12: event('Tokyo Rain · mokré diaľničné viadukty a ulice', wet('tokyo_loop'), wet(city), wet('tokyo_loop'), wet(city), wet('tokyo_loop')),
  asia_13: event('Japonská rally · štrk, blato a horské lesy', on(forest, 'Gravel'), on('twisty_road', 'Mud'), on('motocross_track', 'Gravel'), on(forest, 'Mud'), on(forest, 'Gravel')),
  asia_14: event('Asian Speed · diaľnice, dlhé dragy a rýchly okruh', dry(highway), dry(drag), dry(circuit), dry(highway), dry('1_2_mile_drag')),
  asia_15: event('Ázijské finále · Tokyo, Suzuka, horské cesty a zimná rally', dry('tokyo_loop'), dry(circuit), wet(mountain), on(forest, 'Snow'), dry(circuit)),
};
