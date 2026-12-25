/**
 * DRAWN FACES EVERYWHERE (FACT-UI-015; Everything Left Y5, Y16, 24 Dec 2026).
 *
 * Photo faces are off, but each screen used to decide for itself, so nine of
 * them still showed photo-style faces. A 2D screen now draws a face with
 * components/star/FacePic.tsx. This fails when a career file puts a face in an
 * <img> without looking at PHOTO_FACES.
 *
 * Run: npx tsx tests/star/drawnFaces.mts
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const files: string[] = [];
const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (/legacy/.test(p)) continue; if (statSync(p).isDirectory()) walk(p); else if (p.endsWith(".tsx")) files.push(p); } };
walk("components/star");

// Not faces shown to a player: the photo editors (hidden until the photo revamp), and HundredDrill's optional picture (nobody passes one).
const FINE = /(FaceEditorScreen|FakeFaceEditorScreen|PortraitPicker|FaceScan\w*|HundredDrill|TransferHereWeGo01)\.tsx$/;
const FACE_IMG = /<(?:img|ImageWithFallback)\b[^>]*?\bsrc=\{[^}]*(?:\bface\b|faceOrFake|fakeFaceFor|DEFAULT_FAKE_FACE|\bportrait\b|imageUrl)/;
const bad = files.filter((f) => { const s = readFileSync(f, "utf8"); return !FINE.test(f) && FACE_IMG.test(s) && !s.includes("PHOTO_FACES"); });
if (bad.length) { console.error("FAIL: a photo face without the PHOTO_FACES check (use FacePic.tsx):\n  " + bad.join("\n  ")); process.exit(1); }
console.log(`drawnFaces: all passed (${files.length} files)`);
