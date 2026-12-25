/**
 * lib/liveVoice.ts — Claude's voice on a live share: the computer's own
 * voices (free, nothing is sent anywhere), and two soft sounds.
 * A voice that is on the computer starts sooner than one that comes over the
 * internet, so those are picked first. Yours to change on the card.
 */
const KEY = "kib-live-voice";
export const canSpeak = () => typeof window !== "undefined" && "speechSynthesis" in window;

const lang = (v: SpeechSynthesisVoice) => v.lang.replace("_", "-");
const score = (v: SpeechSynthesisVoice) =>
  (lang(v) === "en-GB" ? 4 : 0) + (v.localService ? 3 : 0) + (/natural|premium|enhanced|siri/i.test(v.name) ? 3 : 0)
  + (/daniel|george|ryan|oliver|arthur|thomas|\bmale/i.test(v.name) ? 2 : 0) + (/google/i.test(v.name) ? 1 : 0)
  - (/eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|kathy|ralph/i.test(v.name) ? 9 : 0);

/** The English voices of this computer, best first. Empty until the browser has loaded them (listen for "voiceschanged"). */
export function liveVoices(): SpeechSynthesisVoice[] {
  if (!canSpeak()) return [];
  return window.speechSynthesis.getVoices().filter((v) => lang(v).startsWith("en")).sort((a, b) => score(b) - score(a));
}
export const pickedVoice = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const pickVoice = (name: string) => { try { localStorage.setItem(KEY, name); } catch { /* private window */ } };

export function utterance(text: string): SpeechSynthesisUtterance {
  const u = new SpeechSynthesisUtterance(text), all = liveVoices(), name = pickedVoice();
  const v = all.find((x) => x.name === name) ?? all[0];
  if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "en-GB";
  u.rate = 1.1;
  return u;
}

/**
 * Call from a tap, before anything else. An iPhone drops every sentence, with
 * no error, until one was started by a tap (Harry's share E2HGRZ, 25 Dec 2026:
 * the answer was written and never heard). This one makes no sound.
 */
export function wakeVoice() {
  if (!canSpeak()) return;
  try { const u = new SpeechSynthesisUtterance("ok"); u.volume = 0; u.rate = 2; window.speechSynthesis.speak(u); } catch { /* no voice here */ }
}
/** How long a sentence may take to be heard. A voice from the internet is slower. */
export const voiceWaitMs = (u: SpeechSynthesisUtterance) => (u.voice && !u.voice.localService ? 3000 : 1500);

/** A phone or tablet: one screen, used by touch. */
export const onPhone = () => typeof window !== "undefined" && window.matchMedia("(hover: none) and (pointer: coarse)").matches;

let audio: AudioContext | null = null;
/** Call from a click: browsers allow sound only after one. */
export function wakeSound() {
  try { audio ??= new AudioContext(); void audio.resume(); } catch { audio = null; }
}
/** "heard" = it heard its name. "news" = the build chat has something to say. */
export function blip(kind: "heard" | "news") {
  if (!audio || audio.state !== "running") return;
  const t = audio.currentTime;
  for (const [hz, at] of kind === "heard" ? [[740, 0]] : [[587, 0], [880, 0.09]]) {
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = "sine"; o.frequency.value = hz;
    g.gain.setValueAtTime(0.0001, t + at);
    g.gain.exponentialRampToValueAtTime(0.06, t + at + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + at + 0.13);
    o.connect(g).connect(audio.destination);
    o.start(t + at); o.stop(t + at + 0.15);
  }
}
