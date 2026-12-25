/**
 * The floodlit pitch of Read the Game, drawn by the phone's graphics chip.
 * The grass, stripes and white lines are drawn from the pitch's own measures, so
 * they stay sharp at any zoom; the stand, the goal and the little men are
 * pictures rendered in Blender from the very same camera (tools/read-the-game/look).
 * Everything is placed in metres; view.ts turns metres into the picture.
 */
import { asset } from "@/lib/gameAsset";
import { flat, HALF, WIDE, type Window } from "@/lib/readTheGame/view";
import men from "@/lib/readTheGame/men.json";
import crops from "@/lib/readTheGame/crops.json";

export type Move = "stand" | "walk" | "jog" | "run" | "kick" | "head" | "slide" | "joy" | "gset" | "gdivel" | "gdiveh" | "gclaim";
export type Kit = "you" | "opp" | "keeper" | "ghost";
export interface Sprite { x: number; y: number; z?: number; move: Move; turn: number; mirror: boolean; frame: number; kit: Kit; skin: number; hair: number; alpha?: number }
export interface Mark { kind: "ring" | "dash" | "disc" | "arrow" | "heat" | "beam"; x: number; y: number; r?: number; x2?: number; y2?: number; w?: number; color: number[]; alpha?: number; grow?: number }
export interface Picture { view: Window; men: Sprite[]; ball: { x: number; y: number; z: number; roll: number; dir: number; alpha?: number } | null; marks: Mark[]; lamp: number; dim: number; joy: number; time: number; net?: { x: number; z: number; t: number } }
export const FRAMES = Object.fromEntries(Object.entries(men.moves).map(([k, v]) => [k, (v as number[][][])[0].length])) as Record<Move, number>;
export const TURNS = Object.fromEntries(Object.entries(men.moves).map(([k, v]) => [k, (v as number[][][]).length])) as Record<Move, number>;

