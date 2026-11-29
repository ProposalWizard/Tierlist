/**
 * A signed-out save of one of the main menu's made-up careers (lib/star/menu/sampleCareers.ts), for the
 * real-game stills of the main menu's player (/star-dev: the opening, Tap to start, the menu).
 *
 *   npx tsx scripts/star-sandbox/menu-save.mts championship > save.json
 */
import { saveCareer, ANON_SCOPE } from "../../lib/star/storage";
import { sampleMenuCareer, type SampleMenuCareer } from "../../lib/star/menu/sampleCareers";

const store = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); },
  clear: () => store.clear(),
  key: (i: number) => [...store.keys()][i] ?? null,
  get length() { return store.size; },
} as Storage;

const c = sampleMenuCareer((process.argv[2] ?? "championship") as SampleMenuCareer);
if (c) saveCareer(c, ANON_SCOPE);
store.set("kib-cookie-consent", "no");
console.log(JSON.stringify(Object.fromEntries(store)));
