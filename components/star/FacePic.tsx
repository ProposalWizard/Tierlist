"use client";
import ImageWithFallback from "@/components/ImageWithFallback";
import DrawnHeadChip from "./DrawnHeadChip";
import { PHOTO_FACES } from "@/lib/star/faceStyle";
import { faceOrFake } from "@/lib/star/fakeFaces";
import { kitsOf } from "@/lib/star/kits";

/** What a manager wears in a face chip: a dark suit, a white shirt. */
export const SUIT = { shirt: "#1f2937", trim: "#f8fafc" };

/**
 * A FACE ON A 2D SCREEN: use this, never an <img> of a face. Photo faces are
 * off everywhere (PHOTO_FACES, FACT-UI-015): it shows the drawn head in his
 * kit. Flip PHOTO_FACES and the photo (else his own fake face) is back.
 * `className` / `style` give the size and the ring, as they would on an <img>.
 */
export default function FacePic({ id, src, kit, club, skin, className = "", style }: {
  /** His id (or name): picks his skin and hair, the same everywhere. */
  id: string;
  src?: string | null;
  /** His colours; or give `club` for its home kit. */
  kit?: { shirt: string; trim: string };
  club?: string;
  /** Your own player's skin. */
  skin?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  if (PHOTO_FACES) return <ImageWithFallback src={faceOrFake(src, id)} fallbackSrc={faceOrFake(null, id)} alt="" className={`object-cover object-top ${className}`} style={style} />;
  const k = kit ?? (club ? kitsOf(club).home : { shirt: "#64748b", trim: "#e2e8f0" });
  return (
    <span data-drawn-face className={`block overflow-hidden ${className}`} style={style}>
      <DrawnHeadChip id={id} shirt={k.shirt} shorts={k.trim} trim={k.trim} size={96} fill skin={skin} />
    </span>
  );
}
