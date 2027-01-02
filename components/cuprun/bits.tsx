/** The parts every screen uses: a playing card, one of the people, painted numbers on hanging plates, buttons. */
import { memo, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { asset } from "@/lib/gameAsset";
import { KIND_NAME, MOVE, type Card, type Kind, type MoveId } from "@/lib/cuprun/cards";
import { FINS, MANAGER, MANAGERS, model, type Fin, type Gain, type Owned } from "@/lib/cuprun/managers";
import { LEVELS, type ClubId, type PrizeId } from "@/lib/cuprun/cup";
import { standing, type Run } from "@/lib/cuprun/run";
import { ICON, KIND_INK, SIGN } from "./icons";

export const num = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)}bn` : n >= 1e6 ? `${(n / 1e6).toFixed(n < 1e7 ? 2 : 1)}m` : Math.floor(n).toLocaleString("en-GB"));
export const times = (n: number) => (n >= 1000 ? num(n) : String(+n.toFixed(n < 100 ? 1 : 0)));
export const pic = (p: string) => asset(`/cuprun/${p}.webp`);
export const Svg = memo(function Svg({ h, className, vb = "0 0 24 24", style }: { h: string; className?: string; vb?: string; style?: CSSProperties }) { return <svg className={className} style={style} viewBox={vb} aria-hidden dangerouslySetInnerHTML={{ __html: h }} />; });
export const Icon = ({ i, className }: { i: keyof typeof ICON; className?: string }) => <Svg className={`cr-icon ${className ?? ""}`} h={ICON[i]} />;
export const KindSign = ({ k, c }: { k: Kind; c?: string }) => <Svg className="cr-sign" h={SIGN[k](c ?? KIND_INK[k].on)} />;
export const Img = ({ src, className, alt = "" }: { src: string; className?: string; alt?: string }) => <img className={className} src={pic(src)} alt={alt} draggable={false} decoding="async" />;
export const Item = ({ id, className }: { id: string; className?: string }) => <Img src={`item/${id}`} className={`cr-item ${className ?? ""}`} />;

const TAG = { gold: "×1.5", armband: "Twice", spray: "+40", sponsor: "+£1m" } as const;
/** A playing card. Everything on it is measured from its own width, so it is the same card at any size. */
export const CardArt = memo(function CardArt({ c, deck = "first" }: { c: Pick<Card, "kind" | "num" | "extra">; deck?: string }) {
  return <span className="cr-art" data-kind={c.kind} data-extra={c.extra}><i className="cr-art-bg" /><Img className="cr-art-man" src={`card/${deck}/${c.kind}-${c.num}`} /><b className="cr-art-num" data-two={c.num > 9 || undefined}>{c.num}</b><span className="cr-art-sign"><KindSign k={c.kind} /></span>{c.extra && <em className="cr-art-tag">{TAG[c.extra]}</em>}<i className="cr-art-foil" /><i className="cr-art-shine" /></span>;
});
const WALL = ["#1d4ed8", "#b3122a", "#0f7a4c", "#d9820f", "#5b2a9a", "#12808f", "#c2347a", "#3f5bd0"];
export const wallOf = (id: string) => WALL[Math.max(0, MANAGERS.findIndex((m) => m.id === id)) % WALL.length];
/** One of the people. Common has a steel edge, rare gold, the rarest foil. */
export const Person = memo(function Person({ id, dark, name, fin }: { id: string; dark?: boolean; name?: boolean; fin?: Fin }) { const m = MANAGER[id]; return <span className="cr-man" data-rare={m?.rarity ?? 1} data-dark={dark || undefined} data-fin={fin} style={{ ["--wall" as string]: m ? wallOf(id) : "#3a1020" }}><i /><Img src={`who/${id}`} /><u />{fin && <s className="cr-fin">{fin === "signed" ? <Svg h={SIGNED} vb="0 0 100 46" /> : fin === "free" ? "Free agent" : null}</s>}{name && <b>{dark ? "?" : m?.name}</b>}</span>; });
/** His name on his own card, in felt pen. */
const SIGNED = `<path d="M5 30C14 4 26 2 24 16 22 30 12 42 8 36 6 28 26 20 34 18M36 30C40 18 46 18 44 28 50 16 56 18 53 29 60 12 70 8 66 22 62 36 72 30 78 20M12 41C40 36 70 34 95 28M80 12 84 30" fill="none" stroke="#0b0b22" stroke-width="8" stroke-linecap="round"/><path d="M5 30C14 4 26 2 24 16 22 30 12 42 8 36 6 28 26 20 34 18M36 30C40 18 46 18 44 28 50 16 56 18 53 29 60 12 70 8 66 22 62 36 72 30 78 20M12 41C40 36 70 34 95 28M80 12 84 30" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;
/** What he adds, printed on his card: what he stands at now, or the number in his line. */
export function plateOf(r: Run, i: number): { t: string; text: string } {
  const own = r.managers, o = own[i], j = model(own, i), me = own[j], m = MANAGER[(me ?? o).id]; if (!me) return { t: "ink", text: "Copies" }; const g: Gain | null = standing(r, me); if (g) return g.times ? { t: "mult", text: `×${+g.times.toFixed(1)}` } : g.power ? { t: "power", text: `+${g.power}` } : { t: "mult", text: `+${g.mult ?? 0}` };
  const from = m.tally && !m.tag ? m.tally(me.n) : m.tag ? "" : m.line, all = from.match(/\{[pmxc][^}]*\}/g) ?? [], c = all.find((x) => x[1] !== "c") ?? all[0]; if (!c) return { t: "ink", text: m.tag ?? "" }; const k = c[1], v = c.slice(2, -1); return { t: k === "p" ? "power" : k === "c" ? "cash" : "mult", text: k === "x" ? `×${v}` : k === "c" ? `£${v.replace("+", "")}m` : v };
}
export const finLine = (f?: Fin) => (f ? <span className="cr-finline" data-fin={f}><b>{FINS[f].name}</b> <Words t={FINS[f].line} /></span> : null);
export const CLUB_PIC: Record<ClubId, string> = { dugout: "seats", window: "shopfront", bank: "safe", bibs: "bibs", lights: "lights", lockers: "locker", scouts: "globe", haggle: "haggle", phone: "handset", academy: "cap", ground: "cones" }, PRIZE_PIC: Record<PrizeId, string> = { money: "coins", free: "free", shiny: "star", pack: "twin", drill: "board", build: "builder", double: "double" };
/** A cup in its own metal: one for each of the six. */
export const Trophy = ({ level, off }: { level: number; off?: boolean }) => <span className="cr-trophy" data-metal={LEVELS[level - 1].metal} data-off={off || undefined}><Item id="cup" /></span>;
export const Rival = ({ id }: { id: string }) => <span className="cr-man cr-foe"><i /><Img src={`who/${id}`} /><u /></span>;
/** The cards that make a move, fanned out on a tactics board. */
export const Drill = ({ id, deck }: { id: MoveId; deck?: string }) => { const s = MOVE[id].show; return <span className="cr-drill" data-n={s.length}>{s.map(([kind, n], i) => <span key={i} style={{ ["--i" as string]: i - (s.length - 1) / 2 }}><CardArt c={{ kind, num: n }} deck={deck} /></span>)}</span>; };
const Chip = ({ t, children }: { t: string; children: ReactNode }) => <span className="cr-chip" data-t={t}>{children}</span>;
/** A line with its numbers and actions printed as small plates. */
export function Words({ t, n }: { t: string; n?: number }) {
  return <>{t.split(/(\{[^}]+\})/).filter(Boolean).map((p, i) => {
    if (p[0] !== "{") return <span key={i}>{p}</span>; const w = p.slice(1, -1); if (w === "n") return <Chip key={i} t="power">{n ?? "?"}</Chip>; if (w in KIND_NAME) { const k = w as Kind; return <span key={i} className="cr-chip" data-t="kind" style={{ background: KIND_INK[k].bg, color: KIND_INK[k].on }}><KindSign k={k} />{KIND_NAME[k]}</span>; }
    const k = w[0], v = w.slice(1); return <Chip key={i} t={k === "p" ? "power" : k === "c" ? "cash" : "mult"}>{k === "x" ? `×${v}` : k === "c" ? (v[0] === "+" ? `+£${v.slice(1)}m` : `£${v}m`) : v}{k === "p" ? " power" : k === "m" ? " mult" : ""}</Chip>;
  })}</>;
}
/** A number that runs up to its new value; a timer, not a loop. */
export function Count({ n, f = num, ms = 480 }: { n: number; f?: (n: number) => string; ms?: number }) {
  const [v, set] = useState(n), at = useRef(n); useEffect(() => { const a = at.current, d = n - a; if (!d) return; if (d < 0) { at.current = n; set(n); return; } let i = 0; const steps = Math.max(1, Math.round(ms / 32)), t = setInterval(() => { i++; const k = 1 - (1 - i / steps) ** 3; at.current = i >= steps ? n : a + d * k; set(at.current); if (i >= steps) clearInterval(t); }, 32); return () => clearInterval(t); }, [n, ms]); return <>{f(v)}</>;
}
/** A number on hanging plates, as on an old stand. */
export const Plates = ({ text, t, pulse }: { text: string; t: string; pulse?: number }) => <span className="cr-plates" data-t={t} data-len={Math.min(9, text.length)} aria-label={text}>{text.split("").map((c, i, a) => <i key={`${a.length - i}-${c}-${pulse ?? 0}`} data-thin={c === "," || c === "." || undefined} style={{ animationDelay: `${i * 22}ms` }}>{c}</i>)}</span>;
export const Btn = ({ children, go, tone, off, h, small, label, tall }: { children: ReactNode; go: () => void; tone?: "gold" | "red" | "ink"; off?: boolean; h?: string; small?: boolean; tall?: boolean; label?: string }) => <button type="button" className="cr-btn" data-tone={tone ?? "ink"} data-small={small || undefined} data-tall={tall || undefined} aria-disabled={off || undefined} data-off={off || undefined} data-h={h} aria-label={label} onClick={go}><span>{children}</span></button>;
export const Meter = ({ k }: { k: number }) => <u className="cr-meter"><i style={{ transform: `scaleX(${k})` }} /></u>;
export const Pips = ({ n, of }: { n: number; of: number }) => <span className="cr-pips" aria-label={`${n} left`}>{of > 6 ? <em>{n}</em> : Array.from({ length: of }, (_, i) => <i key={i} data-on={i < n || undefined} />)}</span>;
export const tallyOf = (o: Owned): string | null => MANAGER[o.id].tally?.(o.n) ?? null;
/** A shirt in two colours, for decks and for the sides you meet. */
export const Shirt = ({ c, s = 44, t }: { c: readonly [string, string]; s?: number; t?: string }) => <Svg className="cr-shirt" vb="-32 -24 64 52" style={{ width: s, height: s * 0.82 }} h={`<path d="M-10-20C-5-15 5-15 10-20L24-14 30 2 20 6 17 0V25H-17V0L-20 6-30 2-24-14Z" fill="${c[0]}" stroke="#05050f" stroke-width="2.4" stroke-linejoin="round"/><path d="M-10-20C-5-15 5-15 10-20L6-21C3-18-3-18-6-21Z" fill="${c[1]}"/><path d="M-23-5-29 2-20 5.500-17-1ZM23-5 29 2 20 5.500 17-1Z" fill="${c[1]}"/><path d="M4-17 17-14V25H4Z" fill="#000" opacity=".14"/>${t ? `<text y="17" text-anchor="middle" font-family="CrSlab,serif" font-size="25" fill="${c[1]}">${t}</text>` : ""}`} />;
