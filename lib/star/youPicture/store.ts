/**
 * WHERE YOUR 3D PLAYER'S PICTURES ARE KEPT: on this device, never in the save (the save goes to your account). Memory for
 * this visit, the browser's own database for the next one, by youLook's key. A picture is 30 to 70 KB and the newest KEEP
 * are kept. No database (a private window): memory only, made again next visit.
 */
const DB = "star-you-pictures", STORE = "pics";
/** Three careers, the other side of a "two versions" message, room for each to have changed its shirt, the main menu's own (menu/career/youStill.ts) and a full Hall of Fame. */
export const KEEP_YOU_PICTURES = 54;
interface Row { k: string; at: number; blob: Blob }

const memory = new Map<string, string>();
export const youPictureFromMemory = (key: string): string | null => memory.get(key) ?? null;

function open(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((done) => {
    try {
      const q = indexedDB.open(DB, 1);
      q.onupgradeneeded = () => { if (!q.result.objectStoreNames.contains(STORE)) q.result.createObjectStore(STORE, { keyPath: "k" }); };
      q.onsuccess = () => done(q.result);
      q.onerror = q.onblocked = () => done(null);
    } catch { done(null); }
  });
}
const remember = (key: string, blob: Blob): string => {
  const had = memory.get(key);
  if (had) return had;
  const url = URL.createObjectURL(blob);
  memory.set(key, url);
  return url;
};

/** The kept picture, or null. Never throws. */
export async function getYouPicture(key: string): Promise<string | null> {
  const had = memory.get(key);
  if (had) return had;
  const db = await open();
  if (!db) return null;
  try {
    const q = db.transaction(STORE, "readonly").objectStore(STORE).get(key);
    const row = await new Promise<Row | undefined>((done) => { q.onsuccess = () => done(q.result as Row | undefined); q.onerror = () => done(undefined); });
    return row?.blob ? remember(key, row.blob) : null;
  } catch { return null; } finally { db.close(); }
}

export async function putYouPicture(key: string, blob: Blob): Promise<string> {
  const url = remember(key, blob), db = await open();
  if (!db) return url;
  try {
    const st = db.transaction(STORE, "readwrite").objectStore(STORE);
    st.put({ k: key, at: Date.now(), blob } satisfies Row);
    const all = st.getAll();
    await new Promise<void>((done) => {
      all.onsuccess = () => { for (const r of (all.result as Row[]).sort((a, b) => b.at - a.at).slice(KEEP_YOU_PICTURES)) st.delete(r.k); done(); };
      all.onerror = () => done();
    });
  } catch { /* memory only */ } finally { db.close(); }
  return url;
}
