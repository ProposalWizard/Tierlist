import type { TileId } from "./games";

/**
 * Tile pictures for the home's game grid: one per game, each its own colour and
 * shape so a tile is known at a glance (Harry, 12 Nov 2026: a Friv style grid
 * of picture tiles). A rendered picture where the game has one, else a drawing.
 */
const FONT = "'Arial Black', 'Helvetica Neue', Arial, sans-serif";

export function Ball({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} className={className} aria-hidden>
      <circle cx="24" cy="24" r="22" fill="#fff" stroke="#11151c" strokeWidth="2.5" />
      <path d="M24 14.5l9 6.6-3.4 10.6H18.4L15 21.1z" fill="#11151c" />
      <path d="M24 14.5V3M33 21.1l10.4-3.6M29.6 31.7l6.6 9M18.4 31.7l-6.6 9M15 21.1L4.6 17.5" stroke="#11151c" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

function Rankings() {
  const rows: [string, string][] = [["S", "#ff7f7f"], ["A", "#ffbf7f"], ["B", "#ffe97f"], ["C", "#9be37f"], ["D", "#7fbfff"]];
  const counts = [3, 4, 2, 3, 1];
  return (
    <>
      <rect width="200" height="200" fill="#161b26" />
      {rows.map(([l, c], i) => (
        <g key={l}>
          <rect x="14" y={14 + i * 35} width="172" height="31" rx="5" fill="#252c3b" />
          <rect x="14" y={14 + i * 35} width="36" height="31" rx="5" fill={c} />
          <text x="32" y={37 + i * 35} textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="20" fill="#161b26">{l}</text>
          {Array.from({ length: counts[i] }).map((_, k) => (
            <g key={k}>
              <rect x={57 + k * 30} y={17.5 + i * 35} width="24" height="24" rx="4" fill="#e5e9f2" />
              <circle cx={69 + k * 30} cy={26 + i * 35} r="4.5" fill="#5b6478" />
              <path d={`M${61 + k * 30} ${41.5 + i * 35}c1-9 15-9 16 0z`} fill="#5b6478" />
            </g>
          ))}
        </g>
      ))}
    </>
  );
}

function Blind() {
  return (
    <>
      <rect width="200" height="200" fill="#0f766e" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <rect x="14" y={18 + i * 34} width="78" height="27" rx="6" fill={i === 1 || i === 3 ? "#fff" : "#fff"} fillOpacity={i === 1 || i === 3 ? 0.95 : 0.22} />
          <text x="26" y={38 + i * 34} fontFamily={FONT} fontWeight="900" fontSize="17" fill={i === 1 || i === 3 ? "#0f766e" : "#fff"}>{i + 1}</text>
          {(i === 1 || i === 3) && <rect x="44" y={27 + i * 34} width="38" height="9" rx="4.5" fill="#0f766e" opacity=".55" />}
        </g>
      ))}
      <g transform="rotate(8 146 100)">
        <rect x="110" y="48" width="72" height="104" rx="10" fill="#fde047" stroke="#fff" strokeWidth="4" />
        <text x="146" y="124" textAnchor="middle" fontFamily={FONT} fontWeight="900" fontSize="68" fill="#0b4f49">?</text>
      </g>
    </>
  );
}

const ART: Partial<Record<TileId, () => JSX.Element>> = { rankings: Rankings, blind: Blind };

/** Rendered pictures, 600 x 600 (Harry, 25 Dec 2026: "create amazing thumbnails"). Made by tools/thumbnails/. */
const PICTURE: Partial<Record<TileId, string>> = {
  draft: "/home/thumbs/draft.webp",
  ttt: "/home/thumbs/ttt.webp",
  tenable: "/home/thumbs/tenable.webp",
  fansfc: "/home/thumbs/fansfc.webp",
};

export default function TileArt({ id, className }: { id: TileId; className?: string }) {
  const picture = PICTURE[id];
  // eslint-disable-next-line @next/next/no-img-element
  if (picture) return <img src={picture} width={600} height={600} alt="" aria-hidden loading="lazy" decoding="async" className={className} style={{ display: "block", width: "100%", height: "100%", objectFit: "cover", objectPosition: "center 30%" }} />;
  const Art = ART[id];
  if (!Art) return null;
  return (
    <svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden focusable="false">
      <Art />
    </svg>
  );
}
