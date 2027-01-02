/** What the game is called on screen. The one place to change it: the name is not settled. The address (/cup-run), the folders and the saves keep the old word. */
export const GAME_NAME = "Cup Run", /** how the front page breaks it over two lines */ NAME_LINES = ["Cup", "Run"] as const, NAME_LINE = "Small club. Giant cup.";
/** How big the other side is: 1 in the first round, towering in the final. Only for the eye. */
export const sizeOf = (round: number, match: number) => 1 + ((Math.max(1, Math.min(8, round)) - 1) / 7) ** 1.25 * 0.62 + (match === 2 ? 0.07 : 0);
