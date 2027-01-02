/** A game against a friend: the room (lib/party), the two grounds, and both scores as they go. The screen is Friends.tsx. */
import * as own from "@/lib/royale/base";
import { FOES } from "@/lib/royale/foes";
import { FRIEND_GAME, FRIEND_RULES, judge, openBase, openScore, packBase, type Score } from "@/lib/royale/friend";
import type { Base } from "@/lib/royale/raid";
import { cleanCode, CODE_LEN, Finder, newCode, Party, type MakeWire, type Start } from "@/lib/party/party";
import type { Game } from "./game";
/** whose ground each of you raids */
export type Where = "yours" | "same";
export class Friendly {
  party: Party | null = null; finder: Finder | null = null; waited = 0; where: Where = "yours"; /** his score so far, and the ground he sent */ his: Score | null = null; gone = false; private base: Base | null = null; private tick: ReturnType<typeof setInterval> | undefined; private start: Start | null = null; private out = false; private sent: Score | null = null;
  constructor(private g: Game, private makeWire: MakeWire) {}
  get view() { return this.party?.get() ?? null; }
  get mate() { return this.view?.mates.find((m) => !m.me) ?? null; }
  make() { this.join(newCode(), true); }
  join(code: string, made = false) { const c = cleanCode(code); if (c.length !== CODE_LEN) return false; this.close(); const p = (this.party = new Party(this.makeWire(c, FRIEND_GAME), { game: FRIEND_GAME, version: FRIEND_RULES, max: 2, code: c, name: this.g.club.name, look: own.level(this.g.club), made })); p.subscribe(() => this.g.say()); p.onSay = (f, m) => this.hear(m); p.onStart = (s) => this.go(s); p.onGone = () => { this.gone = true; this.g.say(); }; this.g.say(); return true; }
  /** anybody at all */
  find() { this.close(); this.waited = 0; this.finder = new Finder(this.makeWire("ALL", FRIEND_GAME), { version: FRIEND_RULES, want: 2, found: (code, made) => { this.finder = null; clearInterval(this.tick); this.join(code, made); } }); this.tick = setInterval(() => { this.waited++; this.g.say(); }, 1000); this.g.say(); }
  ready() { const v = this.view; if (!v || !this.party) return; if (v.host) this.party.start({ where: this.where }); else this.party.setReady(!v.mates.find((m) => m.me)?.ready); }
  /** the link that brings him straight here */
  link() { return `${location.origin}${location.pathname}?join=${this.view?.code ?? ""}`; }
  private go(s: Start) { this.start = s; this.his = null; this.gone = false; this.out = false; this.sent = null; this.base = null; if ((s.options as { where?: string } | null)?.where === "same") { this.base = { ...FOES[3], name: FOES[3].name, cash: 0, talent: 0 }; this.raid(); } clearInterval(this.tick); this.tick = setInterval(() => this.beat(), 700); this.beat(); this.g.say(); }
  /** sent again and again, so a lost message never matters */
  private beat() { const p = this.party; if (!p || this.view?.phase !== "playing") return; p.say({ k: "ground", r: this.start!.round, b: packBase({ ...own.asBase(this.g.club, Date.now()) }) }); if (this.out) { const s = this.sent ?? this.g.score(); p.say({ k: "score", r: this.start!.round, s }); } this.g.say(); }
  private raid() { if (this.out || !this.base) return; this.out = true; this.g.visit(this.base, this.start!.seed, (s) => { this.sent = s; this.beat(); }); }
  private hear(raw: unknown) { const m = raw as { k?: string; r?: number; b?: unknown; s?: unknown }; if (!m || typeof m !== "object" || m.r !== this.start?.round) return; if (m.k === "ground" && !this.base) { /* a ground this phone cannot read: play on one of ours instead of waiting for ever */ this.base = openBase(m.b, this.mate?.name ?? "Your friend") ?? { ...FOES[3], cash: 0, talent: 0 }; this.raid(); } else if (m.k === "score") { const s = openScore(m.s); if (s && !this.his?.over) { this.his = s; this.g.say(); } } }
  /** 1 you won, -1 he did, 0 level; null while he is still out there */
  get verdict(): number | null { if (!this.sent) return null; if (this.his?.over) return judge(this.sent, this.his); return this.gone ? 1 : null; }
  /** back to the room, both of you */
  again() { this.start = null; clearInterval(this.tick); this.party?.again(); this.g.goHome(); this.g.page = "friends"; this.g.say(); }
  leave() { this.close(); this.g.say(); }
  close() { clearInterval(this.tick); this.finder?.close(); this.finder = null; this.party?.close(); this.party = null; this.start = null; this.his = null; this.gone = false; this.out = false; this.base = null; this.sent = null; }
}
