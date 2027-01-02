// The Moon is built in code, but a world has to have a model file. This writes one with nothing in it.
//   node tools/toss/moon.mjs
import fs from "node:fs";
const json = Buffer.from(JSON.stringify({ asset: { version: "2.0", generator: "tools/toss/moon.mjs" }, scene: 0, scenes: [{ name: "moon" }] })), pad = Buffer.alloc((4 - (json.length % 4)) % 4, 0x20), body = Buffer.concat([json, pad]), h = Buffer.alloc(20);
h.write("glTF", 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(20 + body.length, 8); h.writeUInt32LE(body.length, 12); h.write("JSON", 16);
fs.writeFileSync(new URL("../../public/mind-the-window/moon/set.glb", import.meta.url), Buffer.concat([h, body]));
