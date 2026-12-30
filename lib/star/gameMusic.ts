/**
 * GAME MUSIC — Settings → "Game music" (Mikey, 21 Oct 2026). Off by default.
 *
 * PARKED since 30 Dec 2026: see MUSIC_IN_GAME below. One line brings all of it back.
 *
 * Mikey: "apply it to the game in the scenarios that are relevant and also
 * maybe have some of it as regular music during games and the home screen
 * … they shouldn't be too overpowering to take away from the game … it
 * should be a toggle which you turn on in the settings".
 *
 * THE MAIN THEME is "Under the lights" (12; Harry picked it on card B6, 28 Dec 2026: "we need to work on more custom
 * music"). 12 to 27 are that one tune, arranged for each big moment and each everyday screen (tools/game-music/
 * moments.py). 01 to 11 are the match tracks from October, each written for one moment (inspired by Blue Lock's score:
 * same speed, key and energy, every note new), played by real orchestra recordings (VSCO 2 CE, CC0). All of them live in
 * public/star/music/, made with tools/game-music/ (read its README).
 *
 * Which screen is which scene: ./musicMoments.ts. What a scene plays (`sceneCue`, `matchCue`, pure,
 * tests/star/gameMusic.mts):
 *   main menu, new player   12 the theme, coming in under the end of the opening's own sound (loading/introSound.ts)
 *   Home and its screens    13 · training and trial 14 · shops 15 · garden and house 16 · casino 17 (all calm)
 *   signing                 18 while the pen waits, 19 once you sign
 *   team sheets             21; 22 before a final
 *   in a match              02 level · 10 ahead · 07 one behind · 05 two+ behind
 *                           09 level in the last 15 · 11 final boss: a knockout,
 *                           last 15, within a goal · 04 while you dribble
 *                           01 turning point once, when you score from behind
 *   full time               03 win · 06 loss · 08 draw; 20 when it wins you a trophy
 *   season awards           23 while they are read out · 20 if you won one, or the league
 *   Golden Ball night       23, small · 24, huge, if it is yours
 *   promotion 25 · relegation 26 · retirement 27
 *   cut scenes              nothing (they have their own music)
 *   the drive               14, ducked to DRIVE_VOLUME under the engine and the road
 *
 * A moment starts at once. One with a real ending (19, 20, 24, 25, 27) plays once, and is allowed to finish over the
 * everyday screen you go to next; then that screen's own music comes in.
 *
 * Nothing is fetched until its screen is up (or, for the signature, one step before) and never with the music off.
 *
 * Quiet on purpose: a match plays at MATCH_VOLUME, under the crowd and the
 * kicks; the match's mute button mutes it too. Loops are gapless (each file
 * carries half a second of its own loop either side, see `CUES`).
 *
 * Never throws: no window, no Web Audio, a missing file = no music.
 */
import { useSyncExternalStore } from "react";
import { audioContext } from "./audioOut";
import { openingHandover } from "./loading/introSound";

export type CueId =
  | "01-turning-point" | "02-working-it-out" | "03-winning" | "04-dribble"
  | "05-under-the-cosh" | "06-defeat" | "07-find-a-way" | "08-lobby"
  | "09-last-attack" | "10-good-spell" | "11-final-boss"
  | "12-under-the-lights" | "13-home" | "14-training" | "15-shop" | "16-garden" | "17-casino"
  | "18-signing" | "19-signed" | "20-trophy" | "21-matchday" | "22-cup-final" | "23-golden-ball-night"
  | "24-golden-ball" | "25-promotion" | "26-relegation" | "27-retirement";

