/** Small printed parts every screen uses. */
import { memo, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { KIND_NAME, type Card, type Kind } from "@/lib/cuprun/cards";
import { MANAGER, type Owned } from "@/lib/cuprun/managers";
import { card, cardBack, sign } from "./art/print";
import { figure, portrait } from "./art/faces";
import { INK, KIND_INK } from "./art/ink";

export const num = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(1)}bn` : n >= 1e6 ? `${(n / 1e6).toFixed(n < 1e7 ? 2 : 1)}m` : Math.floor(n).toLocaleString("en-GB"));
export const times = (n: number) => (n >= 1000 ? num(n) : String(+n.toFixed(n < 100 ? 1 : 0)));
export const Art = memo(function Art({ h, vb, className, style, cover }: { cover?: boolean; h: string; vb: string; className?: string; style?: CSSProperties }) { return <svg className={className} style={style} viewBox={vb} preserveAspectRatio={cover ? "xMidYMax slice" : undefined} aria-hidden dangerouslySetInnerHTML={{ __html: h }} />; });
export const CardArt = ({ c, kit }: { c: Pick<Card, "kind" | "num" | "extra">; kit?: readonly [string, string] }) => <Art h={card(c, kit)} vb="0 0 96 134" className="cr-cardart" />;
export const Back = () => <Art h={cardBack} vb="0 0 96 134" className="cr-cardart" />;
export const Face = ({ id, className }: { id: string; className?: string }) => <Art h={portrait(id)} vb="0 0 100 125" className={`cr-face ${className ?? ""}`} />;
export const Dark = ({ id }: { id: string }) => <span className="cr-face cr-dark"><Art h={figure(id)} vb="0 0 100 125" /></span>;
const Chip = ({ t, children }: { t: string; children: ReactNode }) => <span className="cr-chip" data-t={t}>{children}</span>;
/** A line with its numbers and actions printed as small plates. */
export function Words({ t, n }: { t: string; n?: number }) {
  return <>{t.split(/(\{[^}]+\})/).filter(Boolean).map((p, i) => {
    if (p[0] !== "{") return <span key={i}>{p}</span>; const w = p.slice(1, -1); if (w === "n") return <Chip key={i} t="power">{n ?? "?"}</Chip>; if (w in KIND_NAME) { const k = w as Kind; return <span key={i} className="cr-chip" data-t="kind" style={{ background: KIND_INK[k].bg, color: KIND_INK[k].on }}><Art h={sign(k, KIND_INK[k].on)} vb="0 0 24 24" />{KIND_NAME[k]}</span>; }
    if (w[0] === "p") return <Chip key={i} t="power">{w.slice(1)} power</Chip>; if (w[0] === "m") return <Chip key={i} t="mult">{w.slice(1)} mult</Chip>; if (w[0] === "x") return <Chip key={i} t="mult">×{w.slice(1)}</Chip>; if (w[0] === "c") return <Chip key={i} t="cash">{w[1] === "+" ? "+" : ""}£{w.replace(/^c\+?/, "")}m</Chip>; return <span key={i}>{w}</span>; })}</>;
}
export const KindSign = ({ k, c }: { k: Kind; c?: string }) => <Art h={sign(k, c ?? INK.ink)} vb="0 0 24 24" className="cr-sign" />;
/** A number that runs up to its new value; a timer, not a loop. */
export function Count({ n, f = num, ms = 420 }: { n: number; f?: (n: number) => string; ms?: number }) {
  const [v, set] = useState(n), at = useRef(n); useEffect(() => { const a = at.current, d = n - a; if (!d) return; if (d < 0) { at.current = n; set(n); return; } let i = 0; const steps = Math.max(1, Math.round(ms / 32)), t = setInterval(() => { i++; const k = 1 - (1 - i / steps) ** 3; at.current = i >= steps ? n : a + d * k; set(at.current); if (i >= steps) clearInterval(t); }, 32); return () => clearInterval(t); }, [n, ms]); return <>{f(v)}</>;
}
export const Btn = ({ children, go, tone, off, h, small, label }: { children: ReactNode; go: () => void; tone?: "red" | "ink" | "gold" | "plain"; off?: boolean; h?: string; small?: boolean; label?: string }) => <button className="cr-btn" data-tone={tone ?? "ink"} data-small={small || undefined} aria-disabled={off || undefined} data-off={off || undefined} data-h={h} aria-label={label} onClick={go}>{children}</button>;
export const lineOf = (o: { id: string; n?: number }): string => MANAGER[o.id].line;
export const tallyOf = (o: Owned): string | null => MANAGER[o.id].tally?.(o.n) ?? null;
