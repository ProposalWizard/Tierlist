/* The part that talks to your hub. It alone knows the key: pages, and the scripts that run in them, never see it. */
const KEPT = 50;
chrome.storage.local.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
chrome.runtime.onInstalled.addListener(({ reason }) => { if (reason === "install") chrome.runtime.openOptionsPage(); });
chrome.runtime.onStartup.addListener(() => void sendKept().catch(() => {}));

const setup = async () => ({ site: "", key: "", space: null, waiting: [], ...(await chrome.storage.local.get(["site", "key", "space", "waiting", "checked"])) });
const trouble = (code, message) => Object.assign(new Error(message), { code });

/** Asks the hub something. Only ever sent to the address in Settings. */
async function hub(path, body, s) {
  if (!s.site || !s.key) throw trouble("setup", "This button isn't connected to your hub yet."); if (!(await chrome.permissions.contains({ origins: [`${s.site}/*`] }))) throw trouble("setup", "This button may not reach your hub yet.");
  let r, j; try { r = await fetch(`${s.site}/api/s/key/${path}`, { method: "POST", headers: { "content-type": "application/json", "x-hub-key": s.key }, body: JSON.stringify(body), credentials: "omit", redirect: "error", signal: AbortSignal.timeout(20_000) }); j = await r.json(); } catch { throw trouble("net", "The hub didn't answer."); }
  if (!r.ok) throw trouble(j?.code ?? "bad", j?.message ?? "That didn't work. Try again in a moment."); return j.value;
}
const rule = (name, args, s) => hub("run", { do: name, with: args }, s);
async function send(what, name, data, s) {
  if (!/^data:image\/jpeg;base64,/.test(data) || data.length > 12_000_000) throw trouble("bad", "That picture can't be sent.");
  const blob = await (await fetch(data)).blob(), plan = await hub("upload", { name, type: "image/jpeg", bytes: blob.size, what, one: true }, s), at = new URL(plan.url);
  const r = await fetch(`${s.site}${at.pathname}${at.search}`, { method: "PUT", headers: { "content-type": "image/jpeg" }, body: blob, credentials: "omit", redirect: "error", signal: AbortSignal.timeout(60_000) }).catch(() => null); if (!r?.ok) throw trouble("net", "The frames didn't arrive.");
}

/** Links saved while the hub couldn't be reached. They go along with the next one. One the hub will never take is let go, so it can't hold up the rest. */
async function sendKept(s) { s ??= await setup(); for (const a of s.waiting) { try { await rule("swipe.save", a, s); } catch (e) { if (["net", "slow", "login", "setup"].includes(e.code)) throw e; } s.waiting = s.waiting.filter((x) => x !== a); await chrome.storage.local.set({ waiting: s.waiting }); } }
/** The profile's name and address, asked again once a day: it may have been renamed. */
async function placeOf(s) { if (s.space && Date.now() - (s.checked ?? 0) < 86_400_000) return s.space; try { const w = await hub("who", {}, s), space = { name: w.space.name, handle: w.space.handle }; await chrome.storage.local.set({ space, person: w.name, checked: Date.now() }); return space; } catch { return s.space ?? { name: "your hub", handle: "" }; } }
const short = (t, n) => (typeof t === "string" ? t.trim().slice(0, n) : "");

/* ---- what the card on a page may ask for ---- */
let last = 0; const shown = async (id, win) => { const t = await chrome.tabs.get(id); return t.active && t.windowId === win; };
const DO = {
  async save(m) {
    const s = await setup(), url = short(m.url, 4000); if (!/^https?:\/\//.test(url)) throw trouble("bad", "Only web pages can be saved."); if (s.site && url.startsWith(`${s.site}/`)) throw trouble("bad", "This page is your hub.");
    const a = { url, ...(short(m.title, 300) ? { title: short(m.title, 300), guess: true } : {}), ...(short(m.author, 100) ? { author: short(m.author, 100) } : {}), ...(m.seconds > 0 ? { seconds: Math.min(Math.round(m.seconds), 86_400) } : {}), ...(m.kind === "short" || m.kind === "long" ? { kind: m.kind } : {}) };
    try { const r = await rule("swipe.save", a, s), space = await placeOf(s); void sendKept(s).catch(() => {}); return { id: r.id, title: r.title, already: r.already, wasAway: r.wasAway, sheet: !!r.sheet, space: space.name, open: `${s.site}/${space.handle}/swipe?open=${encodeURIComponent(r.id)}` }; }
    catch (e) { if (e.code === "net") await chrome.storage.local.set({ waiting: [...s.waiting.filter((x) => x.url !== url), a].slice(-KEPT) }); throw e; }
  },
  async note(m) { await rule("swipe.save", { url: short(m.url, 4000), note: short(m.note, 2000) }, await setup()); return true; },
  /** The frames. Its card is looked at first: it may have been joined with another one, or somebody was quicker. */
  async frames(m) { const s = await setup(), now = await rule("swipe.get", { id: short(m.id, 60) }, s); if (!now.thumb) await send({ to: "swipe-thumb", swipeId: now.id }, "picture.jpg", m.poster, s); if (!now.sheet) await send({ to: "swipe-sheet", swipeId: now.id }, "frames.jpg", m.sheet, s); return { title: now.title }; },
  /** A picture of the tab you pressed the button on, and of no other: it is checked before and after. Chrome allows two a second. */
  async shot(_, from) {
    const { id, windowId } = from.tab, no = () => trouble("bad", "Another tab is in front."); if (!(await shown(id, windowId))) throw no();
    const pause = last + 520 - Date.now(); if (pause > 0) await new Promise((r) => setTimeout(r, pause)); last = Date.now();
    const data = await chrome.tabs.captureVisibleTab(windowId, { format: "jpeg", quality: 86 }); if (!(await shown(id, windowId))) throw no(); return data;
  },
  async count(m, from) { await chrome.action.setBadgeBackgroundColor({ color: "#14432a" }); await chrome.action.setBadgeText({ tabId: from.tab.id, text: short(m.text, 4) }); return true; },
  async small() { const { small = true, key } = await chrome.storage.local.get(["small", "key"]); return !!key && small; },
  async settings() { await chrome.runtime.openOptionsPage(); return true; },
};
chrome.runtime.onMessage.addListener((m, from, reply) => {
  const f = Object.hasOwn(DO, m?.do ?? "") ? DO[m.do] : null; if (!f || from.id !== chrome.runtime.id || !from.tab) return;
  f(m, from).then((value) => reply({ ok: true, value }), (e) => reply({ ok: false, code: e.code ?? "bad", message: e.code ? e.message : "That didn't work. Try again in a moment." })); return true;
});

/* ---- the button in the toolbar ---- */
async function press(tab) {
  const s = await setup(); if (!s.key) { await chrome.runtime.openOptionsPage(); return; }
  if (!/^https?:\/\//.test(tab.url ?? "")) { await chrome.action.setBadgeText({ tabId: tab.id, text: "–" }); await chrome.action.setTitle({ tabId: tab.id, title: "Only web pages can be saved" }); return; }
  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["find.js", "frames.js", "card.js"] });
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: () => { void globalThis.HubCard.save({ toolbar: true }); } });
  } catch { // A few pages let no button in, like the browser's own shop. Then the hub's own small window does it.
    await chrome.windows.create({ url: `${s.site}/save?${new URLSearchParams({ url: tab.url, title: tab.title ?? "" })}`, type: "popup", width: 500, height: 720 });
  }
}
chrome.action.onClicked.addListener((tab) => void press(tab));
