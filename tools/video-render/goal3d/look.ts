// Kits painted on our own human body, the blacked-out scorer, and the ball.
import * as T from "three";
const num = (s: string) => { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!; g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "900 250px BSD"; g.fillText(s, 128, 142); const t = new T.CanvasTexture(c); t.anisotropy = 8; return t; };
/** kind 1 black and white stripes, 2 coral with navy, 0 plain */
export function paintKit(p: any, kind: number, n: string, dark: string, hem: { hem: number; sock: number }) {
  const tx = num(n), u = { kK: { value: kind }, kN: { value: tx }, kD: { value: new T.Color(dark) }, kH: { value: new T.Vector2(hem.hem + 0.012, hem.sock - 0.004) } };
  for (const m of p.body.material as any[]) { const old = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m);
    m.onBeforeCompile = (s: any, r: any) => { old?.call(m, s, r); Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float kK;uniform sampler2D kN;uniform vec3 kD;uniform vec2 kH;")
      .replace("#include <roughnessmap_fragment>", `{ vec3 r=vRest; if(vHumSkin>.5&&abs(r.x)<.27&&kK>-1.){ if(r.y>kH.x&&r.y<uLines.x+.1) diffuseColor.rgb=uShorts*.8; else if(r.y<kH.y) diffuseColor.rgb=uSocks*.8; } float shade=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));
 if(vHumKit>.5&&r.y>uLines.x){ float ax=abs(r.x),back=step(vRestN.z,-.05),sl=smoothstep(.175,.18,ax); float e=fwidth(r.x);
  if(kK>.5&&kK<1.5){ float s1=smoothstep(.021-e,.021+e,abs(fract(r.x/.104+.5)-.5)*.104); s1=1.-s1; float torso=1.-sl; float lower=step(r.y,uLines.x+.19); float st=back>.5?lower*(1.-smoothstep(.10,.103,ax))*.97:s1; diffuseColor.rgb=mix(diffuseColor.rgb,kD*shade,st*torso); diffuseColor.rgb=mix(diffuseColor.rgb,kD,smoothstep(.325,.33,ax)); }
  if(kK>1.5){ float yoke=back*smoothstep(uLines.x+.40,uLines.x+.405,r.y)*(1.-smoothstep(.16,.17,ax)); diffuseColor.rgb=mix(diffuseColor.rgb,kD*shade,yoke*.95); diffuseColor.rgb=mix(diffuseColor.rgb,kD,smoothstep(.325,.33,ax)); float pipe=1.-smoothstep(.0025,.005,abs(ax-.135-.10*(uLines.x+.42-r.y))); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.55,pipe*step(uLines.x+.18,r.y)*(1.-back)); vec2 b=vec2(r.x-.07,r.y-uLines.x-.36); diffuseColor.rgb=mix(diffuseColor.rgb,kD,(1.-back)*(1.-smoothstep(.019,.022,length(b)))); }
  vec2 q=vec2(.5-r.x/.24*(back>.5?1.:-1.),(r.y-uLines.x-(kK>1.5?.24:.30))/.24+.5); if(back>.5&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.) diffuseColor.rgb=mix(diffuseColor.rgb,kK>.5&&kK<1.5?kD:kD,texture2D(kN,q).a); }
 if(vHumKit>.5&&r.y<uLines.x&&r.y>uLines.y&&vRestN.z>0.){ vec2 q=vec2((r.x+.10)/.085+.5,(r.y-uLines.y-.07)/.085+.5); if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.) diffuseColor.rgb=mix(diffuseColor.rgb,kK>.5&&kK<1.5?vec3(.85):kD,texture2D(kN,q).a); } }
#include <roughnessmap_fragment>`); };
    m.customProgramCacheKey = () => (key ? key() : "") + "-g3k"; m.needsUpdate = true; } }
