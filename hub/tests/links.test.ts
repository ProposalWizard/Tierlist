// Every link inside the site goes to a page that is there, and to a part of that page that is there.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
const root = join(import.meta.dirname, ".."), files = (dir: string): string[] => readdirSync(join(root, dir), { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(dir, f.name)) : /\.tsx?$/.test(f.name) && !/\.test\./.test(f.name) ? [join(dir, f.name)] : []));
const read = (f: string) => readFileSync(join(root, f), "utf8"), shell = read("web/src/shell/Shell.tsx") + read("web/src/main.tsx"), pages = new Set([...shell.matchAll(/path="\/([a-z]*)/g)].map((m) => m[1]!));
const parts: Record<string, Set<string>> = { settings: new Set([...read("web/src/screens/settings/Settings.tsx").matchAll(/\{ id: "([a-z]+)", label:/g)].map((m) => m[1]!)), video: new Set(["script", "board", "review", "post"]) };
test("every link goes somewhere", () => {
  expect(pages.size).toBeGreaterThan(9); expect(parts.settings!.size).toBeGreaterThan(6); const wrong: string[] = []; let seen = 0;
  for (const f of [...files("web/src"), ...files("worker"), ...files("shared")]) for (const m of read(f).matchAll(/(?:(?:href[:=]\s*\{?\s*|\bgo\(\s*|to=\{?\s*)["'`]\/|\b(?:link|url)\(\s*["'`]\/?)([a-z]+)(\/[^"'`?]*)?(?:\?([^"'`]*))?["'`]/g)) {
    const [, page, , more] = m; if (/^(https?|mailto|api|connect|mcp|m|u)$/.test(page!) || (f.startsWith("worker") && !m[0].includes("?") && !pages.has(page!))) continue; seen++;
    if (!pages.has(page!)) wrong.push(`${f}: ${m[0]}`); const tab = /(?:^|&)tab=([a-z]+)/.exec(more ?? "")?.[1]; if (tab && parts[page!] && !parts[page!]!.has(tab)) wrong.push(`${f}: ${m[0]}`);
  }
  expect(wrong).toEqual([]); expect(seen).toBeGreaterThan(20);
});
