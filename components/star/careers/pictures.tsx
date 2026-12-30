"use client";

/**
 * The picture on a career card: your own 3D player at the ground that career has reached (YouPicture.tsx). The painted one,
 * you from behind, is for a phone that cannot run 3D.
 */
import { useEffect, useRef, useState, type RefObject } from "react";
import { hairColourHex, skinToneHex } from "@/lib/star/playerIdentity";
import { surnameOf } from "@/lib/surname";
import { hairShape, kitDesign, stageOf, type KitDesign, type Stage } from "@/lib/star/menu/career/look";
import { canvas, ctxOf, paintMenu } from "@/lib/star/menu/career/paint";
import { careerPlace, type Place } from "@/lib/star/myCareers/cards";
import type { CareerState } from "@/lib/star/types";
import YouPicture from "../YouPicture";

export const shirtName = (p: Place) => (p.career?.player.nickname?.trim() || p.career?.player.lastName || surnameOf(p.name) || "");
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
export function usePainted(make: (block: string) => Promise<HTMLCanvasElement | HTMLCanvasElement[]>, key: string): [RefObject<HTMLDivElement>, boolean] {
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

export const keyOf = (p: Place) => [p.name, p.club, p.career?.squadNumber, p.career?.hair, p.career?.player.skinTone, p.career?.player.hairColour, stageOfPlace(p), JSON.stringify(p.career?.clubKits?.[p.club ?? ""] ?? 0)].join("|");
export const youIn = (p: Place, wide: boolean, block: string) => paintMenu({
  look: "you", stage: stageOfPlace(p), wide, kit: kitOfPlace(p), name: shirtName(p), number: p.career?.squadNumber ?? 9, club: p.club ?? "",
  skin: skinToneHex(p.career?.player.skinTone), hair: p.career ? hairShape(p.career) : "short", hairHex: hairColourHex(p.career?.player.hairColour), block, hand: block,
});

/** You at your ground. `wide`: a long card (a phone); else a tall one (a computer). `full`: the whole painted ground, to fill a screen behind other things. */
export function GroundPicture({ p, wide, full }: { p: Place; wide: boolean; full?: boolean }) {
  const painted = <PaintedPicture p={p} wide={wide} full={full} />;
  return full ? painted : <YouPicture className="yc-pic" career={p.career} ground={stageOfPlace(p)} painted={painted} />;
}

/** A computer (or a tablet on its side): the three stand side by side. */
export function useWide(): boolean {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(min-width: 900px) and (min-aspect-ratio: 1/1)"), set = () => setWide(m.matches);
    set(); m.addEventListener("change", set); return () => m.removeEventListener("change", set);
  }, []);
  return wide;
}

/** You at your ground, filling the screen behind the cards. `him` false: only the ground, for a page whose cards show him. */
export function GroundBack({ p, wide, him = true }: { p: Place | null; wide: boolean; him?: boolean }) {
  return (
    <div className="kst-back" aria-hidden>
      {!p ? <span className="kst-park" /> : him ? <YouPicture className="yc-pic" career={p.career} ground={stageOfPlace(p)} painted={<GroundPicture p={p} wide={wide} full />} /> : <YouPicture className="yc-pic" career={null} ground={stageOfPlace(p)} />}
      <i className="kst-shade" />
    </div>
  );
}

/** Him at his ground across the top of a message about one career (SaveMessage `art`). */
export const YouArt = ({ career }: { career: CareerState }) => <GroundPicture p={careerPlace(0, career)} wide />;

function PaintedPicture({ p, wide, full }: { p: Place; wide: boolean; full?: boolean }) {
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

