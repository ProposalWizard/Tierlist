// Screenshot stepper for docs/everything-left. Phone size 390x844 @2x.
// Usage: node scripts/everything-left/go.mjs [--new] [--state name] "cmd" "cmd" ...
// Commands:
//   goto <path>          open a path (default first command: goto /star-dev)
//   wait <ms>
//   click <regex>        click first visible button/link whose text matches
//   sel <css>            click first visible element matching css
//   xy <x> <y>           tap a point
//   drag <x1> <y1> <x2> <y2> [ms]
//   fill <n> <text>      fill the n-th visible input
//   shot <id>            save docs/everything-left/shots/<id>.jpg
//   tmp <name>           save a scratch picture
//   text | btns          print screen text / buttons
//   ls                   print localStorage keys
//   js <code>            run code in the page, print result
//   reload
import { chromium } from "playwright";
import { existsSync, mkdirSync } from "node:fs";

const SCR = "/tmp/claude-0/-home-user/85a6ee5b-2dbc-5959-9ee1-2336d970dacf/scratchpad";
const SHOTS = "/home/user/Tierlist/docs/everything-left/shots";
mkdirSync(SHOTS, { recursive: true });
let args = process.argv.slice(2);
const NEW = args.includes("--new"); args = args.filter((a) => a !== "--new");
let stateName = "state";
if (args[0] === "--state") { stateName = args[1]; args = args.slice(2); }
let saveName = stateName;
if (args[0] === "--save") { saveName = args[1]; args = args.slice(2); }
const STATE = `${SCR}/${stateName}.json`;
const BASE = process.env.BASE || "http://localhost:3000";

const browser = await chromium.launch({
  executablePath: process.env.PW_CHROMIUM || "/opt/pw-browsers/chromium",
  args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
  ...(NEW || !existsSync(STATE) ? {} : { storageState: STATE }),
});
const pg = await ctx.newPage();
// The "3D is running slowly" notice comes up at random moments in a headless browser and covers the buttons.
if (!process.env.KEEP_NOTICE) await pg.addLocatorHandler(pg.getByRole("button", { name: "GOT IT" }), async (b) => { await b.evaluate((el) => el.click()).catch(() => {}); });
const errors = [];
pg.on("pageerror", (e) => errors.push(`PAGEERROR: ${e.message.slice(0, 200)}`));
const wait = (ms) => pg.waitForTimeout(ms);
const text = async () => (await pg.locator("body").innerText()).split("\n").map((s) => s.trim()).filter(Boolean).slice(0, 70).join(" | ");
const btns = async () => (await pg.locator("button:visible").allInnerTexts()).map((x) => x.replace(/\s+/g, " ").trim()).filter(Boolean).join(" | ");

