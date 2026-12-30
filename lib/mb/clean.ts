/** The clean look (30 Dec 2026), on for everybody since Mikey said "Put it live". `?old` in the address shows the look before it. */
export const CLEAN = typeof location === "undefined" || !new URLSearchParams(location.search).has("old");
/** The files of shapes that have been made again without mottling and with crisp colours (tools/mb/art, NEAT=1). */
const AGAIN = new Set(["foes", "sea", "ember", "castle", "bosses", "bosses2", "props", "things"]);
export const neat = (file: string) => (!CLEAN ? file : AGAIN.has(file) ? `${file}_c` : file.replace(/^(gear|ride)(\d)$/, "$1_c$2"));
