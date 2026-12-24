#!/usr/bin/env node
/**
 * One still of a transition clip from any camera (the director's own debug shoot): for checking a contact by eye.
 *   node scripts/transitions/shoot.mjs kind career t "x,y,z" "lx,ly,lz" fov out.png [car]
 */
import { chromium } from "playwright";
const [kind, career, t, pos, look, fov, out, car] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium", args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
await page.goto(`http://localhost:3117/star-transitions-dev?kind=${kind}&career=${career}&play=1&t=0${car ? `&car=${car}` : ""}`, { waitUntil: "load", timeout: 300000 });
await page.waitForFunction(() => !!window.__transition && !!window.__frameStep, null, { timeout: 300000 });
await page.waitForTimeout(400);
await page.evaluate(([t, p, l, f]) => window.__cutsceneDebug.shoot(t, p, l, f), [Number(t), pos.split(",").map(Number), look.split(",").map(Number), Number(fov)]);
await page.screenshot({ path: out });
await browser.close();