async function run(raw) {
  const [cmd, ...rest] = raw.split(" ");
  const arg = rest.join(" ");
  try {
    if (cmd === "goto") { await pg.goto(BASE + arg, { waitUntil: "domcontentloaded", timeout: 300000 }); await wait(1500); }
    else if (cmd === "wait") await wait(+arg);
    else if (cmd === "click") {
      const l = pg.locator("button:visible, a:visible, [role=button]:visible").filter({ hasText: new RegExp(arg, "i") }).first();
      await l.click({ timeout: 6000 }); await wait(700);
    }
    else if (cmd === "sel") { await pg.locator(arg).filter({ visible: true }).first().click({ timeout: 6000 }); await wait(700); }
    else if (cmd === "xy") { await pg.touchscreen.tap(+rest[0], +rest[1]); await wait(500); }
    else if (cmd === "mxy") { await pg.mouse.click(+rest[0], +rest[1]); await wait(500); }
    else if (cmd === "drag") {
      const [x1, y1, x2, y2, ms = 300] = rest.map(Number);
      await pg.mouse.move(x1, y1); await pg.mouse.down();
      const n = 12; for (let i = 1; i <= n; i++) { await pg.mouse.move(x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n); await wait(ms / n); }
      await pg.mouse.up(); await wait(400);
    }
    else if (cmd === "fill") { await pg.locator("input:visible").nth(+rest[0]).fill(rest.slice(1).join(" ")); }
    else if (cmd === "shot" || cmd === "tmp") {
      const g = pg.locator('[data-testid="three-d-notice-close"]');
      if (await g.count()) { await g.first().evaluate((el) => el.click()).catch(() => {}); await wait(350); }
    }
    if (cmd === "tapuntil") {
      // tap the middle every 2.5 s until a button with this text shows (90 s at most)
      const l = pg.locator("button:visible").filter({ hasText: new RegExp(arg, "i") });
      for (let i = 0; i < 36 && !(await l.count()); i++) { await pg.mouse.click(195, 600); await wait(2500); }
      console.log("tapuntil", arg, (await l.count()) ? "found" : "NOT FOUND");
    }
    if (cmd === "until") {
      const l = pg.locator("body").filter({ hasText: new RegExp(arg, "i") });
      try { await l.waitFor({ timeout: 90000 }); console.log("until ok", arg); } catch { console.log("until TIMEOUT", arg); }
    }
    if (cmd === "shot") { await pg.screenshot({ path: `${SHOTS}/${arg}.jpg`, type: "jpeg", quality: 80 }); console.log("SHOT", arg); }
    else if (cmd === "tmp") { await pg.screenshot({ path: `${SCR}/${arg}.jpg`, type: "jpeg", quality: 80 }); console.log("TMP", `${SCR}/${arg}.jpg`); }
    else if (cmd === "text") console.log("TEXT:", await text());
    else if (cmd === "btns") console.log("BTNS:", await btns());
    else if (cmd === "ls") console.log("LS:", await pg.evaluate(() => Object.keys(localStorage).map((k) => `${k}(${localStorage.getItem(k).length})`).join(" ")));
    else if (cmd === "js") console.log("JS:", JSON.stringify(await pg.evaluate(arg)));
    else if (cmd === "jc") { console.log("jc", arg, await pg.evaluate((a) => { const r = new RegExp(a, "i"); const b = [...document.querySelectorAll("button,a,[role=button]")].filter((e) => e.offsetParent !== null && r.test(e.textContent || "")); if (!b.length) return "none"; b[0].click(); return "ok " + b.length; }, arg)); await wait(700); }
    else if (cmd === "start") { const l = pg.locator("button:visible").filter({ hasText: /TAP TO START/ }); for (let i = 0; i < 30; i++) { if (await l.count()) break; await wait(1500); } for (let i = 0; i < 10 && (await l.count()); i++) { await pg.mouse.click(195, 780); await wait(2000); } console.log("start", (await l.count()) ? "STILL UP" : "gone"); }
    else if (cmd === "burst") { const [nm, n, ms] = rest; for (let i = 0; i < +n; i++) { await pg.screenshot({ path: `${SCR}/${nm}-${i}.jpg`, type: "jpeg", quality: 60 }); await wait(+ms); } console.log("BURST", nm); }
    else if (cmd === "reload") { await pg.reload({ waitUntil: "domcontentloaded" }); await wait(1500); }

  } catch (e) { console.log(`FAIL ${raw}: ${String(e.message).split("\n")[0].slice(0, 160)}`); }
}

// match-repl: keeps ONE browser open; reads command lines appended to $SCR/match-cmd.txt
import { readFileSync, writeFileSync } from "node:fs";
const CMD = `${SCR}/match-cmd.txt`; writeFileSync(CMD, "");
let done = 0; console.log("READY");
for (;;) {
  const lines = readFileSync(CMD, "utf8").split("\n").filter(Boolean);
  if (lines.length > done) { const l = lines[done++]; if (l === "quit") break; await run(l); console.log("DONE#" + done); }
  else await new Promise((r) => setTimeout(r, 150));
}
await ctx.storageState({ path: `${SCR}/${saveName}.json` });
if (errors.length) console.log("ERRORS:", [...new Set(errors)].slice(0, 5).join(" || "));
await browser.close();
