/** READ THE GAME: fetch the five moments of one test (a file holds ten tests, about 34 KB on the wire). */
import { asset } from "../gameAsset";
import { placeOf, readMoment, type Moment } from "./moment";
const got = new Map<number, Promise<string[]>>();
export async function loadTest(n: number, daily: boolean): Promise<Moment[]> {
  const { file, row, flip } = placeOf(n - 1, daily);
  if (!got.has(file)) got.set(file, fetch(asset(`/read-the-game/t${String(file).padStart(2, "0")}.txt`)).then((r) => { if (!r.ok) throw new Error(`${file}: ${r.status}`); return r.text(); }).then((t) => t.split("\n")).catch((e) => { got.delete(file); throw e; }));
  return (await got.get(file)!).slice(row, row + 5).map((l) => readMoment(l, flip));
}