/** pre = seconds of padding before the loop starts; len = loop length (seconds). One-shots have no loop (len: the whole piece). */
export const CUES: Record<CueId, { loop: boolean; pre: number; len: number }> = {
  "01-turning-point": { loop: false, pre: 0, len: 0 },
  "02-working-it-out": { loop: true, pre: 0.5, len: 53.333333 },
  "03-winning": { loop: true, pre: 0.5, len: 37.281542 },
  "04-dribble": { loop: true, pre: 0.5, len: 37.281542 },
  "05-under-the-cosh": { loop: true, pre: 0.5, len: 40.0 },
  "06-defeat": { loop: true, pre: 0.5, len: 34.285714 },
  "07-find-a-way": { loop: true, pre: 0.5, len: 47.407392 },
  "08-lobby": { loop: true, pre: 0.5, len: 41.739116 },
  "09-last-attack": { loop: true, pre: 0.5, len: 37.281542 },
  "10-good-spell": { loop: true, pre: 0.5, len: 32.542358 },
  "11-final-boss": { loop: true, pre: 0.5, len: 20.869546 },
  // "Under the lights" (tools/game-music/moments_out.py prints these)
  "12-under-the-lights": { loop: true, pre: 0.5, len: 45.714286 },
  "13-home": { loop: true, pre: 0.5, len: 60.0 },
  "14-training": { loop: true, pre: 0.5, len: 40.677959 },
  "15-shop": { loop: true, pre: 0.5, len: 36.923084 },
  "16-garden": { loop: true, pre: 0.5, len: 50.526327 },
  "17-casino": { loop: true, pre: 0.5, len: 43.636372 },
  "18-signing": { loop: true, pre: 0.5, len: 16.0 },
  "19-signed": { loop: false, pre: 0, len: 11.65805 },
  "20-trophy": { loop: false, pre: 0, len: 18.974966 },
  "21-matchday": { loop: true, pre: 0.5, len: 30.47619 },
  "22-cup-final": { loop: true, pre: 0.5, len: 30.47619 },
  "23-golden-ball-night": { loop: true, pre: 0.5, len: 32.0 },
  "24-golden-ball": { loop: false, pre: 0, len: 30.344649 },
  "25-promotion": { loop: false, pre: 0, len: 21.678685 },
  "26-relegation": { loop: true, pre: 0.5, len: 30.47619 },
  "27-retirement": { loop: false, pre: 0, len: 48.195918 },
};

export const THEME: CueId = "12-under-the-lights";
/** One bar of the main theme (seconds): it comes in a bar after the opening's hit. */
export const THEME_BAR = (4 * 60) / 126;
/** The calm versions. A moment that ends may finish over one of these. */
const EVERYDAY: ReadonlySet<CueId> = new Set<CueId>(["13-home", "14-training", "15-shop", "16-garden", "17-casino"]);
/** The big moments: they start at once. */
const MOMENTS: ReadonlySet<CueId> = new Set<CueId>(["18-signing", "19-signed", "20-trophy", "21-matchday", "22-cup-final", "23-golden-ball-night", "24-golden-ball", "25-promotion", "26-relegation", "27-retirement"]);

export const MUSIC_KEY = "star-game-music";
/** Loudness of the music (0-1) on each kind of screen. A match sits lowest. */
export const MENU_VOLUME = 0.32;
export const MATCH_VOLUME = 0.17;
export const RESULT_VOLUME = 0.34;
/** Under the drive (lib/star/drive3d/sound.ts): the training track, ducked under the engine and the road. */
export const DRIVE_VOLUME = 0.12;
const FADE_S = 1.6;
/**
 * A change of track: the old one fades out fast, and the new one starts only as
 * it finishes, so two tracks are never heard together for long (Mikey, 21 Oct
 * 2026: after a quick goal each way "it felt as though two songs were playing
 * at the same time"; the old 1.6 s crossfade overlapped keys a half-step apart).
 */
const SWAP_OUT_S = 0.7;
const SWAP_IN_S = 1.2;
/** Into a piece that opens on a hit: the old one leaves quicker and the hit is not faded. */
const HIT_OUT_S = 0.35;
/** Straight after the opening's own sound, which is far louder, the theme's quiet first bars come in lifted and settle
 *  to the menu's level as the tune arrives (times the level, seconds). Measured: without it the sound falls 20 dB. */
