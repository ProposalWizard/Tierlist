/**
 * lib/liveEar.ts — the browser's own speech recognition for a live share:
 * live words as they come, then the finished line. It starts again by itself
 * whenever the browser stops listening, and asks the browser to expect the
 * word "Claude" where it can (it is easily heard as "cloud").
 */
import type { LiveState } from "./liveShare";

export type Voice = LiveState["voice"];

type Result = ArrayLike<{ transcript: string }> & { isFinal: boolean };
type SR = {
  continuous: boolean; interimResults: boolean; lang: string; phrases?: unknown;
  onresult: ((e: { resultIndex: number; results: ArrayLike<Result> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void; stop(): void; abort(): void;
};
type SRCtor = new () => SR;

export function speechCtor(): SRCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: SRCtor; webkitSpeechRecognition?: SRCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const EXPECT: [string, number][] = [["Claude", 8], ["hey Claude", 8], ["Jarvis", 4], ["push it live", 4]];
/** Off for the rest of the visit once the browser says it can't. */
let canExpect = true;

const PROBLEM: Record<string, string> = {
  network: "The browser's speech service can't be reached. Trying again.",
  "audio-capture": "No microphone was found.",
};

export function makeEar(o: {
  /** Live words (`final` false) or a finished line, and when that stretch of speech started. */
  onWords: (text: string, final: boolean, from: number) => void;
  onState: (v: Voice, problem: string | null) => void;
  after: (ms: number, fn: () => void) => void;
}): { stop: () => void } | null {
  const Ctor = speechCtor();
  if (!Ctor) return null;
  let rec: SR | null = null, over = false, quickEnds = 0;

  const listen = () => {
    if (over) return;
    const r = new Ctor(), begun = Date.now();
    let from = 0;
    r.continuous = true; r.interimResults = true; r.lang = "en-GB";
    const Phrase = (window as unknown as { SpeechRecognitionPhrase?: new (p: string, boost: number) => unknown }).SpeechRecognitionPhrase;
    if (canExpect && Phrase && "phrases" in r) { try { r.phrases = EXPECT.map(([p, b]) => new Phrase(p, b)); } catch { canExpect = false; } }
    r.onresult = (e) => {
      quickEnds = 0;
      const now = Date.now();
      let live = "";
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i];
        if (!res.isFinal) { live += res[0].transcript; continue; }
        if (i < e.resultIndex) continue;
        // No live words came first: it started about as long ago as it takes to say.
        o.onWords(res[0].transcript, true, from || now - Math.min(8000, res[0].transcript.length * 65));
        from = 0;
      }
      if (live.trim()) { from ||= now; o.onWords(live, false, from); }
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") { over = true; o.onState("blocked", null); }
      else if (e.error === "phrases-not-supported") canExpect = false;
      else if (PROBLEM[e.error]) o.onState("on", PROBLEM[e.error]);
    };
    // Chrome stops listening after a quiet spell. Start again at once; if it keeps stopping straight away, wait longer each time.
    r.onend = () => {
      if (rec === r) rec = null;
      if (over) return;
      quickEnds = Date.now() - begun < 800 ? quickEnds + 1 : 0;
      if (quickEnds) o.after(Math.min(5000, 250 * quickEnds), listen); else listen();
    };
    try { r.start(); rec = r; } catch { o.after(1000, listen); }
  };
  listen();
  return { stop: () => { over = true; try { rec?.stop(); } catch { /* already stopped */ } } };
}