export function blackout(p: any, res: { value: T.Vector2 }) {
  const real = p.body.material as any[], blk = new T.MeshBasicMaterial({ color: 0x020203, side: T.DoubleSide }), hid = new T.MeshBasicMaterial({ visible: false });
  blk.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight=vec3(.0035,.0036,.0045);\n#include <opaque_fragment>"); };
  const hull = (px: number, back: number, col: number, op = 1) => { const m = new T.MeshBasicMaterial({ color: new T.Color(col, col, col), side: T.BackSide, transparent: op < 1, opacity: op, depthWrite: op === 1 });
    m.onBeforeCompile = (s) => { s.uniforms.res = res; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform vec2 res;").replace("#include <project_vertex>", `#include <project_vertex>
 mvPosition.z-=${back.toFixed(3)}; vec4 c2=projectionMatrix*mvPosition; vec2 nn=(projectionMatrix*vec4(transformedNormal,0.)).xy; nn/=max(length(nn),1e-5); gl_Position=vec4(gl_Position.xy-nn*${(px * 2).toFixed(1)}/res*gl_Position.w,c2.z/c2.w*gl_Position.w,gl_Position.w);`); }; m.customProgramCacheKey = () => "hull" + px + back; return m; };
  const names = real.map((m) => m.alphaTest > 0 || false), line = p.body.clone() as T.SkinnedMesh; p.body.parent.add(line); line.bind(p.body.skeleton, p.body.bindMatrix); line.frustumCulled = false; line.castShadow = false;
  const hm = hull(5, 0.15, 1.25); line.material = real.map((_, i) => (names[i] ? hid : hm)); const bl = real.map((_, i) => (names[i] ? hid : blk));
  return (on: boolean) => { p.body.material = on ? bl : real; line.visible = on; }; }
export function makeBall() { const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const g = c.getContext("2d")!; g.fillStyle = "#ff8a2e"; g.fillRect(0, 0, 1024, 512);
  const ph = (1 + Math.sqrt(5)) / 2, V: number[][] = []; for (const a of [-1, 1]) for (const b of [-ph, ph]) V.push([0, a, b], [a, b, 0], [b, 0, a]); const img = g.getImageData(0, 0, 1024, 512), D = img.data, N = V.map((v) => new T.Vector3(...v).normalize()), q = new T.Vector3();
  for (let y = 0; y < 512; y++) for (let x = 0; x < 1024; x++) { const th = (y / 512) * Math.PI, f = (x / 1024) * 2 * Math.PI; q.set(-Math.cos(f) * Math.sin(th), Math.cos(th), Math.sin(f) * Math.sin(th)); let b = -1, b2 = -1, k = 0; N.forEach((n, i) => { const d = n.dot(q); if (d > b) { b2 = b; b = d; k = i; } else if (d > b2) b2 = d; });
    const ang = Math.acos(b), n = N[k], e = new T.Vector3(n.y, n.z, n.x).cross(n).normalize(), e2 = n.clone().cross(e), az = Math.atan2(q.dot(e2), q.dot(e)), star = 0.21 + 0.075 * Math.cos(az * 5), i = (y * 1024 + x) * 4; let m = 1 - Math.min(1, Math.max(0, (ang - star) / 0.012)); const seam = 1 - Math.min(1, Math.abs(Math.acos(b2) - ang) / 0.012);
    const R = [255, 150, 62], S = [196, 62, 22]; for (let c3 = 0; c3 < 3; c3++) D[i + c3] = (R[c3] * (1 - m) + S[c3] * m) * (1 - 0.35 * seam * (1 - m)); }
  g.putImageData(img, 0, 0); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; const m = new T.Mesh(new T.SphereGeometry(0.115, 48, 32), new T.MeshStandardMaterial({ map: t, roughness: 0.45, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.22 })); m.castShadow = true; return m; }

/** tuck the skin in under shorts, sleeves and socks so a bent leg never pokes through the cloth */
export function tuck(p: any, parts: string[]) { const G = p.body.geometry, P = G.attributes.position, N = G.attributes.normal, Q = G.attributes._part; const nm = (i: number) => parts[Math.round(Q.getX(i))] ?? ""; let hem = 9, sock = 0, slv = 9;
  for (let i = 0; i < P.count; i++) { const n = nm(i), y = P.getY(i); if (n === "kit.teeShorts") hem = Math.min(hem, y); if (n === "kit.socks") sock = Math.max(sock, y); if (n === "kit.tee" && Math.abs(P.getX(i)) > 0.25) slv = Math.min(slv, Math.abs(P.getX(i))); }
  const ss = (a: number, b: number, x: number) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  for (let i = 0; i < P.count; i++) { const n = nm(i), y = P.getY(i), ax = Math.abs(P.getX(i)); let k = 0; if (/^skin\.(thigh|knee|shin|hips|torso)/.test(n)) k = -0.02 * ss(hem, hem + 0.05, y) - 0.008 * (1 - ss(sock - 0.01, sock + 0.03, y)); if (n === "kit.teeShorts") k = 0.008 * (1 - ss(hem, hem + 0.22, y)); if (n === "kit.socks") k = 0.005 * ss(sock - 0.05, sock, y); if (!k || ax > 0.3) continue;
    P.setXYZ(i, P.getX(i) + N.getX(i) * k, y + N.getY(i) * k * 0.3, P.getZ(i) + N.getZ(i) * k); } P.needsUpdate = true; return { hem, sock }; }