const HAND_LIFT = 4.5, HAND_SETTLE_S = 7.5;
let fadeEndAt = 0;
/** A bed stays at least this long before the score can swap it (stops flip-flopping). */
export const MIN_BED_S = 8;

/**
 * IS THERE MUSIC IN THE GAME AT ALL? Harry, 30 Dec 2026 (card B6): "leave the music out of the game for now. save this
 * idea for now because we might come back to add it in later on but for now no music."
 *
 * false: nothing here plays or is fetched, on any device, whatever it had chosen, and no screen offers music (Settings,
 * the main menus, the sound question, the season reel's bed). Every track, every scene and each device's own choice
 * (MUSIC_KEY) are kept. To bring it back: true. Crowd, kicks and effects never look at this; nor does the opening
 * (loading/introSound.ts), a cut scene's own bed (cutscene/music.ts) or story mode's.
 */
export const MUSIC_IN_GAME: boolean = false;
let inGame = MUSIC_IN_GAME;
/** Ask this before showing any music control or playing any of the game's tracks. */
export const musicInGame = (): boolean => inGame;
/** Tests only (tests/star/gameMusic.mts): try the parked music. */
export function unparkMusicForTest(v: boolean): void { inGame = v; apply(); }

// --- the switch ---------------------------------------------------------
let on: boolean | undefined;
const listeners = new Set<() => void>();
function readOn(): boolean {
  try { return typeof localStorage !== "undefined" && localStorage.getItem(MUSIC_KEY) === "on"; } catch { return false; }
}
/** The device's own choice, kept while the music is parked. What plays asks `musicOn`. */
export function gameMusicOn(): boolean { if (on === undefined) on = readOn(); return on; }
/** Parked, or switched off on this device: silence. */
export const musicOn = (): boolean => inGame && gameMusicOn();
export function setGameMusicOn(v: boolean): void {
  try { localStorage.setItem(MUSIC_KEY, v ? "on" : "off"); } catch { /* in-memory still changes */ }
  on = v; listeners.forEach((f) => f()); apply();
}
export function useGameMusicOn(): boolean {
  return useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, gameMusicOn, () => false);
}
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => { if (e.key === MUSIC_KEY) { on = undefined; listeners.forEach((f) => f()); apply(); } });
}

// --- what should play (pure) ----------------------------------------------
export interface MatchMusicState {
  us: number; them: number;
  /** The match clock and the match's full length (90 unless the Rule Book says otherwise). */
  minute: number; duration: number;
  /** A tie that must be won tonight: a final, a single-leg knockout, a second leg. */
  knockout: boolean;
  dribbling: boolean;
}
export type MusicScene =
  | { kind: "none" }
  /** The main menu, and making your player. */
  | { kind: "title" }
  /** The everyday screens. */
  | { kind: "home" } | { kind: "shop" } | { kind: "garden" } | { kind: "casino" }
  | { kind: "practice" }
  /** The drive to training and back (lib/star/drive3d/sound.ts): the training track, ducked. */
  | { kind: "drive" }
  | { kind: "signing"; signed: boolean }
  /** The team sheets, before kick-off. */
  | { kind: "matchday"; final: boolean }
  | { kind: "trophy" } | { kind: "promotion" } | { kind: "relegation" } | { kind: "retirement" }
  /** The season awards. won: null while they are being read out, or none was yours. */
  | { kind: "awards"; won: boolean | null }
  | { kind: "match"; state: MatchMusicState }
  | { kind: "full-time"; us: number; them: number }
  /** won: null while the names are still being read out. */
  | { kind: "ballon-dor"; won: boolean | null };

/** The last 15 minutes of a 90 (scaled for other lengths). */
export function isLate(m: Pick<MatchMusicState, "minute" | "duration">): boolean {
  return m.minute >= m.duration * (75 / 90);
}

