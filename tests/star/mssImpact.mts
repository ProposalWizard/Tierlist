import { SHAKE_S, shakeAmount } from "../../lib/star/style3d/mss/impact";

/** MSS KICK IMPACT (Mikey, 4 Dec 2026): the shake is small, strongest at the strike, gone by SHAKE_S, stronger for a harder strike. */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
check(shakeAmount(0, 1) > shakeAmount(SHAKE_S / 2, 1) && shakeAmount(SHAKE_S / 2, 1) > 0, "it fades");
check(shakeAmount(SHAKE_S, 1) === 0 && shakeAmount(1, 1) === 0 && shakeAmount(-0.1, 1) === 0, "it is gone after the shake and not before the strike");
check(shakeAmount(0, 1) > shakeAmount(0, 0.3), "a harder strike shakes more");
check(shakeAmount(0, 1) <= 0.1, "never more than 10 cm");
if (problems.length) { console.error("FAIL mssImpact\n- " + problems.join("\n- ")); process.exit(1); }
console.log("PASS mssImpact (a small shake that fades)");
