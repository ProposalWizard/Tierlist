"use client";
/**
 * The net, as one picture that can move. A tiny WebGL program bends it round
 * the spot where the ball lands: a belly that swings back, and a ripple that
 * runs out to the posts. With no WebGL the plain picture stays, and the game
 * plays the same.
 */
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { asset } from "@/lib/gameAsset";

export interface NetHandle { /** x and y are shares of the goal mouth, 0 to 1. */ hit(x: number, y: number, hard: number): void }

const VERT = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x,1.-p.y);gl_Position=vec4(p*2.-1.,0.,1.);}";
const FRAG = `precision highp float;varying vec2 v;uniform sampler2D net;uniform vec2 size;uniform vec4 hit[3];
void main(){
  vec2 p=v*size,o=vec2(0.);
  for(int i=0;i<3;i++){
    vec4 h=hit[i];if(h.w<=0.)continue;
    vec2 d=p-h.xy;float r=length(d)+.001,t=h.z;
    float swing=exp(-t*2.6)*(.72+.28*cos(t*17.))*smoothstep(0.,.035,t);
    o+=d*h.w*swing*(.52*exp(-r*r/1500.)+.15*exp(-r*r/11000.));
    float run=smoothstep(0.,26.,t*760.-r)*exp(-t*3.4)*exp(-r/120.);
    o+=d/r*h.w*run*3.4*sin(r*.082-t*30.);
  }
  vec2 e=min(p,size-p);o*=smoothstep(0.,16.,min(e.x,e.y));
  vec4 c=texture2D(net,(p+o)/size);
  c.rgb*=1.+clamp(length(o)*.05,0.,.7);
  gl_FragColor=c;
}`;

const Net = forwardRef<NetHandle, { className?: string }>(function Net({ className }, ref) {
  const canvas = useRef<HTMLCanvasElement>(null), hits = useRef<{ x: number; y: number; t: number; w: number }[]>([]), draw = useRef<(() => void) | null>(null);
  const [live, setLive] = useState(false);

  useImperativeHandle(ref, () => ({
    hit(x, y, hard) {
      hits.current = [{ x, y, t: performance.now(), w: hard }, ...hits.current].slice(0, 3);
      draw.current?.();
    },
  }), []);

  useEffect(() => {
    const el = canvas.current!;
    const gl = el.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return;
    let frame = 0, dead = false;
    const make = (kind: number, src: string) => { const s = gl.createShader(kind)!; gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const uSize = gl.getUniformLocation(prog, "size"), uHit = gl.getUniformLocation(prog, "hit");
    // the picture's own size in points: the ripple keeps its shape however the goal is stretched
    const W = 316, H = 238;
    const paint = () => {
      frame = 0;
      if (dead) return;
      const now = performance.now(), v = new Float32Array(12);
      let moving = false;
      hits.current.forEach((h, i) => { const age = (now - h.t) / 1000; if (age < 1.7) { moving = true; v.set([h.x * W, h.y * H, age, h.w], i * 4); } });
      gl.viewport(0, 0, el.width, el.height);
      gl.uniform2f(uSize, W, H);
      gl.uniform4fv(uHit, v);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (moving) frame = requestAnimationFrame(paint); else hits.current = [];
    };
    draw.current = () => { if (!frame) frame = requestAnimationFrame(paint); };
    const img = new Image();
    img.onload = () => {
      if (dead) return;
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
      paint();
      setLive(true);
    };
    img.src = asset("/unsaveable/img/net.webp");
    const lost = (e: Event) => { e.preventDefault(); dead = true; setLive(false); };
    el.addEventListener("webglcontextlost", lost);
    return () => { dead = true; cancelAnimationFrame(frame); el.removeEventListener("webglcontextlost", lost); draw.current = null; };
  }, []);

  return (
    <div className={className} aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={asset("/unsaveable/img/net.webp")} alt="" style={{ opacity: live ? 0 : 1 }} />
      <canvas ref={canvas} width={632} height={476} style={{ opacity: live ? 1 : 0 }} />
    </div>
  );
});
export default Net;
