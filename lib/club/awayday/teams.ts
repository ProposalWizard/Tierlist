/** The two fives. Every skill is 0 to 100, shown on screen only as a bar. */
export interface Skills { pace: number; pass: number; shot: number; tackle: number; keep: number }
export interface Footballer { id: string; name: string; short: string; role: string; good: string; skills: Skills; keeper?: true }
const f = (id: string, name: string, short: string, role: string, good: string, pace: number, pass: number, shot: number, tackle: number, keep: number, keeper?: true): Footballer => ({ id, name, short, role, good, skills: { pace, pass, shot, tackle, keep }, keeper });
/** Yours, in the order they run: the keeper last, so the back of the line matters too. */
export const MINE: Footballer[] = [
  f("dax", "Dax Merrow", "Merrow", "Striker", "Shooting", 72, 58, 86, 34, 20),
  f("ike", "Ike Tolland", "Tolland", "Winger", "Speed", 90, 66, 66, 38, 18),
  f("sol", "Sol Penrice", "Penrice", "Playmaker", "Passing", 60, 88, 68, 50, 22),
  f("bram", "Bram Okoro", "Okoro", "Stopper", "Tackling", 58, 56, 46, 86, 30),
  f("wil", "Wil Hask", "Hask", "Keeper", "Saves", 50, 52, 36, 44, 84, true),
];
const TOWN = [["Rook", "Lund", "Vane", "Marsh", "Pike"], ["Cole", "Aske", "Drum", "Flint", "Stone"], ["Fern", "Hale", "Birk", "Moss", "Reed"]];
/** Theirs, trained by the owner of the ground: one keeper and four who hunt and attack. */
export const THEIRS = (ground: number): Footballer[] => { const n = TOWN[ground % TOWN.length], up = (ground % 3) * 3; return [
  f("t0", n[0], n[0], "Striker", "Shooting", 66 + up, 62, 70 + up, 44, 10), f("t1", n[1], n[1], "Winger", "Speed", 76 + up, 60, 60, 46, 10),
  f("t2", n[2], n[2], "Playmaker", "Passing", 60, 74 + up, 60, 58, 10), f("t3", n[3], n[3], "Stopper", "Tackling", 58, 54, 44, 72 + up, 10), f("t4", n[4], n[4], "Keeper", "Saves", 48, 50, 30, 40, 66 + up, true) ]; };
