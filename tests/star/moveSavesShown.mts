/** The save-code box (card D9): hidden on the website, shown in the phone app and when play without sign-in is on. */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };
delete process.env.NEXT_PUBLIC_GUEST_ACCOUNTS; delete process.env.NEXT_PUBLIC_KIB_APP;
const web = await import("../../lib/star/moveSavesShown");
check(web.moveSavesShown() === web.PHONE_APP_OUT, "the website: only once the phone app is out");
check(web.moveSavesWords({ packed: false, guests: false }).title === "Take a career to the phone app", "the name");
check(web.moveSavesWords({ packed: true, guests: false }).title !== web.moveSavesWords({ packed: false, guests: false }).title, "in the app it is about bringing one in");
process.env.NEXT_PUBLIC_GUEST_ACCOUNTS = "on";
check(web.moveSavesShown() === true, "play without Google sign-in opens: shown");
if (problems.length) { console.error("FAIL"); for (const x of problems) console.error("  ✗ " + x); process.exit(1); }
console.log("PASS — the save code shows only where it is needed");
