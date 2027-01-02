/** Draws thousands of printed pictures a frame: one WebGL call, pictures from a few big sheets. No three.js here. */
export interface Pic { l: number; x: number; y: number; w: number; h: number; /** where it stands, in its own pixels */ ax: number; ay: number; /** how much smaller it is on the sheet */ k: number }
const VS = `#version 300 es
layout(location=0) in vec2 q; layout(location=1) in vec4 box; layout(location=2) in vec4 uv; layout(location=3) in vec4 tint; layout(location=4) in vec4 more;
uniform vec2 size; out vec3 t; out vec4 c; out float fl; out float kit;
void main(){ vec2 p = q * box.zw; float s = sin(more.x), k = cos(more.x); p = vec2(p.x * k - p.y * s, p.x * s + p.y * k); p += box.xy; gl_Position = vec4(p.x / size.x * 2. - 1., 1. - p.y / size.y * 2., 0., 1.); t = vec3(mix(uv.xy, uv.zw, q + .5), more.y); kit = more.z; c = tint; fl = 0.; if (c.a > 1.) { fl = c.a - 1.; c.a = 1.; } }`;
const FS = `#version 300 es
precision mediump float; precision mediump sampler2DArray; uniform sampler2DArray sheet; in vec3 t; in vec4 c; in float fl; in float kit; out vec4 o;
void main(){ vec4 a = texture(sheet, t, -0.6); if (kit > 1.5) { a *= smoothstep(.8, .95, a.a); } else if (kit > .5) { float m = smoothstep(.38, .5, (a.r - a.g) / max(a.r, .001)) * step(.2, a.r); a.rgb = mix(a.rgb, vec3(a.b, a.g * 1.7, a.r * .81), m); } vec3 col = a.rgb * c.rgb; col = mix(col, vec3(1.0, 0.98, 0.94) * a.a, fl); o = vec4(col * c.a, a.a * c.a); }`;
/** The ground: mown in squares, a touchline round the map, printed dots outside it. World position in, ink out. */
const GV = `#version 300 es
layout(location=0) in vec2 q; uniform vec2 size; uniform vec4 cam; out vec2 w;
void main(){ gl_Position = vec4(q * 2., 0., 1.); vec2 s = vec2(q.x, -q.y) * size; float a = s.x / cam.z * 1.41421356, b = s.y / cam.z / 0.64278761 * 1.41421356; w = vec2(a + b, b - a) * .5 + cam.xy; }`;
const GF = `#version 300 es
precision highp float; in vec2 w; out vec4 o; uniform float px; uniform float map; uniform vec3 skin; uniform float night;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y); }
void main(){ vec3 a = vec3(.655, .812, .388), b = vec3(.596, .765, .337), out1 = vec3(.451, .655, .290), ink = vec3(.11, .141, .259), line = vec3(.992, .957, .855);
  vec2 k = floor(w / 4.); float chk = mod(k.x + k.y, 2.); vec2 st = abs(fract(w * 2.) - .5); vec3 c = mix(a, b, chk); float gr = n(w * vec2(14., 3.)) * .6 + n(w * vec2(3., 15.)) * .4; c += (gr - .5) * .035;
  vec2 d = max(-w, w - map); float e = max(d.x, d.y), edge = px * 1.0; float outl = smoothstep(.0, edge, e - .12);
  float wav = e - 4.2 - n(w * .7) * 1.6; vec3 rough = mix(vec3(.545, .737, .325), out1, smoothstep(0., .06, wav)); rough += (n(w * 5.) - .5) * .05; vec2 g = fract(w * 2.6) - .5; float dt = smoothstep(.2 + edge, .2 - edge, length(g)) * smoothstep(1.5, 5., wav); rough = mix(rough, rough * .8, dt); rough = mix(rough, vec3(.2, .42, .29), smoothstep(5.5, 9.5, wav));
  float rim = smoothstep(.07 + edge, .07, abs(wav)); rough = mix(rough, ink, rim * .5); c = mix(c, rough, outl);
  float worn = smoothstep(.62, .8, n(w * .32 + 9.)) * smoothstep(.82, .7, skin.b); c = mix(c * skin, vec3(.56, .43, .27), worn * .7 * step(e, 0.)); float l = smoothstep(.13 + edge, .13, abs(e)) * step(max(abs(w.x - map * .5), abs(w.y - map * .5)), map * .5 + .2); for (int i = 0; i < 4; i++) { vec2 q = vec2(i < 2 ? 0. : map, (i & 1) == 0 ? 0. : map); vec2 z = abs(w - q); float r = length(w - q); if (e < 0.) l = max(l, smoothstep(.12 + edge, .12, abs(r - 2.2))); } c = mix(c, line, l * .95);
  c = mix(c, c * vec3(.5, .6, .92), night * smoothstep(-2., 9., e)); o = vec4(c, 1.); }`;
