/*
 * The part of the hub that stays in the browser when the hub isn't open. It does two things: it shows a message when the hub wakes this phone,
 * and a small page when there is no connection. It keeps nothing of the site and none of the hub's answers, so a new version is there at once
 * and nothing is left behind after signing out. What is worth a message is decided on the server (worker/core/push.ts).
 */
const HOME = self.location.origin, DAY = 24 * 60 * 60 * 1000;
self.addEventListener("install", () => { void self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil(self.clients.claim()); });

/* ------------------------------------------------ no connection */
/** Sign-in with a platform, files and the like go straight to the network: some of them work only once, so nothing here may touch them. */
const NOT_PAGES = /^\/(api|m|u|hook|connect|mcp|authorize|token|register|\.well-known)(\/|$)/;
self.addEventListener("fetch", (e) => {
  const at = new URL(e.request.url); if (e.request.mode !== "navigate" || e.request.method !== "GET" || at.origin !== HOME || NOT_PAGES.test(at.pathname)) return;
  e.respondWith(fetch(e.request).catch(() => new Response(OFFLINE, { status: 503, statusText: "No connection", headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" } })));
});
const OFFLINE = `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="color-scheme" content="light dark"><meta name="theme-color" content="#14432a"><meta http-equiv="refresh" content="15"><title>No connection</title>
<style>
:root{color-scheme:light dark}
body{margin:0;min-height:100dvh;display:grid;place-items:center;padding:24px;box-sizing:border-box;background:light-dark(#fff,#111412);color:light-dark(#141714,#eef1ec);font:16px/1.5 "Inter Variable",system-ui,sans-serif;-webkit-font-smoothing:antialiased}
main{max-width:340px;text-align:center}
svg{width:56px;height:56px;display:block;margin:0 auto 20px}
h1{font:700 28px/1.12 "Inter Tight Variable","Inter Variable",system-ui,sans-serif;letter-spacing:-.01em;margin:0 0 8px}
p{margin:0;color:light-dark(#5b635c,#a3aca4);text-wrap:balance}
a{display:inline-flex;align-items:center;min-height:44px;margin-top:22px;padding:0 20px;border-radius:9px;background:light-dark(#14432a,#a9dcb9);color:light-dark(#fff,#0f2417);font-weight:600;text-decoration:none}
a:focus-visible{outline:3px solid light-dark(#14432a,#a9dcb9);outline-offset:2px}
</style></head><body><main>
<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#14432a"/><path d="M19 12h26a4 4 0 0 1 4 4v36.5a1.5 1.5 0 0 1-2.3 1.3L32 44.500l-14.700 9.300A1.500 1.500 0 0 1 15 52.500V16a4 4 0 0 1 4-4z" fill="#fff"/><path d="M27.500 21.300v14.400a1.200 1.200 0 0 0 1.800 1l11.700-7.200a1.200 1.200 0 0 0 0-2l-11.700-7.200a1.200 1.200 0 0 0-1.800 1z" fill="#14432a"/></svg>
<h1>No connection</h1><p>Your changes are kept. This page tries again by itself.</p><a href="">Try again</a>
</main></body></html>`;

/* ------------------------------------------------ small things it remembers, shared with web/src/lib/push.ts */
const box = () => new Promise((ok, no) => { const r = indexedDB.open("hub-phone", 1); r.onupgradeneeded = () => { r.result.createObjectStore("kept"); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
/** kept("seen") reads, kept("seen", value) writes. */
async function kept(key, value) {
  const d = await box();
  try { return await new Promise((ok, no) => { const t = d.transaction("kept", value === undefined ? "readonly" : "readwrite"), r = value === undefined ? t.objectStore("kept").get(key) : t.objectStore("kept").put(value, key); t.oncomplete = () => ok(value === undefined ? r.result : value); t.onerror = t.onabort = () => no(t.error); }); } finally { d.close(); }
}
/** Asks the hub. `out`: nobody is signed in here any more. */
async function ask(path, body) {
  const r = await fetch(path, { credentials: "same-origin", cache: "no-store", redirect: "error", signal: AbortSignal.timeout(8000), ...(body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}) });
  if (r.status === 401) return { out: true }; if (!r.ok) throw new Error("no answer"); return { value: (await r.json()).value };
}

/* ------------------------------------------------ messages */
/** A small thing never holds up a message: what breaks or takes too long counts as not there. */
const soon = (p, ms = 2000) => Promise.race([p, new Promise((ok) => setTimeout(ok, ms))]).catch(() => undefined);
// Two wake-ups at the same moment take turns, so neither shows what the other just did. One that hangs doesn't stop the next for good.
let turn = Promise.resolve(); const inTurn = (fn) => (turn = soon(turn, 30_000).then(fn));
self.addEventListener("push", (e) => { e.waitUntil(inTurn(wake)); });

/** A wake-up says nothing itself. Every one has to end in a message on the screen, or the browser takes the permission away. */
async function wake() {
  let r = null; for (const wait of [0, 1500]) { if (r) break; if (wait) await new Promise((ok) => setTimeout(ok, wait)); r = await ask("/api/push/news").catch(() => null); }
  if (!r || r.out) return say({ title: "Content hub", line: r ? "Something needs you. Sign in to see it." : "Something needs you in the hub.", to: "/", tag: "hub", ids: [] });
  const all = r.value, seen = (await soon(kept("seen"))) ?? {}, fresh = all.filter((n) => n.ids.some((id) => !seen[id])); await soon(tidy(all));
  // Nothing new since the last one: that one stays, without a sound.
  if (!fresh.length) return say(all[0] ?? { title: "Content hub", line: "Nothing needs you right now.", to: "/", tag: "hub", ids: [] }, true);
  // What can't wait comes last, so it ends up on top, and only that one makes a sound.
  const of = (now) => [fresh.filter((n) => !!n.now === now), all.filter((n) => !!n.now === now)], now = pack(...of(true), 3), rest = pack(...of(false), Math.max(1, 3 - now.length)), out = [...rest, ...now]; for (const n of out) await say(n, n !== out.at(-1));
  const at = Date.now(); await soon(kept("seen", Object.fromEntries([...Object.entries(seen).filter(([, when]) => at - when < 3 * DAY), ...fresh.flatMap((n) => n.ids.map((id) => [id, at]))])));
}
/** The new ones, the most urgent last. More than a few become one message about all of them, and the ones it covers go. */
function pack(fresh, all, most) {
  if (fresh.length <= most) return [...fresh].reverse();
  const same = all.every((n) => n.title === all[0].title), first = all.slice(0, 2).map((n) => (same ? n.line : `${n.title}: ${n.line}`)).join(", "), space = all[0].to.split("/")[1], one = all.every((n) => n.to.split("/")[1] === space);
  return [{ title: same ? `${all[0].title} (${all.length})` : `${all.length} things need you`, line: all.length > 2 ? `${first} and ${all.length - 2} more` : first, tag: `hub.${all[0].now ? "now" : "more"}`, to: one ? `/${space}/calendar` : "/", ids: all.flatMap((n) => n.ids), at: all[0].at, now: all[0].now }];
}
async function say(n, quiet = false) {
  await self.registration.showNotification(n.title, { body: n.line, tag: n.tag, icon: "/icon-192.png", badge: "/icon-badge.png", lang: "en-GB", data: { to: n.to, ids: n.ids }, timestamp: n.at, renotify: !quiet, silent: quiet, requireInteraction: !!n.now });
  if (n.ids.length > 1) for (const s of (await soon(self.registration.getNotifications())) ?? []) if (s.tag !== n.tag && s.data?.ids?.length && s.data.ids.every((id) => n.ids.includes(id))) s.close();
}
/** Takes away what is no longer true. */
async function tidy(all) { const live = new Set(all.flatMap((n) => n.ids)); for (const s of await self.registration.getNotifications()) if (!(s.data?.ids ?? []).some((id) => live.has(id))) s.close(); }

/* ------------------------------------------------ a tap opens the right page */
self.addEventListener("notificationclick", (e) => { e.notification.close(); e.waitUntil(open(e.notification.data?.to)); });
async function open(to) {
  let at = `${HOME}/`; try { const u = new URL(to ?? "/", HOME); if (u.origin === HOME) at = u.href; } catch { /* then the front page */ }
  const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true }), w = all.find((c) => c.focused) ?? all.find((c) => c.visibilityState === "visible") ?? all[0];
  // An open hub goes there by itself, without loading again: an upload or something half written is safe. A page of ours that isn't the hub doesn't answer.
  if (w) { await w.focus().catch(() => null); if (await tell(w, at)) return; }
  await self.clients.openWindow(at).catch(() => null);
}
const tell = (w, at) => new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = () => ok(true); setTimeout(() => ok(false), 1500); w.postMessage({ hub: "go", at }, [c.port2]); });

/** The hub was opened (web/src/lib/push.ts): messages that were sorted out go away, and all of them when nobody is signed in any more. */
self.addEventListener("message", (e) => { if (e.data?.hub === "tidy") e.waitUntil(inTurn(async () => { const r = await ask("/api/push/news").catch(() => null); if (r) await soon(tidy(r.out ? [] : r.value)); })); });

/** The browser gave this phone a new address. Without this the messages would simply stop. */
self.addEventListener("pushsubscriptionchange", (e) => {
  e.waitUntil((async () => {
    const here = await kept("here").catch(() => null); if (!here) return; const key = (await ask("/api/push/key")).value; if (!key) return;
    const sub = e.newSubscription ?? (await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })), r = await ask("/api/hub/ask", { do: "phones.add", with: { endpoint: sub.endpoint, was: here.endpoint } }); if (r.value?.is === "on") await kept("here", { ...here, endpoint: sub.endpoint });
  })());
});
