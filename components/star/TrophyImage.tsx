"use client";
import OurTrophy from "./menu/OurTrophy";

/**
 * A trophy's picture, sized by its height: Knowitball's own design, never a real trophy (Harry, 28 Nov 2026).
 * `fallback` is no longer needed (every trophy has a picture); the frozen Old UI still passes it.
 */
export default function TrophyImage({ name, height, className = "" }: {
  name: string;
  height: number;
  fallback?: string;
  className?: string;
}) {
  return (
    <OurTrophy
      name={name === "Ballon d'Or" ? "Golden Ball" : name}
      height={height}
      className={`shrink-0 drop-shadow-[0_4px_8px_rgba(0,0,0,0.5)] ${className}`}
    />
  );
}
