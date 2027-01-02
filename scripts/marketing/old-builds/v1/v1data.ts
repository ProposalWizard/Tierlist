// Version 1 on its own: no server. Club names as text only, award rivals made up.
const CLUBS = ["Arsenal", "Aston Villa", "Bournemouth", "Brentford", "Brighton", "Burnley", "Chelsea", "Crystal Palace", "Everton", "Fulham", "Leeds United", "Liverpool", "Manchester City", "Manchester United", "Newcastle United", "Nottingham Forest", "Sunderland", "Tottenham Hotspur", "West Ham United", "Wolverhampton"];
const RIVALS = ["Theo Marlow", "Luca Ferrand", "Dani Ocampo", "Sam Okoye", "Jonas Lindt", "Rui Cardeal", "Billy Hartnett", "Milan Kovar"];
export async function localFetch(what: string): Promise<{ ok: boolean; json: () => Promise<any> }> {
  const body = what === "clubs"
    ? { clubs: CLUBS.map((name) => ({ name, seasons: [2026] })) }
    : { roster: [{ name: RIVALS[CLUBS.indexOf(what) % RIVALS.length], overall: 84 + (what.length % 6) }] };
  return { ok: true, json: async () => body };
}
