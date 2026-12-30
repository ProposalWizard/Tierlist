/** The clean look (30 Dec 2026): `?clean` in the address shows it. Off for everybody else until Mikey says so. */
export const CLEAN = typeof location !== "undefined" && new URLSearchParams(location.search).has("clean");
/** The files of shapes that have been made again without mottling and with crisp colours (tools/mb/art, NEAT=1). */
const AGAIN = new Set(["foes", "sea", "ember", "castle", "bosses", "bosses2", "props", "things"]);
export const neat = (file: string) => (!CLEAN ? file : AGAIN.has(file) ? `${file}_c` : file.replace(/^(gear|ride)(\d)$/, "$1_c$2"));
