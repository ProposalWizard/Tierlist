/** lib/mb/peaks.ts — worlds 7 and 8 in order: Cake Mountain (bake.ts) and the Dragon's Back (wyrm.ts), where the story ends, with their two great moments from moments.ts. */
import { eaten, flight } from "./moments"; import type { Level } from "./make";
import { candles, choc, geysers, icing, sugar, truffles, wafers } from "./bake"; import { armoury, bones, breath, darkwing, dragoncastle, forge, tail } from "./wyrm";
export const PEAKS = (): Level[] => [sugar(), wafers(), truffles(), choc(), eaten(), geysers(), candles(), icing(), tail(), bones(), forge(), breath(), armoury(), darkwing(), flight(), dragoncastle()];
