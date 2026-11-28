// Probe (not committed): with each earned gate open, how does the gate's person feel when the big beat plays?
const A = await import("../../lib/star/life/arcs.ts");
const T = await import("../../lib/star/life/talk.ts");
const BOOK = await import("../../lib/star/life/arcBook.ts");
const { freshLife } = await import("../../lib/star/life/people.ts");
const { makeInitialCareer } = await import("../../lib/star/careerFlow.ts");
const { NATIONAL_LEAGUE_CLUBS } = await import("../../lib/star/clubs.ts");
const { mulberry32 } = await import("../../lib/star/season.ts");
function career() {
  const player = { firstName: "Sam", lastName: "Carter", age: 19, skinTone: "light", club: NATIONAL_LEAGUE_CLUBS[2], clubBadge: null, position: "ST", nationality: "England", startYear: 2027 } as any;
  const c = makeInitialCareer(player, [...NATIONAL_LEAGUE_CLUBS], "national_league");
  const squad = c.squad.map((p: any, i: number) => ({ ...p, age: [17, 29, 24, 31, 21, 26, 18, 33, 23, 27, 20, 25, 19, 30, 22, 28, 32, 24, 26, 21][i % 20], overall: 60 }));
  return { ...c, squad, season: 1, week: 12, energy: 80, weekActions: 3, money: 50_000, skills: { ...c.skills, technique: 70 } } as any;
}
const ONLY = process.env.ARC;
for (const arc of BOOK.ARCS.filter((a) => a.shape?.gate && (!ONLY || a.id === ONLY))) {
  const g = arc.shape!.gate!;
  const keep = g.needs; g.needs = [];
  const slot = keep[0].split(".")[0];
  const feelKey = /respect/.test(keep.join()) ? "r" : "b";
  const seen: number[] = []; const kn: number[] = [];
  for (let seed = 0; seed < 24; seed++) {
    const r = mulberry32(5000 + seed * 131 + arc.id.length * 7);
    const pick = (n: number) => (seed % 3 === 0 ? 0 : seed % 3 === 1 ? n - 1 : Math.floor(r() * n));
    let c = career();
    if (seed % 2 === 1) c = { ...c, girlfriend: { name: "Jess Moore", happiness: 60, gifts: 0 } };
    const life = freshLife();
    life.arcs = Object.fromEntries(BOOK.ALL_ARCS.filter((a) => a.id !== arc.id).map((a) => [a.id, { at: 0, club: c.player.club, cast: {}, v: {}, k: {}, f: {}, s: {}, done: "x" }]));
    c = { ...c, life };
    const facts = () => ({ lastRating: 7, lastGoals: r() < 0.35 ? 1 : 0, lastWon: r() < 0.45, lastLost: r() < 0.35 });
    const take = (cc: any, res: any) => {
      for (const sc of [...res.screens, ...res.offers]) {
        if (sc.beat === g.beat) { const id = A.arcsOf(cc)[arc.id].cast[slot]; const p = cc.life.people[id]; if (p) { seen.push(p.b * 1000 + p.r); kn.push(Math.floor((A.lifeWeek ? 0 : 0) + ((cc.season - 1) * 50 + cc.week - p.s) / 50)); } }
        const a = T.autoBeat(cc, sc.arc, sc.beat, { rng: r, pick }); if (a) cc = a.career;
      }
      return cc;
    };
    const first = arc.beats[0].event.trigger.when[0];
    let m = A.arcMoment(c, first as never, { rng: r, facts: facts(), force: arc.id }); c = take(m.career, m);
    for (let guard = 0; guard < 8 * 46; guard++) {
      const d = A.arcsOf(c)[arc.id]; if (!d || (d.done && !Object.keys(d.s).length && !d.o)) break;
      let week = c.week + 1, season = c.season;
      if (week > 46) { m = A.arcMoment({ ...c, week: 46 }, "season-end", { rng: r, facts: facts() }); c = take(m.career, m); week = 1; season++; c = { ...c, player: { ...c.player, age: c.player.age + 1 } }; }
      c = { ...c, week, season, weekActions: 3, energy: 80 };
      const f = facts();
      for (const mo of ["walkout", "after-match", "arrive:training", "home:evening"]) { m = A.arcMoment(c, mo as never, { rng: r, facts: f }); c = take(m.career, m); }
      c = A.endOfDay(c, r).career;
    }
  }
  g.needs = keep;
  const q = (xs: number[]) => { xs.sort((a, b) => a - b); const f = (t: number) => xs.length ? xs[Math.floor(t * (xs.length - 1))] : "-"; return `${f(.25)}/${f(.5)}/${f(.75)}/${f(1)}`; };
  console.log(`${arc.id.padEnd(22)} n=${seen.length} bond ${q(seen.map((x) => Math.floor(x / 1000)))} resp ${q(seen.map((x) => x % 1000))}  gate: ${keep.join(" · ")}`);
}
