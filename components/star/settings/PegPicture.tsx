"use client";

/** Your shirt on its peg: the picture of Your player in Settings (card C4). */
import type { Place } from "@/lib/star/myCareers/cards";
import { paintPeg, roomOf } from "@/lib/star/myCareers/paintPeg";
import { keyOf, kitOfPlace, shirtName, stageOfPlace, usePainted } from "../careers/pictures";

export function PegPicture({ p }: { p: Place }) {
  const [box, ready] = usePainted((block) => paintPeg({ room: roomOf(stageOfPlace(p)), kit: kitOfPlace(p), name: shirtName(p), number: p.career?.squadNumber ?? null, block }), keyOf(p));
  return <div ref={box} className="yc-pic" data-ready={ready ? "" : undefined} aria-hidden />;
}
