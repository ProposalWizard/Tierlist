/** Onion Bag: the greengrocer's labels, their little pictures, and the onion itself. */
import type { CSSProperties } from "react";
import { condition, type Condition } from "@/lib/onionBag/data";
import { flagMarkup } from "@/lib/star/nationFlags";
import OurTrophy from "@/components/star/menu/OurTrophy";

const INK = "#2a170b";
const star = (cx: number, cy: number, r: number) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, q = i % 2 ? r * 0.42 : r; return `${(cx + q * Math.cos(a)).toFixed(2)},${(cy + q * Math.sin(a)).toFixed(2)}`; }).join(" ");
/** The few flags the site's own set does not draw yet (30 x 20). */
const FLAGS: Record<string, string> = {
  Mali: '<path fill="#14b53a" d="M0 0h10v20H0z"/><path fill="#fcd116" d="M10 0h10v20H10z"/><path fill="#ce1126" d="M20 0h10v20H20z"/>',
  Gabon: '<path fill="#009e60" d="M0 0h30v7H0z"/><path fill="#fcd116" d="M0 6.7h30v6.7H0z"/><path fill="#3a75c4" d="M0 13.3h30V20H0z"/>',
  Togo: `<path fill="#006a4e" d="M0 0h30v20H0z"/><path fill="#ffce00" d="M0 4h30v4H0zM0 12h30v4H0z"/><path fill="#d21034" d="M0 0h12v12H0z"/><polygon fill="#fff" points="${star(6, 6.2, 4)}"/>`,
  Venezuela: `<path fill="#ffcc00" d="M0 0h30v7H0z"/><path fill="#00247d" d="M0 6.7h30v6.7H0z"/><path fill="#cf142b" d="M0 13.3h30V20H0z"/>${[9, 12, 15, 18, 21].map((x) => `<polygon fill="#fff" points="${star(x, 11 - Math.abs(3 - Math.abs(x - 15)) * 0.35, 1.2)}"/>`).join("")}`,
  "South Korea": '<path fill="#fff" d="M0 0h30v20H0z"/><g transform="rotate(-33 15 10)"><path fill="#cd2e3a" d="M10 10a5 5 0 0 1 10 0z"/><path fill="#0047a0" d="M10 10a5 5 0 0 0 10 0z"/><circle cx="12.5" cy="10" r="2.5" fill="#cd2e3a"/><circle cx="17.5" cy="10" r="2.5" fill="#0047a0"/></g><path stroke="#111" stroke-width=".9" d="M4 5.6l2.4-3.4M5.2 6.4l2.4-3.4M6.4 7.2l2.4-3.4M21.2 16.2l2.4-3.4M22.4 17l2.4-3.4M23.6 17.8l2.4-3.4M21.2 3.8l2.4 3.4M22.4 3l2.4 3.4M23.6 2.2l2.4 3.4M4 14.4l2.4 3.4M5.2 13.6l2.4 3.4M6.4 12.8l2.4 3.4"/>',
  "DR Congo": `<path fill="#007fff" d="M0 0h30v20H0z"/><path stroke="#f7d618" stroke-width="7" d="M-2 21L32-1"/><path stroke="#ce1021" stroke-width="4.600" d="M-2 21L32-1"/><polygon fill="#f7d618" points="${star(6, 5.6, 3.6)}"/>`,
  Bosnia: `<path fill="#002395" d="M0 0h30v20H0z"/><path fill="#fecb00" d="M9 0h17v20z"/>${[0, 1, 2, 3, 4, 5].map((i) => `<polygon fill="#fff" points="${star(7.4 + i * 3.4, 1.4 + i * 4, 1.5)}"/>`).join("")}`,
  "South Africa": '<path fill="#de3831" d="M0 0h30v10H0z"/><path fill="#002395" d="M0 10h30v10H0z"/><path stroke="#fff" stroke-width="6.600" fill="none" d="M0 0l14 10L0 20M14 10h16"/><path stroke="#007a4d" stroke-width="4" fill="none" d="M0 0l14 10L0 20M14 10h16"/><path fill="#ffb612" d="M0 3.800L8.700 10 0 16.200z"/><path fill="#111" d="M0 5.400L6.400 10 0 14.600z"/>',
};

