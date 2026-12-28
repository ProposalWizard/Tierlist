/**
 * PICTURES OF THE PLACES A TALK IS HELD IN: the same two people in each, the shots a talk uses, side by side on one
 * sheet, with how their skin came out (it should be the same man everywhere).
 *
 *   flock -w 600 /home/user/wt/gl.lock nice -n 10 node scripts/talk/sheet.mjs <out folder> \
 *     [--sets=office,pub:interior-warm] [--who=mgr] [--skin=light] [--sizes=390x844,1440x900] [--tier=medium]
 *     [--shots=two,over:him,close:him,single:you]   (what, and whose)     [--light=soft|hard] [--say]
 *     [--vary='[{},{"key.on":1.8}]']                (other numbers for presets/talkLight.ts, side by side, this run only)
 *     [--each]                                      (keep every picture, not only the sheets)
 * A shot can also be something he hears or a face he makes, with nothing written on the screen: hear:good, hear:bad,
 * hear:joke, hear:lie, face:doubt, act:shrug … (hear:all, face:all, act:all; filmed as --on=single|close|over, default single).
 * look:90 is the empty place seen from between the two of you, that way (degrees, 0 = +z).
 * --wrap=5 puts five pictures in a row, --h=400 makes them that high.
 * --who is a person's id in the stories (mgr, agent, fam:dad, fam:mum, staff:physio, staff:kitman …); --sets=all is every place.
 */
import fs from "node:fs";
import { openBench, openBrowser } from "./bench/bench.mjs";

