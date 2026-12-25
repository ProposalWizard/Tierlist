/** THE STAGE's page: a talk's place, its two people, its light and its camera, without the words. sheet.mjs drives it. */
import { createDirector, type Director } from "@/lib/star/cutscene/director";
import { LOCATIONS } from "@/lib/star/cutscene/presets/locations";
import type { LocationId, MoodId } from "@/lib/star/cutscene/types";
import { talk3dIn, liveTalk } from "@/lib/star/life/talk3d";
import { ACTS, FACES, feelingOf, reactionTo, type ActName, type FaceName } from "@/lib/star/life/talkFeel";
import { headAt, headOnScreen, project } from "@/lib/star/life/talkHeads";
import type { LiveTalk } from "@/lib/star/life/talkLive";
import type { ShotWish } from "@/lib/star/life/talkCamera";
import { castMember } from "@/lib/star/storyMode/cast";
import { sampleCareer } from "@/app/star-talk3d-dev/sample";

/* eslint-disable @typescript-eslint/no-explicit-any */
const W = window as any, el = document.getElementById("stage")!;
let d: Director | null = null, live: LiveTalk | null = null, t = 0, ids: string[] = [], n = 0;
const size = () => [el.clientWidth, el.clientHeight] as const;
/** The scene on by so many seconds without drawing it, then one drawn frame. */
const go = (secs: number) => {
  for (let k = Math.ceil(secs * 12); k > 0; k--) { t += 1 / 12; live!.rig.tick(t, d!); live!.camera.tick(t, d!, ...size()); W.__cutsceneDebug.pose(t); }
  live!.frame(t, d!, ...size());
};

/** What you tell him, and what the story says it does to him. */
const HEARS: Record<string, { text: string; tone: "kind" | "honest" | "lie" | "confident" | "fiery"; mood?: number }> = {
  good: { text: "I'm staying. I'll sign it today.", tone: "honest", mood: 2 },
  bad: { text: "It's snapped. I'm out for the season.", tone: "honest", mood: -1 },
  joke: { text: "I'm joking! Your face!", tone: "kind", mood: 1 },
  lie: { text: "I was in bed by ten, gaffer.", tone: "lie", mood: -1 },
  anger: { text: "You had no idea what you were doing out there.", tone: "fiery", mood: -2 },
};

