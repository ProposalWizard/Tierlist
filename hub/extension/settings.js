/* The button's own page: which hub, which key, and does it work. */
const $ = (id) => document.getElementById(id), says = (text, tone = "") => { $("says").textContent = text; $("says").className = tone; };
/** The hub hands out one line with both in it: https://hub.example#hub_abc. It may be pasted in either box. */
function split(text) { const m = /^\s*(https?:\/\/[^\s#]+?)\/?#(hub_[\w-]+)\s*$/.exec(text); return m ? { site: m[1], key: m[2] } : null; }
const origin = (text) => { try { const t = text.trim(), u = new URL(/^https?:\/\//.test(t) ? t : `https://${t}`); return (u.protocol === "https:" && u.hostname.includes(".")) || u.hostname === "127.0.0.1" ? u.origin : null; } catch { return null; } };
const both = (b) => { $("site").value = b.site; $("key").value = b.key; }, kept = () => chrome.storage.local.get(["site", "key", "space", "person", "small"]);

/** Asks the hub whose key this is. The steps to make a new one show again when it doesn't work. */
async function ask(site, key) {
  let r, j; try { r = await fetch(`${site}/api/s/key/who`, { method: "POST", headers: { "content-type": "application/json", "x-hub-key": key }, body: "{}", credentials: "omit", redirect: "error", signal: AbortSignal.timeout(15_000) }); j = await r.json(); } catch { return says("There is no hub at that address, or it didn't answer.", "bad"); }
  $("lead").hidden = r.ok; if (!r.ok) return says(j.message ?? "The hub said no.", "bad"); const { space, name, role } = j.value ?? {};
  if (!space || role === "viewer") return says("This key can only look, so it can't save. Make one in Swipe file, Save from any page.", "bad");
  await chrome.storage.local.set({ site, key, space: { name: space.name, handle: space.handle }, person: name, checked: Date.now() }); says(`It works. What you save goes to ${space.name}, as ${name}.`, "good");
}
async function check() {
  const b = split($("site").value) ?? split($("key").value); if (b) both(b); const site = origin($("site").value), key = $("key").value.trim();
  if (!site) return says("Paste your hub's address first. It starts with https://", "bad"); if (!/^hub_[\w-]{10,}$/.test(key)) return says("That isn't a key from the hub. It starts with hub_", "bad"); $("site").value = site;
  // Chrome asks you once whether this button may talk to your hub, and to no other site.
  says("Your browser asks if this button may talk to your hub. Press Allow."); if (!(await chrome.permissions.request({ origins: [`${site}/*`] }).catch(() => false))) return says("Without your yes the button can't talk to your hub. Press Check it works again.", "bad");
  $("go").disabled = true; says("Checking…"); await ask(site, key); $("go").disabled = false;
}
/** Opened, or looked at again: what is kept, and whether it still works. Not while you are typing something new. */
async function look() {
  const s = await kept(); if (!s.key) return; if ($("key").value && $("key").value !== s.key) return; both(s);
  if (await chrome.permissions.contains({ origins: [`${s.site}/*`] })) await ask(s.site, s.key); else says("Press Check it works, so your browser lets this button talk to your hub.");
}

document.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); void check(); });
for (const id of ["site", "key"]) $(id).addEventListener("paste", (e) => { const b = split(e.clipboardData.getData("text")); if (!b) return; e.preventDefault(); both(b); says("Now press Check it works."); $("go").focus(); });
$("small").addEventListener("change", () => void chrome.storage.local.set({ small: $("small").checked }));
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") void look(); });
kept().then((s) => { $("small").checked = s.small ?? true; if (s.key) void look(); else $("site").focus(); });
