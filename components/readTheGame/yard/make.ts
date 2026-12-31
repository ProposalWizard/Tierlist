import type { YardQ } from "@/lib/readTheGame/yard/quiz";
import { Bend, Bounce, Land, Trick, Which, type Play } from "./play";
import { Flag, Line, Name, Pen, Skill, Tackle } from "./people";
import type { Yard } from "./yard";
/** Builds the round for a question and puts it in the yard. */
export function make(y: Yard, q: YardQ, fast = false): Play {
  const C = { trick: Trick, which: Which, land: Land, bend: Bend, bounce: Bounce, pen: Pen, skill: Skill, name: Name, tackle: Tackle, line: Line, flag: Flag }[q.k] as unknown as new (y: Yard, q: YardQ, fast: boolean) => Play; return new C(y, q, fast);
}