const out = process.argv[2], arg = Object.fromEntries(process.argv.slice(3).filter((a) => a.startsWith("--")).map((a) => { const [k, ...v] = a.slice(2).split("="); return [k, v.length ? v.join("=") : true]; }));
if (!out || out.startsWith("--")) { console.log("usage: sheet.mjs <out folder> [--sets=…] [--who=…] [--shots=…] [--sizes=…]"); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const t0 = Date.now(), secs = () => Math.round((Date.now() - t0) / 1000);
const bench = await openBench(), browser = await openBrowser();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5 });
await ctx.addInitScript((q) => { try { localStorage.setItem("star-3d-quality", q); } catch {} }, arg.tier ?? "medium");
const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
let bad = 0;
page.on("pageerror", (e) => { bad++; console.log("page error:", String(e).slice(0, 300)); });
page.on("console", (m) => { if (m.type() === "error" && !/favicon|404/.test(m.text())) { bad++; console.log("console:", m.text().slice(0, 300)); } });
await page.goto(`${bench.base}/stage`);
await page.waitForFunction(() => window.__stageReady, null, { timeout: 120000 });
console.log(`ready in ${secs()} s`);
const { places: all, ...every } = await page.evaluate(() => { const S = window.__stage; return { places: S.places, face: S.faces, hear: S.hears, act: S.acts }; });
const sets = String(arg.sets ?? "office,dressing-room,lounge,press-room,tunnel"), sizes = String(arg.sizes ?? "390x844").split(","), on = arg.on ?? "single";
const men = String(arg.men ?? "").split(",");
const shots = String(arg.shots ?? "two,over:him,close:him,over:you").split(",").flatMap((s) => { const [k, v] = s.split(":"); return v === "all" && every[k] ? every[k].map((x) => `${k}:${x}`) : [s]; });
const rows = Object.fromEntries(sizes.map((s) => [s, []])), vary = typeof arg.vary === "string" ? JSON.parse(arg.vary) : [null];
for (const s of sets === "all" ? all : sets.split(",")) for (const man of men) {
  const [set, mood] = s.split(":");
  try {
    const made = await page.evaluate((o) => window.__stage.open(o), { set, mood, who: arg.who, skin: arg.skin, light: arg.light, as: man && man !== "mgr" ? man : undefined, still: !!arg.still });
    const him = made.ids.find((i) => i !== "you");
    for (const size of sizes) {
      const [w, h] = size.split("x").map(Number), row = [];
      await cdp.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: w < 900 ? 1.5 : 1, mobile: false });
      await page.evaluate((k) => { const r = window.__cutsceneDebug.renderer; r.setPixelRatio(k); }, w < 900 ? 1.5 : 1);
      await page.waitForTimeout(150);
      for (const shot of shots) for (const [vi, v] of vary.entries()) {
        if (v) await page.evaluate((o) => window.__stage.tune(o), v);
        const [what, whose] = shot.split(":"), acts = what in every, who = whose === "you" ? "you" : whose ? him : undefined;
        // strip:bad = how he takes it, six frames: he listens, he sees it coming, it lands, it is on him, it stays, it goes in
        if (what === "strip") {
          await page.evaluate(([w3, on2]) => window.__stage.begin(w3, on2), [whose, on]);
          for (const [i, dt] of [0.45, 1.05, 0.65, 0.75, 1.3, 1.9].entries()) {
            await page.evaluate(([d, k]) => { if (k === 2) window.__stageAfter(); window.__stage.go(d); }, [dt, i]);
            const buf = await page.screenshot({ timeout: 120000 });
            if (arg.each) fs.writeFileSync(`${out}/${set}${man}-${size}-strip-${whose}-${i + 1}.png`, buf);
            row.push({ label: `${whose} ${i + 1}`, src: `data:image/png;base64,${buf.toString("base64")}` });
          }
          continue;
        }
        if (what === "look") {
          await page.evaluate((w) => window.__stage.look(w), Number(whose));
          row.push({ label: `${set} · looking ${whose}`, src: `data:image/png;base64,${(await page.screenshot({ timeout: 120000 })).toString("base64")}` });
          continue;
        }
        const seen = await page.evaluate(([sz, w2, act, on2]) => { const S = window.__stage; if (act) S[sz](act, on2); else { S.want({ size: sz, who: w2 }); S.go(1.1); } const s = S.see(); return { ...s, skin: w2 ? S.skin(w2) : null }; }, [what, who, acts ? whose : null, on]);
        await page.evaluate(() => window.__stage.go(0.05));
        const buf = await page.screenshot({ timeout: 120000 });
        if (arg.each) fs.writeFileSync(`${out}/${set}${man}-${size}-${shot.replace(":", "-")}${v ? `-v${vi}` : ""}.png`, buf);
        row.push({ label: `${set}${mood ? ` (${mood})` : ""} · ${shot}${v ? ` · v${vi}` : ""}${seen.skin?.forehead ? ` · skin ${seen.skin.forehead.join(",")}` : ""}`, src: `data:image/png;base64,${buf.toString("base64")}` });
        console.log(JSON.stringify({ set, size, shot, skin: seen.skin, shotUp: seen.shot && { size: seen.shot.size, lens: seen.shot.lens }, heads: seen.heads.map((q) => q && [q.id.slice(-8), Math.round(q.x), Math.round(q.y), Math.round(q.r), +q.face.toFixed(2)]) }));
      }
      rows[size].push(row);
    }
    console.log(`${set}: built in ${(made.ms / 1000).toFixed(1)} s, at ${secs()} s`);
  } catch (e) { bad++; console.log(set, "failed:", String(e).slice(0, 400)); }
}
await ctx.close();
for (const [size, rs] of Object.entries(rows)) {
  if (!rs.length || arg.each) continue;
  const [w, h] = size.split("x").map(Number), H = Number(arg.h ?? (h > w ? 620 : 400)), wrap = Number(arg.wrap ?? 0);
  if (wrap) rs.splice(0, rs.length, ...rs.flatMap((r) => Array.from({ length: Math.ceil(r.length / wrap) }, (_, i) => r.slice(i * wrap, (i + 1) * wrap))));
  const p = await browser.newPage({ viewport: { width: Math.ceil((H * w) / h + 8) * rs[0].length + 8, height: 600 }, deviceScaleFactor: 1 });
  await p.setContent(`<style>body{margin:0;background:#111;color:#fff;font:600 13px system-ui;padding:4px}div{display:flex}figure{margin:4px;width:${Math.round((H * w) / h)}px}img{width:100%;display:block}figcaption{padding:3px 0;white-space:nowrap;overflow:hidden}</style>${rs.map((r) => `<div>${r.map((c) => `<figure><img src="${c.src}"><figcaption>${c.label}</figcaption></figure>`).join("")}</div>`).join("")}`);
  await p.screenshot({ path: `${out}/sheet-${size}.png`, fullPage: true });
  await p.close();
  console.log("sheet", `${out}/sheet-${size}.png`);
}
await browser.close();
bench.close();
console.log(`done in ${secs()} s${bad ? `, ${bad} errors` : ""}`);
process.exit(bad ? 1 : 0);
