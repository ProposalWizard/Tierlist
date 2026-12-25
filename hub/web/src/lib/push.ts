/**
 * Messages on this phone or computer when the hub needs a person ("Post by hand now", "Post failed").
 * The Settings page uses the first three; the service worker is web/public/sw.js, and worker/core/push.ts says what is worth a message.
 */
import { navigate } from "wouter/use-browser-location";
import type { News } from "../../../worker/core/push";
import { call } from "./api";
import { askBook, cache } from "./hub";
import type { Me } from "./me";

export type PushState = /** they arrive here */ "on" | "off" | /** the person said no in the browser */ "blocked" | /** this browser can't; an iPhone needs the hub on its home screen first */ "cant";
const can = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const who = () => cache.getQueryData<Me>(["me"])?.person.id ?? null;

/* ------------------------------------------------ what this browser remembers, in the place the service worker can read too */
/** Who switched messages on here, and the address they come in at. Somebody else who signs in on the same browser starts with them off. */
interface Here { person: string; endpoint: string }
const box = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open("hub-phone", 1); r.onupgradeneeded = () => { r.result.createObjectStore("kept"); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error ?? new Error("nothing can be kept in this browser")); });
/** Messages it has shown, and when. */
type Seen = Record<string, number>;
async function kept<V>(key: "here" | "seen", set?: V | null): Promise<V | null> {
  const d = await box();
  try { return await new Promise((ok, no) => { const t = d.transaction("kept", set === undefined ? "readonly" : "readwrite"), s = t.objectStore("kept"), r = set === undefined ? (s.get(key) as IDBRequest<V | null | undefined>) : null; if (set !== undefined) s.put(set, key); t.oncomplete = () => ok(r ? (r.result ?? null) : set!); t.onerror = t.onabort = () => no(t.error ?? new Error("nothing can be kept in this browser")); }); } finally { d.close(); }
}
const here = (set?: Here | null) => kept<Here>("here", set);

/* ------------------------------------------------ the browser's side */
const worker = async () => (can() ? ((await navigator.serviceWorker.getRegistration()) ?? null) : null);
const ready = async () => { await navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }); return navigator.serviceWorker.ready; };
const bytes = (k: string) => Uint8Array.from(atob(k.replace(/-/g, "+").replace(/_/g, "/")), (x) => x.charCodeAt(0));
/** This browser's address for messages, made for the hub's present key. `anew`: the old address no longer works. */
async function address(r: ServiceWorkerRegistration, anew = false): Promise<PushSubscription> {
  const key = bytes((await call<string>("/api/push/key")).value), had = await r.pushManager.getSubscription(), its = had?.options.applicationServerKey; if (had && !anew && (!its || new Uint8Array(its).every((x, i) => x === key[i]))) return had;
  await had?.unsubscribe(); return r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
}

/** Once for each page: a phone that was switched on by this person goes on after a new sign-in, or with a new address. One that was taken out in Settings stays out. */
let going: Promise<boolean> | null = null;
const goOn = () => (going ??= goOnNow().then(() => true, () => { going = null; return false; }));
async function goOnNow() {
  const h = await here(); if (!h || h.person !== who() || Notification.permission !== "granted") return; const r = await ready();
  for (const anew of [false, true]) {
    const sub = await address(r, anew), { is } = await askBook("phones.add", { endpoint: sub.endpoint, was: h.endpoint }); if (is === "dead" && !anew) continue;
    if (is === "on") await here({ ...h, endpoint: sub.endpoint }); else { await here(null); await sub.unsubscribe(); } return;
  }
}

/* ------------------------------------------------ the Settings page */
export async function pushState(): Promise<PushState> {
  if (!can()) return "cant"; if (Notification.permission === "denied") return "blocked"; if (Notification.permission !== "granted") return "off";
  const sure = await goOn(), h = await here().catch(() => null), sub = await (await worker())?.pushManager.getSubscription(); if (!h || !sub || h.person !== who()) return "off"; if (!sure) return "on";
  // Taken out of the list a moment ago, here or on another device.
  const list = await askBook("phones.list", {}).catch(() => null); if (!list || list.some((p) => p.here)) return "on"; await here(null); await sub.unsubscribe(); return "off";
}
/** Straight from a tap: a browser only asks its question then, so that comes before everything else. */
export async function turnOnPush(): Promise<PushState> {
  if (!can()) return "cant"; const said = await Notification.requestPermission(); if (said !== "granted") return said === "denied" ? "blocked" : "off";
  const person = who(); if (!person) return "off"; const sub = await address(await ready()); await here({ person, endpoint: sub.endpoint });
  try { await askBook("phones.add", { endpoint: sub.endpoint }); } catch (e) { await here(null); throw e; } going = Promise.resolve(true);
  // What was going on before is no news: the first message is about the first new thing.
  const old = await call<News[]>("/api/push/news").catch(() => null), now = Date.now(); if (old) await kept<Seen>("seen", Object.fromEntries(old.value.flatMap((n) => n.ids.map((id) => [id, now])))); return "on";
}
export async function turnOffPush(): Promise<PushState> {
  const r = await worker(), sub = await r?.pushManager.getSubscription(), h = await here().catch(() => null); await here(null).catch(() => null);
  // Either is enough: an address that no longer works is taken out by the hub at its next message.
  const [there, it] = await Promise.allSettled([askBook("phones.remove", { endpoint: sub?.endpoint ?? h?.endpoint ?? "" }), sub?.unsubscribe()]); if (there.status === "rejected" && (it.status === "rejected" || !it.value)) { await here(h).catch(() => null); throw there.reason; }
  for (const n of (await r?.getNotifications()) ?? []) n.close(); return "off";
}

/* ------------------------------------------------ from the first moment of a page (main.tsx) */
export function startPush() {
  if (!("serviceWorker" in navigator)) return; const sw = navigator.serviceWorker;
  // A tapped message, while the hub is open: go to its page without loading everything again. The answer tells the service worker that it worked.
  sw.addEventListener("message", (e: MessageEvent<{ hub?: string; at?: string } | null>) => { if (e.data?.hub !== "go" || !e.data.at) return; const to = new URL(e.data.at, location.origin); if (to.origin !== location.origin) return; e.ports[0]?.postMessage("there"); navigate(to.pathname + to.search); }); sw.startMessages();
  // Whoever opens the hub sees what is going on, so messages about things that were sorted out go away.
  const tidy = async () => { const r = await worker(); if (r?.active && document.visibilityState === "visible" && (await r.getNotifications()).length) r.active.postMessage({ hub: "tidy" }); }; document.addEventListener("visibilitychange", () => void tidy().catch(() => null));
  const begin = () => void sw.register("/sw.js", { updateViaCache: "none" }).then(tidy).catch(() => null); if (document.readyState === "complete") begin(); else addEventListener("load", begin, { once: true });
  if (can()) { const stop = cache.getQueryCache().subscribe(() => { if (!who()) return; stop(); setTimeout(() => void goOn(), 3000); }); }
}
