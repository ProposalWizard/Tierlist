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

for (const raw of args) {
  const [cmd, ...rest] = raw.split(" ");
  const arg = rest.join(" ");
  try {
    if (cmd === "goto") { await pg.goto(BASE + arg, { waitUntil: "domcontentloaded", timeout: 300000 }); await wait(1500); }
    else if (cmd === "wait") await wait(+arg);
    else if (cmd === "click") {
      const l = pg.locator("button:visible, a:visible, [role=button]:visible").filter({ hasText: new RegExp(arg, "i") }).first();
      await l.click({ timeout: 6000 }); await wait(700);
    }
    else if (cmd === "wc") {
      const l = pg.locator("button:visible, a:visible, [role=button]:visible").filter({ hasText: new RegExp(arg, "i") }).first();
      await l.click({ timeout: 120000 }); await wait(900);
    }
    else if (cmd === "fc") {
      const l = pg.locator("button:visible, a:visible, [role=button]:visible").filter({ hasText: new RegExp(arg, "i") }).first();
      await l.evaluate((el) => el.click()); await wait(900);
    }
    else if (cmd === "tc") {
      // click any visible element whose own text matches
      const l = pg.getByText(new RegExp(arg, "i")).filter({ visible: true }).first();
      await l.click({ timeout: 8000 }); await wait(900);
    }
    else if (cmd === "scroll") { await pg.mouse.move(195, 500); await pg.mouse.wheel(0, +arg); await wait(600); }
    else if (cmd === "swipe") { const [x1,y1,x2,y2]=rest.map(Number); const c=await ctx.newCDPSession(pg); await c.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:[{x:x1,y:y1}]}); for(let i=1;i<=8;i++){await c.send("Input.dispatchTouchEvent",{type:"touchMove",touchPoints:[{x:x1+(x2-x1)*i/8,y:y1+(y2-y1)*i/8}]});await wait(25);} await c.send("Input.dispatchTouchEvent",{type:"touchEnd",touchPoints:[]}); await wait(700); }
    else if (cmd === "simloop") {
      const [n, tag] = rest; let k = 0;
      const vis = async (re) => pg.locator("button:visible").filter({ hasText: re }).count();
      const atHome = async () => /(^|\| )PLAY( \||$)/.test(await btns()) && !/FULL TIME/.test(await text());
      for (let m = 0; m < +n; m++) {
        if (!(await atHome())) { console.log("simloop: no PLAY at home, stop", m, (await text()).slice(0, 300)); break; }
        await pg.touchscreen.tap(347, 805); await wait(2500);
        let t = (await text()).slice(0, 160);
        if (!/KICK OFF/.test(await btns())) { await pg.screenshot({ path: `${SCR}/kmn-${tag}-${m}-pre.jpg`, type: "jpeg", quality: 70 }); console.log(`m${m} PRE?`, t, "||", (await btns()).slice(0, 200)); }
        for (let a = 0; a < 5 && !/KICK OFF/.test(await btns()); a++) { await pg.mouse.click(195, 700); await wait(1200); await pg.mouse.click(195, 700); await wait(1200); await pg.touchscreen.tap(347, 805); await wait(2500); }
        const sim = pg.locator("button:visible").filter({ hasText: /⏩/ }).first();
        if (await sim.count()) await sim.click({ timeout: 5000 }).catch(() => {}); else { console.log("no sim button", await btns()); break; }
        await wait(3000); console.log("aftersim", (await text()).slice(0,150), "||", (await btns()).slice(0,120)); await pg.screenshot({ path: `${SCR}/kmn-dbg.jpg`, type: "jpeg", quality: 70 });
        for (let w = 0; w < 30 && !/FULL TIME/.test(await text()); w++) await wait(1000);
        await wait(3500);
        for (let j = 0; j < 14; j++) {
          if (await atHome()) break;
          t = (await text()).slice(0, 220);
          await pg.screenshot({ path: `${SCR}/kmn-${tag}-${m}-${j}.jpg`, type: "jpeg", quality: 70 }); k++;
          console.log(`m${m}.${j}`, t, "|| B:", (await btns()).slice(0, 160));
          const b = pg.locator("button:visible").filter({ hasText: /CONTINUE|NEXT|SKIP|DONE|CLOSE|HOME|^OK|GOT IT|→|RUN THE DRAW|LATER|DECLINE|✕/i }).first();
          if (await b.count()) await b.click({ timeout: 5000 }).catch((e) => console.log("clickfail"));
          else await pg.mouse.click(195, 500);
          await wait(3000);
        }
      }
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
    else if (cmd === "reload") { await pg.reload({ waitUntil: "domcontentloaded" }); await wait(1500); }

  } catch (e) { console.log(`FAIL ${raw}: ${String(e.message).split("\n")[0].slice(0, 160)}`); }
}
await ctx.storageState({ path: `${SCR}/${saveName}.json` });
if (errors.length) console.log("ERRORS:", [...new Set(errors)].slice(0, 5).join(" || "));
await browser.close();
