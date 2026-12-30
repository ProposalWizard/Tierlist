import { startNegotiation, openingRng, makeOffer, moodToFace, limitOf, type NegotiationState } from "../../lib/star/negotiation";

/**
 * NEGOTIATION — A REAL BACK-AND-FORTH, NOT A FIXED FEE.
 *
 * Requested directly: buying/selling a player should be a real negotiation
 * where you can get a better deal — or a worse one, or walk away with
 * nothing — not a single number you always just pay/receive. Checks:
 * opening anchors are genuinely away from market value in the right
 * direction, a generous offer closes fast, a stubborn lowball can make them
 * walk away, and the whole thing terminates (never loops forever).
 */

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

function seededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const MV = 10_000_000;

// ── Opening anchors are real, and away from market value in the right direction ──
{
  const rng = seededRng(1);
  const buying = startNegotiation(MV, "buying", rng);
  check(buying.theirPosition > MV, `buying: the seller opens ABOVE market value (${buying.theirPosition} vs ${MV})`);
  check(buying.yourPosition < MV, `buying: your own opening offer anchors below market value too (${buying.yourPosition})`);

  const selling = startNegotiation(MV, "selling", rng);
  check(selling.theirPosition < MV, `selling: the buyer opens BELOW market value (${selling.theirPosition} vs ${MV})`);
  check(selling.yourPosition > MV, `selling: your own asking price anchors above market value (${selling.yourPosition})`);
}

// ── A generous offer (meeting or beating their position) closes immediately ──
{
  const rng = seededRng(2);
  let state = startNegotiation(MV, "buying", rng);
  state = makeOffer(state, state.theirPosition, rng); // meet their exact ask
  check(state.status === "accepted", "buying: meeting their exact ask closes the deal");
  check(state.finalPrice !== undefined && state.finalPrice <= state.theirPosition + 1, "buying: the final price is never more than what they asked");
}

// ── Selling mirrors buying ────────────────────────────────────────────────
{
  const rng = seededRng(3);
  let state = startNegotiation(MV, "selling", rng);
  state = makeOffer(state, state.theirPosition, rng); // accept their exact offer as your ask
  check(state.status === "accepted", "selling: matching their offer as your ask closes the deal");
}

// ── The negotiation always terminates, never loops forever ─────────────
{
  for (let trial = 0; trial < 20; trial++) {
    const rng = seededRng(100 + trial);
    let state = startNegotiation(MV, "buying", rng);
    let iterations = 0;
    // Keep offering something modestly better than your last position —
    // never the generous full-meet — to force the negotiation through its
    // full round budget.
    while (state.status === "negotiating" && iterations < 50) {
      const nextOffer = Math.round(state.yourPosition + (state.theirPosition - state.yourPosition) * 0.1);
      state = makeOffer(state, nextOffer, rng);
      iterations++;
    }
    check(state.status !== "negotiating", `trial ${trial}: negotiation reaches a real conclusion within a bounded number of rounds (status=${state.status}, iterations=${iterations})`);
    check(iterations < 50, `trial ${trial}: never needed anywhere close to 50 rounds to conclude (took ${iterations})`);
  }
}

// ── Patience genuinely pays: a negotiator who concedes slowly ends up
// paying less, on average, than one who caves to their exact opening ask ──
{
  let patientTotal = 0, patientDeals = 0;
  let impatientTotal = 0, impatientDeals = 0;
  for (let trial = 0; trial < 150; trial++) {
    const rngA = seededRng(trial * 11 + 1);
    let patient = startNegotiation(MV, "buying", rngA);
    const openingAsk = patient.theirPosition;
    while (patient.status === "negotiating") {
      const nextOffer = Math.round(patient.yourPosition + (patient.theirPosition - patient.yourPosition) * 0.2);
      patient = makeOffer(patient, nextOffer, rngA);
    }
    if (patient.status === "accepted" && patient.finalPrice !== undefined) { patientTotal += patient.finalPrice; patientDeals++; }

    const rngB = seededRng(trial * 11 + 1); // same seed — same opening anchors, fair comparison
    let impatient = startNegotiation(MV, "buying", rngB);
    impatient = makeOffer(impatient, openingAsk, rngB); // cave immediately to their opening ask
    if (impatient.status === "accepted" && impatient.finalPrice !== undefined) { impatientTotal += impatient.finalPrice; impatientDeals++; }
  }
  check(patientDeals > 0 && impatientDeals > 0, "both strategies produce real completed deals to compare");
  const patientAvg = patientTotal / patientDeals;
  const impatientAvg = impatientTotal / impatientDeals;
  check(patientAvg < impatientAvg, `haggling patiently ends up cheaper on average than caving to the opening ask (${Math.round(patientAvg)} vs ${Math.round(impatientAvg)})`);
}