export function matchCue(m: MatchMusicState): CueId {
  const d = m.us - m.them;
  if (m.dribbling) return "04-dribble";
  if (m.knockout && isLate(m) && Math.abs(d) <= 1) return "11-final-boss";
  if (d <= -2) return "05-under-the-cosh";
  if (d === -1) return "07-find-a-way";
  if (d === 0) return isLate(m) ? "09-last-attack" : "02-working-it-out";
  return "10-good-spell";
}

export function sceneCue(s: MusicScene): CueId | null {
  switch (s.kind) {
    case "none": return null;
    case "title": return THEME;
    case "home": return "13-home";
    case "practice": case "drive": return "14-training";
    case "shop": return "15-shop";
    case "garden": return "16-garden";
    case "casino": return "17-casino";
    case "signing": return s.signed ? "19-signed" : "18-signing";
    case "matchday": return s.final ? "22-cup-final" : "21-matchday";
    case "trophy": return "20-trophy";
    case "promotion": return "25-promotion";
    case "relegation": return "26-relegation";
    case "retirement": return "27-retirement";
    case "awards": return s.won ? "20-trophy" : "23-golden-ball-night";
    case "match": return matchCue(s.state);
    case "full-time": return s.us > s.them ? "03-winning" : s.us < s.them ? "06-defeat" : "08-lobby";
    // not yours: the night's own quiet version simply goes on
    case "ballon-dor": return s.won ? "24-golden-ball" : "23-golden-ball-night";
  }
}

export function sceneVolume(s: MusicScene): number {
  if (s.kind === "drive") return DRIVE_VOLUME;
  if (s.kind === "match" || s.kind === "practice") return MATCH_VOLUME;
  return s.kind === "title" || s.kind === "matchday" || s.kind === "home" || s.kind === "shop" || s.kind === "garden" || s.kind === "casino" ? MENU_VOLUME : RESULT_VOLUME;
}

/** True when a goal of yours should play the turning-point cue: you were behind before it. */
export function isTurningPoint(usBefore: number, themBefore: number, usAfter: number): boolean {
  return usAfter > usBefore && usBefore < themBefore;
}

/**
 * How long the track that is playing must have been on before `next` may take over (seconds). Tracks for the score wait
 * MIN_BED_S, so they do not flip-flop, except into or out of the dribble (that follows the run at once) and the final
 * boss (it lands the moment it is due). A big moment, and the main menu, come and go at once; but a moment with a real
 * ending gets to end when an everyday screen comes next.
 */
export function bedTime(current: CueId | null, next: CueId | null): number {
  if (!current || !next) return 0;
  if (!CUES[current].loop && EVERYDAY.has(next)) return CUES[current].len;
  if (MOMENTS.has(current) || MOMENTS.has(next) || current === THEME || next === THEME) return 0;
  if (current === "04-dribble" || next === "04-dribble" || next === "11-final-boss") return 0;
  return MIN_BED_S;
}

/** Should the bed change now? (`bedTime`) */
export function shouldSwap(current: CueId | null, next: CueId | null, secondsOnCurrent: number): boolean {
  return current !== next && secondsOnCurrent >= bedTime(current, next);
}

// --- the player (browser only) ---------------------------------------------
const holds = new Set<string>();
const scenes = new Map<string, { scene: MusicScene; at: number; priority: number }>();
let muted = false;
let master: GainNode | null = null;
let playing: { id: CueId; src: AudioBufferSourceNode; gain: GainNode; since: number; vol: number } | null = null;
let sting: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
const buffers = new Map<CueId, AudioBuffer | null | Promise<AudioBuffer | null>>();
/** Unpacked, a track is about 10 to 20 MB: keep the last few only (the file itself stays in the browser's cache). */
const KEEP = 5;
function trim(): void {
  const done = Array.from(buffers.entries()).filter(([id, b]) => b && !(b instanceof Promise) && id !== playing?.id).map(([id]) => id);
  while (done.length > KEEP) buffers.delete(done.shift()!);
}
let pending: ReturnType<typeof setTimeout> | null = null;

export function cueUrl(id: CueId): string { return `/star/music/${id}.mp3`; }

