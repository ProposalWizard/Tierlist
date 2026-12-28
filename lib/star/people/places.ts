/**
 * WHERE A MAN'S FAMILY IS FROM (Harry, 28 Dec 2026: "races don't really match how they look sometimes").
 * A nation is a mix of places; a place is skin, hair and features that belong TOGETHER, so none of them is ever picked apart from
 * the others (RUL-3D-010: real variety inside each place, no one "look" for anybody). Who gets which is people/allowedLooks.ts
 * `wholeLook`. Pure, small: the first screen loads it.
 */
import type { HairTexture } from "../style3d/toon/hairStyles";
import type { Heritage, HairId } from "./presets";

export type Place = "westAfrica" | "eastAfrica" | "caribbean" | "northAfrica" | "middleEast" | "southAsia" | "eastAsia" | "southEastAsia" | "pacific" | "latin" | "southEurope" | "northEurope" | "mixed";
type W<T> = readonly (readonly [T, number])[];
export interface PlaceLook { label: string; /** the presets' word for it (clothes, face types) */ heritage: Heritage; /** SKIN_TONES indexes, inside the heritage's range */ skin: W<number>; texture: W<HairTexture>; hair: W<HairId> }
const COIL: W<HairTexture> = [["coily", 1]], DARK: W<HairId> = [["black", 4], ["darkBrown", 1]];
export const PLACES: Record<Place, PlaceLook> = {
  westAfrica: { label: "West African", heritage: "black", skin: [[5, 1], [6, 3], [7, 3]], texture: COIL, hair: DARK },
  eastAfrica: { label: "East African", heritage: "black", skin: [[5, 1], [6, 3], [7, 2]], texture: COIL, hair: DARK },
  caribbean: { label: "Caribbean", heritage: "black", skin: [[4, 1], [5, 3], [6, 3], [7, 1]], texture: COIL, hair: DARK },
  mixed: { label: "Mixed (Black and white)", heritage: "mixed", skin: [[3, 1], [4, 3], [5, 2]], texture: [["curly", 2], ["coily", 1]], hair: [["black", 2], ["darkBrown", 2], ["brown", 1]] },
  northAfrica: { label: "North African", heritage: "mena", skin: [[2, 1], [3, 2], [4, 2]], texture: [["wavy", 1], ["curly", 1]], hair: DARK },
  middleEast: { label: "Middle Eastern", heritage: "mena", skin: [[2, 2], [3, 3], [4, 1]], texture: [["wavy", 3], ["curly", 1]], hair: DARK },
  southAsia: { label: "South Asian", heritage: "southAsian", skin: [[3, 2], [4, 3], [5, 2]], texture: [["straight", 2], ["wavy", 1]], hair: DARK },
  eastAsia: { label: "East Asian", heritage: "eastAsian", skin: [[1, 3], [2, 2]], texture: [["straight", 1]], hair: DARK },
  southEastAsia: { label: "South-East Asian", heritage: "eastAsian", skin: [[2, 2], [3, 3]], texture: [["straight", 1]], hair: DARK },
  pacific: { label: "Pacific Islander", heritage: "mixed", skin: [[4, 2], [5, 2]], texture: [["curly", 1]], hair: DARK },
  latin: { label: "Latin American", heritage: "latin", skin: [[2, 2], [3, 3], [4, 3]], texture: [["straight", 2], ["wavy", 4], ["curly", 0.5]], hair: [["black", 5], ["darkBrown", 3], ["brown", 1]] },
  southEurope: { label: "Southern European", heritage: "latin", skin: [[2, 4], [3, 1]], texture: [["straight", 2], ["wavy", 3]], hair: [["black", 3], ["darkBrown", 4], ["brown", 2]] },
  northEurope: { label: "Northern European", heritage: "white", skin: [[0, 3], [1, 4]], texture: [["straight", 3], ["wavy", 2]], hair: [["black", 0.5], ["darkBrown", 4], ["brown", 4], ["chestnut", 1], ["fair", 1.5], ["blond", 1.2], ["ginger", 0.6]] },
};