const SHIRT = "M11 3 4 7 1.500 15l5 2L8 14v16h16V14l1.500 3 5-2L28 7l-7-4c-1 2.200-3 3.200-5 3.200S12 5.200 11 3z";
export function Shirt({ look, size = 26 }: { look: string; size?: number }) {
  const [a, b, how] = look.split(" "), A = `#${a}`, B = `#${b}`, id = `obs-${a}${b}${how}`;
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden>
      <clipPath id={id}><path d={SHIRT} /></clipPath>
      <g clipPath={`url(#${id})`}>
        <path d="M0 0h32v32H0z" fill={A} />
        {how === "stripes" && <path fill={B} d="M9.500 0h3v32h-3zM14.500 0h3v32h-3zM19.500 0h3v32h-3zM2 0h3v32H2zM27 0h3v32h-3z" />}
        {how === "hoops" && <path fill={B} d="M8 9h16v3.500H8zM8 16h16v3.500H8zM8 23h16v3.500H8zM0 9h8v3H0zM24 9h8v3h-8z" />}
        {how === "halves" && <path fill={B} d="M16 0h16v32H16z" />}
        {how === "sash" && <path fill={B} d="M7 7l5-3 13 24-5 4z" />}
        {how === "sleeves" && <path fill={B} d="M0 0h8.200v32H0zM23.800 0H32v32h-8.200z" />}
        <path d="M11 3c1 2.200 3 3.200 5 3.200S20 5.200 21 3" fill="none" stroke={how === "plain" ? B : "#0003"} strokeWidth="2" />
        <path d="M8 24q8 5 16-3v11H8z" fill="#0000001f" />
      </g>
      <path d={SHIRT} fill="none" stroke={INK} strokeWidth="1.600" strokeLinejoin="round" />
    </svg>
  );
}

