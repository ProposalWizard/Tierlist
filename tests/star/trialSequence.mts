import {
  startTrial, recordStage, nextStage, trialComplete, trialScore, noteReload,
  TRIAL_STAGES, difficultyFor, type TrialProgress,
} from "../../lib/star/trial";

/**
 * WALKING A WHOLE TRIAL, AND CLOSING THE APP IN THE MIDDLE OF IT.
 *
 * The sequencer itself is a React component and cannot be run here. What CAN
 * be run — and is the part that would actually cost somebody their opening —
 * is the state it moves through: does a trial played start to finish arrive at
 * a real score, and does closing the app at every possible point leave you
 * exactly where you were rather than back at the beginning or further on?
 *
 * The old five-a-side stage left the trial on 1 Oct 2026 and the game itself was
 * deleted in card M58 (Dec 2026). Old saves holding its result or a half-played
 * match are covered in trial.mts and trialDev.mts.
 */

const problems: string[] = [];
const check = (ok: boolean, what: string) => { if (!ok) problems.push(what); };

// ── A trial played start to finish arrives at a real number ─────────────
{
  let t = startTrial(1234);
  for (const stage of TRIAL_STAGES) {
    check(nextStage(t) === stage, `the sequencer offers ${stage} when it should`);
    t = recordStage(t, stage, 0.65);
    check(!!t.results[stage], `${stage} is written the moment it is decided`);
  }
  check(trialComplete(t), "the trial finishes");
  const score = trialScore(t);
  check(score > 0 && score <= 100, `a played trial scores in range, got ${score}`);
}

// ── Closing the app between stages costs nothing ────────────────────────
{
  // At every possible point, save, reload, and carry on. The result must be
  // the same trial, resuming at the same stage.
  for (let stopAfter = 0; stopAfter <= TRIAL_STAGES.length; stopAfter++) {
    let t = startTrial(55);
    for (let i = 0; i < stopAfter; i++) t = recordStage(t, TRIAL_STAGES[i], 0.7);

    const saved = JSON.parse(JSON.stringify(t)) as TrialProgress;
    check(JSON.stringify(saved) === JSON.stringify(t), `stopped after ${stopAfter}: the trial survives being saved`);
    check(
      nextStage(saved) === (stopAfter < TRIAL_STAGES.length ? TRIAL_STAGES[stopAfter] : null),
      `stopped after ${stopAfter}: it resumes at the right stage`,
    );
    // Every result already earned is still there, with the same score.
    for (let i = 0; i < stopAfter; i++) {
      check(
        saved.results[TRIAL_STAGES[i]]?.score === t.results[TRIAL_STAGES[i]]?.score,
        `stopped after ${stopAfter}: ${TRIAL_STAGES[i]} kept its score`,
      );
    }
  }
}

// ── …and a finished stage can never be replayed for a better score ──────
{
  let t = recordStage(startTrial(7), "penalties", 0.2);
  const bad = t.results.penalties!.score;
  // Close the app, come back, play it brilliantly.
  t = noteReload(JSON.parse(JSON.stringify(t)) as TrialProgress);
  t = recordStage(t, "penalties", 1);
  check(t.results.penalties!.score === bad, "a bad stage stays bad however many times you re-open the app");
  check(nextStage(t) === TRIAL_STAGES[0], "…and you carry on from the next stage, not that one");
}

// ── A stage's quality is worth the same on any afternoon ────────────────
//
// The same afternoon at two difficulties. It is worth essentially the same
// either way, by design: difficulty decides how hard that quality was to
// produce (every drill ladder reads `difficultyFor`), not what it is worth once
// produced. What is left in the score is a few points of tie-break; the "you
// did that on a hard day" story is told in words on the result card, off the
// stored difficulty. (Was played through the five-a-side's own score until that
// game was deleted, card M58; now read off every stage the trial has.)
{
  const flat = Object.fromEntries(TRIAL_STAGES.map(s => [s, 0])) as never;
  const easyTrial = { ...startTrial(4), baseDifficulty: 0.05, stageRolls: flat };
  const hardTrial = { ...startTrial(4), baseDifficulty: 0.95, stageRolls: flat };
  for (const stage of TRIAL_STAGES) {
    const easyScore = recordStage(easyTrial, stage, 1).results[stage]!.score;
    const hard = recordStage(hardTrial, stage, 1).results[stage]!;
    check(
      hard.score >= easyScore,
      `the same ${stage} is never worth LESS on a hard afternoon (${hard.score}) than an easy one (${easyScore})`,
    );
    check(
      hard.score - easyScore <= 6,
      `…and no longer worth dramatically more either (${hard.score} vs ${easyScore})`,
    );
    // The part that actually matters: a great stage is a great score on ANY
    // afternoon. It used to top out at 70 on the kindest roll.
    check(
      Math.min(easyScore, hard.score) >= 90,
      `a near-perfect ${stage} should score like one whatever was rolled (${easyScore}/${hard.score})`,
    );
    check(
      difficultyFor(hardTrial, stage) > 0.9,
      "…and the afternoon it was played on is still recorded, for the words on the card",
    );
  }
}

// ── An abandoned trial is not a zero, and not a full one ────────────────
{
  const abandoned = TRIAL_STAGES.slice(0, 2).reduce((t, s) => recordStage(t, s, 0.9), startTrial(6));
  const full = TRIAL_STAGES.reduce((t, s) => recordStage(t, s, 0.9), startTrial(6));
  check(trialScore(abandoned) > 0, "two stages played well is worth something");
  check(trialScore(abandoned) < trialScore(full), "…but less than five");
  check(!trialComplete(abandoned), "and the trial knows it is not finished");
}

if (problems.length) {
  console.log("FAIL");
  for (const p of problems) console.log("  ✗ " + p);
  process.exit(1);
}
console.log("PASS  a trial can be closed at any point and picked up exactly where it was, and never replayed for a better score");
