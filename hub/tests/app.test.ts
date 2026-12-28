/** The hub as an app: which way it goes on which phone or computer, the picture for the camera, what its icon offers, and its page that opens without signing in. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { squares } from "../web/src/screens/app/code";
import { deviceOf } from "../web/src/screens/app/way";
const root = join(import.meta.dirname, ".."), read = (f: string) => readFileSync(join(root, f), "utf8");

const APPLE = "AppleWebKit/605.1.15 (KHTML, like Gecko)", IPHONE = `Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) ${APPLE}`, MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", ANDROID = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko)", WIN = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)", CHROME = "Chrome/158.0.0.0";
const SAYS: [string, string, number, string][] = [
  ["Safari on an iPhone", `${IPHONE} Version/26.0 Mobile/15E148 Safari/604.1`, 5, "iphone hand safari iPhone"],
  ["Chrome on an iPhone", `${IPHONE} CriOS/158.0.0.0 Mobile/15E148 Safari/604.1`, 5, "iphone hand safari iPhone"],
  ["Instagram's own window on an iPhone", `${IPHONE} Mobile/15E148 Instagram 390.0.0.28.85 (iPhone15,3; iOS 18_6)`, 5, "iphone other other iPhone"],
  ["TikTok's own window on an iPhone", `${IPHONE} Mobile/15E148 musical_ly_40.1.0 Safari/604.1 TikTok/40.1`, 5, "iphone other other iPhone"],
  ["an iPad, which says it is a Mac", `${MAC} ${APPLE} Version/26.0 Safari/605.1.15`, 5, "iphone hand safari iPad"],
  ["Safari on a Mac", `${MAC} ${APPLE} Version/26.0 Safari/605.1.15`, 0, "computer hand safari Mac"],
  ["Chrome on a Mac", `${MAC} AppleWebKit/537.36 (KHTML, like Gecko) ${CHROME} Safari/537.36`, 0, "computer ask chrome Mac"],
  ["Chrome on Windows", `${WIN} ${CHROME} Safari/537.36`, 0, "computer ask chrome Windows"],
  ["Chrome on a Windows screen you can touch", `${WIN} ${CHROME} Safari/537.36`, 10, "computer ask chrome Windows"],
  ["Edge on Windows", `${WIN} ${CHROME} Safari/537.36 Edg/158.0.0.0`, 0, "computer ask edge Windows"],
  ["Opera on Windows", `${WIN} ${CHROME} Safari/537.36 OPR/124.0.0.0`, 0, "computer other other Windows"],
  ["Firefox on Windows", "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:147.0) Gecko/20100101 Firefox/147.0", 0, "computer other other Windows"],
  ["Chrome on Android", `${ANDROID} ${CHROME} Mobile Safari/537.36`, 5, "android ask chrome Android"],
  ["Edge on Android", `${ANDROID} ${CHROME} Mobile Safari/537.36 EdgA/158.0.0.0`, 5, "android ask edge Android"],
  ["Samsung's browser", `${ANDROID} SamsungBrowser/29.0 ${CHROME} Mobile Safari/537.36`, 5, "android other other Android"],
  ["a window inside another app on Android", `Mozilla/5.0 (Linux; Android 16; Pixel 9; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 ${CHROME} Mobile Safari/537.36`, 5, "android other other Android"],
  ["Firefox on Android", "Mozilla/5.0 (Android 16; Mobile; rv:147.0) Gecko/147.0 Firefox/147.0", 5, "android other other Android"],
];
describe("the way onto this device", () => {
  it.each(SAYS)("%s", (_name, ua, touch, want) => { const d = deviceOf(ua, touch); expect(`${d.on} ${d.way} ${d.browser} ${d.system}`).toBe(want); });
});

describe("the picture for a phone's camera", () => {
  /** Puts the drawn lines back on squares. */
  const grid = (text: string) => { const { size, path } = squares(text), g = Array.from({ length: size }, () => Array<boolean>(size).fill(false)); for (const [, x, y, w] of path.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) for (let i = 0; i < +w!; i++) g[+y!]![+x! + i] = true; return { size, g }; };
  it("has its three big corners and four squares of white all round", () => {
    const { size, g } = grid("https://hub.knowitball.workers.dev/app"), n = size - 8; expect((n - 17) % 4).toBe(0);
    for (let i = 0; i < size; i++) for (const e of [0, 1, 2, 3, size - 4, size - 3, size - 2, size - 1]) { expect(g[e]![i]).toBe(false); expect(g[i]![e]).toBe(false); }
    for (const [x, y] of [[4, 4], [size - 11, 4], [4, size - 11]] as const) for (let i = 0; i < 7; i++) { expect(g[y]![x + i]).toBe(true); expect(g[y + 6]![x + i]).toBe(true); expect(g[y + i]![x]).toBe(true); expect(g[y + 3]![x + 3]).toBe(true); expect(g[y + 1]![x + 1]).toBe(false); }
  });
  it("is another picture for another address", () => { expect(squares("https://a.test/app").path).not.toBe(squares("https://b.test/app").path); });
});

describe("what the icon offers", () => {
  const app = JSON.parse(read("web/public/manifest.webmanifest")) as { id: string; start_url: string; scope: string; display: string; icons: { src: string; sizes: string; purpose?: string }[]; shortcuts: { name: string; url: string }[] };
  it("can be installed: a name, a window of its own, and pictures of the sizes a browser asks for", () => { expect(app).toMatchObject({ name: "Content hub", id: "/", start_url: "/", scope: "/", display: "standalone" }); for (const s of ["192x192", "512x512"]) expect(app.icons.some((i) => i.sizes === s && !i.purpose), s).toBe(true); expect(app.icons.some((i) => i.purpose === "maskable")).toBe(true); });
  it("goes to pages that are there, under the name they have in the menu", () => {
    const menu = [...read("web/src/shell/screens.tsx").matchAll(/\{ path: "\/(\w+)", label: "([^"]+)"/g)].map(([, path, label]) => [`/?to=${path}`, label]); expect(menu.length).toBeGreaterThan(6);
    for (const s of app.shortcuts.filter((x) => x.url !== "/save")) expect(menu).toContainEqual([s.url, s.name]);
  });
});

describe("the frame on a phone", () => {
  // White words on white: that is what happened when the bottom bar's look reached the menu that opens inside it (28 December 2026).
  it("gives the bottom bar's look to its own buttons only, never to the menu behind More", () => { const css = read("web/src/shell/shell.module.css"); expect([...css.matchAll(/^\s*\.foot\s+[^>{\s:][^{]*\{[^}]*(?:color|display|font-size)/gm)].map((m) => m[0].trim()).filter((r) => !r.startsWith(".foot :focus"))).toEqual([]); expect(css).toContain(".foot > :is(a, button) {"); });
});