function load(id: CueId): Promise<AudioBuffer | null> {
  const b = buffers.get(id);
  if (b instanceof Promise) return b;
  if (b !== undefined) { buffers.delete(id); buffers.set(id, b); return Promise.resolve(b); }
  const ctx = audioContext();
  if (!ctx || typeof fetch === "undefined") return Promise.resolve(null);
  const p = fetch(cueUrl(id))
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then((a) => ctx.decodeAudioData(a))
    .then((buf) => { buffers.delete(id); buffers.set(id, buf); trim(); return buf; })
    .catch(() => { buffers.set(id, null); return null; });
  buffers.set(id, p);
  return p;
}

function out(ctx: AudioContext): GainNode {
  if (!master) { master = ctx.createGain(); master.connect(ctx.destination); }
  return master;
}

/** The scene that wins: the highest priority, then the newest. */
function currentScene(): MusicScene {
  let best: { scene: MusicScene; at: number; priority: number } | null = null;
  for (const v of Array.from(scenes.values())) if (!best || v.priority > best.priority || (v.priority === best.priority && v.at > best.at)) best = v;
  return best?.scene ?? { kind: "none" };
}

function fadeOut(g: GainNode, src: AudioBufferSourceNode, ctx: AudioContext, secs = SWAP_OUT_S): void {
  const t = ctx.currentTime;
  try {
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t);
    g.gain.linearRampToValueAtTime(0, t + secs); src.stop(t + secs + 0.05);
  } catch { /* already stopped */ }
}

function apply(): void {
  if (typeof window === "undefined") return;
  const ctx = audioContext();
  if (!ctx) return;
  const scene = currentScene();
  const want = musicOn() && holds.size === 0 ? sceneCue(scene) : null;
  // nothing on and nothing wanted (off, or parked): no timer left asking five times a second
  if (!playing && !want) { if (pending) { clearTimeout(pending); pending = null; } return; }
  const vol = muted ? 0 : sceneVolume(scene);
  const since = playing ? ctx.currentTime - playing.since : 0;
  if (playing && playing.id === want) {
    // already at (or on its way to) this level: leave its fade, or the theme's lifted entrance, alone
    if (playing.vol === vol) return;
    playing.vol = vol;
    const t = ctx.currentTime;
    playing.gain.gain.cancelScheduledValues(t); playing.gain.gain.setValueAtTime(playing.gain.gain.value, t);
    playing.gain.gain.linearRampToValueAtTime(vol, t + 0.6);
    return;
  }
  if (!shouldSwap(playing?.id ?? null, want, since)) {
    // try again when the bed has had its time
    if (pending) clearTimeout(pending);
    pending = setTimeout(() => { pending = null; apply(); }, Math.max(200, (bedTime(playing?.id ?? null, want) - since) * 1000));
    return;
  }
  const quick = !!want && !CUES[want].loop;
  if (playing) { const s = quick ? HIT_OUT_S : SWAP_OUT_S; fadeOut(playing.gain, playing.src, ctx, s); fadeEndAt = ctx.currentTime + s; playing = null; }
  if (!want) return;
  const id = want;
  // the signature's music is one tap away
  if (id === "18-signing") preloadMusic(["19-signed"]);
  void load(id).then((buf) => {
    if (!buf || !musicOn() || holds.size > 0 || sceneCue(currentScene()) !== id || playing) return;
    const meta = CUES[id];
    // the opening's own sound hands over to the theme (loading/introSound.ts)
    const hand = id === THEME ? openingHandover(THEME_BAR) : 0;
    if (hand === null) { if (!pending) pending = setTimeout(() => { pending = null; apply(); }, 200); return; }
    const src = ctx.createBufferSource(); src.buffer = buf;
    if (meta.loop) { src.loop = true; src.loopStart = meta.pre; src.loopEnd = meta.pre + meta.len; }
    const g = ctx.createGain(); g.gain.value = 0;
    src.connect(g); g.connect(out(ctx));
    // a first track fades in gently; a replacement waits for the old one to go
    const swap = fadeEndAt > ctx.currentTime;
    const t = quick ? ctx.currentTime : Math.max(ctx.currentTime + hand, fadeEndAt - 0.1);
    g.gain.setValueAtTime(0, t);
    const vol = muted ? 0 : sceneVolume(currentScene());
    if (hand > 0) { g.gain.linearRampToValueAtTime(vol * HAND_LIFT, t + 0.6); g.gain.exponentialRampToValueAtTime(Math.max(vol, 1e-4), t + HAND_SETTLE_S); }
    else g.gain.linearRampToValueAtTime(vol, t + (quick ? 0.03 : swap ? SWAP_IN_S : FADE_S));
    try { src.start(t, meta.loop ? meta.pre : 0); } catch { return; }
    playing = { id, src, gain: g, since: t, vol };
  });
}