const COMMON = `precision highp float;
const float C=.7660444,S=.6427876,FAR=160.;
vec3 toGround(vec2 p){float d=p.y*FAR/(S*FAR-p.y*C),q=(FAR+d*C)/FAR;return vec3(p.x*q+34.,16.-d,1./q);}
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}`;
/** A quad in the flat picture (metres). */
const V_FLAT = "attribute vec2 p;uniform vec4 box;uniform vec4 view;varying vec2 f;varying vec2 q;void main(){q=p;f=mix(box.xy,box.zw,p);gl_Position=vec4((f-view.xy)/view.zw,0.,1.);}";
const F_GRASS = `${COMMON}
varying vec2 f;uniform float mpp,lamp,dim,time;uniform sampler2D grain;
float cov(float d,float px,float hw){return clamp((hw-abs(d))/px+.5,0.,1.)*min(1.,2.6*hw/px);}
void main(){
  vec3 G=toGround(f);vec2 g=G.xy;float ax=mpp/G.z,ay=mpp/(G.z*G.z*S),hw=.066;
  // grass: mown bands one way, a fainter set the other way, blades, wear in the goal mouth
  float s=smoothstep(-.5,.5,(abs(fract(g.y/11.)-.5)-.25)*11./max(ay*1.5,.14)),s2=smoothstep(-.5,.5,(abs(fract(g.x/13.6)-.5)-.25)*13.6/max(ax*2.,.3));
  float n1=texture2D(grain,g*vec2(.47,.21)).r,n2=texture2D(grain,g*vec2(.071,.043)+.31).r,n3=texture2D(grain,g*vec2(1.47,.53)+.7).r,n4=texture2D(grain,g*.011+.13).r;
  float fine=clamp(1.5-ax*8.,0.,1.);
  float v=mix(.60,1.,s)+(s2-.5)*.07+(n1-.5)*.26+(n2-.5)*.13+(n3-.5)*.40*fine+(n4-.5)*.18;
  vec3 grass=mix(vec3(.010,.085,.034),vec3(.070,.345,.080),clamp(v,0.,1.35));
  float worn=exp(-pow(length((g-vec2(34.,2.4))/vec2(4.4,2.2)),2.))*(.35+n2*.9);grass=mix(grass,vec3(.21,.215,.085),clamp(worn*.34,0.,.42));
  // white lines
  float L=0.;
  float inx=step(-hw,g.x)*step(g.x,68.+hw),iny=step(-hw,g.y);
  L=max(L,cov(g.y,ay,hw)*inx);L=max(L,cov(g.x,ax,hw)*iny);L=max(L,cov(g.x-68.,ax,hw)*iny);
  float a=abs(g.x-34.);
  L=max(L,cov(a-20.16,ax,hw)*step(-hw,g.y)*step(g.y,16.5+hw));L=max(L,cov(g.y-16.5,ay,hw)*step(a,20.16+hw));
  L=max(L,cov(a-9.16,ax,hw)*step(-hw,g.y)*step(g.y,5.5+hw));L=max(L,cov(g.y-5.5,ay,hw)*step(a,9.16+hw));
  L=max(L,cov(g.y-52.5,ay,hw)*inx);
  vec2 c=g-vec2(34.,11.);float r=length(c);vec2 n=c/max(r,.001);L=max(L,cov(r-9.15,length(n*vec2(ax,ay)),hw)*step(16.5,g.y));L=max(L,clamp((.13-r)/ay+.5,0.,1.));
  c=g-vec2(34.,52.5);r=length(c);n=c/max(r,.001);L=max(L,cov(r-9.15,length(n*vec2(ax,ay)),hw));L=max(L,clamp((.14-r)/ay+.5,0.,1.));
  c=vec2(34.-a,g.y);r=length(c);n=c/max(r,.001);L=max(L,cov(r-1.,length(n*vec2(ax,ay)),hw)*inx*iny);
  vec3 col=mix(grass,vec3(.80,.86,.84),L*(.80+.2*n1));
  // the light: strong over the box, softer towards us and the wings; the boards glow on the grass behind the goal
  float lit=.40+.80*exp(-pow((g.x-34.)/31.,2.)-pow((g.y-14.)/27.,2.));
  col*=lit;col+=vec3(.0,.028,.085)*exp(-(g.y+7.4)*.62)*(.8+.5*n2);
  col*=mix(vec3(1.),vec3(.80,.88,1.04),clamp((6.-g.y)/20.,0.,1.));
  col*=1.-dim*.36;
  // lights out: only a ghost of the lines is left
  vec3 dark=vec3(.004,.007,.016)+vec3(.05,.065,.10)*L*.62+vec3(.003,.008,.012)*s;col=mix(dark,col,lamp);
  gl_FragColor=vec4(sqrt(col),1.);
}`;
const F_STAND = `${COMMON}
varying vec2 q;uniform sampler2D pic;uniform float lamp,dim,time,joy;
void main(){
  vec2 u=vec2(q.x,1.-q.y);float row=floor(u.y*31.),up=step(u.y,.79);
  u.y+=up*joy*.008*abs(sin(time*7.+hash(vec2(floor(u.x*46.),row))*6.28));
  vec3 c=texture2D(pic,u).rgb;float board=step(.925,u.y);c*=mix(1.,.9,board);
  vec2 cell=u*vec2(170.,43.),id=floor(cell);float beat=time*1.1+hash(id)*7.,on=step(.9975-joy*.012,hash(id+floor(beat)*.37))*up;vec2 d=fract(cell)-.5;c+=vec3(.95,1.,1.)*on*exp(-fract(beat)*13.)*exp(-dot(d,d)*26.)*1.6;
  c*=(1.-dim*.42)*mix(vec3(.05,.06,.10),vec3(1.),lamp*(1.-board)+board*(.25+.75*lamp));
  float a=smoothstep(1.,.80,q.y);gl_FragColor=vec4(c*a+vec3(.0196,.0314,.0588)*(1.-a),1.);
}`;
const F_GOAL = `${COMMON}
varying vec2 q;uniform sampler2D pic;uniform float lamp,dim;uniform vec4 hit;
void main(){
  vec2 u=vec2(q.x,1.-q.y);
  if(hit.w>0.){vec2 d=(u-hit.xy)*vec2(2.8,1.);float t=hit.z,k=exp(-t*2.8)*(.7+.3*cos(t*16.))*smoothstep(0.,.05,t);u-=(u-hit.xy)*k*hit.w*exp(-dot(d,d)*9.);}
  vec4 c=texture2D(pic,u);gl_FragColor=vec4(c.rgb*(1.-dim*.2),c.a)*mix(.10,1.,lamp);
}`;
/** Four floodlights, four soft shadows, and a dark patch where he touches the ground. */
const F_SHADE = `${COMMON}
varying vec2 f;uniform vec4 man;uniform float dark;
float cap(vec2 p,vec2 d,float len,float w){float u=clamp(dot(p,d)/len,0.,1.);float r=length(p-d*u*len);return exp(-pow(r/(w*(1.+u*.9)),2.)*1.4)*(1.-u*.82);}
void main(){
  vec2 p=toGround(f).xy-man.xy;float k=man.z,lie=man.w;
  float a=1.;vec2 e=vec2(.83,.56);a*=1.-.34*cap(p,e,1.75*k,.21*k);a*=1.-.34*cap(p,vec2(-e.x,e.y),1.75*k,.21*k);a*=1.-.22*cap(p,vec2(e.x,-e.y),1.6*k,.21*k);a*=1.-.22*cap(p,vec2(-e.x,-e.y),1.6*k,.21*k);
  a*=1.-.55*exp(-dot(p/vec2(.42+lie*.5,.30),p/vec2(.42+lie*.5,.30))/(k*k));
  gl_FragColor=vec4(0.,0.01,0.03,1.)*(1.-a)*dark;
}`;
const V_MAN = "attribute vec2 p;uniform vec4 box;uniform vec4 view;uniform vec4 cut;varying vec2 uv;void main(){vec2 f=mix(box.xy,box.zw,p);uv=vec2(mix(cut.x,cut.z,p.x),mix(cut.w,cut.y,p.y));gl_Position=vec4((f-view.xy)/view.zw,0.,1.);}";
const F_MAN = `precision highp float;varying vec2 uv;uniform sampler2D light,cloth;uniform vec3 shirt,low,skin,hair;uniform float alpha,lamp,ghost;
void main(){
  vec4 a=texture2D(light,uv);if(a.a<.01)discard;vec3 m=texture2D(cloth,uv).rgb;float w=min(m.r,min(m.g,m.b)),L=a.r*a.r;
  vec3 k=shirt*(m.r-w)+low*(m.g-w)+skin*(m.b-w)+hair*w;float rest=clamp(1.-max(m.r,max(m.g,m.b)),0.,1.);
  float M=L*(.55+.80*L);vec3 c=k*M*1.62+vec3(M)*rest+k*.030+vec3(.012,.018,.03)*M;c=mix(c,vec3(L*1.3+.25)*vec3(.62,.85,1.),ghost);
  float o=a.a*alpha;gl_FragColor=vec4(sqrt(clamp(c,0.,1.))*o,o)*mix(0.,1.,lamp);
}`;
const F_BALL = `precision highp float;varying vec2 q;uniform vec2 roll;uniform float alpha,lamp;
void main(){
  vec2 d=q*2.-1.;float r=dot(d,d);float e=1.-smoothstep(.80,1.,r);if(e<=0.)discard;vec3 n=vec3(d,sqrt(max(0.,1.-r)));
  float a=roll.x,h=roll.y;vec3 u=vec3(cos(h)*n.x+sin(h)*n.y,-sin(h)*n.x+cos(h)*n.y,n.z);u=vec3(cos(a)*u.x+sin(a)*u.z,u.y,-sin(a)*u.x+cos(a)*u.z);
  vec3 s=abs(u);float t=.8506508,v=.5257311;float m=max(max(dot(s,vec3(0.,v,t)),dot(s,vec3(v,t,0.))),dot(s,vec3(t,0.,v)));
  float dark=smoothstep(.930,.955,m);float L=.50+.62*max(0.,dot(n,normalize(vec3(-.25,.8,.55))));
  vec3 c=mix(vec3(1.),vec3(.10,.12,.17),dark)*L;gl_FragColor=vec4(min(c,1.),1.)*e*alpha*lamp;
}`;
const F_MARK = `${COMMON}
varying vec2 f;uniform vec4 at;uniform vec4 how;uniform vec4 ink;uniform float mpp,time;uniform sampler2D heat;
float ln(float d,float px,float hw){return clamp((hw-abs(d))/px+.5,0.,1.);}
void main(){
  vec3 G=toGround(f);vec2 g=G.xy;vec2 px=vec2(mpp/G.z,mpp/(G.z*G.z*S));float a=0.;int k=int(how.x+.5);
  if(k==0||k==1){vec2 p=g-at.xy;float r=length(p);vec2 n=p/max(r,.001);float w=length(n*px);a=ln(r-at.z,w,how.y);if(k==1){float an=atan(p.y,p.x)/6.2831853*floor(at.z*3.2)+time*.25;a*=smoothstep(.0,.08,abs(fract(an)-.5)-.17);a+=.055*clamp((at.z-r)/w+.5,0.,1.);}else a+=.16*smoothstep(at.z,at.z*.2,r)*step(r,at.z)+.35*exp(-pow((r-at.z)/.34,2.))*.6;}
  else if(k==2){vec2 p=g-at.xy;float r=length(p);a=clamp((at.z-r)/length(p/max(r,.001)*px)+.5,0.,1.);}
  else if(k==3){
    vec2 d=at.zw-at.xy;float len=length(d);d/=max(len,.001);vec2 p=g-at.xy;float u=dot(p,d),v=dot(p,vec2(-d.y,d.x)),end=len*how.z,w=length(px)*.7;
    float hw=how.y,hd=how.y*6.5,bw=how.y*3.1;float shaft=ln(v,w,hw)*clamp(u/w+.5,0.,1.)*clamp((end-hd*.8-u)/w+.5,0.,1.);
    float tip=(end-u)/hd;float head=clamp((tip*bw-abs(v))/w+.5,0.,1.)*clamp((u-end+hd)/w+.5,0.,1.)*step(u,end+.2);
    a=max(shaft*(.55+.45*smoothstep(0.,len*.4,u)),head);a+=.22*exp(-pow(v/(hw*3.6),2.))*step(0.,u)*step(u,end);}
  else if(k==4){vec2 u=(g-at.xy)/at.z*.5+.5,q=vec2(.42/at.z,0.);float h=texture2D(heat,u).r*.28;h+=(texture2D(heat,u+q.xy).r+texture2D(heat,u-q.xy).r+texture2D(heat,u+q.yx).r+texture2D(heat,u-q.yx).r)*.12;h+=(texture2D(heat,u+q.xx*.8).r+texture2D(heat,u-q.xx*.8).r+texture2D(heat,u+q.xx*vec2(.8,-.8)).r+texture2D(heat,u-q.xx*vec2(.8,-.8)).r)*.06;
    vec2 p=g-at.xy;float r=length(p),w=length(p/max(r,.001)*px),in1=clamp((at.w-r)/w+.5,0.,1.),band=(g.x+g.y)*1.15,bw=1.15*(px.x+px.y),st=smoothstep(-bw,bw,abs(fract(band)-.5)-.25);
    a=smoothstep(.47,.80,h)*mix(.40,.78,mix(st,.5,clamp(bw*2.-.4,0.,1.)));a=max(a,.95*smoothstep(.055,.02,abs(h-.52)));a*=in1*(.9+.1*sin(time*2.6));}
  else {vec2 d=at.zw-at.xy;float len=length(d);d/=max(len,.001);vec2 p=g-at.xy;float u=dot(p,d),v=dot(p,vec2(-d.y,d.x)),w=length(px)*.7;a=ln(v,w,how.y)*step(0.,u)*step(u,len*how.z)*smoothstep(.02,.1,abs(fract(u*.8-time*.5)-.5)-.1);}
  gl_FragColor=vec4(ink.rgb,1.)*clamp(a,0.,1.)*ink.a;
}`;

