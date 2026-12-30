/**
 * ONE OF KNOWITBALL'S OWN TROPHIES, drawn flat (Harry, 28 Nov 2026: "Remember to use our trophies and not real
 * life ones"). The drawing itself is lib/star/ourTrophy.ts, from the same shapes and numbers the 3D trophy cabinet and
 * the menu's held trophy are built from (lib/star/home3d/trophyGeo.ts), in the cabinet's metal. An inline picture: no
 * download, on the menu's first frame. Never a real trophy's picture.
 */
import { useId, type CSSProperties } from "react";
import { trophyShape } from "@/lib/star/home3d/trophies";
import { TROPHY_HEIGHT } from "@/lib/star/home3d/trophyGeo";
import { trophySvg } from "@/lib/star/ourTrophy";

/** How tall it is drawn against the others (the cabinet's sizes, kept within a range so a boot still reads). */
export function trophyDrawScale(name: string): number {
  return Math.max(0.62, Math.min(1.05, TROPHY_HEIGHT[trophyShape(name)] / 0.29));
}

export default function OurTrophy({ name, height, className, style }: { name: string; height: number; className?: string; style?: CSSProperties }) {
  const { body, half, tall, shape } = trophySvg(name, `ot${useId().replace(/[^\w-]/g, "")}`);
  return (
    <svg className={className} style={style} height={height} width={(height * 2 * half) / tall} viewBox={`${-half} 0 ${2 * half} ${tall}`}
      role="img" aria-label={name} data-our-trophy={shape} dangerouslySetInnerHTML={{ __html: body }} />
  );
}
