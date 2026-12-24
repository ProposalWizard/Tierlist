import type { FansCrest } from "@/lib/fansFc/types";

/**
 * Fans FC's crest (Harry, 1 Dec 2026): one of three drawn shapes in the club's
 * kit colours, a ball in the middle. Pure SVG, no image files.
 */
export default function Crest({ shape, primary, secondary, size = 64 }: { shape: FansCrest; primary: string; secondary: string; size?: number }) {
  const outline =
    shape === "round" ? <circle cx="50" cy="52" r="44" fill={primary} stroke={secondary} strokeWidth="6" />
      : shape === "star" ? <path d="M50 6l12 27 29 3-22 20 7 29-26-15-26 15 7-29L9 36l29-3z" fill={primary} stroke={secondary} strokeWidth="5" strokeLinejoin="round" />
        : <path d="M50 6l38 12v30c0 25-17 40-38 48C29 88 12 73 12 48V18z" fill={primary} stroke={secondary} strokeWidth="6" strokeLinejoin="round" />;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden focusable="false">
      {outline}
      {shape === "shield" && <path d="M12 40h76" stroke={secondary} strokeWidth="5" opacity=".6" />}
      <g transform="translate(34 38) scale(.68)">
        <circle cx="24" cy="24" r="22" fill="#fff" stroke="#11151c" strokeWidth="3" />
        <path d="M24 14.5l9 6.6-3.4 10.6H18.4L15 21.1z" fill="#11151c" />
        <path d="M24 14.5V3M33 21.1l10.4-3.6M29.6 31.7l6.6 9M18.4 31.7l-6.6 9M15 21.1L4.6 17.5" stroke="#11151c" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
}
