// Packs the browser button (extension/) into web/public/save-button.zip, so the site can hand it out. Run it after every change there:
//   node scripts/button.mjs
// The files go in as they are, always in the same order and with the same date, so the same folder always gives the same zip.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { crc32 } from "node:zlib";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
export const FOLDER = join(ROOT, "extension"), ZIP = join(ROOT, "web/public/save-button.zip");

/** Every file in a folder, A to Z, with its bytes. */
export function filesIn(folder) {
  return readdirSync(folder, { recursive: true, withFileTypes: true }).filter((f) => f.isFile() && !f.name.startsWith(".")).map((f) => join(f.parentPath, f.name)).map((path) => ({ name: relative(folder, path).split(sep).join("/"), bytes: readFileSync(path) })).sort((a, b) => (a.name < b.name ? -1 : 1));
}
/** A plain zip without squeezing: 1 January 2026, readable names. */
export function pack(files) {
  const DAY = ((2026 - 1980) << 9) | (1 << 5) | 1, parts = [], list = []; let at = 0;
  for (const { name, bytes } of files) {
    const n = Buffer.from(name), both = Buffer.alloc(26); both.writeUInt16LE(20, 0); both.writeUInt16LE(0x0800, 2); both.writeUInt16LE(DAY, 8); both.writeUInt32LE(crc32(bytes), 10); both.writeUInt32LE(bytes.length, 14); both.writeUInt32LE(bytes.length, 18); both.writeUInt16LE(n.length, 22);
    parts.push(Buffer.from("PK\x03\x04", "latin1"), both, n, bytes); const end = Buffer.alloc(14); end.writeUInt32LE(at, 10); list.push(Buffer.from("PK\x01\x02\x14\x00", "latin1"), both, end, n); at += 30 + n.length + bytes.length;
  }
  const names = Buffer.concat(list), end = Buffer.alloc(18); end.writeUInt16LE(files.length, 4); end.writeUInt16LE(files.length, 6); end.writeUInt32LE(names.length, 8); end.writeUInt32LE(at, 12); return Buffer.concat([...parts, names, Buffer.from("PK\x05\x06", "latin1"), end]);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) { const files = filesIn(FOLDER), zip = pack(files); writeFileSync(ZIP, zip); console.log(`save-button.zip: ${files.length} files, ${Math.round(zip.length / 1024)} KB`); }
