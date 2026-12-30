/**
 * THE OPENING'S SOUND (card B3; Harry, 28 Dec 2026: "no sound in the opening"). A track for each of the three openings:
 * the crowd rising out of the dark, the music landing with the title (HIT) and dying away by itself, and at the end of
 * the file a soft flash for the last beat. Which music: OPENING_MUSIC.
 *
 * IT STOPS WHEN THE MENU COMES (card B1): `stopIntroMusic` fades it with the picture. It does not look at gameMusic.ts
 * MUSIC_IN_GAME: Harry asked for the opening's music to be changed, not taken out. (If the game's music comes back, the
 * main theme's entrance, `openingHandover`, was timed to the first five second track: time it again.)
 *
 * A BROWSER DECIDES. It refuses sound until the page has been touched, so there are three cases:
 *   allowed at once   the phone apps (Capacitor lets sound play without a touch) and a website visit the browser
 *                     trusts, for example from another page of the site: the track starts with the picture
 *   allowed late      it joins the picture where the picture is, and only before the hit; after that it stays silent
 *   refused           a first visit: the opening is silent, nothing is downloaded for it, and the "Tap to start" tap
 *                     brings the hit, a gold flash and the crowd together (introCheer.ts playTapCheer)
 * So it is never late and never out of step. Settings → Sound effects off, or the Old UI: nothing at all.
 *
 * `introSoundScript` runs as the page is read, before any code has loaded, because the picture does not wait for the
 * code either. It never holds the picture up: the picture says when it is up (window.__kibIntroUp), the sound follows.
 */
import { sfxOn, SFX_KEY } from "../sfx";
import { UI_VERSION_KEY, uiVersion } from "../uiLook";
import { audioContext } from "../audioOut";

/**
 * THE OPENING'S MUSIC. Harry, 30 Dec 2026 (card B1): "music needs changing for the opening". Change this one word:
 *   piano   four quiet notes on a grand piano, opening out as the title lands, strings under it (in the game now)
 *   choir   a slow build, a choir and strings
 *   drums   the terrace: drums, claps and a crowd singing one tune
 *   first   the one from 28 Dec 2026, kept
 * Made by scripts/loading-stills/opening-music.py (first: intro-sound.py), all in public/star/loading.
 */
export type OpeningMusic = "piano" | "choir" | "drums" | "first";
export const OPENING_MUSIC: OpeningMusic = "piano";
const FIRST = (OPENING_MUSIC as OpeningMusic) === "first";

export const INTRO_SOUND = {
  /** The track itself (seconds of the file). */
  length: FIRST ? 5.3 : 9.2,
  /** When the title lands, from the lights coming up. */
  hit: 1.38,
  /** The latest it may join a picture already playing. */
  join: 1.1,
  /** The last beat's soft flash: where it is in the file, and how long. */
  flash: FIRST ? 5.5 : 9.4,
  flashLength: 1.6,
  /** The hit a silent opening's tap brings: over, faded, this long after the tap, as the menu settles. */
  tapLength: 1,
} as const;

/** One track per opening (lib/star/loading/openings.ts ids). */
const FILES = FIRST ? "/star/loading/intro-sound-" : `/star/loading/intro-music-${OPENING_MUSIC}-`;
export const introSoundUrl = (opening: string): string => `${FILES}${opening.replace(/^boot-(trophy-)?|-motion$/g, "")}.mp3`;

interface IntroSound {
  /** The track, once it is here. */
  b?: AudioBuffer;
  /** When the picture came up (performance.now()). */
  at?: number;
  /** The track is playing, or has: the opening was heard. */
  on?: boolean;
  /** Its volume, while it plays. */
  g?: GainNode;
}
type W = Window & { __kibIntro?: IntroSound; __kibIntroUp?: () => void };
const win = (): W | null => (typeof window === "undefined" ? null : (window as W));

export const introSoundScript = `(function(){try{var w=window,l=localStorage;if(w.__kibIntro||l.getItem(${JSON.stringify(SFX_KEY)})==="off"||l.getItem(${JSON.stringify(UI_VERSION_KEY)})==="old")return;
var A=w.AudioContext||w.webkitAudioContext,r=document.querySelector("[data-intro][data-opening]");if(!A||!r)return;
try{if(navigator.audioSession)navigator.audioSession.type="ambient"}catch(e){}
var S=w.__kibIntro={},c=w.__kibAudio||(w.__kibAudio=new A()),asked=0;
var go=function(){if(S.on||!S.b||S.at==null||c.state!=="running")return;var t=(performance.now()-S.at)/1000;if(t>${INTRO_SOUND.join})return;S.on=true;
var s=c.createBufferSource(),g=S.g=c.createGain(),n=c.currentTime;s.buffer=S.b;s.connect(g);g.connect(c.destination);if(t>.04){g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(1,n+.12)}s.start(n,t,${INTRO_SOUND.length}-t)};
var load=function(){if(asked||S.at!=null&&performance.now()-S.at>${INTRO_SOUND.join * 1000})return;asked=1;fetch(${JSON.stringify(FILES)}+r.getAttribute("data-opening").replace(/^boot-(trophy-)?|-motion$/g,"")+".mp3",{priority:"low"}).then(function(x){return x.ok?x.arrayBuffer():Promise.reject()}).then(function(d){c.decodeAudioData(d,function(b){S.b=b;go()},function(){})}).catch(function(){})};
w.__kibIntroUp=function(){if(S.at==null){S.at=performance.now();go()}};
var on=function(){if(c.state==="running"){load();go()}};c.addEventListener("statechange",on);on()}catch(e){}})();`;

