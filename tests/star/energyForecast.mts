import { energyForecast, energyForecasts } from "../../lib/star/energyForecast";
import { energyPerMinute, ENERGY_FULL_MATCH_LOW, ENERGY_FULL_MATCH_MEDIUM } from "../../lib/star/energy";

/** The line under each energy button (M7): what it promises is what the match charges. */
let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) { bad++; console.error("FAIL " + what); } };

const start = energyForecasts(100, 0);
console.log("Premier League, full bar, kick-off:", start.low.text, "|", start.medium.text, "|", start.high.text);
check(start.low.text === `${100 - ENERGY_FULL_MATCH_LOW} left at 90'`, "Low from full");
check(start.medium.text === `${100 - ENERGY_FULL_MATCH_MEDIUM} left at 90'` && start.medium.tone === "low", "Medium from full");
check(/^Empty at \d+'$/.test(start.high.text) && start.high.tone === "empty", "High from full runs out");

// Charge minute by minute, as the match does, and compare.
for (const mode of ["low", "medium", "high"] as const) for (const f of [0.72, 1, 1.11]) for (const e of [20, 43, 70, 100]) for (const m of [0, 12, 45, 81]) {
  let now = e, at: number | null = null;
  for (let k = m; k < 90; k++) { now -= energyPerMinute(mode, f); if (now <= 0 && at === null) at = k + 1; }
  const said = energyForecast(e, m, mode, f).text;
  if (at !== null) { const n = Number(/Empty at (\d+)/.exec(said)?.[1]); check(Math.abs(n - at) <= 1, `${mode} f${f} from ${e} at ${m}': said ${said}, really ${at}'`); }
  else check(/ left at 90'$/.test(said) && Math.abs(parseInt(said, 10) - now) <= 0.51, `${mode} f${f} from ${e} at ${m}': said ${said}, really ${now}`);
}
check(energyForecast(0, 60, "low").text === "Empty", "an empty bar says so");
check(energyForecast(30, 92, "medium").text === "30 left", "added time");
check(energyForecast(60, 95, "medium", 1, 120).text === "43 left at 120'", "extra time looks to 120");
if (bad) process.exit(1);
console.log("PASS energy forecast");