type Mix = Partial<Record<Place, number>>;
/** A squad with no nations told (the match's made-up men): roughly a top division. */
export const ANY_NATION: Mix = { northEurope: 28, southEurope: 12, latin: 12, westAfrica: 14, caribbean: 6, eastAfrica: 3, mixed: 8, northAfrica: 5, middleEast: 3, southAsia: 3, eastAsia: 3 };
const N = "northEurope", S = "southEurope";
/** Nations with more than one common answer. */
const MIXED: Record<string, Mix> = {
  England: { [N]: 60, caribbean: 10, westAfrica: 10, mixed: 14, southAsia: 4, northAfrica: 1, middleEast: 1 },
  France: { [N]: 22, [S]: 18, westAfrica: 30, caribbean: 8, mixed: 10, northAfrica: 12 },
  Netherlands: { [N]: 56, caribbean: 18, mixed: 14, northAfrica: 10, southEastAsia: 2 },
  Belgium: { [N]: 56, westAfrica: 22, northAfrica: 12, mixed: 10 },
  Germany: { [N]: 74, middleEast: 10, westAfrica: 8, mixed: 8 }, Austria: { [N]: 80, middleEast: 8, westAfrica: 6, mixed: 6 },
  Switzerland: { [N]: 50, [S]: 28, westAfrica: 12, mixed: 10 }, Portugal: { [S]: 72, westAfrica: 14, mixed: 14 },
  Spain: { [S]: 86, westAfrica: 5, mixed: 4, latin: 3, northAfrica: 2 }, Italy: { [S]: 92, westAfrica: 5, mixed: 3 },
  Sweden: { [N]: 82, eastAfrica: 6, middleEast: 6, mixed: 6 }, Norway: { [N]: 88, eastAfrica: 4, westAfrica: 3, mixed: 5 }, Denmark: { [N]: 86, westAfrica: 4, mixed: 6, middleEast: 4 },
  Wales: { [N]: 88, mixed: 8, caribbean: 4 }, Scotland: { [N]: 95, mixed: 4, southAsia: 1 }, "Republic of Ireland": { [N]: 88, westAfrica: 8, mixed: 4 },
  "United States": { [N]: 45, latin: 22, caribbean: 18, mixed: 13, eastAsia: 2 }, Canada: { [N]: 48, caribbean: 24, westAfrica: 10, mixed: 12, southAsia: 4, eastAsia: 2 },
  Brazil: { latin: 42, mixed: 28, caribbean: 18, [S]: 12 }, Colombia: { latin: 58, caribbean: 28, mixed: 14 }, Ecuador: { caribbean: 58, latin: 32, mixed: 10 }, Venezuela: { latin: 72, mixed: 18, caribbean: 10 },
  Argentina: { latin: 58, [S]: 40, mixed: 2 }, Uruguay: { [S]: 52, latin: 36, mixed: 12 }, Chile: { latin: 88, [S]: 12 }, Peru: { latin: 80, mixed: 12, caribbean: 8 }, Mexico: { latin: 96, [S]: 4 },
  "Costa Rica": { latin: 74, caribbean: 16, mixed: 10 }, Panama: { caribbean: 60, latin: 26, mixed: 14 }, Honduras: { caribbean: 45, latin: 45, mixed: 10 }, Cuba: { caribbean: 40, mixed: 30, latin: 30 }, "Dominican Republic": { mixed: 45, caribbean: 35, latin: 20 }, "Puerto Rico": { latin: 60, mixed: 25, caribbean: 15 },
  Australia: { [N]: 74, [S]: 12, eastAfrica: 6, middleEast: 4, mixed: 4 }, "New Zealand": { [N]: 74, pacific: 24, mixed: 2 },
  "South Africa": { westAfrica: 72, mixed: 20, [N]: 8 }, Namibia: { westAfrica: 80, mixed: 15, [N]: 5 }, "Cape Verde": { westAfrica: 45, mixed: 55 }, "São Tomé and Príncipe": { westAfrica: 70, mixed: 30 },
  Suriname: { caribbean: 70, mixed: 20, southAsia: 10 }, Guyana: { caribbean: 60, southAsia: 30, mixed: 10 }, "Trinidad and Tobago": { caribbean: 75, mixed: 18, southAsia: 7 }, Mauritius: { southAsia: 45, mixed: 35, eastAfrica: 20 }, Seychelles: { mixed: 60, eastAfrica: 40 }, Madagascar: { mixed: 50, eastAfrica: 50 },
  Turkey: { middleEast: 60, [S]: 40 }, Israel: { middleEast: 55, [S]: 35, eastAfrica: 10 }, Qatar: { middleEast: 60, northAfrica: 20, eastAfrica: 20 }, "Saudi Arabia": { middleEast: 70, eastAfrica: 30 }, "United Arab Emirates": { middleEast: 85, eastAfrica: 15 }, Sudan: { eastAfrica: 80, northAfrica: 20 }, Mauritania: { westAfrica: 65, northAfrica: 35 },
  Kazakhstan: { eastAsia: 60, [N]: 40 }, Kyrgyzstan: { eastAsia: 75, [N]: 25 }, Uzbekistan: { eastAsia: 40, middleEast: 60 }, Turkmenistan: { middleEast: 60, eastAsia: 40 }, Tajikistan: { middleEast: 100 },
  Singapore: { eastAsia: 50, southEastAsia: 30, southAsia: 20 }, Malaysia: { southEastAsia: 75, southAsia: 12, eastAsia: 13 }, Fiji: { pacific: 80, southAsia: 20 },
};
/** Nations that are one place, by name. */
const ONE: Partial<Record<Place, string>> = {
  westAfrica: "Angola|Benin|Botswana|Burkina Faso|Cameroon|Central African Republic|Chad|Congo|DR Congo|Equatorial Guinea|Eswatini|Gabon|Gambia|Ghana|Guinea|Guinea-Bissau|Ivory Coast|Lesotho|Liberia|Malawi|Mali|Mozambique|Niger|Nigeria|Senegal|Sierra Leone|Togo|Zambia|Zimbabwe",
  eastAfrica: "Burundi|Comoros|Djibouti|Eritrea|Ethiopia|Kenya|Rwanda|Somalia|South Sudan|Tanzania|Uganda",
  caribbean: "Anguilla|Antigua and Barbuda|Aruba|Bahamas|Barbados|Belize|Bermuda|British Virgin Islands|Cayman Islands|Curacao|Dominica|Grenada|Haiti|Jamaica|Montserrat|Saint Kitts and Nevis|Saint Lucia|Saint Vincent and the Grenadines|Turks and Caicos Islands|US Virgin Islands",
  northAfrica: "Algeria|Egypt|Libya|Morocco|Tunisia",
  middleEast: "Afghanistan|Armenia|Azerbaijan|Bahrain|Iran|Iraq|Jordan|Kuwait|Lebanon|Oman|Palestine|Syria|Yemen",
  southAsia: "Bangladesh|Bhutan|India|Maldives|Nepal|Pakistan|Sri Lanka",
  eastAsia: "China PR|Chinese Taipei|Hong Kong|Japan|Korea DPR|Korea Republic|Macau|Mongolia",
  southEastAsia: "Brunei|Cambodia|Guam|Indonesia|Laos|Myanmar|Philippines|Thailand|Timor-Leste|Vietnam",
  pacific: "American Samoa|Cook Islands|New Caledonia|Papua New Guinea|Samoa|Solomon Islands|Tahiti|Tonga|Vanuatu",
  latin: "Bolivia|El Salvador|Guatemala|Nicaragua|Paraguay",
  southEurope: "Albania|Andorra|Bosnia and Herzegovina|Bulgaria|Croatia|Cyprus|Georgia|Gibraltar|Greece|Kosovo|Malta|Montenegro|North Macedonia|Romania|San Marino|Serbia",
  northEurope: "Belarus|Czech Republic|Estonia|Faroe Islands|Finland|Hungary|Iceland|Latvia|Liechtenstein|Lithuania|Luxembourg|Moldova|Northern Ireland|Poland|Russia|Slovakia|Slovenia|Ukraine",
};
/** Other spellings the player data uses. */
const ALIAS: Record<string, string> = { "South Korea": "Korea Republic", "North Korea": "Korea DPR", Ireland: "Republic of Ireland", USA: "United States", China: "China PR", Türkiye: "Turkey", "Côte d'Ivoire": "Ivory Coast", "Cote d'Ivoire": "Ivory Coast", Curaçao: "Curacao", Czechia: "Czech Republic", "Congo DR": "DR Congo", "Cabo Verde": "Cape Verde", "Bosnia & Herzegovina": "Bosnia and Herzegovina", "The Gambia": "Gambia" };
const ONE_OF: Record<string, Place> = {};
for (const p of Object.keys(ONE) as Place[]) for (const n of ONE[p]!.split("|")) ONE_OF[n] = p;

/** The places a man of this nation may be from, and how often (unknown nation: ANY_NATION). */
export function placesOf(nation?: string | null): Mix {
  const n = nation ? ALIAS[nation] ?? nation : "";
  return MIXED[n] ?? (ONE_OF[n] ? { [ONE_OF[n]]: 1 } : ANY_NATION);
}
export const knowsNation = (nation: string): boolean => placesOf(nation) !== ANY_NATION;
