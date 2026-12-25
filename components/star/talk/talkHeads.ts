/**
 * WHERE THE HEADS ARE ON THE SCREEN (Harry, 25 Dec 2026: "a speech bubble by the speaker's head"): each head of a 3D
 * scene, put through its camera, in CSS px from the picture's top left. The talk screen asks every frame. The sums are
 * in lib/star/life/talkHeads.ts.
 */
import { headOnScreen, type HeadSeen, type HeadSource } from "@/lib/star/life/talkHeads";
import type { HeadOnStage } from "./talkText";

export * from "@/lib/star/life/talkHeads";

/** Everybody's head on the picture (the checker reads it too). */
export const headsSeen = (s: HeadSource, el: HTMLElement, ids: string[]): HeadSeen[] =>
  ids.map((id) => headOnScreen(s, el.clientWidth, el.clientHeight, id)).filter((x): x is HeadSeen => !!x);

/** For TalkStage.headOf: this person's head, and every other face in shot (the words keep off those too; the back of
 *  a head is not a face). */
export function headsOnScreen(s: HeadSource, el: HTMLElement, cast: () => string[]): (who: string) => HeadOnStage | null {
  return (who) => {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return null;
    const me = headOnScreen(s, w, h, who);
    if (!me) return null;
    const others = headsSeen(s, el, cast().filter((id) => id !== who)).filter((x) => x.face > -0.15 && x.x > -x.r && x.x < w + x.r && x.y > -x.r && x.y < h + x.r);
    return { x: me.x, y: me.y, r: me.r, others };
  };
}
