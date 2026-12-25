// Frames of a filmed goal, read one after the other from its mp4 (or any one frame, for stills).
import { spawn } from "child_process"; import { createCanvas, ImageData } from "./kit.mjs";
export class Clips {
  constructor() { this.open = new Map(); }
  async at(file, n, frames, w = 1280, h = 720) {
    n = Math.max(0, Math.min(frames - 1, n)); let c = this.open.get(file);
    if (!c || n < c.n || n > c.n + 3) { if (c) this.close(file); const p = spawn("ffmpeg", ["-v", "error", "-ss", (n / 30 + 0.001).toFixed(4), "-threads", "1", "-i", file, "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${w}x${h}`, "-"], { stdio: ["ignore", "pipe", "ignore"] }); const canvas = createCanvas(w, h); c = { p, n: n - 1, canvas, x: canvas.getContext("2d"), done: false }; p.stdout.on("end", () => { c.done = true; }); this.open.set(file, c); for (const f of [...this.open.keys()].slice(0, -3)) this.close(f); }
    while (c.n < n) { const buf = await this.read(c, w * h * 4); if (!buf) break; c.n++; c.x.putImageData(new ImageData(new Uint8ClampedArray(buf.buffer, buf.byteOffset, buf.length), w, h), 0, 0); }
    return c.canvas;
  }
  read(c, size) { return new Promise(res => { const s = c.p.stdout, go = () => { const b = s.read(size); if (b && b.length === size) { off(); res(b); } else if (s.readableEnded || c.done) { off(); res(null); } }, off = () => { s.off("readable", go); s.off("end", go); }; s.on("readable", go); s.on("end", go); go(); }); }
  close(f) { const c = this.open.get(f); if (c) { try { c.p.kill(); } catch {} this.open.delete(f); } }
  end() { for (const f of [...this.open.keys()]) this.close(f); }
}