const TROPHY: Record<string, string> = { wc: "World Cup", ucl: "Champions League", uel: "Europa League", eur: "European Championship", cop: "FA Cup", afc: "European Championship", lib: "European Championship", epl: "Premier League", bdo: "Golden Ball", b10: "Golden Ball", gby: "Golden Ball", ets: "Golden Boot", uts: "Golden Boot", pic: "Golden Boot", f1h: "Player of the Season" };
const line = { fill: "none", stroke: INK, strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const Word = ({ t, s = 15 }: { t: string; s?: number }) => <text x="16" y={16 + s * 0.36} textAnchor="middle" fontSize={s} fontWeight="800" fill={INK} style={{ fontFamily: "ObBarlow, sans-serif" }}>{t}</text>;
const Ball = ({ no }: { no?: boolean }) => <><circle cx="16" cy="16" r="10.500" fill="#fff" stroke={INK} strokeWidth="2" /><path fill={INK} d="M16 11.500l4.300 3.100-1.600 5h-5.400l-1.600-5zM16 5.500l2.600 1.900h-5.200zM6 14.500l1.200 4.500-1.400-1.500zM26 14.500L24.800 19l1.400-1.500zM10.500 24.500l3.500.4-1.500 1.300zM21.500 24.500l-3.500.4 1.500 1.300z" />{no && <path d="M5 27L27 5" stroke="#d2321e" strokeWidth="4" strokeLinecap="round" />}</>;
function picture(c: Condition) {
  switch (c.kind) {
    case "born": return <><path d="M16 29s9-9.300 9-16a9 9 0 1 0-18 0c0 6.700 9 16 9 16z" fill="#d2321e" stroke={INK} strokeWidth="2" /><circle cx="16" cy="13" r="3.400" fill="#fff" /></>;
    case "body": return c.id === "tal" ? <path {...line} d="M16 28V5M9 12l7-7 7 7M8 28h16" /> : <path {...line} d="M16 9v18M9 20l7 7 7-7M8 5h16" />;
    case "name": return c.id === "ini" ? <Word t="M.M." s={15} /> : c.id === "hyp" ? <path {...line} strokeWidth={5} d="M8 16h16" /> : <Word t="Aa" s={19} />;
    case "age": return c.id === "yng" ? <Word t="21" s={19} /> : <path {...line} d="M11 13V6h10v7M9 13h14l2 14H7zM13 20h6" />;
    case "pos": return c.id === "GK" ? <path d="M9 28V16L6.500 10.500c-.7-2 2-3 3-1.200L11.500 13V5.500c0-2.200 3-2.200 3 0V11 4.500c0-2.200 3.200-2.200 3.200 0V11l.6-5.300c.2-2.100 3.200-1.800 3 .3L21 14l2-2.200c1.500-1.500 3.700.3 2.500 2L22 21v7z" fill="#ffb52e" stroke={INK} strokeWidth="2" strokeLinejoin="round" /> : <Word t={c.id} s={18} />;
  }
  if (c.id === "pmg") return <><rect x="7" y="6" width="18" height="22" rx="2.500" fill="#c98a4b" stroke={INK} strokeWidth="2" /><path d="M10 11h12v14H10z" fill="#fff" /><rect x="12" y="3.500" width="8" height="5" rx="1.500" fill={INK} /><path {...line} strokeWidth={1.800} d="M13 15l2 2M15 15l-2 2M18 21l2 2M20 21l-2 2M13 22c1.500-3 4-1 6-5" /></>;
  if (c.id === "cap") return <><path d="M4 20c0-8 5-12.500 12-12.500S28 12 28 20z" fill="#1d4ea3" stroke={INK} strokeWidth="2" /><path d="M3 20h20c3 0 6 2 6 4.500H8C5 24.500 3 23 3 20z" fill="#143a7d" stroke={INK} strokeWidth="2" /><circle cx="16" cy="7" r="2" fill="#ffc629" /></>;
  if (c.id === "nop") return <Ball no />;
  if (c.id === "bs3") return <Word t="3/6" s={16} />;
  if (/^[we]\d/.test(c.id)) return <><path d="M3 9h26v4.500a2.500 2.500 0 0 0 0 5V23H3v-4.500a2.500 2.500 0 0 0 0-5z" fill="#ffc629" stroke={INK} strokeWidth="2" strokeLinejoin="round" /><Word t={`’${c.id.slice(1)}`} s={13} /></>;
  return <Ball />;
}
export function CondIcon({ id, size = 26 }: { id: string; size?: number }) {
  const c = condition(id);
  if (c.kind === "club") return <Shirt look={c.look} size={size} />;
  if (c.kind === "nation") return <svg viewBox="0 0 30 20" width={size * 1.12} height={size * 0.75} aria-hidden style={{ borderRadius: 2, boxShadow: `0 0 0 1.500px ${INK}`, display: "block" }} dangerouslySetInnerHTML={{ __html: FLAGS[c.big] ?? flagMarkup(c.big) }} />;
  if (TROPHY[id]) return <OurTrophy name={TROPHY[id]} height={size * 1.08} />;
  return <svg viewBox="0 0 32 32" width={size} height={size} aria-hidden>{picture(c)}</svg>;
}

/** A shorter name where a label is narrow. */
const SHORT: Record<string, string> = { shw: "Sheff Wed", shu: "Sheff Utd", nyr: "NY Red Bulls", nyc: "New York City", tal: "6ft 4in or more", sml: "5ft 7in or less", b10: "Top 10 finish", ets: "English league", lib: "Libertadores", bs3: "3 of the Big Six", cMAN: "Greater Manchester" };
export const bigOf = (c: Condition) => SHORT[c.id] ?? c.big;
export function Label({ id, on, cover, tilt = 0, side, area }: { id: string; on?: boolean; cover?: boolean; tilt?: number; side?: boolean; area?: string }) {
  const c = condition(id), big = bigOf(c), long = Math.max(...big.split(" ").map((w) => w.length));
  return (
    <div className={`ob-label${on ? " on" : ""}${side ? " side" : ""}${cover ? " cover" : ""}`} style={{ "--tilt": `${tilt}deg`, gridArea: area } as CSSProperties}>
      {cover ? <b className="ob-q">?</b> : <>
        <span className="ob-pic"><CondIcon id={id} size={side ? 24 : 24} /></span>
        <small>{c.small}</small>
        <b style={{ fontSize: long > 11 ? "0.82em" : long > 9 ? "0.9em" : undefined }}>{big}</b>
      </>}
    </div>
  );
}

/** The ball is an onion. */
export function Onion({ size = 40, face }: { size?: number; face?: boolean }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden style={{ overflow: "visible", display: "block" }}>
      <defs><radialGradient id="ob-on" cx="36%" cy="32%" r="76%"><stop offset="0" stopColor="#ffe2a0" /><stop offset=".34" stopColor="#f3a63c" /><stop offset=".74" stopColor="#c9641c" /><stop offset="1" stopColor="#74300c" /></radialGradient></defs>
      <path d="M31 9C29 3 25-1 21-4c6 1 9 3 11 6 1-4 3-7 8-9-3 5-5 10-5 16z" fill="#7fb23a" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M32 6c3 4 7 5 13 8 9 5 14 12 14 21 0 14-12 24-27 24S5 49 5 35c0-9 5-16 14-21 6-3 10-4 13-8z" fill="url(#ob-on)" stroke={INK} strokeWidth="2.500" strokeLinejoin="round" />
      <path d="M32 7c-9 8-14 17-14 28s5 19 14 24M32 7c9 8 14 17 14 28s-5 19-14 24M32 7c-3 10-4 18-4 28s2 19 4 24M29 9C16 16 9 25 10 38M35 9c13 7 20 16 19 29" fill="none" stroke="#8a3d12" strokeOpacity=".55" strokeWidth="1.600" />
      <path d="M17 22c3-4 6-6 10-8" fill="none" stroke="#fff6dc" strokeWidth="3.400" strokeLinecap="round" opacity=".85" />
      <path d="M27 59l-3 5M32 59v6M37 59l3 5" stroke="#8a5a2a" strokeWidth="2" strokeLinecap="round" />
      {face && <g><ellipse cx="24" cy="36" rx="4.500" ry="6" fill="#fff" stroke={INK} strokeWidth="2" /><ellipse cx="41" cy="36" rx="4.500" ry="6" fill="#fff" stroke={INK} strokeWidth="2" /><circle cx="25.500" cy="37" r="2.200" fill={INK} /><circle cx="42.500" cy="37" r="2.200" fill={INK} /><path d="M25 47q8 7 16 0" fill="#7a1f10" stroke={INK} strokeWidth="2.200" strokeLinejoin="round" /></g>}
    </svg>
  );
}
