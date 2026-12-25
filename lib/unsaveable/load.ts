/** UNSAVEABLE: fetch the players and the grids, once. */
import { asset } from "../gameAsset";
import { parsePlayers, type Player } from "./data";
import { parseGrids, type GridBook } from "./grids";
import { Finder } from "./search";

export interface Everything { players: Player[]; finder: Finder; grids: GridBook }
let going: Promise<Everything> | null = null;
const text = async (f: string) => {
  const r = await fetch(asset(`/unsaveable/${f}`));
  if (!r.ok) throw new Error(`${f}: ${r.status}`);
  return r.text();
};
/** Let the screen breathe between two heavy jobs. */
const breath = () => new Promise((r) => setTimeout(r, 0));

export function loadEverything(): Promise<Everything> {
  going ??= (async () => {
    const [grids, core, deep] = await Promise.all([text("grids.txt"), text("players.txt"), text("deep.txt")]);
    const finder = new Finder();
    const a = parsePlayers(core);
    await breath();
    finder.add(a);
    await breath();
    const b = parsePlayers(deep, a.length);
    await breath();
    finder.add(b);
    return { players: a.concat(b), finder, grids: parseGrids(grids) };
  })().catch((e) => { going = null; throw e; });
  return going;
}
