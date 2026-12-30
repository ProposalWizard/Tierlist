/**
 * The test switches go back to normal for a player, once, and never for the team or on a guess (card E4).
 *   npx tsx tests/star/teamSwitches.mts
 */
const store = new Map<string, string>();
(globalThis as Record<string, unknown>).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, String(v)), removeItem: (k: string) => void store.delete(k) };
const { resetTeamSwitchesOnce, TEAM_SWITCHES_KEY } = await import("../../lib/star/teamSwitches");
const { fhrOn } = await import("../../lib/star/fhr/toggle");
const { newChancesOn } = await import("../../lib/star/newChances");
const { realMomentsOn } = await import("../../lib/star/fhr/realMomentToggle");
const { camHeightTest, setCamHeightTest } = await import("../../lib/star/style3d/camZoom");
const { setTransitionsOn, TRANSITIONS_KEY } = await import("../../lib/star/transitions/flag");
const { afterPassMode, setAfterPassMode } = await import("../../lib/star/afterPass");
let bad = 0;
const check = (ok: boolean, why: string) => { if (!ok) { bad++; console.log("FAIL", why); } };
const change = () => { store.set("star-fhr", "off"); store.set("star-chances-mode", "old"); store.set("star-real-moment-highlights", "off"); setCamHeightTest(12); setTransitionsOn(true); setAfterPassMode("stick"); };

change();
// Card M67: the rebuild, its chances and real moments are the match; an Off left on a phone is ignored.
check(fhrOn() && newChancesOn() && realMomentsOn(), "an old switch on a phone still turns part of the match off");
check(!(await resetTeamSwitchesOnce(async () => false)), "ran for the team, or before the server answered");
check(camHeightTest() === 12 && !store.has(TEAM_SWITCHES_KEY), "the team's own switches were touched");
check(await resetTeamSwitchesOnce(async () => true), "did not run for a player");
check(camHeightTest() === 0 && store.get(TRANSITIONS_KEY) === "off", "a test switch is still changed");
check(afterPassMode() === "stick", "After you pass is a real choice and must be kept");
change();
check(!(await resetTeamSwitchesOnce(async () => true)) && camHeightTest() === 12, "ran twice on one phone");
if (bad) process.exit(1);
console.log("teamSwitches: players back on normal once, the team and After you pass left alone");
