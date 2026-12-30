/**
 * lib/mb/pace.ts — even time (Mikey, 27 Dec 2026: "absolutely zero jerkiness").
 * A screen shows its pictures at an even beat, but the browser's word for when each one is due wobbles (Safari rounds it to
 * whole milliseconds). Moving everything by the wobbly time makes even pictures look uneven, so here the time between two
 * pictures becomes a whole number of the screen's own beats. It also finds out when a fast screen (100 pictures a second and
 * up) asks for more than the phone can draw: every second picture, always on time, looks far better than most of them.
 */
export class Pace {
  /** Milliseconds between two pictures on this screen, as drawn. */ beat = 1000 / 60;
  /** Draw one in this many. */ every = 1;
  private l: number[] = []; private i = 0; private owed = 0; private skip = 0; private missed = 0; private seen = 0;
  constructor(every = 1) { this.every = every === 2 ? 2 : 1; }
  /** Is this picture one we leave out? */
  out() { if (this.every < 2) return false; this.skip ^= 1; return this.skip === 1; }
  /** The real milliseconds since the last picture in, the even ones out. */
  even(raw: number): number {
    if (raw <= 0) return 0; if (raw > 250) { this.owed = 0; return raw; } // been away
    if (this.l.length < 48) this.l.push(raw); else { this.l[this.i] = raw; this.i = (this.i + 1) % 48; }
    if (this.l.length < 12) return raw; if (this.seen++ % 12 === 0) this.learn();
    const n = Math.max(1, Math.round(raw / this.beat)), off = raw - n * this.beat; if (n > 6 || Math.abs(off) > this.beat * 0.34) { this.owed = 0; return raw; }
    this.owed = Math.max(-this.beat, Math.min(this.beat, this.owed + off)); const back = this.owed * 0.06; this.owed -= back; if (n > 1) this.missed++; return n * this.beat + back;
  }
  /** The beat: the short ones among the last pictures, averaged. */
  private learn() { const s = [...this.l].sort((a, b) => a - b), low = s[Math.floor(s.length * 0.2)]; let t = 0, n = 0; for (const v of s) { const k = Math.round(v / low); if (k >= 1 && k <= 3 && Math.abs(v - k * low) < low * 0.3) { t += v; n += k; } } if (n) this.beat = Math.max(3, Math.min(60, t / n)); }
  /** Asked now and then in play: should a fast screen go down to every second picture? True once, when it does. */
  relax(): boolean { if (this.seen < 240) return false; const bad = this.missed / this.seen; this.seen = 1; this.missed = 0; if (this.every > 1 || this.beat > 10.2 || bad < 0.1) return false; this.every = 2; this.l = []; this.i = 0; this.seen = 0; return true; }
}

/** What this phone could manage last time, so it does not have to find out again by being slow. */
export interface Fit { /** sharpness */ dpr: number; /** 1 = no soft light, 2 = no shadows either */ flat: number; every: number; at: number }
const KEY = "kib.mb.fit", DAY = 864e5;
export function fitted(): Fit | null { try { const f = JSON.parse(localStorage.getItem(KEY) ?? "null") as Fit | null; if (!f || ![f.dpr, f.flat, f.every, f.at].every(Number.isFinite) || Date.now() - f.at > 30 * DAY) return null; return { ...f, dpr: Math.max(0.75, Math.min(2, f.dpr)), flat: Math.max(0, Math.min(2, f.flat)) }; } catch { return null; } }
export function fits(f: Partial<Fit>) { try { const o = fitted() ?? { dpr: 2, flat: 0, every: 1, at: 0 }; localStorage.setItem(KEY, JSON.stringify({ ...o, ...f, at: Date.now() })); } catch { /* private window */ } }
/** A phone that was hot or busy one day gets another go the next: one step up. */
export const again = (f: Fit | null): Fit | null => (f && Date.now() - f.at > DAY * 0.8 ? { ...f, dpr: f.dpr < 1 ? 1 : Math.min(2, f.dpr + 0.3), flat: Math.max(0, f.flat - 1), every: 1 } : f);
