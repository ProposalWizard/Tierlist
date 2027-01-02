// Every size of the icon and the opening screen, from store/icon.png (1024x1024, no see-through parts).
//   node scripts/icons.mjs
import fs from "node:fs"; import path from "node:path"; import sharp from "sharp";
const HERE = new URL("../", import.meta.url).pathname, ICON = path.join(HERE, "store/icon.png"), RES = path.join(HERE, "android/app/src/main/res"), IOS = path.join(HERE, "ios/App/App/Assets.xcassets"), BG = "#1b140c";
const flat = () => sharp(ICON).flatten({ background: BG }).removeAlpha();
await flat().resize(1024, 1024).png().toFile(path.join(IOS, "AppIcon.appiconset/AppIcon-512@2x.png"));
const plain = (w, h) => sharp({ create: { width: w, height: h, channels: 3, background: BG } }).png({ compressionLevel: 9 });
for (const f of fs.readdirSync(path.join(IOS, "Splash.imageset")).filter((f) => f.endsWith(".png"))) await plain(2732, 2732).toFile(path.join(IOS, "Splash.imageset", f));
for (const [d, k] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  const dir = path.join(RES, `mipmap-${d}`), s = Math.round(48 * k), f = Math.round(108 * k);
  await flat().resize(s, s).png().toFile(path.join(dir, "ic_launcher.png"));
  await sharp(await flat().resize(s, s).png().toBuffer()).composite([{ input: Buffer.from(`<svg width="${s}" height="${s}"><circle cx="${s / 2}" cy="${s / 2}" r="${s / 2}"/></svg>`), blend: "dest-in" }]).png().toFile(path.join(dir, "ic_launcher_round.png"));
  // Android cuts its own shape out of the middle two thirds: the picture runs right to the edge, a little smaller than the whole.
  await flat().resize(f, f).png().toFile(path.join(dir, "ic_launcher_foreground.png"));
}
fs.writeFileSync(path.join(RES, "values/ic_launcher_background.xml"), `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${BG}</color>\n</resources>\n`);
for (const d of fs.readdirSync(RES).filter((d) => d.startsWith("drawable"))) { const p = path.join(RES, d, "splash.png"); if (fs.existsSync(p)) { const m = await sharp(p).metadata(), b = await plain(m.width, m.height).toBuffer(); fs.writeFileSync(p, b); } }
console.log("icons: ok");
