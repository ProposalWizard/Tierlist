/**
 * AN AWAY DAY ON SCREEN. Steps the pure fight in lib/club/raid.ts along with the frames, and turns it into what the
 * picture draws. It never decides who wins: when it is over the club plays the same log again by itself.
 */
import { FOOT, KICKS, PLAYER_IDS, type BuildingId, type PlayerId } from "../../lib/club/data";
import { FOES } from "../../lib/club/foes";
import { begin, score, send, tick, STEP, type Fight, type NoSend, type Noise, type Score, type Squad } from "../../lib/club/raid";
import type { RaidPicture } from "../../lib/club/view-api";

export class Away {
  readonly f: Fight; pick: PlayerId; fast = false; paused = false; private left = 0; private stars = 0;
  constructor(readonly foe: number, squad: Squad, private kit: [string, string], private heard: (n: Noise, f: Fight) => void, private won: (s: Score) => void) { this.f = begin(FOES[foe].ground, squad); this.pick = PLAYER_IDS.find((p) => squad[p] > 0) ?? "sunday"; }
  get started() { return this.f.men.length > 0; }
  send(x: number, y: number): NoSend | null { const why = send(this.f, this.pick, x, y); if (!why && !this.f.bench[this.pick]) this.pick = PLAYER_IDS.find((p) => this.f.bench[p] > 0) ?? this.pick; return why; }
  /** Moves on by dt seconds. True once, when it has just ended. */
  go(dt: number): boolean {
    if (this.f.over || !this.started || this.paused) return false; this.left += dt * 1000 * (this.fast ? 2 : 1);
    while (this.left >= STEP && !this.f.over) { this.left -= STEP; tick(this.f); for (const n of this.f.noise) this.heard(n, this.f); const s = score(this.f); if (s.stars > this.stars) { this.stars = s.stars; this.won(s); } } return this.f.over;
  }
  picture(): RaidPicture {
    const f = this.f, k = f.over ? 1 : this.left / STEP, mix = (a: number, b: number) => a + (b - a) * k, hurt: Record<string, number> = {}; for (const [id, n] of Array.from(f.left)) { const p = n / f.full.get(id)!; if (p < 1) hurt[id] = p; }
    const men: RaidPicture["men"] = f.men.map((m) => ({ id: m.id, kind: m.kind, x: mix(m.px, m.x), y: mix(m.py, m.y), face: Math.atan2(m.fy, m.fx), act: m.off ? "off" : f.over ? "cheer" : m.kick ? "kick" : "run", hp: m.off ? 1 : Math.max(0, m.hp / KICKS[m.kind].hp) }));
    const balls = f.balls.map((b) => { const p = Math.min(1, Math.max(0, (b.n + k) / b.of)), to = b.man ?? { x: Math.min(b.stand!.x + SIZE(b.stand!.type, 0) - 0.5, Math.max(b.stand!.x + 0.5, b.fx)), y: Math.min(b.stand!.y + SIZE(b.stand!.type, 1) - 0.5, Math.max(b.stand!.y + 0.5, b.fy)) }, from = b.man ? 1.4 : 0.15; return { x: b.fx + (to.x - b.fx) * p, y: b.fy + (to.y - b.fy) * p, up: from + (0.6 - from) * p + b.high * 4 * p * (1 - p) * 0.5 }; });
    return { men, kit: this.kit, hurt, balls, soak: f.soak.map(String), ...(f.over ? {} : { edge: f.edge }) };
  }
}
const SIZE = (t: BuildingId, i: 0 | 1) => FOOT[t][i];
