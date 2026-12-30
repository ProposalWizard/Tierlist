/** Sound is asked once, of a new player only (X34), and music stays off until somebody says yes (Mikey, 21 Oct 2026). */
import { soundAskDue } from "../../lib/star/soundAsk";
import { gameMusicOn } from "../../lib/star/gameMusic";
let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) { bad++; console.log("FAIL", what); } };
const first = { careers: 0, music: null, sfx: null, driven: false };
check(soundAskDue(first), "a new player is asked");
for (const said of ["on", "off"]) {
  check(!soundAskDue({ ...first, music: said, sfx: said }), `answered ${said}: never again`);
  check(!soundAskDue({ ...first, music: said }), `the menu's music button used (${said}): not asked`);
  check(!soundAskDue({ ...first, sfx: said }), `Settings' sound used (${said}): not asked`);
}
check(!soundAskDue({ ...first, careers: 1 }), "somebody with a career is not asked");
check(!soundAskDue({ ...first, driven: true }), "a driven browser is not stopped by the card");
check(gameMusicOn() === false, "music is off until somebody says yes");
console.log(bad ? `${bad} FAILED` : "soundAsk ok");
process.exit(bad ? 1 : 0);
