/**
 * A lazy screen must reach the browser drawn the same way every time, even once the server already has its file.
 * It did not on 29 Dec 2026: the page was thrown away and drawn again, and the opening started twice.
 */
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToPipeableStream } from "react-dom/server";
import { PassThrough } from "node:stream";
import { lazyScreen } from "../../lib/star/lazyScreen";

const Screen = lazyScreen(async () => ({ default: () => createElement("p", null, "hello") }));
const draw = () => new Promise<string>((done, fail) => {
  let html = "";
  const out = new PassThrough();
  out.on("data", (d) => { html += d; });
  out.on("end", () => done(html));
  const s = renderToPipeableStream(createElement("div", null, createElement(Screen, {})), { onAllReady: () => s.pipe(out), onError: fail });
});
const first = await draw();
const second = await draw(); // the file is in now
assert.match(first, /<!--\$-->/, "the first visitor gets the waiting kind");
assert.match(second, /<!--\$-->/, "so does every visitor after");
assert.match(second, /hello/);
console.log("lazyScreenServer: ok");
