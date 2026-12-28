/**
 * lib/draft/shortName.ts: the surname shown on Draft cards, pitches and goal lines.
 * Taking only the last word turned "K. De Bruyne" into "Bruyne" and "V. van Dijk"
 * into "Dijk" (seen in a simulated season, 24 Nov 2026). The rule itself lives in
 * lib/surname.ts, shared with Star Career.
 */
export { surnameOf as shortName } from "../surname";
