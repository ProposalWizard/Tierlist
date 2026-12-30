/**
 * THE HALL OF FAME: THE ONE SWITCH (card E5; Harry, 30 Dec 2026: "This dead 2d golden ball has to go, the whole hall of
 * fame could look way better - need options"). Three halls to pick from on /star-hall-dev:
 *
 *   museum  a hall you walk through in 3D: each legend stands on his own plinth, his trophies in the case in front of him
 *   wall    a wall of giant framed shirts under their own lamps, each man in front of his number
 *   cards   thick gold cards you can turn: him on the front, his numbers on the back
 *
 * null = the game keeps the Hall it has today (HallOfFame.tsx). To switch the game over, this one line changes. Nothing
 * about how a finished career is stored changes with it.
 */
export type HallLook = "museum" | "wall" | "cards";
export const HALL_LOOKS: { id: HallLook; label: string }[] = [
  { id: "museum", label: "The museum" }, { id: "wall", label: "The shirt wall" }, { id: "cards", label: "The gold cards" },
];

export const HALL_LOOK: HallLook | null = null;