/**
 * Say what a screen is showing. `key` names the caller (the page, the match,
 * the Ballon d'Or night). A screen inside another passes a higher `priority`
 * (the page is 0; the match and the night are 10), so its scene wins while it
 * is up; `clearMusicScene(key)` hands back when it closes.
 */
export function setMusicScene(key: string, scene: MusicScene, priority = 0): void {
  const prev = scenes.get(key);
  const same = prev && prev.priority === priority && JSON.stringify(prev.scene) === JSON.stringify(scene);
  if (same) return;
  scenes.set(key, { scene, priority, at: typeof performance !== "undefined" ? performance.now() : Date.now() });
  apply();
}
/** Asked a moment later on purpose: a screen that closes says so just before the page says what comes next, and the
 *  scene left for that instant (the pen still waiting, after you have signed) must not start its music. */
export function clearMusicScene(key: string): void { if (scenes.delete(key)) queueMicrotask(apply); }

/** Silence the music while something with its own sound plays (a cut scene, a goal video). */
export function holdMusic(key: string, hold: boolean): void {
  const had = holds.has(key);
  if (hold) holds.add(key); else holds.delete(key);
  if (had !== hold) apply();
}

/** The match's mute button mutes the music too. */
export function setMusicMuted(m: boolean): void { if (muted !== m) { muted = m; apply(); } }

/** The turning-point cue, once, over the bed (the bed dips under it). */
export function playTurningPoint(): void {
  if (typeof window === "undefined" || !musicOn() || holds.size > 0 || muted) return;
  const ctx = audioContext();
  if (!ctx) return;
  void load("01-turning-point").then((buf) => {
    if (!buf || !musicOn()) return;
    if (sting) fadeOut(sting.gain, sting.src, ctx);
    const src = ctx.createBufferSource(); src.buffer = buf;
    const g = ctx.createGain(); g.gain.value = 0; src.connect(g); g.connect(out(ctx));
    const t = ctx.currentTime; const len = buf.duration;
    g.gain.linearRampToValueAtTime(MATCH_VOLUME * 1.25, t + 0.8);
    g.gain.setValueAtTime(MATCH_VOLUME * 1.25, t + len - 2);
    g.gain.linearRampToValueAtTime(0, t + len);
    if (playing) {
      const pg = playing.gain.gain;
      pg.cancelScheduledValues(t); pg.setValueAtTime(pg.value, t);
      pg.linearRampToValueAtTime(0.02, t + 1); pg.setValueAtTime(0.02, t + len - 3);
      pg.linearRampToValueAtTime(muted ? 0 : sceneVolume(currentScene()), t + len);
    }
    try { src.start(t); } catch { return; }
    sting = { src, gain: g };
  });
}

/** Warm the files a screen is about to need, so a change of score swaps without a gap. */
export function preloadMusic(ids: CueId[]): void { if (musicOn()) ids.forEach((id) => { void load(id); }); }

if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    const ctx = audioContext();
    if (!ctx || !master) return;
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(document.hidden ? 0 : 1, t + 0.3);
  });
}
