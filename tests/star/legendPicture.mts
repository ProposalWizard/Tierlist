/** The share picture of a career link (X30): the words and numbers, and that the picture really draws. `--out=dir` keeps the pictures. */
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { createElement } from "react";
import * as og from "next/og";
import { legendFacts } from "../../lib/star/share/legendFacts";
import * as pic from "../../lib/star/share/legendPicture";
(globalThis as { React?: unknown }).React = { createElement };
const ImageResponse = (og as unknown as { ImageResponse?: typeof import("next/og").ImageResponse; default?: { ImageResponse: typeof import("next/og").ImageResponse } }).ImageResponse ?? (og as unknown as { default: { ImageResponse: typeof import("next/og").ImageResponse } }).default.ImageResponse;

const card = { name: "Leon Hartley", nation: "England", position: "ST", mainClub: "Manchester City", lastClub: "Arsenal", seasons: 17, firstYear: 2027, apps: 684, goals: 412, assists: 143, trophies: 21, ballonDors: 3, title: "Ballon d'Or winner" };
const f = legendFacts(card)!;
assert.equal(f.line, "Man City  ·  17 seasons  ·  2027 to 2044");
assert.equal(f.title, "Golden Ball winner", "the real award's name never goes on the picture");
assert.deepEqual(f.numbers.map((n) => `${n.value} ${n.label}`), ["684 Games", "412 Goals", "143 Assists", "21 Trophies", "3 Golden Balls"]);
assert.equal(legendFacts({ ...card, ballonDors: 0 })!.numbers.length, 4, "no empty Golden Ball box");
assert.equal(legendFacts({ ...card, goals: 1 })!.numbers[1].label, "Goal");
assert.equal(legendFacts(null), null); assert.equal(legendFacts({}), null);
assert.equal(legendFacts({ name: "A", goals: NaN, apps: -4 })!.numbers[0].value, "0", "a broken number reads 0");

const out = process.argv.find((a) => a.startsWith("--out="))?.slice(6);
const font = readFileSync("lib/star/share/Inter-ExtraBold.otf"), bg = `data:image/jpeg;base64,${readFileSync("lib/star/share/legend-bg.jpg").toString("base64")}`;
for (const [name, facts] of [["legend", f], ["long", legendFacts({ ...card, name: "Maximiliano Fernández-Oyelaran", ballonDors: 0 })], ["gone", null]] as const) {
  const png = Buffer.from(await new ImageResponse(pic.legendPicture(facts, { shirt: "#6cabdd", trim: "#1c2c5b" }, bg) as never, { ...pic.LEGEND_PICTURE, fonts: [{ name: "Inter", data: font, weight: 800, style: "normal" }] }).arrayBuffer());
  assert.equal(png.readUInt32BE(16), 1200); assert.equal(png.readUInt32BE(20), 630);
  assert.ok(png.length > 20_000 && png.length < 5_000_000, `${name}: ${png.length} bytes`);
  if (out) writeFileSync(`${out}/legend-${name}.png`, png);
}
console.log("legendPicture: ok");
