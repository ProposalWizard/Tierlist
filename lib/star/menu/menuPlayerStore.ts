/**
 * WHERE THE MENU'S PLAYER PICTURE IS KEPT (28 Nov 2026): on this device only. Memory for this visit (an object
 * URL, shown with no wait), the browser's database (IndexedDB) for the next visit, keyed by menuPlayerKey
 * (menuPlayer.ts: his look, kit, what he holds, the tier's light). A picture is 40-120 KB; the newest
 * KEEP_MENU_PLAYERS are kept. Never in the career save (it syncs to the cloud).
 *
 * No database (a private window): memory only, the picture is made again next visit. Nothing breaks.
 */

const DB = "star-menu-player";
const STORE = "pics";
export const KEEP_MENU_PLAYERS = 8;

export interface MenuPlayerPic {
  url: string;
  /** Where his boots touch the ground and the top of what he holds, as fractions of the picture's height (from the top). */
  foot: number;
  top: number;
  /** The picture's size in pixels. */
  w: number;
  h: number;
  /** His boots across the picture (centre and width, fractions of its width): the contact shadow goes there. */
  fx?: number;
  fw?: number;
}
interface Row { k: string; at: number; blob: Blob; foot: number; top: number; w: number; h: number; fx?: number; fw?: number }

const memory = new Map<string, MenuPlayerPic>();

/** The picture for this key if it is already in memory (no waiting). */
export function menuPlayerFromMemory(key: string): MenuPlayerPic | null {
  return memory.get(key) ?? null;
}

function open(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: "k" }); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch { resolve(null); }
  });
}

function remember(r: Pick<Row, "k" | "blob" | "foot" | "top" | "w" | "h" | "fx" | "fw">): MenuPlayerPic {
  const had = memory.get(r.k);
  if (had) return had;
  const pic = { url: URL.createObjectURL(r.blob), foot: r.foot, top: r.top, w: r.w, h: r.h, fx: r.fx, fw: r.fw };
  memory.set(r.k, pic);
  return pic;
}

/** The kept picture (memory, then the database), or null. Never throws. */
export async function getMenuPlayer(key: string): Promise<MenuPlayerPic | null> {
  const hit = memory.get(key);
  if (hit) return hit;
  const db = await open();
  if (!db) return null;
  try {
    const req = db.transaction(STORE, "readonly").objectStore(STORE).get(key);
    const row = await new Promise<Row | undefined>((res) => { req.onsuccess = () => res(req.result as Row | undefined); req.onerror = () => res(undefined); });
    return row?.blob ? remember(row) : null;
  } catch { return null; } finally { db.close(); }
}

/** Keep a new picture (and drop the oldest past KEEP_MENU_PLAYERS). Returns it ready to show. */
export async function putMenuPlayer(key: string, blob: Blob, meta: { foot: number; top: number; w: number; h: number; fx?: number; fw?: number }): Promise<MenuPlayerPic> {
  const pic = remember({ k: key, blob, ...meta });
  const db = await open();
  if (!db) return pic;
  try {
    const st = db.transaction(STORE, "readwrite").objectStore(STORE);
    st.put({ k: key, at: Date.now(), blob, ...meta } satisfies Row);
    const all = st.getAll();
    await new Promise<void>((res) => {
      all.onsuccess = () => {
        const rows = (all.result as Row[]).sort((a, b) => b.at - a.at);
        for (const r of rows.slice(KEEP_MENU_PLAYERS)) st.delete(r.k);
        res();
      };
      all.onerror = () => res();
    });
  } catch { /* memory only */ } finally { db.close(); }
  return pic;
}