// ── Repeatedly lowballing (never moving) sours mood and can end in a walkout ──
{
  let sawWalkout = false;
  for (let trial = 0; trial < 100 && !sawWalkout; trial++) {
    const rng = seededRng(trial * 13 + 3);
    let state = startNegotiation(MV, "buying", rng);
    // Repeat the exact same lowball offer every round — never moving toward them.
    const stubbornOffer = state.yourPosition;
    for (let i = 0; i < 8 && state.status === "negotiating"; i++) {
      state = makeOffer(state, stubbornOffer, rng);
    }
    if (state.status === "walked_away") sawWalkout = true;
  }
  check(sawWalkout, "repeatedly refusing to concede can genuinely make the counterpart walk away, across enough trials");
}

// ── moodToFace maps to a real, distinct set of faces ────────────────────
{
  const rng = seededRng(4);
  const happy = startNegotiation(MV, "buying", rng);
  const face = moodToFace({ ...happy, moodScore: 80 });
  const angryFace = moodToFace({ ...happy, moodScore: 10 });
  const neutralFace = moodToFace({ ...happy, moodScore: 50 });
  check(face === "happy", `a high mood score reads as happy (got ${face})`);
  check(angryFace === "angry", `a low mood score reads as angry (got ${angryFace})`);
  check(neutralFace === "neutral", `a middling mood score reads as neutral (got ${neutralFace})`);
}

// ── The counterpart's own numbers are always clean, real worked examples ──
//
// Reported directly: "sixteen thousand one hundred and seventy six" read as
// oddly precise for an opening ask or a concession. Their own positions
// should always land on a real, sayable round number — never your own
// typed/preset amount, which stays exactly what you entered.
{
  let anyDirty = false;
  const dirtyExamples: number[] = [];
  const isClean = (n: number) => {
    const a = Math.abs(n);
    const step = a < 5_000 ? 100 : a < 50_000 ? 500 : a < 500_000 ? 5_000
      : a < 5_000_000 ? 50_000 : a < 50_000_000 ? 500_000 : 5_000_000;
    return n % step === 0;
  };
  for (let trial = 0; trial < 30; trial++) {
    const rng = seededRng(trial * 29 + 5);
    let state = startNegotiation(MV, trial % 2 === 0 ? "buying" : "selling", rng);
    if (!isClean(state.theirPosition)) { anyDirty = true; dirtyExamples.push(state.theirPosition); }
    for (let i = 0; i < 6 && state.status === "negotiating"; i++) {
      // A real, moving offer each round — not a stubborn repeat, so real
      // concessions actually happen and get checked too.
      const nudge = state.mode === "buying" ? state.yourPosition * 1.05 : state.yourPosition * 0.95;
      state = makeOffer(state, Math.round(nudge), rng);
      if (state.status === "negotiating" && !isClean(state.theirPosition)) { anyDirty = true; dirtyExamples.push(state.theirPosition); }
    }
  }
  check(!anyDirty, `every one of the counterpart's own numbers lands on a real, clean round figure (dirty examples: ${dirtyExamples.slice(0, 5).join(", ")})`);
}

// ── Whatever you actually offer is the real, binding number once it clears
// their ask — rebuilt 15 Sep 2026, reported directly (twice) as backwards
// the other way round: offering more than their current ask used to close
// the deal at THEIR lower position instead, which read as the game
// ignoring a real typed number ("I offered 15m, they wanted 3m, the deal
// closed at 3m — it should be what I offered"). A typed offer is now what
// you actually pay if it clears their ask — over-offering is a real choice
// with a real cost, not something the engine quietly protects you from ──
{
  const rng = seededRng(7);
  let state = startNegotiation(MV, "buying", rng);
  // Deliberately overshoot their current ask by a wide margin.
  const overshoot = state.theirPosition + 5_000_000;
  state = makeOffer(state, overshoot, rng);
  check(state.status === "accepted", "a big overshoot still closes the deal");
  check(state.finalPrice === overshoot, "…at the REAL number you actually offered, not a discounted lower price");
}