const program = (g: WebGL2RenderingContext, v: string, f: string) => { const p = g.createProgram()!; for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]] as const) { const o = g.createShader(t)!; g.shaderSource(o, s); g.compileShader(o); if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(o) ?? "shader"); g.attachShader(p, o); } g.linkProgram(p); return p; };
const EACH = 16, MANY = 6000;
export class Printer {
  readonly g: WebGL2RenderingContext; private p: WebGLProgram; private gp: WebGLProgram; private buf: WebGLBuffer; private vao: WebGLVertexArrayObject; private gv: WebGLVertexArrayObject; private data = new Float32Array(MANY * EACH); private n = 0; private tex: WebGLTexture | null = null; pics: Record<string, Pic> = {}; private sheet = 2048; w = 1; h = 1; drawn = 0;
  constructor(readonly canvas: HTMLCanvasElement) {
    const g = (this.g = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" })!); if (!g) throw Error("no webgl2"); this.p = program(g, VS, FS); this.gp = program(g, GV, GF);
    const q = g.createBuffer()!; g.bindBuffer(g.ARRAY_BUFFER, q); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), g.STATIC_DRAW);
    this.gv = g.createVertexArray()!; g.bindVertexArray(this.gv); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); this.vao = g.createVertexArray()!; g.bindVertexArray(this.vao); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.buf = g.createBuffer()!; g.bindBuffer(g.ARRAY_BUFFER, this.buf); g.bufferData(g.ARRAY_BUFFER, this.data.byteLength, g.DYNAMIC_DRAW); for (let i = 0; i < 4; i++) { g.enableVertexAttribArray(i + 1); g.vertexAttribPointer(i + 1, 4, g.FLOAT, false, EACH * 4, i * 16); g.vertexAttribDivisor(i + 1, 1); }
    g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
  }
  sheets(imgs: ImageBitmap[], pics: Record<string, Pic>) {
    const g = this.g; this.pics = pics; this.sheet = imgs[0].width; const t = (this.tex = g.createTexture()); g.bindTexture(g.TEXTURE_2D_ARRAY, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); const levels = 5; g.texStorage3D(g.TEXTURE_2D_ARRAY, levels, g.RGBA8, this.sheet, this.sheet, imgs.length);
    imgs.forEach((m, i) => g.texSubImage3D(g.TEXTURE_2D_ARRAY, 0, 0, 0, i, m.width, m.height, 1, g.RGBA, g.UNSIGNED_BYTE, m)); g.generateMipmap(g.TEXTURE_2D_ARRAY); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D_ARRAY, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
  }
  /** the list tools/royale/pack.py writes, and its sheets */
  async load(j: { sheets: number; pics: Record<string, number[]> }, url: (i: number) => string) { const imgs = await Promise.all(Array.from({ length: j.sheets }, async (_, i) => { const r = await fetch(url(i)); if (!r.ok) throw Error("sheet " + i); return createImageBitmap(await r.blob(), { premultiplyAlpha: "premultiply", colorSpaceConversion: "none" }); })), pics: Record<string, Pic> = {}; for (const [n, [l, x, y, w, h, ax, ay, k]] of Object.entries(j.pics)) pics[n] = { l, x, y, w, h, ax, ay, k }; this.sheets(imgs, pics); imgs.forEach((i) => i.close()); }
  resize(w: number, h: number, dpr: number) { const W = Math.round(w * dpr), H = Math.round(h * dpr); if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; } this.w = W; this.h = H; }
  ground(x: number, y: number, ppu: number, map: number, skin: [number, number, number] = [1, 1, 1], night = 0) { const g = this.g; g.viewport(0, 0, this.w, this.h); g.useProgram(this.gp); g.bindVertexArray(this.gv); const u = (n: string) => g.getUniformLocation(this.gp, n); g.uniform2f(u("size"), this.w, this.h); g.uniform4f(u("cam"), x, y, ppu, 0); g.uniform1f(u("px"), 1.6 / ppu); g.uniform1f(u("map"), map); g.uniform3f(u("skin"), ...skin); g.uniform1f(u("night"), night); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); this.n = 0; this.drawn = 0; }
  /** x, y in device pixels: where its foot goes. k: size. flash: 0 to 1 turns it white. */
  put(name: string, x: number, y: number, kx: number, ky = kx, rot = 0, r = 1, gr = 1, b = 1, a = 1, flash = 0, kit = 0) {
    const p = this.pics[name]; if (!p) return; kx *= p.k; ky *= p.k; const w = p.w * Math.abs(kx), h = p.h * Math.abs(ky), ox = (p.w / 2 - p.ax) * kx, oy = (p.h / 2 - p.ay) * ky; const X = x + ox, Y = y + oy; if (!rot && (X + w < 0 || Y + h < 0 || X - w > this.w || Y - h > this.h)) return; if (this.n >= MANY) this.flush();
    const d = this.data, i = this.n++ * EACH, s = this.sheet; d[i] = X; d[i + 1] = Y; d[i + 2] = w; d[i + 3] = h; const u0 = p.x / s, u1 = (p.x + p.w) / s; d[i + 4] = kx < 0 ? u1 : u0; d[i + 5] = p.y / s; d[i + 6] = kx < 0 ? u0 : u1; d[i + 7] = (p.y + p.h) / s; d[i + 8] = r; d[i + 9] = gr; d[i + 10] = b; d[i + 11] = flash > 0 ? 1 + flash : a; d[i + 12] = rot; d[i + 13] = p.l; d[i + 14] = kit; d[i + 15] = 0;
  }
  /** a plain bar, from its left end */
  bar(x: number, y: number, w: number, h: number, r: number, g: number, b: number, a = 1) { const p = this.pics.white; if (p) this.put("white", x + w / 2, y, w / p.w / p.k, h / p.h / p.k, 0, r, g, b, a); }
  flush() { if (!this.n || !this.tex) return; const g = this.g; g.useProgram(this.p); g.bindVertexArray(this.vao); g.bindTexture(g.TEXTURE_2D_ARRAY, this.tex); g.uniform2f(g.getUniformLocation(this.p, "size"), this.w, this.h); g.bindBuffer(g.ARRAY_BUFFER, this.buf); g.bufferSubData(g.ARRAY_BUFFER, 0, this.data, 0, this.n * EACH); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, this.n); this.drawn += this.n; this.n = 0; }
  dispose() { this.g.getExtension("WEBGL_lose_context")?.loseContext(); }
}
