import { parseMode, resolveMode, canPlayGame, modeLocksGame, heroButton, cleanLink, storeWords, cleanWaveSize, placesLine, LAUNCH_MODES, MODE_WORDS, LOCK_PAGES, LOCK_PAGE_KEYS, cleanLockPage, PICKED_PAGES, LOCK_MIX, rollLockPage } from "../../lib/beta/launchMode";

/** The launch switch (Harry, 28 Nov 2026): parsing, where the mode comes from, who may play, the home button. */
const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

check(parseMode("closed_beta") === "closed_beta", "plain value");
check(parseMode(" Closed-Beta ") === "closed_beta", "case, spaces, hyphens forgiven");
check(parseMode("coming soon") === "coming_soon", "space → underscore");
check(parseMode("nope") === null && parseMode(3) === null && parseMode(null) === null, "junk → null");

check(resolveMode(null, undefined) === "live", "nothing set → live (today's site)");
check(resolveMode(undefined, "closed_beta") === "closed_beta", "env var when no row");
check(resolveMode("open_beta", "closed_beta") === "open_beta", "the row beats the env var");
check(resolveMode("garbage", "coming_soon") === "coming_soon", "a bad row falls back to the env var");

const anon = { signedIn: false, role: "player" as const, invited: false };
const queued = { signedIn: true, role: "player" as const, invited: false };
const invited = { signedIn: true, role: "player" as const, invited: true };
const tester = { signedIn: true, role: "tester" as const, invited: false };
const admin = { signedIn: true, role: "admin" as const, invited: false };
for (const p of [anon, queued, invited, tester, admin]) {
  check(canPlayGame("live", p), "live: everyone");
  check(canPlayGame("open_beta", p), "open beta: everyone");
}
check(!canPlayGame("coming_soon", anon) && !canPlayGame("coming_soon", invited), "coming soon: players locked, even invited");
check(canPlayGame("coming_soon", tester) && canPlayGame("coming_soon", admin), "coming soon: team passes");
check(!canPlayGame("closed_beta", anon) && !canPlayGame("closed_beta", queued), "closed beta: not invited → locked");
check(canPlayGame("closed_beta", invited) && canPlayGame("closed_beta", tester) && canPlayGame("closed_beta", admin), "closed beta: invited + team pass");
check(!canPlayGame("closed_beta", { signedIn: false, role: "player", invited: true }), "closed beta: invited but signed out → locked");

check(modeLocksGame("coming_soon") && modeLocksGame("closed_beta") && !modeLocksGame("live") && !modeLocksGame("open_beta"), "which modes lock");
check(heroButton("live", "/g").href === "/g" && heroButton("live", "/g").label === "Play now", "live hero");
check(heroButton("open_beta", "/g").label === "Open beta: play now" && heroButton("open_beta", "/g").href === "/g" && heroButton("open_beta", "/g").kind === "play", "open beta hero plays");
check(/Sign in/.test(heroButton("open_beta", "/g").line) && !/sign in/i.test(heroButton("open_beta", "/g", true).line), "open beta: with guest play on, nobody is told to sign in");
check(heroButton("coming_soon", "/g").label.startsWith("Coming soon") && heroButton("coming_soon", "/g").href === "/beta", "coming soon hero");
check(heroButton("closed_beta", "/g").label.startsWith("Closed beta") && heroButton("closed_beta", "/g").href === "/beta", "closed beta hero");
for (const m of LAUNCH_MODES) check((m === "live" ? heroButton(m, "/g").tag === "" : !!heroButton(m, "/g").tag) && !!heroButton(m, "/g").line, `hero tag and line for ${m}`);
check(cleanWaveSize("40") === 40 && cleanWaveSize(0) === 25 && cleanWaveSize("x") === 25 && cleanWaveSize(9999) === 500, "wave size: a whole number 1 to 500, else 25");
check(placesLine("closed_beta", 25) === "25 places in the next wave" && placesLine("coming_soon", 1) === "1 place in the first wave", "places line");

// The page people land on (card A1, 28 Dec 2026): "0" or junk = today's page.
check(cleanLockPage("3") === "3" && cleanLockPage("0") === null && cleanLockPage(undefined) === null && cleanLockPage("9") === null, "lock page: a page, else today's");
check(cleanLockPage("2") === null && !LOCK_PAGES.some((p) => p.slug === "letter"), "the trial letter is gone");
check(PICKED_PAGES.coming_soon === LOCK_MIX && PICKED_PAGES.closed_beta === LOCK_MIX && cleanLockPage("mix") === LOCK_MIX, "no row: the trailer or One kick, at random, in both");
{ let t = 0; for (let i = 0; i < 1000; i++) { const p = rollLockPage(LOCK_MIX); if (p === "3") t++; else if (p !== "4") t = -9999; }
  check(t > 400 && t < 600 && rollLockPage(LOCK_MIX, 1) === "4" && rollLockPage("1") === "1" && rollLockPage(null) === null, `at random: about half each (${t} trailers in 1,000)`); }
check(new Set(LOCK_PAGES.map((p) => p.source)).size === 3 && LOCK_PAGES.every((p) => p.source.length <= 40) && LOCK_PAGE_KEYS.coming_soon !== LOCK_PAGE_KEYS.closed_beta, "lock pages: own source each, own row per mode");

// The app links (Harry, 5 Dec 2026): https only, nothing else ever reaches the home.
check(cleanLink(" https://testflight.apple.com/join/abc ") === "https://testflight.apple.com/join/abc", "a real link, trimmed");
check(cleanLink("http://example.com") === null && cleanLink("javascript:alert(1)") === null, "only https");
check(cleanLink("") === null && cleanLink(null) === null && cleanLink("https://a b.com") === null && cleanLink("https://localhost") === null, "junk → null");
check(storeWords("live", true) === "Get it here" && storeWords("open_beta", true) === "Get the beta app" && storeWords("closed_beta", false) === "Coming soon", "store words");
for (const m of LAUNCH_MODES) check(!!MODE_WORDS[m]?.name && MODE_WORDS[m].detail.length > 0, `words for ${m}`);

if (problems.length) { console.error(`launchMode: ${problems.length} problem(s)\n - ${problems.join("\n - ")}`); process.exit(1); }
console.log("launchMode: all checks passed");