// Leo, 5 Oct 2026: a sponsor opened at ★9 a week, he asked ★1,000, and they
// came back at ★300. Mikey, same day: and no fixed rule a player can learn
// either — every counter is a roll, worse the further past their limit.
{
  const sponsor: NegotiationState = { marketValue: 11, mode: "selling", round: 0, yourPosition: 11, theirPosition: 9, moodScore: 60, status: "negotiating", log: [] };
  const limit = limitOf(sponsor);
  const tally = (ask: number) => {
    let bad = 0, overLimit = 0, wentUp = 0;
    for (let i = 0; i < 2000; i++) {
      const r = makeOffer(sponsor, ask, seededRng(100 + i));
      if (r.status === "walked_away" || r.finalOffer) bad++;
      if (r.theirPosition > limit) overLimit++;
      if (r.status === "negotiating" && !r.finalOffer && r.theirPosition > sponsor.theirPosition) wentUp++;
    }
    return { bad: bad / 2000, overLimit, wentUp: wentUp / 2000 };
  };
  const fair = tally(11), cheeky = tally(18), insult = tally(1000);
  check(fair.bad > 0.02 && fair.bad < 0.2, `a fair ask is never a sure thing, but rarely goes wrong (${(fair.bad * 100).toFixed(1)}%)`);
  check(cheeky.bad > 0.3 && cheeky.bad < 0.65, `a cheeky ask often goes wrong (${(cheeky.bad * 100).toFixed(1)}%)`);
  check(insult.bad > 0.85, `an insulting ask almost always goes wrong (${(insult.bad * 100).toFixed(1)}%)`);
  check(cheeky.wentUp > 0.25, `a cheeky ask still often gets a raise (${(cheeky.wentUp * 100).toFixed(1)}%)`);
  check(fair.overLimit + cheeky.overLimit + insult.overLimit === 0, "they never go past their limit");
  // The ★300 bug itself: no reply to ★1,000 is ever above their limit.
  // A final offer: take it or leave it.
  let fin = sponsor;
  for (let i = 0; i < 200 && !fin.finalOffer; i++) fin = makeOffer(sponsor, 1000, seededRng(900 + i));
  check(!!fin.finalOffer && fin.theirPosition <= sponsor.theirPosition, "an insult can bring a final offer no better than their last");
  check(makeOffer(fin, fin.theirPosition + 1, () => 0.5).status === "walked_away", "countering a final offer ends the talks");
  check(makeOffer(fin, fin.theirPosition, () => 0.5).status === "accepted", "accepting a final offer closes the deal");
  // Asking past their limit never closes, however many rounds.
  for (let t = 0; t < 50; t++) {
    let s = sponsor;
    const rng = seededRng(5000 + t);
    for (let i = 0; i < 10 && s.status === "negotiating" && !s.finalOffer; i++) s = makeOffer(s, 18, rng);
    if (s.status === "accepted") { check(false, "an ask past their limit closed a deal"); break; }
  }
}

// Settings and back opens the same talks on the same offer (card K20); another club or summer rolls its own.
{
  const open = (k: string) => startNegotiation(12000, "selling", openingRng(k)).theirPosition;
  check(open("7|1|AFC Bournemouth") === open("7|1|AFC Bournemouth"), "the same talks opened twice give two different first offers");
  const seen = new Set(Array.from({ length: 200 }, (_, i) => open(`7|${i}|AFC Bournemouth`)));
  check(seen.size >= 5, `200 summers give only ${seen.size} different first offers`);
  check(Array.from(seen).every(v => v < 12000), "an opening offer is at or over the fair wage");
  // And their answers (N9): close the game, open the talks again and ask for the same, and they say the same.
  const talk = (k: string) => { let s = startNegotiation(12000, "selling", openingRng(k)); for (const ask of [13500, 13000, 12600]) s = makeOffer(s, ask, openingRng(`${k}|answer ${s.round + 1}`)); return `${s.status} ${s.theirPosition} ${s.finalPrice}`; };
  const talks = Array.from({ length: 200 }, (_, i) => talk(`7|${i}|AFC Bournemouth`));
  check(talks.every((t, i) => t === talk(`7|${i}|AFC Bournemouth`)), "the same talks, asked the same way, end differently after a refresh");
  check(new Set(talks).size >= 10 && talks.some(t => t.startsWith("walked")) && talks.some(t => t.startsWith("accepted")), "the answers no longer vary from one club and summer to another");
}

if (problems.length) {
  console.log("FAIL");
  for (const p of problems) console.log(`  ✗ ${p}`);
  process.exit(1);
}
console.log("PASS — negotiations open away from fair value in the right direction, a generous offer closes fast, a deal that clears their ask genuinely closes at the real number you offered, stubbornness can genuinely blow up the deal, the counterpart's own numbers are always clean, and every negotiation reaches a real conclusion");
