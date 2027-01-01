// static server: /x.js from .recordings/goal3d, everything else from public/
import http from "http"; import fs from "fs"; import path from "path";
const ROOT = "/home/user/Tierlist", TY = { ".js": "text/javascript", ".html": "text/html", ".webp": "image/webp", ".png": "image/png", ".wasm": "application/wasm", ".json": "application/json", ".ttf": "font/ttf" };
http.createServer((q, s) => { const u = decodeURIComponent(q.url.split("?")[0]); if (u.includes("..")) return s.writeHead(400).end();
  if (u === "/" ) return s.writeHead(200, { "content-type": "text/html" }).end('<!doctype html><meta charset=utf-8><body style="margin:0;background:#000"><script src="/_/' + (new URL(q.url, "http://x").searchParams.get("p") || "lab") + '.js"></script>');
  const f = u.startsWith("/_/") ? path.join(ROOT, ".recordings/goal3d", u.slice(3)) : path.join(ROOT, "public", u);
  fs.readFile(f, (e, b) => e ? s.writeHead(404).end() : s.writeHead(200, { "content-type": TY[path.extname(f)] || "application/octet-stream" }).end(b)); }).listen(8791);