/** Shirt, shorts and socks; linear light. */
const KITS: Record<Kit, [number[], number[]]> = { you: [[0.90, 0.93, 1.0], [0.78, 0.84, 1.0]], opp: [[0.80, 0.022, 0.045], [0.36, 0.008, 0.02]], keeper: [[1.0, 0.40, 0.02], [0.60, 0.20, 0.01]], ghost: [[0.6, 0.8, 1], [0.5, 0.7, 1]] };
export const SKINS = [[0.78, 0.52, 0.38], [0.66, 0.42, 0.28], [0.44, 0.25, 0.15], [0.24, 0.125, 0.075], [0.13, 0.066, 0.042]], HAIRS = [[0.03, 0.022, 0.018], [0.09, 0.05, 0.03], [0.30, 0.20, 0.09], [0.02, 0.018, 0.02]];

type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
export class Stage {
  private gl: WebGLRenderingContext; private progs: Record<string, Prog> = {}; private tex: Record<string, WebGLTexture> = {}; private heatId = "";
  private w = 1; private h = 1; private mpp = 0.1; private live = false; private dead = false; private last: Picture | null = null;
  /** resolves when every picture is on the graphics chip */
  ready: Promise<void>;

  constructor(private el: HTMLCanvasElement) {
    const o = { alpha: false, antialias: false, powerPreference: "high-performance" as const, preserveDrawingBuffer: false };
    const gl = (el.getContext("webgl2", o) ?? el.getContext("webgl", o)) as WebGLRenderingContext | null;
    if (!gl) throw new Error("no webgl");
    this.gl = gl;
    el.addEventListener("webglcontextlost", this.lost); el.addEventListener("webglcontextrestored", this.back);
    this.ready = this.begin();
  }
  private lost = (e: Event) => { e.preventDefault(); this.live = false; };
  private back = () => { this.heatId = ""; void this.begin().then(() => this.last && this.draw(this.last)); };
  stop() { this.dead = true; this.el.removeEventListener("webglcontextlost", this.lost); this.el.removeEventListener("webglcontextrestored", this.back); const { gl, el } = this; setTimeout(() => { if (!el.isConnected) gl.getExtension("WEBGL_lose_context")?.loseContext(); }, 300); /* only once the canvas is really gone: the page may start again on the same one */ }

