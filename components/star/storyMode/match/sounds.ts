/**
 * WHAT A SMALL MATCH SOUNDS LIKE. The real match cheers for a full stadium. At the Rec there are fourteen people and
 * a dog; on the training pitch nobody claps; in the cage there is a fence. So where the story is small the match's
 * own crowd, net and whistle are held for the moment they would play, and these play instead. Same files, same
 * loudness rules and the same Sound switch as the rest of the game. Nothing is played before your first touch.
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
/** Hold the match's own sounds for the instant it plays them (its result, its whistle). */
export function hush(ms = 70): void {
  if (held === null && isMatchSoundMuted()) return; // somebody else muted it: leave it
  if (held !== null) window.clearTimeout(held);
  setMatchSoundMuted(true);
  held = window.setTimeout(() => { held = null; setMatchSoundMuted(false); }, ms);
}
export function unhush(): void { if (held !== null) { window.clearTimeout(held); held = null; setMatchSoundMuted(false); } }

/** Is this a place where the match's stadium sounds would be a lie? */
export const isSmall = (g: GroundId): boolean => g === "rec" || g === "cage" || g === "garages" || g === "training";

/** Rain on a hood, wind on an open pitch: soft noise, made here. Returns its off switch. */
export function weather(kind: "rain" | "wind", vol: number): () => void {
  const ctx = audioContext();
  if (!ctx || !sfxOn()) return () => {};
  const n = Math.round(ctx.sampleRate * 3), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  let b = 0;
  for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; b = 0.985 * b + 0.015 * w; d[i] = kind === "rain" ? w * 0.5 + (Math.random() < 0.0016 ? w * 2.2 : 0) : b * 9; }
  for (let i = 0; i < 2000; i++) { const k = i / 2000; d[i] = d[i] * k + d[n - 2000 + i] * (1 - k); }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buf; s.loop = true; s.loopEnd = (n - 2000) / ctx.sampleRate;
  f.type = kind === "rain" ? "bandpass" : "lowpass"; f.frequency.value = kind === "rain" ? 2600 : 420; f.Q.value = 0.4;
  g.gain.value = 0; g.gain.linearRampToValueAtTime(vol, ctx.currentTime + 1.2);
  s.connect(f); f.connect(g); g.connect(ctx.destination); s.start();
  return () => { try { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setValueAtTime(g.gain.value, ctx.currentTime); g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.4); s.stop(ctx.currentTime + 0.5); } catch { /* already stopped */ } };
}

/** What people do about it. */
export function react(g: GroundId, what: "goal" | "miss" | "saved" | "post" | "pass", big = false): void {
  if (!isSmall(g)) return; // the match's own crowd is the right one
  if (g === "rec") {
    if (what === "goal") { play("crowd-cheer-small", big ? 0.34 : 0.16); play("match-pass", 0.5, { rate: 0.62, delay: 0.12, low: 900 }); }
    else if (what === "post") play("kick-hard", 0.5, { rate: 2.1 });
    else if (what === "saved") play("keeper-save", 0.5);
    else if (what === "miss" && big) play("crowd-groan", 0.12);
  } else if (g === "cage") {
    if (what !== "pass") fence(what === "goal" ? 1 : 0.8);
  } else if (what === "goal") play("goal-net", 0.4); else if (what === "saved") play("keeper-save", 0.5); else if (what === "post") play("kick-hard", 0.5, { rate: 2.1 });
}

/** A ball into a chain-link fence: a rattle that shakes itself out. */
export function fence(k: number): void {
  const ctx = audioContext();
  if (!ctx || !sfxOn() || ctx.state !== "running") return;
  const t0 = ctx.currentTime;
  for (let i = 0; i < 16; i++) {
    const o = ctx.createOscillator(), g = ctx.createGain(), at = t0 + i * 0.026 + Math.random() * 0.012;
    o.type = "triangle"; o.frequency.value = 1500 + Math.random() * 2600;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(0.05 * k * Math.exp(-i / 6), at + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.07);
    o.connect(g); g.connect(ctx.destination); o.start(at); o.stop(at + 0.09);
  }
  play("kick-soft", 0.5 * k, { rate: 0.7 });
}