/** The opening is on the screen and the code is here: start listening for a first touch; and if the page was drawn by
 *  the code (you came from another page of the site), run the script the page itself would have run. */
export function introSoundHere(fresh = false): void {
  const w = win();
  if (!w || !sfxOn() || uiVersion() === "old") return;
  try {
    if (fresh) delete w.__kibIntro;
    audioContext();
    if (w.__kibIntro) return;
    const s = document.createElement("script");
    s.textContent = introSoundScript;
    document.head.append(s);
    s.remove();
  } catch { /* silent */ }
}

/** The picture's lights are coming up now: the track starts (TrophyMotion.tsx wake, BootScreen.tsx iconReady). */
export function introPictureUp(): void {
  try { win()?.__kibIntroUp?.(); } catch { /* silent */ }
}

/** Was the opening's track heard this visit? */
export const introHeard = (): boolean => !!win()?.__kibIntro?.on;

/** What the code itself has started (the flash), so it can stop with the track. */
let started: GainNode[] = [];
function play(b: AudioBuffer, from: number, secs: number, level: number, fade = false): void {
  const c = audioContext();
  if (!c || c.state !== "running") return;
  const s = c.createBufferSource(), g = c.createGain(), n = c.currentTime;
  s.buffer = b;
  g.gain.setValueAtTime(0, n);
  g.gain.linearRampToValueAtTime(level, n + 0.006);
  if (fade) g.gain.linearRampToValueAtTime(0, n + secs); else started.push(g);
  s.connect(g); g.connect(c.destination);
  s.start(n, from, secs);
}

/** The last beat's flash, with its soft sound, if the sound is on and here. */
export function playIntroFlash(): void {
  try {
    const i = win()?.__kibIntro;
    // straight after the hit (a quick start, a skip) the hit is still ringing: that is enough
    const since = i?.at == null ? 0 : (performance.now() - i.at) / 1000;
    if (i?.b && sfxOn() && since > INTRO_SOUND.hit + 0.35) play(i.b, INTRO_SOUND.flash, INTRO_SOUND.flashLength, 0.8);
  } catch { /* never let a sound break the opening */ }
}

/** The picture is going (its fade onto the menu, INTRO.fade): the opening's music goes with it. */
export function stopIntroMusic(ms: number): void {
  try {
    const c = audioContext(), i = win()?.__kibIntro;
    if (!c || !i) return;
    const n = c.currentTime;
    for (const g of i.g ? [i.g, ...started] : started) { g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(0, n + ms / 1000); }
    started = []; delete i.g;
  } catch { /* never let a sound break the opening */ }
}

/** When the tap's hit sounded (performance.now()). */
let tapHitAt: number | null = null;

/**
 * THE OPENING HANDS OVER TO THE MAIN THEME (card B6, ../gameMusic.ts; only when Game music is on): how many seconds
 * from now the theme should start, so it comes in `bar` seconds after the title's hit, under the end of its chord.
 *   the track was heard      counted from its own hit
 *   a silent opening         the "Tap to start" tap brings the hit. Until that tap the sound's clock stands still, so
 *                            `bar` from "now" is `bar` after the tap
 *   no opening's sound       at once
 * Null: the picture is not up yet, ask again in a moment.
 */
export function openingHandover(bar: number, now = typeof performance === "undefined" ? 0 : performance.now()): number | null {
  const i = win()?.__kibIntro;
  if (!i || !sfxOn()) return 0;
  if (audioContext()?.state !== "running") return bar;
  if (i.at == null) return null;
  const from = i.on ? i.at + INTRO_SOUND.hit * 1000 : tapHitAt;
  // allowed to play but its file is not here yet: it may still join the picture, so wait and see
  if (from === null) return now - i.at < INTRO_SOUND.join * 1000 ? null : 0;
  return Math.max(0, from / 1000 + bar - now / 1000);
}

let hit: Promise<AudioBuffer | null> | null = null;
/** A silent opening: get its track ready for the tap. `decode` is the cheer's own loader (introCheer.ts). */
export function prepareTapHit(opening: string, load: (url: string) => Promise<AudioBuffer | null>): void {
  if (hit || introHeard()) return;
  const b = win()?.__kibIntro?.b;
  hit = b ? Promise.resolve(b) : load(introSoundUrl(opening));
}
/** The tap after a silent opening: the hit the title would have landed with, gone again as the menu settles. Nothing if the track was heard.
 *  `running`: when the tap has switched the sound on. */
export function playTapHit(running: Promise<unknown>): void {
  if (!hit || introHeard()) return;
  const t0 = performance.now();
  void Promise.all([hit, running]).then(([b]) => {
    // a hit long after the tap is out of step: say nothing
    if (b && sfxOn() && performance.now() - t0 < 250) { tapHitAt = performance.now(); play(b, INTRO_SOUND.hit - 0.015, INTRO_SOUND.tapLength, 0.85, true); }
  }).catch(() => { /* still blocked: silent */ });
}
