/** READ THE GAME: fetch the five questions of one test. Every file is a list of one kind; it is read once. */
import { asset } from "../gameAsset";
import type { FactQ } from "./facts";
import { cardsOf, LETTER, type Card, type Round } from "./kinds";
import { readMoment, type Moment } from "./moment";
import type { YardQ } from "./yard/quiz";

export type Question = { kind: Round; q: Moment | FactQ | YardQ; id: string };
const got = new Map<string, Promise<unknown>>();
const read = <T,>(f: string, json: boolean): Promise<T> => { if (!got.has(f)) got.set(f, fetch(asset(`/read-the-game/${f}`)).then((r) => { if (!r.ok) throw new Error(`${f}: ${r.status}`); return json ? r.json() : r.text(); }).catch((e) => { got.delete(f); throw e; })); return got.get(f) as Promise<T>; };
/** Which of a list of `size` the i-th question of a kind is. Extra tests (i from 1000) walk it the other way, so they never spoil the days close by. */
export const slot = (i: number, size: number) => (i < 1000 ? i % size : size - 1 - ((i - 1000) % size));
export async function loadCard({ kind, i }: Card): Promise<Question> {
  const letter = LETTER[kind];
  if (letter) { const L = (await read<string>(`real-${letter}.txt`, false)).split("\n"), turn = Math.floor((i < 1000 ? i : i - 1000) / L.length) % 2 === 1; return { kind, q: readMoment(L[slot(i, L.length)], turn), id: `${kind}${i}` }; }
  const all = await read<Record<string, (FactQ | YardQ)[]>>(kind === "goal" || kind === "chance" ? "facts.json" : "yard.json", true), L = all[kind]; return { kind, q: L[slot(i, L.length)], id: `${kind}${i}` };
}
export const loadTest = (n: number, daily: boolean): Promise<Question[]> => Promise.all(cardsOf(n, daily).map(loadCard));
/** A real move for behind the front page. */
export const loadReel = async (): Promise<Moment> => (await loadCard({ kind: "next", i: 0 })).q as Moment;
