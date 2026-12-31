/**
 * DATA THAT LOADS AFTER THE FIRST SCREEN (lag plan K1, K3, K5, 28 Nov 2026).
 *
 * Harry, 28 Nov: "we have to get really smart about how we are gonna stop lag."
 *
 * Three big data files used to ride in the first download of every page that plays the
 * career (Road to the Golden Ball and about 50 test pages): the made-up names for foreign
 * players (490 KB), the 211 nations' kits (114 KB) and the drawn chances (149 KB). None of
 * them is needed to draw Home or the title. Now they are plain files beside the game's other
 * files (public/star/late/<name>.json, copied from their one source by scripts/late-data.mjs,
 * which next.config.mjs runs for every dev server and build; never edit the copies).
 *
 * How a value is read (`lateValue`), so nothing ever sees an empty file:
 *   - In the browser, every file starts downloading the moment the page's code runs (low
 *     priority, beside the first screen), so it is normally in long before it is needed.
 *   - If code asks before it has arrived, the file is fetched there and then, synchronously
 *     (one blocking request, the same wait the old first download had, only paid when it
 *     really is needed early). The answer is the same either way: no flash, no fallback.
 *   - In node (tests, scripts, the soak), the source file is read from the repo directly.
 *   - On the server while rendering a page (no career exists there), an empty value, once,
 *     with a warning; the browser then reads the real one.
 *
 * Pure plumbing: no React. The holders that hand the data to the game are in
 * nationNames.ts, data/nationKits.ts and authoredScenarios.ts.
 */

/** Each late file and its one source in the repo. scripts/late-data.mjs reads this list too (keep the shape). */
export const LATE_FILES = {
  "nation-names": "data/names/nation-names.json",
  "nation-kits": "lib/star/data/sources/nation_kits_2026-10.json",
  "authored-scenarios": "lib/star/authoredScenarios.json",
  "fhr-patterns": "lib/star/fhr/patterns.json",
} as const;
export type LateName = keyof typeof LATE_FILES;

/** Each copy's content hash, from next.config.mjs (scripts/late-data.mjs) at build / dev start. */
const VERSIONS: Partial<Record<LateName, string>> = (() => {
  try { return JSON.parse(process.env.NEXT_PUBLIC_KIB_LATE_V || "{}"); } catch { return {}; }
})();
/** Where the browser fetches a late file: /star/late/x.json?v=<its hash>, which next.config.mjs keeps for a year. */
export function lateUrl(name: LateName): string {
  const v = VERSIONS[name];
  return `/star/late/${name}.json${v ? `?v=${v}` : ""}`;
}

interface Slot { value: unknown; ready: boolean; loading: Promise<unknown> | null; how: "" | "early" | "blocking" | "node" | "server-empty" }
const slots = new Map<LateName, Slot>();
const slot = (n: LateName): Slot => {
  let s = slots.get(n);
  if (!s) { s = { value: undefined, ready: false, loading: null, how: "" }; slots.set(n, s); }
  return s;
};
const set = (n: LateName, v: unknown, how: Slot["how"]) => { const s = slot(n); if (!s.ready) { s.value = v; s.ready = true; s.how = how; } return slot(n).value; };

const isBrowser = () => typeof window !== "undefined" && typeof document !== "undefined";

/** Node only: read the source file from the repo (tests, scripts). Null on the server without the repo. */
function readInNode(n: LateName): unknown | null {
  try {
    const proc = (globalThis as unknown as { process?: { cwd(): string; getBuiltinModule?(id: string): unknown } }).process;
    const fs = proc?.getBuiltinModule?.("node:fs") as { readFileSync(p: string, e: string): string; existsSync(p: string): boolean } | undefined;
    if (!fs || !proc) return null;
    const file = `${proc.cwd()}/${LATE_FILES[n]}`;
    if (!fs.existsSync(file)) return null;
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch { return null; }
}

/** Start downloading a late file now, in the background (browser; free if already in or on its way). */
export function loadLate(n: LateName): Promise<unknown> {
  const s = slot(n);
  if (s.ready) return Promise.resolve(s.value);
  if (s.loading) return s.loading;
  if (!isBrowser()) { const v = readInNode(n); return Promise.resolve(set(n, v ?? {}, v === null ? "server-empty" : "node")); }
  s.loading = fetch(lateUrl(n), { priority: "low" } as RequestInit)
    .then((r) => { if (!r.ok) throw new Error(`${r.status} ${n}`); return r.json(); })
    .then((v) => set(n, v, "early"))
    .catch(() => { s.loading = null; return undefined; }); // a failed early fetch: the blocking read below tries again
  return s.loading;
}

/** Every late file, in the background (the career page calls this once it is up). */
export function loadAllLate(): Promise<void> {
  return Promise.all((Object.keys(LATE_FILES) as LateName[]).map(loadLate)).then(() => undefined);
}

/** Is a late file in (no read of it will wait)? */
export function lateReady(n: LateName): boolean { return slot(n).ready; }
/** How it arrived: "early" (background, the normal case), "blocking" (asked for before it came), "node", "server-empty". */
export function lateHow(n: LateName): Slot["how"] { return slot(n).how; }

let warned = false;
/** The file's contents, now. Never empty in a browser or in node; see the top of this file. */
export function lateValue<T>(n: LateName): T {
  const s = slot(n);
  if (s.ready) return s.value as T;
  if (!isBrowser()) {
    const v = readInNode(n);
    if (v === null && !warned) { warned = true; console.warn(`late data "${n}" read while rendering on the server: empty here, the browser reads the real file`); }
    if (v === null) return {} as T; // not kept: the next read tries again
    return set(n, v, "node") as T;
  }
  // asked for before the background download finished: fetch it now, synchronously
  try {
    const x = new XMLHttpRequest();
    x.open("GET", lateUrl(n), false);
    x.send();
    if (x.status >= 200 && x.status < 300) return set(n, JSON.parse(x.responseText), "blocking") as T;
  } catch { /* fall through */ }
  console.warn(`late data "${n}" could not be read`);
  return {} as T;
}

/**
 * A record built from a late file the first time anything looks inside it (a key, Object.values,
 * `in`), so a module can still export a plain-looking constant (NATION_KIT_PROFILES,
 * AUTHORED_SCENARIOS) without reading the file while the page's code loads.
 */
export function lateRecord<V>(build: () => Record<string, V>): Record<string, V> {
  const target: Record<string, V> = {};
  let built = false;
  const fill = () => { if (built) return; built = true; Object.assign(target, build()); };
  return new Proxy(target, {
    get(t, k, r) { fill(); return Reflect.get(t, k, r); },
    has(t, k) { fill(); return Reflect.has(t, k); },
    ownKeys(t) { fill(); return Reflect.ownKeys(t); },
    getOwnPropertyDescriptor(t, k) { fill(); return Reflect.getOwnPropertyDescriptor(t, k); },
    set(t, k, v, r) { fill(); return Reflect.set(t, k, v, r); },
    deleteProperty(t, k) { fill(); return Reflect.deleteProperty(t, k); },
  });
}

/** Tests: forget what was read (a fresh page). */
export function resetLateForTest() { slots.clear(); warned = false; }

// In the browser, start every file now: they arrive beside the first screen, not on its critical path.
if (isBrowser()) setTimeout(() => { void loadAllLate(); }, 0);