W.__stage = {
  places: Object.keys(LOCATIONS), faces: FACES, hears: Object.keys(HEARS), acts: ACTS,
  /** You tell him something; his face and body `after` seconds into how he takes it. Nothing else is set up for it. */
  hear(what: string, on: ShotWish["size"], after = 1.3) {
    const h = HEARS[what], him = ids.find((i) => i !== "you")!;
    live!.rig.cue({ n: ++n, kind: "say", who: "you", text: h.text, seconds: 1.4, feel: feelingOf({ text: h.text, tone: h.tone, seed: 1 }), first: true }, t);
    go(1.6);
    live!.rig.cue({ n: ++n, kind: "react", who: him, text: "", seconds: 1, feel: reactionTo({ ...h, seed: 1 }) }, t);
    live!.want({ size: on, who: him }); go(after);
  },
  /** He hears it, as it happens in a talk: `begin`, then `go` from frame to frame. */
  begin(what: string, on: ShotWish["size"]) {
    const h = HEARS[what], him = ids.find((i) => i !== "you")!, takes = reactionTo({ ...h, seed: 1 });
    live!.rig.cue({ n: ++n, kind: "react", who: him, text: "", seconds: 1, feel: { face: "neutral", amount: 0.6, act: "none", how: "say" } }, t);
    live!.want({ size: on, who: him }); go(3);
    live!.rig.cue({ n: ++n, kind: "say", who: "you", text: h.text, seconds: 1.9, feel: feelingOf({ text: h.text, tone: h.tone, seed: 1 }), takes, first: true }, t);
    W.__stageAfter = () => live!.rig.cue({ n: ++n, kind: "react", who: him, text: "", seconds: 1, feel: takes }, t);
    live!.want({ size: on, who: him });
  },
  /** One face, as it is worn in a talk. */
  face(name: FaceName, on: ShotWish["size"], who?: string) {
    const him = who ?? ids.find((i) => i !== "you")!;
    live!.rig.cue({ n: ++n, kind: "react", who: him, text: "", seconds: 1, feel: { face: name, amount: 0.8, act: "none", how: "say" } }, t);
    live!.want({ size: on, who: him }); go(1.3);
  },
  async open(o: { set: LocationId; mood?: MoodId; who?: string; skin?: string; light?: "soft" | "hard"; still?: boolean; as?: string }) {
    d?.dispose(); d = null;
    const t0 = performance.now(), talk = talk3dIn(sampleCareer(o.skin as never), o.who ?? "mgr", { location: o.set, mood: o.mood ?? LOCATIONS[o.set].mood });
    // (--as=vic: one of the story mode's people in his place)
    if (o.as) { const m = talk.script.cast.find((c) => c.id !== "you")!, w = castMember(o.as, { id: "bench", chapter: 3, place: "office" }); m.look = w.look; m.role = w.role; talk.people.forEach((p) => { if (p.id === m.id) p.jacket = false; }); }
    const made = liveTalk(talk, { still: o.still });
    live = made.live; ids = talk.script.cast.map((m) => m.id);
    d = await createDirector(el, made.script, { career: talk.career, camera: "old", light: o.light ?? "soft", youWear: (talk as any).wear });
    W.__cutsceneDebug.renderer.setAnimationLoop(null);
    t = 0; live.frame(0, d, ...size());
    t = Math.max(talk.intro, talk.opening);
    go(0.1);
    return { ms: Math.round(performance.now() - t0), ids };
  },
  /** A line said by somebody: his face, his body and the camera go with it. */
  say(who: string, text: string, tone?: string, seconds = 3) {
    const f = feelingOf({ text, tone, seed: n } as never);
    live!.cue({ n: ++n, kind: "say", who, text, seconds, ...(f as any) }, t);
  },
  /** One move of the body, as it is made in a talk. */
  act(name: ActName, on: ShotWish["size"], after = 1.25) {
    const him = ids.find((i) => i !== "you")!;
    live!.rig.cue({ n: ++n, kind: "say", who: him, text: "he says a dozen words or so while he does it", seconds: 3.4, feel: { face: "neutral", amount: 0.5, act: name, how: "say" }, first: true }, t);
    live!.want({ size: on, who: him }); go(after);
  },
  want(w: ShotWish) { live!.want(w); },
  /** The empty place, looked at from between the two of you: which way there is something far away. `way`: degrees, 0 = +z. */
  look(way: number, from?: [number, number]) {
    const D = W.__cutsceneDebug, him = ids.map((i) => headAt(d!, i)!.mid), m = from ?? [(him[0][0] + him[him.length - 1][0]) / 2, (him[0][2] + him[him.length - 1][2]) / 2];
    D.cast.forEach((c: any) => { c.actor.root.visible = false; });
    const a = (way * Math.PI) / 180, F = live!.camera.track.shot.fixed!;
    F.pos = [m[0], 1.65, m[1]]; F.look = [m[0] + Math.sin(a), 1.6, m[1] + Math.cos(a)]; F.lens = 12 / Math.tan((74 * Math.PI) / 360) / Math.min(1, el.clientWidth / el.clientHeight);
    d!.frameSeek(t);
    D.cast.forEach((c: any) => { c.actor.root.visible = true; });
  },
  go,
  /** Where the heads are, and which shot is up. */
  see: () => ({ t, shot: live!.camera.now, heads: ids.map((id) => headOnScreen(d!, ...size(), id)) }),
  /** The colour of a face as drawn (0..255): forehead, his right and left cheek; null when it is turned away or off. */
  skin(id: string) {
    const T = W.__cutsceneDebug.T, r = W.__cutsceneDebug.renderer, h = headAt(d!, id)!, cam = d!.cameraPose(), [w, hh] = size();
    const up = new T.Vector3(...h.top).sub(new T.Vector3(...h.eyes)).normalize(), f = new T.Vector3(...h.face), side = new T.Vector3().crossVectors(f, up).normalize();
    d!.frameSeek(t);
    const gl = r.getContext(), k = r.domElement.width / w, px = new Uint8Array(4 * 25);
    const at = (s: number, u: number, fw: number) => {
      const p = new T.Vector3(...h.eyes).addScaledVector(side, s).addScaledVector(up, u).addScaledVector(f, fw);
      const q = project(cam, w, hh, [p.x, p.y, p.z]);
      if (!q || q.x < 3 || q.y < 3 || q.x > w - 3 || q.y > hh - 3) return null;
      gl.readPixels(Math.round(q.x * k) - 2, Math.round((hh - q.y) * k) - 2, 5, 5, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return [0, 1, 2].map((c) => { let s2 = 0; for (let i = 0; i < 25; i++) s2 += px[i * 4 + c]; return Math.round(s2 / 25); });
    };
    return { forehead: at(0, 0.055, 0.02), right: at(0.045, -0.035, 0), left: at(-0.045, -0.035, 0), chin: at(0, -0.1, 0.01) };
  },
  /** Try other light numbers without a new build: `at` is a path in the light's own table ("key.a"). */
  async tune(patch: Record<string, unknown>) {
    const m = (await import("@/lib/star/cutscene/presets/talkLight").catch(() => null)) as any;
    if (!m) return false;
    const skin = (await import("@/lib/star/cutscene/presets/talkSkin")) as any;
    for (const [k, v] of Object.entries(patch)) { const path = k.replace(/^skin\./, "").split("."); let o = k.startsWith("skin.") ? skin.TALK_SKIN : m.TALK_LIGHT; for (const p of path.slice(0, -1)) o = o[p]; o[path[path.length - 1]] = v; }
    // (the key and the meter are read every frame; colours and the picture's finish need the place built again)
    if (Object.keys(patch).some((k) => /^(white|post)/.test(k))) { d!.setEdit({ mood: "spotlight" } as never); d!.setEdit(null as never); }
    return true;
  },
};
W.__stageReady = true;