  private make(name: string, v: string, f: string, names: string) {
    const gl = this.gl, p = gl.createProgram()!;
    for (const [k, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as [number, string][]) { const h = gl.createShader(k)!; gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); }
    gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`${name}: ${gl.getProgramInfoLog(p) || gl.getAttachedShaders(p)?.map((s) => gl.getShaderInfoLog(s)).join(" ")}`);
    this.progs[name] = { p, u: Object.fromEntries(names.split(" ").map((n) => [n, gl.getUniformLocation(p, n)])) };
  }
  private async begin() {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.make("grass", V_FLAT, F_GRASS, "box view mpp lamp dim time grain"); this.make("stand", V_FLAT, F_STAND, "box view pic lamp dim time joy"); this.make("goal", V_FLAT, F_GOAL, "box view pic lamp dim hit");
    this.make("shade", V_FLAT, F_SHADE, "box view man dark"); this.make("man", V_MAN, F_MAN, "box view cut light cloth shirt low skin hair alpha lamp ghost"); this.make("ball", V_FLAT, F_BALL, "box view roll alpha lamp"); this.make("mark", V_FLAT, F_MARK, "box view at how ink mpp time heat");
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST); gl.clearColor(0.0196, 0.0314, 0.0588, 1);
    this.tex.grain = this.noise();
    const [a, b, c, d] = await Promise.all(["men", "cloth", "stand", "goal"].map((n) => this.picture(n)));
    if (this.dead || gl.isContextLost()) return;
    this.tex.men = this.upload(a, false); this.tex.cloth = this.upload(b, false); this.tex.stand = this.upload(c, false); this.tex.goal = this.upload(d, true);
    this.live = true;
  }
  private picture(n: string): Promise<HTMLImageElement> {
    return new Promise((ok, no) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = () => no(new Error(n)); i.src = asset(`/read-the-game/img/${n}.webp`); });
  }
  private upload(img: TexImageSource, premultiply: boolean) {
    const gl = this.gl, t = gl.createTexture()!, two = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext;
    gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, premultiply); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (two) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    return t;
  }
  /** A tile of soft noise, made here so nothing is downloaded. */
  private noise() {
    const gl = this.gl, N = 256, a = new Float32Array(N * N); let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (const [step, amp] of [[32, 0.22], [8, 0.24], [2, 0.26], [1, 0.28]]) {
      const m = N / step, r = Float32Array.from({ length: m * m }, rnd);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const fx = x / step, fy = y / step, x0 = Math.floor(fx), y0 = Math.floor(fy), u = fx - x0, v = fy - y0, g = (i: number, j: number) => r[((y0 + j) % m) * m + ((x0 + i) % m)]; a[y * N + x] += amp * ((g(0, 0) * (1 - u) + g(1, 0) * u) * (1 - v) + (g(0, 1) * (1 - u) + g(1, 1) * u) * v); }
    }
    const px = new Uint8Array(N * N * 4); for (let i = 0; i < a.length; i++) { px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = Math.min(255, Math.max(0, (a[i] - 0.5) * 340 + 128)); px[i * 4 + 3] = 255; }
    const t = gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, N, N, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t;
  }
  /** The marking grid as a small picture on the grass. */
  setHeat(id: string, pts: Float32Array | null, n: number) {
    if (this.heatId === id || !pts || !this.progs.mark) return;
    const gl = this.gl, px = new Uint8Array(n * n * 4); pts.forEach((v, i) => { px[i * 4] = Math.max(0, v) * 255; px[i * 4 + 3] = 255; });
    this.tex.heat ??= gl.createTexture()!; gl.bindTexture(gl.TEXTURE_2D, this.tex.heat); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, px);
    for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    this.heatId = id;
  }
  resize() {
    const r = this.el.getBoundingClientRect(), d = Math.min(2.5, window.devicePixelRatio || 1), k = Math.min(1, Math.sqrt(2_300_000 / Math.max(1, r.width * d * r.height * d)));
    this.w = Math.max(1, r.width); this.h = Math.max(1, r.height); const W = Math.round(r.width * d * k), H = Math.round(r.height * d * k);
    if (W && H && (this.el.width !== W || this.el.height !== H)) { this.el.width = W; this.el.height = H; }
    return { w: this.w, h: this.h };
  }
  get shape() { return this.w / this.h; }
  /** how much bigger than life the men are, so they read on a phone */
  static grow(view: Window, wide: number) { return Math.min(2.15, Math.max(1.2, 29 / (1.4 * (Math.min(470, wide) / view.w)))); }

  private use(n: string, box: number[], v: number[]) { const gl = this.gl, p = this.progs[n]; gl.useProgram(p.p); gl.uniform4fv(p.u.box, box); gl.uniform4fv(p.u.view, v); return p.u; }
  private bind(slot: number, t: WebGLTexture, u: WebGLUniformLocation | null) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, slot); }
  private go() { this.gl.drawArrays(this.gl.TRIANGLE_STRIP, 0, 4); }
  private round(x: number, y: number, r: number) { const a = flat(x - r, y - r), b = flat(x + r, y - r), c = flat(x - r, y + r), d = flat(x + r, y + r); return [Math.min(a.x, c.x), c.y, Math.max(b.x, d.x), a.y]; }

  draw(s: Picture) {
    this.last = s; if (!this.live) return;
    const gl = this.gl, hw = s.view.w / 2, hh = hw / this.shape, v = [s.view.x, s.view.y, hw, hh], all = [s.view.x - hw, s.view.y - hh, s.view.x + hw, s.view.y + hh], big = Stage.grow(s.view, this.w);
    this.mpp = s.view.w / this.el.width; gl.viewport(0, 0, this.el.width, this.el.height); gl.clear(gl.COLOR_BUFFER_BIT);
    const C = crops.stand, at = (c: number[]) => [(c[0] - 0.5) * WIDE, HALF - c[3] * HALF * 2, (c[2] - 0.5) * WIDE, HALF - c[1] * HALF * 2], st = at(C);
    let u = this.use("grass", [all[0], all[1], all[2], Math.min(all[3], st[1] + 0.2)], v); gl.uniform1f(u.mpp, this.mpp); gl.uniform1f(u.lamp, s.lamp); gl.uniform1f(u.dim, s.dim); gl.uniform1f(u.time, s.time); this.bind(0, this.tex.grain, u.grain); this.go();
    if (all[3] > st[1]) { u = this.use("stand", st, v); gl.uniform1f(u.lamp, s.lamp); gl.uniform1f(u.dim, s.dim); gl.uniform1f(u.time, s.time % 1000); gl.uniform1f(u.joy, s.joy); this.bind(0, this.tex.stand, u.pic); this.go(); }
    for (const m of s.marks) this.mark(m, v, s.time);
    if (s.lamp > 0.02) for (const m of s.men) { u = this.use("shade", this.round(m.x, m.y, 2.3 * big), v); gl.uniform4f(u.man, m.x, m.y, big, m.move === "slide" || m.move.startsWith("gdive") ? 1 : 0); gl.uniform1f(u.dark, s.lamp * (m.alpha ?? 1) * (m.kit === "ghost" ? 0.4 : 1) * Math.exp(-(m.z ?? 0) * 0.6)); this.go(); }
    if (s.ball && s.lamp > 0.02) { const b = s.ball, r = 0.5 * Math.max(1, big * 0.8); u = this.use("shade", this.round(b.x, b.y, r * 2), v); gl.uniform4f(u.man, b.x, b.y, 0.42 * big * 0.7, 0); gl.uniform1f(u.dark, s.lamp * (b.alpha ?? 1) * Math.exp(-b.z * 0.35)); this.go(); }
    // the goal, the men and the ball from the back to the front
    const things: { y: number; go: () => void }[] = s.men.map((m) => ({ y: m.y, go: () => this.man(m, v, big, s.lamp) }));
    things.push({ y: -0.35, go: () => { const n = s.net, G = crops.goal, uu = this.use("goal", at(G), v); gl.uniform1f(uu.lamp, s.lamp); gl.uniform1f(uu.dim, s.dim); const p = n ? flat(n.x, -1.4, n.z) : null; gl.uniform4f(uu.hit, p ? ((p.x / WIDE + 0.5) - G[0]) / (G[2] - G[0]) : 0, p ? ((HALF - p.y) / (HALF * 2) - G[1]) / (G[3] - G[1]) : 0, n?.t ?? 0, n ? 0.5 : 0); this.bind(0, this.tex.goal, uu.pic); this.go(); } });
    if (s.ball) { const b = s.ball; things.push({ y: b.y + 0.15, go: () => this.ball(b, v, big, s.lamp) }); }
    things.sort((a, b) => a.y - b.y).forEach((t) => t.go());
  }
  private mark(m: Mark, v: number[], time: number) {
    const gl = this.gl, k = { ring: 0, dash: 1, disc: 2, arrow: 3, heat: 4, beam: 5 }[m.kind], r = m.r ?? 1;
    let box: number[], at: number[];
    if (k === 3 || k === 5) { const a = flat(m.x, m.y), b = flat(m.x2!, m.y2!); box = [Math.min(a.x, b.x) - 1.6, Math.min(a.y, b.y) - 1.6, Math.max(a.x, b.x) + 1.6, Math.max(a.y, b.y) + 1.6]; at = [m.x, m.y, m.x2!, m.y2!]; } else { box = this.round(m.x, m.y, r + 1.2); at = [m.x, m.y, r, m.x2 ?? 0]; }
    if (k === 4 && !this.tex.heat) return;
    const u = this.use("mark", box, v); gl.uniform4fv(u.at, at); gl.uniform4f(u.how, k, m.w ?? 0.09, m.grow ?? 1, 0); gl.uniform4f(u.ink, m.color[0], m.color[1], m.color[2], m.alpha ?? 1); gl.uniform1f(u.mpp, this.mpp); gl.uniform1f(u.time, time);
    if (k === 4) this.bind(0, this.tex.heat, u.heat); this.go();
  }
  private man(m: Sprite, v: number[], big: number, lamp: number) {
    if (lamp < 0.02) return;
    const gl = this.gl, T = (men.moves as unknown as Record<Move, number[][][]>)[m.move], c = T[Math.min(T.length - 1, Math.max(0, Math.round(m.turn)))], [cx, cy, cw, ch, ox, oy] = c[Math.min(c.length - 1, m.frame)], p = flat(m.x, m.y, m.z ?? 0), k = (big / men.ppm) * p.k;
    const l = m.mirror ? p.x - (ox + cw) * k : p.x + ox * k, box = [l, p.y - (oy + ch) * k, l + cw * k, p.y - oy * k], x0 = cx / men.w, x1 = (cx + cw) / men.w;
    const u = this.use("man", box, v); gl.uniform4f(u.cut, m.mirror ? x1 : x0, cy / men.h, m.mirror ? x0 : x1, (cy + ch) / men.h);
    const [a, b] = KITS[m.kit]; gl.uniform3fv(u.shirt, a); gl.uniform3fv(u.low, b); gl.uniform3fv(u.skin, SKINS[m.skin % SKINS.length]); gl.uniform3fv(u.hair, m.kit === "keeper" ? [0.75, 0.80, 0.85] : HAIRS[m.hair % HAIRS.length]);
    gl.uniform1f(u.alpha, m.alpha ?? 1); gl.uniform1f(u.lamp, lamp); gl.uniform1f(u.ghost, m.kit === "ghost" ? 1 : 0); this.bind(0, this.tex.men, u.light); this.bind(1, this.tex.cloth, u.cloth); this.go();
  }
  private ball(b: NonNullable<Picture["ball"]>, v: number[], big: number, lamp: number) {
    const gl = this.gl, r = 0.115 * Math.max(1.35, big * 1.12), p = flat(b.x, b.y, b.z + r * 0.9), u = this.use("ball", [p.x - r * p.k, p.y - r * p.k, p.x + r * p.k, p.y + r * p.k], v);
    gl.uniform2f(u.roll, b.roll, b.dir); gl.uniform1f(u.alpha, b.alpha ?? 1); gl.uniform1f(u.lamp, Math.max(lamp, 0)); this.go();
  }
}
