/** Under a YouTube video on Edits: the shorts that belong to it, each one tap away. */
import { Link } from "wouter";
import { STAGE_NAMES } from "../../../../shared/lists";
import type { VideoCard } from "../../../../shared/types";
import { StageMark, Thumb } from "../../kit";
import css from "./edits.module.css";

/** How high the row is, with the space above it. The wall works out a card's height before it is drawn. */
export const KIDS = 60;
export function Kids({ of, all, w }: { of: VideoCard; all: readonly VideoCard[]; w: number }) {
  const most = Math.max(1, Math.floor((w + 8) / 116)), show = all.length > most ? all.slice(0, most - 1) : all, rest = all.length - show.length;
  return (
    <span className={css.kids} role="group" aria-label={`Shorts of ${of.code}`}>
      {show.map((x) => <Link key={x.id} href={`/video/${x.id}?tab=review`} title={`${x.code} ${x.title}`} aria-label={`Short ${x.code} ${x.title}, ${STAGE_NAMES[x.stage]}`}><Thumb src={x.poster} title={x.title} kind={x.kind} words={false} /><span><b>{x.code}</b><StageMark stage={x.stage} /></span></Link>)}
      {rest > 0 && <Link href={`/video/${of.id}?tab=review`} aria-label={`${rest} more shorts of ${of.code}`} data-more>+{rest}</Link>}
    </span>
  );
}
