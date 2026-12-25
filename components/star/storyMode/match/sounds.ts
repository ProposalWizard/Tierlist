/**
 * WHAT A SMALL MATCH SOUNDS LIKE. The real match cheers for a full stadium. At the Rec there are fourteen people and
 * a dog; on the training pitch nobody claps; in the cage there is a fence. So where the story is small the match's
 * own crowd, net and whistle are held for the moment they would play, and these play instead. Same files, same
 * loudness rules and the same Sound switch as the rest of the game. What goes on all the time (rain, wind, the crowd's
 * murmur) and what the ball hits in the cage and at the garages come from ../storySound.ts, so nothing here loops. Nothing is played before your first touch.
 */
import { audioContext } from "@/lib/star/audioOut";
import { sfxOn, sfxUrl } from "@/lib/star/sfx";
import { isMatchSoundMuted, setMatchSoundMuted } from "@/lib/star/matchSound";
import type { GroundId } from "@/lib/star/storyMode/match/ground";

const bufs = new Map<string, Promise<AudioBuffer | null>>();
function load(name: string): Promise<AudioBuffer | null> {
  const ctx = audioContext();
  if (!ctx) return Promise.resolve(null);
  let b = bufs.get(name);
  if (!b) { b = fetch(sfxUrl(name)).then((r) => r.arrayBuffer()).then((a) => ctx.decodeAudioData(a)).catch(() => null); bufs.set(name, b); }
  return b;
}
export function play(name: string, vol: number, o: { rate?: number; delay?: number; low?: number } = {}): void {
  const ctx = audioContext();
  if (!ctx || !sfxOn() || isMatchSoundMuted()) return;
  void load(name).then((buf) => {
    if (!buf || ctx.state !== "running") return;
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = buf; s.playbackRate.value = o.rate ?? 1; g.gain.value = vol;
    if (o.low) { const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = o.low; s.connect(f); f.connect(g); } else s.connect(g);
    g.connect(ctx.destination);
    s.start(ctx.currentTime + (o.delay ?? 0));
  });
}
export const warm = (names: string[]): void => { for (const n of names) void load(n); };

let held: number | null = null;
/** Hold the match's own sounds for the instant it plays them (its result, its whistle: the same tick). No longer: the story's own bed listens to the same switch. */
export function hush(ms = 0): void {
  if (held === null && isMatchSoundMuted()) return; // somebody else muted it: leave it
  if (held !== null) window.clearTimeout(held);
  setMatchSoundMuted(true);
  held = window.setTimeout(() => { held = null; setMatchSoundMuted(false); }, ms);
}
export function unhush(): void { if (held !== null) { window.clearTimeout(held); held = null; setMatchSoundMuted(false); } }

/** Is this a place where the match's stadium sounds would be a lie? */
export const isSmall = (g: GroundId): boolean => g === "rec" || g === "cage" || g === "garages" || g === "training";

/** What people do about it. */
export function react(g: GroundId, what: "goal" | "miss" | "saved" | "post" | "pass", big = false): void {
  if (!isSmall(g)) return; // the match's own crowd is the right one
  if (g === "rec") {
    if (what === "goal") { play("crowd-cheer-small", big ? 0.34 : 0.16); play("match-pass", 0.5, { rate: 0.62, delay: 0.12, low: 900 }); }
    else if (what === "post") play("kick-hard", 0.5, { rate: 2.1 });
    else if (what === "saved") play("keeper-save", 0.5);
    else if (what === "miss" && big) play("crowd-groan", 0.12);
  } else if (g === "cage" || g === "garages") {
    /* the fence and the doors are the story's own (storySound().hit(), as the ball gets there) */
  } else if (what === "goal") play("goal-net", 0.4); else if (what === "saved") play("keeper-save", 0.5); else if (what === "post") play("kick-hard", 0.5, { rate: 2.1 });
}
