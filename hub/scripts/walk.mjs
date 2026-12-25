// One video all the way through, by two people at the same time in two real browsers: Mikey on a computer, Harry on a phone.
// Idea, script, upload, a note at a moment, an answer, version 2, a yes to the version, the post, a yes to the post, out, calendar, results.
//   node scripts/walk.mjs --site http://127.0.0.1:5181 --out <folder> --v1 a.mp4 --v2 b.mp4 (films of 20 s or more) [--title "…"] [--scale 2 for pictures somebody will look at]
// Only for a hub with the made-up people (dev.mjs, or the test copy with its password in HUB_DEV_PASSWORD): it adds a video and a pretend post.
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
let pw; try { pw = await import("playwright"); } catch { pw = createRequire("/usr/lib/node_modules/")("playwright"); }
const o = Object.fromEntries(process.argv.slice(2).map((x, i, a) => (x.startsWith("--") ? [x.slice(2), a[i + 1] && !a[i + 1].startsWith("--") ? a[i + 1] : true] : null)).filter(Boolean));
const site = o.site ?? "http://127.0.0.1:5181", out = o.out ?? "walk"; mkdirSync(out, { recursive: true });
const b = await pw.chromium.launch(), said = [], t0 = Date.now(); let n = 0, bad = 0;
async function person(name, phone) {
  const c = await b.newContext({ viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 }, deviceScaleFactor: Number(o.scale ?? 1), hasTouch: phone, isMobile: phone, permissions: ["clipboard-read", "clipboard-write"] }), g = await c.newPage();
  for (const [ev, f] of [["console", (m) => ["error", "warning"].includes(m.type()) && !/WebSocket is closed before/.test(m.text()) && said.push(`${name} ${m.type()}: ${m.text().slice(0, 240)}`)], ["pageerror", (e) => said.push(`${name} broke: ${e.message.slice(0, 240)}`)], ["response", (r) => r.status() >= 400 && said.push(`${name} got ${r.status()} from ${new URL(r.url()).pathname}`)]]) g.on(ev, f);
  const r = await c.request.post(site + "/api/login", { data: { login: name.toLowerCase(), password: process.env.HUB_DEV_PASSWORD ?? "three-random-words" }, headers: { origin: site } }); if (!r.ok()) throw new Error(`${name} can't sign in: ${r.status()}`);
  g.setDefaultTimeout(15_000); return { name, g, phone, go: (p) => g.goto(`${site}/knowitball${p}`, { waitUntil: "load" }), pic: (as) => g.screenshot({ path: `${out}/${String(n).padStart(2, "0")}-${as}-${name.toLowerCase()}.png` }) };
}
/** One step: says what it is, how long it took, and takes a picture of both screens when it goes wrong. */
async function step(what, f) {
  n++; const t = Date.now(); try { const more = await f(); console.log(`ok   ${String(n).padStart(2)} ${what}${more ? ` (${more})` : ""}  ${((Date.now() - t) / 1000).toFixed(1)} s`); }
  catch (e) { bad++; console.log(`FAIL ${String(n).padStart(2)} ${what}: ${String(e.message).split("\n").slice(0, 3).join(" | ").slice(0, 400)}`); for (const p of [mikey, harry]) await p.pic("wrong").catch(() => {}); if (!o.on) throw new Error("stopped here"); }
}
process.on("unhandledRejection", (e) => { console.log("late:", String(e.message).split("\n")[0]); });
const mikey = await person("Mikey", false), harry = await person("Harry", true), title = o.title ?? `Walk ${new Date().toISOString().slice(11, 19)}`; let id;
try {
  await step("Mikey plans a video", async () => {
    await mikey.go("/plan"); await harry.go("/plan"); await mikey.g.getByRole("button", { name: "New video" }).first().click(); const d = mikey.g.getByRole("dialog"); await d.getByRole("textbox").first().fill(title); await mikey.pic("new");
    await d.getByRole("button", { name: /^(Save|Add|Make)/ }).last().click(); await mikey.g.getByText(title).first().waitFor();
  });
  await step("Harry sees it on his phone without reloading", async () => { const t = Date.now(); await harry.g.getByText(title).first().waitFor({ timeout: 6000 }); await harry.pic("seen"); return `${Date.now() - t} ms after Mikey`; });
  await step("Mikey opens it and writes the script", async () => {
    if (!/\/video\//.test(mikey.g.url())) await mikey.g.getByRole("link", { name: new RegExp(title.replace(/[^\w ]/g, ".")) }).first().click(); await mikey.g.waitForURL(/\/video\//); id = /\/video\/([^/?]+)/.exec(mikey.g.url())[1];
    await mikey.go(`/video/${id}?tab=script`); const e = mikey.g.locator("[contenteditable=true]").first(); await e.click(); await mikey.g.keyboard.type("He guarded an empty goal for 15 minutes. Would you have noticed?"); await mikey.pic("script");
  });
  await step("Harry reads the script on his phone", async () => { await harry.go(`/video/${id}?tab=script`); await harry.g.getByText("He guarded an empty goal").first().waitFor({ timeout: 12_000 }); await harry.pic("script"); });
  await step("Mikey uploads version 1", async () => {
    await mikey.go(`/video/${id}?tab=review`); const pick = mikey.g.waitForEvent("filechooser"); await mikey.g.getByRole("button", { name: "Upload the video" }).first().click(); await (await pick).setFiles(o.v1); await mikey.pic("uploading");
    await mikey.g.getByRole("dialog").getByRole("button", { name: /^Upload/ }).click(); await mikey.g.getByText("Version 1").first().waitFor({ timeout: 60_000 }); await mikey.g.locator("video").first().waitFor({ timeout: 60_000 }); await mikey.pic("version1");
  });
  await step("Harry opens the review on his phone and it plays", async () => {
    await harry.go(`/video/${id}?tab=review`); await harry.g.locator("video").first().waitFor({ timeout: 20_000 }); await harry.g.getByRole("button", { name: /^Play/ }).first().click(); await harry.g.waitForTimeout(2500);
    const at = await harry.g.locator("video").first().evaluate((v) => v.currentTime); if (at < 1) throw new Error(`the picture stands still at ${at}`); await harry.g.getByRole("button", { name: /^Stop/ }).first().click(); await harry.pic("playing"); return `played ${at.toFixed(1)} s`;
  });
  await step("Harry writes a note at that moment", async () => {
    await harry.g.getByRole("button", { name: /Write a note/ }).first().click(); await harry.g.getByRole("textbox", { name: "Your note" }).fill("Cut this half a second sooner"); await harry.pic("note"); await harry.g.getByRole("button", { name: "Send" }).click(); await harry.g.getByText("Cut this half a second sooner").first().waitFor();
  });
  await step("Mikey sees the note, answers and ticks it off", async () => {
    await mikey.g.getByText("Cut this half a second sooner").first().waitFor({ timeout: 6000 }); await mikey.g.getByRole("button", { name: "Answer" }).first().click(); await mikey.g.getByRole("textbox", { name: "Your answer" }).fill("Done in version 2"); await mikey.g.getByRole("button", { name: "Answer" }).last().click();
    await mikey.g.getByText("Done in version 2").first().waitFor(); await mikey.pic("answer"); await mikey.g.getByRole("checkbox", { name: "Tick it off" }).first().click();
  });
  await step("Mikey uploads version 2", async () => {
    const pick = mikey.g.waitForEvent("filechooser"); await mikey.g.getByRole("button", { name: "Upload version 2" }).click(); await (await pick).setFiles(o.v2); await mikey.g.getByRole("dialog").getByRole("button", { name: /^Upload/ }).click();
    await mikey.g.getByText("Version 2").first().waitFor({ timeout: 60_000 }); await mikey.pic("version2");
  });
  await step("Harry says yes to version 2", async () => { await harry.g.getByText("Version 2").first().waitFor({ timeout: 20_000 }); await harry.pic("version2"); await harry.g.getByRole("button", { name: /^Approve/ }).first().click(); await harry.g.getByText(/approved/i).first().waitFor(); await harry.pic("approved"); });
  await step("Harry says yes to version 2 as well (version 1 got it if he was still watching that one)", async () => {
    const watch = harry.g.getByRole("button", { name: /^Watch (it|version 2)/ }).first(); if (await watch.count()) { await watch.click(); await harry.g.getByRole("button", { name: "Version 2" }).first().waitFor(); }
    const yes = harry.g.getByRole("button", { name: /^Approve/ }).first(); if (await yes.count()) await yes.click(); await harry.g.getByText(/Approved by Harry/).first().waitFor(); await harry.pic("yes2");
  });
  await step("Mikey picks the practice account, writes the caption and posts it now", async () => {
    await mikey.go(`/video/${id}?tab=post`); const tick = (name) => mikey.g.locator("li[data-acc]", { hasText: name }).getByRole("checkbox").first(); await tick("Practice").waitFor();
    for (const li of await mikey.g.locator("li[data-acc]").all()) { const box = li.getByRole("checkbox").first(), practice = /Practice/.test(await li.innerText()); if ((await box.isChecked()) !== practice) await box.click(); }
    await mikey.g.getByLabel(/^Caption/).first().fill("He guarded an empty goal for 15 minutes. Would you have noticed?"); await mikey.g.getByRole("button", { name: "Now", exact: true }).click(); await mikey.pic("post");
    await mikey.g.getByRole("button", { name: /^Post to Practice now/ }).click(); await mikey.g.getByText(/^Posted \d\d:\d\d/).first().waitFor({ timeout: 40_000 }); await mikey.pic("posted");
  });
  await step("Harry sees it posted: in the calendar and in the results", async () => {
    await harry.go("/calendar"); await harry.g.getByText(title).first().waitFor(); await harry.pic("calendar"); await harry.go("/results"); await harry.g.getByText("Posts out").first().waitFor(); await harry.g.waitForTimeout(1500); await harry.pic("results");
    const r = await harry.g.evaluate(async (id) => (await (await fetch("/api/s/knowitball/run", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ do: "video.get", with: { id } }) })).json()).value, id); const p = r.published ?? r.posts; if (r.video.stage !== "posted") throw new Error(`the video says ${r.video.stage}`); return `stage ${r.video.stage}, ${p.length} post`;
  });
} catch (e) { console.log(e.message); }
console.log(said.length ? `\nThe browsers said:\n${[...new Set(said)].join("\n")}` : "\nNo errors in the browsers."); console.log(`${n - bad} of ${n} steps, ${((Date.now() - t0) / 1000).toFixed(0)} s${id ? `, video ${id}` : ""}`); await b.close(); process.exit(bad ? 1 : 0);
