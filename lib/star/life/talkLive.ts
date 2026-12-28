/**
 * A LIVE TALK: the people (talkRig.ts) and the camera (talkCamera.ts) of one conversation, on one clock, in a place
 * the cut-scene director built. Career stories (components/star/life/TalkWorld3D.tsx) and the story mode both use it;
 * it knows nothing about the career.
 *
 *   const live = new LiveTalk([{ id: "you" }, { id: "marv" }], { side: 90 });
 *   const director = await createDirector(el, { ...script, duration: LIVE, tracks: [...script.tracks, ...live.tracks] }, { light: "soft" });
 *   // each line: what happens, as it happens
 *   live.cue({ n, kind: "say", who: "marv", text, seconds, feel: feelingOf({ text }) });
 *   // each frame, with your own clock (it only goes up)
 *   live.frame(t, director, el.clientWidth, el.clientHeight);
 *
 * The script's own tracks may move people (he walks in), and give them things to hold; leave their faces, looks,
 * talking and idling to this.
 */
import type { Director } from "../cutscene/director";
import type { Track } from "../cutscene/types";
import { TalkCamera, type ShotWish, type TalkCameraOptions } from "./talkCamera";
import { TalkRig, type RigPerson, type TalkCue } from "./talkRig";

/** How long a live script says it is (s): an hour. The clock never gets there. */
export const LIVE = 3600;

export interface LiveTalkOptions extends TalkCameraOptions {
  seed?: number;
  /** Whom the camera films: default everybody. */
  film?: string[];
  /** The script has its own camera (a video call): this one keeps out of it. */
  ownCamera?: boolean;
}

export class LiveTalk {
  readonly rig: TalkRig;
  readonly camera: TalkCamera;
  /** Give these to the script before the director is made. */
  readonly tracks: Track[];
  private t = 0;
  private begun = false;

  constructor(people: RigPerson[], private readonly o: LiveTalkOptions = {}) {
    this.rig = new TalkRig(people, { seed: o.seed });
    const marks = Object.fromEntries(people.flatMap((p) => (p.at ? [[p.id, { at: p.at, yaw: p.yaw ?? 0 }]] : [])));
    this.camera = new TalkCamera(o.film ?? people.map((p) => p.id), { marks, ...o });
    this.tracks = o.ownCamera ? this.rig.tracks : [...this.rig.tracks, this.camera.track];
  }

  /** Something happened in the talk: a line, an answer, how he takes it. */
  cue(c: TalkCue, t = this.t) { this.rig.cue(c, t); if (!this.o.ownCamera) this.camera.cue(c, t); }
  /** A shot asked for by name (a story's direction). */
  want(w: ShotWish) { this.camera.want(w); }

  /** Move everybody and the camera on to `t`, and draw it. `now`: performance.now(), so the picture's quality can
   *  follow the phone's speed. */
  frame(t: number, d: Director, w: number, h: number, now?: number) {
    // the first frame puts everybody in place, so the camera knows where the heads are
    if (!this.begun) { this.begun = true; this.camera.setBounds(d.layout().bounds); this.rig.tick(t, d); d.frameSeek(t); }
    this.t = t;
    this.rig.tick(t, d);
    if (!this.o.ownCamera) this.camera.tick(t, d, w, h);
    d.frameSeek(t, now);
  }

  /** A cut scene takes over from here: let go of everybody. */
  park() { this.rig.park(); }
}
