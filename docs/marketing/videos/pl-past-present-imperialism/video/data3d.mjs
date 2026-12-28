// The data folder the 3D reads: ../data as it is, with one change. likeness.json there holds each man under his own side; the 3D
// looks a man up under the side he plays for NOW, so every stolen man came out with the plain face (25 Dec 2026). Here every
// name is also at the top level, where match3d/moves/lib.mjs looks next. Made again each time: the table is still being filled.
import fs from "fs"; import path from "path";
import { everyMan } from "../war.mjs";
const SRC = path.join(path.dirname(new URL(import.meta.url).pathname), "../data"), OUT = "/home/user/Tierlist/.recordings/pl-past-present/data-3d";
export function data3d() {
  fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(SRC)) { if (f === "likeness.json") continue; const to = path.join(OUT, f); try { fs.symlinkSync(path.join(SRC, f), to); } catch (e) { if (e.code !== "EEXIST") throw e; } }
  const lk = JSON.parse(fs.readFileSync(path.join(SRC, "likeness.json"), "utf8")), tmp = path.join(OUT, `likeness.${process.pid}.tmp`);
  fs.writeFileSync(tmp, JSON.stringify({ ...everyMan(lk), ...lk })); fs.renameSync(tmp, path.join(OUT, "likeness.json"));
  return OUT;
}
