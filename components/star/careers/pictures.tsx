"use client";

/** The pictures on the career cards, painted once each: you at your ground, your shirt on its peg, you on your colours. */
import { useEffect, useRef, useState, type RefObject } from "react";
import { hairColourHex, skinToneHex } from "@/lib/star/playerIdentity";
import { hairShape, kitDesign, stageOf, type KitDesign, type Stage } from "@/lib/star/menu/career/look";
import { canvas, ctxOf, paintMenu } from "@/lib/star/menu/career/paint";
import { paintPeg, roomOf, roomPicture } from "@/lib/star/myCareers/paintPeg";
import type { Place } from "@/lib/star/myCareers/cards";

export const shirtName = (p: Place) => (p.career?.player.nickname?.trim() || p.career?.player.lastName || p.name.trim().split(/\s+/).slice(-1)[0] || "");
export const stageOfPlace = (p: Place): Stage => (p.career ? stageOf(p.career, p.club) : p.club ? "top" : "new");
export const kitOfPlace = (p: Place): KitDesign | null => (p.club ? kitDesign(p.club, p.career?.clubKits) : null);

/** The letters on the shirt are the game's own capitals: wait for them, but never for ever. */
async function letters(at: HTMLElement | null): Promise<string> {
  const fam = at ? getComputedStyle(at).getPropertyValue("--font-pitch").trim() : "";
  const block = `${fam ? `${fam}, ` : ""}Impact, "Arial Narrow", sans-serif`;
  await Promise.race([document.fonts?.load(`60px ${block}`, "ABC123").catch(() => null), new Promise((r) => setTimeout(r, 2500))]);
  return block;
}

/** Paint `make` into this box and fade it in; a picture that cannot be made leaves the card's plain dark. */
function usePainted(make: (block: string) => Promise<HTMLCanvasElement | HTMLCanvasElement[]>, key: string): [RefObject<HTMLDivElement>, boolean] {
  const box = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    setReady(false);
    letters(box.current).then(make).then((c) => { if (live && box.current) { box.current.replaceChildren(...(Array.isArray(c) ? c : [c])); setReady(true); } }).catch(() => {});
    return () => { live = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return [box, ready];
}

const keyOf = (p: Place) => [p.name, p.club, p.career?.squadNumber, p.career?.hair, p.career?.player.skinTone, p.career?.player.hairColour, stageOfPlace(p), JSON.stringify(p.career?.clubKits?.[p.club ?? ""] ?? 0)].join("|");
const youIn = (p: Place, wide: boolean, block: string) => paintMenu({
  look: "you", stage: stageOfPlace(p), wide, kit: kitOfPlace(p), name: shirtName(p), number: p.career?.squadNumber ?? 9, club: p.club ?? "",
  skin: skinToneHex(p.career?.player.skinTone), hair: p.career ? hairShape(p.career) : "short", hairHex: hairColourHex(p.career?.player.hairColour), block, hand: block,
});

/** You from behind at the ground your career has reached: `wide` for a phone's long card, the tall picture for a computer; `full`: the whole wide picture, to fill a computer's screen. */
export function GroundPicture({ p, wide, full }: { p: Place; wide: boolean; full?: boolean }) {
  const [box, ready] = usePainted(async (block) => {
    const { back } = await youIn(p, wide, block);
    if (!wide || full) return back;
    // you, head to the hem of the shirt, two thirds across: the rest of the wide picture is let go
    const W = back.width, H = back.height, h = Math.round(H * 0.64), w = Math.round(h * 1.72), c = canvas(w, h);
    ctxOf(c).drawImage(back, Math.round(W * 0.4995 - w * 0.735), Math.round(H * 0.125), w, h, 0, 0, w, h);
    return c;
  }, `${keyOf(p)}|${wide}|${!!full}`);
  return <div ref={box} className="yc-pic" data-ready={ready ? "" : undefined} aria-hidden />;
}

/** Your shirt on the peg. */
export function PegPicture({ p }: { p: Place }) {
  const [box, ready] = usePainted((block) => paintPeg({ room: roomOf(stageOfPlace(p)), kit: kitOfPlace(p), name: shirtName(p), number: p.career?.squadNumber ?? null, block }), keyOf(p));
  return <div ref={box} className="yc-pic" data-ready={ready ? "" : undefined} aria-hidden />;
}
// eslint-disable-next-line @next/next/no-img-element
export const EmptyPeg = () => <img className="yc-pic" data-ready="" src={roomPicture("new")} alt="" draggable={false} />;

/** You cut out, in front of your club's colours. */
export function ColoursPicture({ p }: { p: Place }) {
  const kit = kitOfPlace(p);
  const [box, ready] = usePainted(async (block) => { const r = await youIn(p, false, block); return r.front ?? r.back; }, keyOf(p));
  const a = kit?.a ?? "#8a6a34", b = kit?.b ?? "#3a2812";
  return (
    <div className="yc-colours" style={{ "--a": a, "--b": b } as React.CSSProperties} data-pattern={kit?.pattern ?? "plain"} aria-hidden>
      <b className="mm-display">{p.career?.squadNumber ?? ""}</b>
      <div ref={box} className="yc-cut" data-ready={ready ? "" : undefined} />
    </div>
  );
}
