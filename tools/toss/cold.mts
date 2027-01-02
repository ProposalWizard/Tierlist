/**
 * Every level opened cold from another world's map, with the game running by itself as it does on a phone:
 * the old world is let go and the new one put up in between. Fails on any page error.
 *
 *   npx tsx tools/toss/cold.mts --url=http://localhost:3111/      (or file:///…/index.html of the plain folder; --from=7 starts at the 7th level of each world, --to=9 stops after the 9th: run parts side by side)
 */
import { chromium } from "playwright";
import { LEVELS, WORLDS } from "../../lib/toss/worlds";

const url = process.argv.find((a) => a.startsWith("--url="))?.slice(6) ?? "http://localhost:3111/", [W, H] = (process.argv.find((a) => a.startsWith("--size="))?.slice(7) ?? "390x664").split("x").map(Number);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/opt/pw-browsers/chromium", args: ["--allow-file-access-from-files", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: W, height: H } }); let bad: string[] = [], failed = 0;
page.on("pageerror", (e) => bad.push(e.message)); page.on("console", (m) => m.type() === "error" && bad.push(m.text().slice(0, 200)));
await page.addInitScript((s) => localStorage.setItem("mind-the-window:v1", s), JSON.stringify({ v: 1, stars: Object.fromEntries(LEVELS.map((l) => [l.id, [true, true, true]])), met: LEVELS.map((l) => l.id), at: LEVELS[0].id, muted: true, kicks: 9, pulled: true }));
await page.goto(url); await page.waitForSelector('.mw-over[data-at="title"]', { timeout: 120000 }); await page.getByRole("button", { name: "Levels", exact: true }).click();
const built = WORLDS.filter((w) => w.levels.length), turns = Math.min(Number(process.argv.find((a) => a.startsWith("--to="))?.slice(5) ?? 99), Math.max(...built.map((w) => w.levels.length)));
for (let k = Number(process.argv.find((a) => a.startsWith("--from="))?.slice(7) ?? 1) - 1; k < turns; k++) for (const w of [...built.slice(1), built[0]]) { // 1st level of each world in turn, then the 2nd …: always from another world
  const n = k % w.levels.length, l = w.levels[n], i = LEVELS.indexOf(l), t = Date.now(); let at = "";
  try { await page.waitForSelector('.mw-over[data-at="map"]', { timeout: 60000 }); const moon = page.getByRole("button", { name: "The Moon", exact: true }), away = await moon.count(); /* the secret world has a map to itself */ if (w.secret && away) await moon.click(); else if (!w.secret && !away) await page.getByRole("button", { name: "Back", exact: true }).click(); await page.getByRole("button", { name: `${i + 1}. ${l.name}`, exact: true }).click(); await page.waitForSelector(`.mw-over[data-at="play"][data-level="${i + 1}"]`, { timeout: 60000 }); await page.waitForTimeout(700); at = "opened"; await page.getByRole("button", { name: "All levels" }).click(); } catch (e) { at = `did not open: ${(e as Error).message.split("\n")[0]}`; bad.push(at); }
  console.log(`${l.id.padEnd(5)} ${l.name.padEnd(18)} ${at} ${Date.now() - t} ms ${bad.length ? `  ${bad.length} ERRORS: ${bad[0]}` : ""}`); if (bad.length) failed++; bad = []; if (at !== "opened") break;
}
await browser.close(); console.log(failed ? `${failed} FAILED` : "every level opens cold with no page errors"); process.exit(failed ? 1 : 0);
