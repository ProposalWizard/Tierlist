/** The casino opens on a computer only (Harry): never in a phone's browser. */
import assert from "node:assert";
import { casinoHere } from "../../lib/star/casinoDevice";
const win = (ua: string, touchOnly: boolean) => ({ navigator: { userAgent: ua }, matchMedia: () => ({ matches: touchOnly }) }) as any;
assert.equal(casinoHere(win("Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)", true)), false, "iPhone");
assert.equal(casinoHere(win("Mozilla/5.0 (Linux; Android 16; Pixel 9)", true)), false, "Android");
assert.equal(casinoHere(win("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", true)), false, "a tablet that says it is a Mac");
assert.equal(casinoHere(win("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", false)), true, "a Mac");
assert.equal(casinoHere(win("Mozilla/5.0 (Windows NT 10.0; Win64; x64)", false)), true, "a Windows computer");
console.log("casinoDevice: computers only");
