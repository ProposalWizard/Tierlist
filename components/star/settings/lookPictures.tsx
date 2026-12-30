"use client";

/**
 * Two pictures only the new Settings' looks use (card C4, still to be picked): your shirt on its peg (Picture
 * tiles) and you on your club's colours (Club colours). They were the careers page's other two looks. When C4 is picked,
 * the ones it does not use go, with lib/star/myCareers/paintPeg.ts and public/star/careers/.
 */
import type { Place } from "@/lib/star/myCareers/cards";
import { youLook } from "@/lib/star/youPicture/look";
import { useYouPicture } from "../YouPicture";
import { paintPeg, roomOf } from "@/lib/star/myCareers/paintPeg";
import { keyOf, kitOfPlace, shirtName, stageOfPlace, usePainted, youIn } from "../careers/pictures";

/** Your shirt on the peg. */
export function PegPicture({ p }: { p: Place }) {
  const [box, ready] = usePainted((block) => paintPeg({ room: roomOf(stageOfPlace(p)), kit: kitOfPlace(p), name: shirtName(p), number: p.career?.squadNumber ?? null, block }), keyOf(p));
  return <div ref={box} className="yc-pic" data-ready={ready ? "" : undefined} aria-hidden />;
}

/** You on your club's colours: your own 3D player as he is in this save (YouPicture.tsx makes him), the painted one where there is no 3D. */
export function ColoursPicture({ p }: { p: Place }) {
  const kit = kitOfPlace(p), him = useYouPicture(youLook(p.career));
  const a = kit?.a ?? "#8a6a34", b = kit?.b ?? "#3a2812";
  return (
    <div className="yc-colours" style={{ "--a": a, "--b": b } as React.CSSProperties} data-pattern={kit?.pattern ?? "plain"} aria-hidden>
      <b className="mm-display">{p.career?.squadNumber ?? ""}</b>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {him === null ? <PaintedCut p={p} /> : him !== "wait" && <img className="you-him" src={him} alt="" draggable={false} />}
    </div>
  );
}
function PaintedCut({ p }: { p: Place }) {
  const [box, ready] = usePainted(async (block) => { const r = await youIn(p, false, block); return r.front ?? r.back; }, keyOf(p));
  return <div ref={box} className="yc-cut" data-ready={ready ? "" : undefined} />;
}
