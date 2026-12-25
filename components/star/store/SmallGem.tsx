/** One gem, the picture for gems everywhere in the game. */
export function SmallGem({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 100" aria-hidden="true" className={`shrink-0 ${className ?? ""}`}>
      <path d="M30 8 H90 L114 36 L60 96 L6 36 Z" fill="#2fa9ff" stroke="#e6faff" strokeWidth="3" />
      <path d="M30 8 H90 L76 36 H44 Z" fill="#9be4ff" />
      <path d="M6 36 H114 M44 36 L60 96 L76 36" fill="none" stroke="#e6faff" strokeWidth="2" opacity="0.8" />
    </svg>
  );
}
