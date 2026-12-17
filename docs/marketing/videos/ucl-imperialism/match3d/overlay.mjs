// The broadcast overlays for each filmed goal, in the video's UCL night look (../style/ucl.js, pregame.js: navy
// glass, white Poppins, the prism line): a score bug (before and after the goal) and a scorer caption with the
// club badge; a stolen scorer gets "stolen from <club>" with that club's badge. Transparent PNGs, drawn by Chromium.
//   node overlay.mjs <out-dir>   (reads <out-dir>/goals.json; writes <out-dir>/overlay/gN-bug0.png, gN-bug1.png, gN-cap.png, replay.png)
import { createRequire } from "node:module";
import fs from "node:fs";
const require = createRequire("/home/user/Tierlist/package.json");
const { chromium } = require("playwright");
const out = process.argv[2];
const R = "/home/user/Tierlist/.recordings";
const game = JSON.parse(fs.readFileSync(`${out}/goals.json`, "utf8"));
const map = JSON.parse(fs.readFileSync(`${R}/badges-ucl/map.json`, "utf8"));
const badge = (club) => { const m = map[club]; if (!m) return ""; const f = fs.existsSync(`${R}/badges-ucl/trim/${m.file}`) ? `${R}/badges-ucl/trim/${m.file}` : `${R}/badges-ucl/${m.file}`; return `data:image/png;base64,${fs.readFileSync(f).toString("base64")}`; };
const font = (w, f) => `@font-face{font-family:U;font-weight:${w};src:url(data:font/ttf;base64,${fs.readFileSync(`${R}/fonts/${f}`).toString("base64")})}`;
const PRISM = "linear-gradient(90deg,#19e0ff,#2b4bff 28%,#7a2bff 52%,#ff2bd6 78%,#ff9a3c)";
const glass = "background:linear-gradient(160deg,rgba(34,54,170,.82),rgba(6,10,58,.9));border:1.5px solid rgba(200,215,255,.42);box-shadow:0 16px 40px rgba(0,0,10,.55),inset 0 1px 0 rgba(255,255,255,.28);border-radius:10px;overflow:hidden;position:absolute";
const line = (h = 5) => `<div style="position:absolute;left:0;bottom:0;width:100%;height:${h}px;background:${PRISM}"></div>`;
const FRINGE = "text-shadow:-2px 0 rgba(25,224,255,.85),2px 0 rgba(255,43,214,.85)";
const cap = "font-weight:500;letter-spacing:4px;color:#a9c4ff;text-transform:uppercase";
// attacker first, as the video says the games ("Stuttgart 4-3 PSV")
const goalsAll = game.goals;
const order = game.attFirst ?? [game.winner, game.winner === game.home ? game.away : game.home];
const code = (c) => game.codes[c] ?? c.slice(0, 3).toUpperCase();
const sc = (g, after) => { // score [order0, order1] after (or before) goal g
  let s = { [game.home]: 0, [game.away]: 0 };
  for (const x of goalsAll) { if (x.n > g.n || (x.n === g.n && !after)) break; s[x.club]++; }
  return [s[order[0]], s[order[1]]];
};
const bug = (g, after) => { const [a, b] = sc(g, after); return `<div style="${glass};left:56px;top:48px;height:64px;display:flex;align-items:center;padding:0 22px 4px;gap:14px;font-weight:700;font-size:32px;color:#fff">
  <img src="${badge(order[0])}" style="height:40px"><span style="letter-spacing:2px">${code(order[0])}</span>
  <span style="background:#fff;color:#060a3a;border-radius:5px;padding:0 12px;font-weight:800;letter-spacing:1px">${a}-${b}</span>
  <span style="letter-spacing:2px">${code(order[1])}</span><img src="${badge(order[1])}" style="height:40px">
  <span style="width:2px;height:34px;background:rgba(200,215,255,.35);margin-left:6px"></span><span style="${cap};font-size:24px;letter-spacing:2px;color:#cfe0ff">${g.minute}'</span>${line(4)}</div>`; };
const caption = (g) => `<div style="${glass};left:120px;bottom:110px;min-width:760px;height:${g.stolenFrom ? 196 : 160}px;display:flex;align-items:center;gap:30px;padding:0 44px 6px 30px">
  <img src="${badge(g.club)}" style="height:118px;filter:drop-shadow(0 10px 18px rgba(0,0,10,.6))">
  <div style="display:flex;flex-direction:column;gap:2px">
    <div style="${cap};font-size:22px">Goal &nbsp;·&nbsp; ${g.minute}'</div>
    <div style="font-weight:800;font-size:66px;line-height:1.05;color:#fff;letter-spacing:1px;white-space:nowrap;${FRINGE}">${g.name.toUpperCase()}</div>
    ${g.stolenFrom ? `<div style="display:flex;align-items:center;gap:12px;margin-top:6px"><span style="${cap};font-size:21px;color:#ffb3c4;letter-spacing:3px">stolen from</span><img src="${badge(g.stolenFrom)}" style="height:34px"><span style="font-weight:700;font-size:24px;color:#fff;letter-spacing:2px">${g.stolenFrom.toUpperCase()}</span></div>` : ""}
  </div>${line(6)}</div>`;
const replay = `<div style="${glass};right:56px;top:48px;height:64px;display:flex;align-items:center;padding:0 26px 4px;gap:12px;font-weight:800;font-size:30px;color:#fff;letter-spacing:8px">REPLAY${line(4)}</div>`;

fs.mkdirSync(`${out}/overlay`, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const shot = async (html, f) => {
  await page.setContent(`<!doctype html><html><head><style>${font(500, "Poppins-Medium.ttf")}${font(700, "Poppins-Bold.ttf")}${font(800, "Poppins-ExtraBold.ttf")}html,body{margin:0;width:1920px;height:1080px;background:transparent;font-family:U}</style></head><body>${html}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: f, omitBackground: true });
};
for (const g of goalsAll.filter((x) => x.film)) {
  await shot(bug(g, false), `${out}/overlay/g${g.n}-bug0.png`);
  await shot(bug(g, true), `${out}/overlay/g${g.n}-bug1.png`);
  await shot(caption(g), `${out}/overlay/g${g.n}-cap.png`);
}
await shot(replay, `${out}/overlay/replay.png`);
await browser.close();
console.log("overlays in", `${out}/overlay`);
