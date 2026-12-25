/**
 * LIVE MATCH: THE SOUND. The game's own recordings (public/sfx), played near or
 * far, plus the crowd: always murmuring, rising as an attack builds. Quiet
 * thuds of a defender's boots when he is right behind you.
 */
import { audioContext, resumeAudio } from "../audioOut";
import { sfxOn, sfxUrl } from "../sfx";

const FILES = ["match-crowd", "match-goal", "crowd-groan", "crowd-cheer-small", "crowd-cheer-stadium", "goal-net", "keeper-save", "kick-hard", "kick-soft", "match-pass", "match-header", "whistle-start", "whistle-half", "whistle-full"] as const;
export type Snd = (typeof FILES)[number];
export interface LiveSound { start(): void; play(n: Snd, vol?: number, rate?: number): void; post(): void; steps(near: number): void; shout(pan: number): void; excite(v: number): void; mute(m: boolean): void; muted(): boolean; stop(): void }

export function liveSound(): LiveSound {
  let c: AudioContext | null = null, out: GainNode | null = null, bed: GainNode | null = null, tone: BiquadFilterNode | null = null, src: AudioBufferSourceNode | null = null, off = false, want = 0.2, lastStep = 0;
  const buf = new Map<string, AudioBuffer>(); const ok = () => { if (!c || !out || off) return false; try { return sfxOn(); } catch { return true; } };
  const load = (n: string) => { if (!c) return; const ac = c; fetch(sfxUrl(n as never)).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error("no file")))).then((d) => new Promise<AudioBuffer>((res, rej) => { void ac.decodeAudioData(d, res, rej); })).then((b) => { buf.set(n, b); }).catch(() => {}); };
  const noise = (sec: number) => { const b = c!.createBuffer(1, Math.floor(c!.sampleRate * sec), c!.sampleRate), a = b.getChannelData(0); let v = 0; for (let i = 0; i < a.length; i++) { v = v * 0.96 + (Math.random() * 2 - 1) * 0.12; a[i] = v; } const f = Math.min(4000, a.length >> 3); for (let i = 0; i < f; i++) { const k = i / f; a[i] = a[i] * k + a[a.length - f + i] * (1 - k); } return b; };
  const blip = (f0: number, f1: number, d: number, v: number, type: OscillatorType = "sine", pan = 0) => { if (!ok()) return; const t = c!.currentTime, o = c!.createOscillator(), g = c!.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0005, t + d); const p = c!.createStereoPanner?.(); o.connect(g); if (p) { p.pan.value = pan; g.connect(p); p.connect(out!); } else g.connect(out!); o.start(t); o.stop(t + d + 0.03); };
  return {
    start() {
      resumeAudio(); if (c) return; c = audioContext(); if (!c) return; out = c.createGain(); out.gain.value = 0.9; out.connect(c.destination); FILES.forEach(load);
      // the crowd's murmur, made here so it never loops with a click
      src = c.createBufferSource(); src.buffer = noise(6); src.loop = true; tone = c.createBiquadFilter(); tone.type = "bandpass"; tone.frequency.value = 420; tone.Q.value = 0.5; bed = c.createGain(); bed.gain.value = 0; src.connect(tone); tone.connect(bed); bed.connect(out); src.start();
    },
    play(n, vol = 1, rate = 1) { if (!ok()) return; const b = buf.get(n); if (!b) return; const s = c!.createBufferSource(), g = c!.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(out!); s.start(); },
    post() { blip(780, 610, 0.5, 0.34, "triangle"); blip(1640, 1500, 0.32, 0.12); },
    steps(near) { if (!ok() || near <= 0) return; const t = c!.currentTime; if (t - lastStep < 0.27) return; lastStep = t; blip(95, 48, 0.09, 0.3 * near); },
    shout(pan) { blip(330, 250, 0.16, 0.13, "sawtooth", pan); },
    excite(v) { want = v; if (!c || !bed || !tone) return; const t = c.currentTime; bed.gain.setTargetAtTime(ok() ? 0.28 + want * 0.75 : 0, t, 0.35); tone.frequency.setTargetAtTime(380 + want * 520, t, 0.4); },
    mute(m) { off = m; if (out && c) out.gain.setTargetAtTime(m ? 0 : 0.9, c.currentTime, 0.05); }, muted: () => off,
    stop() { try { src?.stop(); } catch { /* not started */ } out?.disconnect(); c = null; out = null; bed = null; src = null; },
  };
}
