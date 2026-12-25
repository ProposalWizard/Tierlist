/**
 * THE FIRST SCREEN STAYS LIGHT (25 Dec 2026). The size guard (scripts/size-guard.mjs) weighs the career's first
 * download, but only at the end of a full build. On 17 Dec one import (likeness.ts → people/presets.ts) brought the
 * whole 3D people kit into it, about 200 KB, and nobody saw it for eight days. This walks the same imports in
 * seconds: from app/star-dev/page.tsx, through every import that loads at once (never `import()`, never types),
 * and fails if it reaches a 3D file that must only load when a 3D place opens. It prints the path that let it in.
 */
import { readFileSync, existsSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const START = "app/star-dev/page.tsx";
/** Loaded only when a 3D place, a cut scene or the 3D match opens. */
const LATE = ["lib/star/people3d.ts", "lib/star/human3d/human.ts", "lib/star/style3d/toon/shader.ts", "lib/star/style3d/toon/faceId.ts", "lib/star/people/presets.ts"];

const file = (p: string) => existsSync(p) && statSync(p).isFile();
function resolve(from: string, spec: string): string | null {
  const base = spec.startsWith("@/") ? join(ROOT, spec.slice(2)) : spec.startsWith(".") ? join(dirname(from), spec) : null;
  if (!base) return null;
  for (const c of [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts"), join(base, "index.tsx")]) if (file(c)) return c;
  return null;
}
/** What a file loads at once. TypeScript drops the imports that are only types, as the real build does. */
function loads(path: string): string[] {
  if (!/\.tsx?$/.test(path)) return [];
  const js = ts.transpileModule(readFileSync(path, "utf8"), { fileName: path, compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext, jsx: ts.JsxEmit.Preserve } }).outputText;
  const src = ts.createSourceFile("x.jsx", js, ts.ScriptTarget.ESNext, false, ts.ScriptKind.JSX);
  const out: string[] = [];
  for (const s of src.statements) if ((ts.isImportDeclaration(s) || ts.isExportDeclaration(s)) && s.moduleSpecifier && ts.isStringLiteral(s.moduleSpecifier)) out.push(s.moduleSpecifier.text);
  return out;
}

const cameFrom = new Map<string, string | null>([[join(ROOT, START), null]]);
const queue = [...cameFrom.keys()];
while (queue.length) {
  const p = queue.shift()!;
  for (const spec of loads(p)) { const to = resolve(p, spec); if (to && !cameFrom.has(to)) { cameFrom.set(to, p); queue.push(to); } }
}
const path = (p: string) => { const out: string[] = []; for (let q: string | null = p; q; q = cameFrom.get(q) ?? null) out.unshift(relative(ROOT, q)); return out.join("\n      > "); };

let failed = 0;
if (cameFrom.size < 300) { failed++; console.error(`  FAIL the walk only found ${cameFrom.size} files: it is not following the imports`); }
for (const f of LATE) {
  if (!file(join(ROOT, f))) { failed++; console.error(`  FAIL ${f} has moved: update LATE in this test`); continue; }
  if (cameFrom.has(join(ROOT, f))) { failed++; console.error(`  FAIL ${f} loads with the first screen, through:\n      ${path(join(ROOT, f))}`); }
}
if (failed) { console.error(`firstScreenLight: ${failed} FAILED. Load it when it is first needed (import()), or move the small part it needs into its own file.`); process.exit(1); }
console.log(`firstScreenLight: all passed (${cameFrom.size} files load with the first screen, none of the ${LATE.length} heavy 3D ones)`);
