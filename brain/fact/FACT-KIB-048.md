---
id: FACT-KIB-048
type: fact
client: kib
tags: [career, team, client-kib]
status: live
date: 2027-01-01
source: "Mikey, 1 Jan 2027"
summary: Pro Career's dribbling comes from Leo's game (branch leo-dribbling); one touch a stride, real touches you run after, L2 makes each stick a foot, five moves, legs bent to meet the ball. Built on branch claude/pro-career-leo-dribbling, not live until Mikey says yes.
---
Adds to FACT-KIB-028. feet.ts: the ball, the touches, the five moves (stepover, elastico, croqueta, chop, rainbow) and running after your own touch; Leo's numbers that changed are noted there. sticks.ts: Sticks reads two sticks as two feet; Swipes is the simple way (phone: quick swipe on the right, slow drag still looks round; mouse: hold F and flick; keys: arrow keys with the ball). legs.ts: where each foot goes first, then hip, knee and ankle bend to fit. session.ts: a shot takes the aim from 0.067 s before you let go, with the running taken out. Running dead straight at a man is punished in sim.ts and kicks.ts on purpose: over 80 matches each, mixing it up won 67%, mostly passing 51%, only sprinting 50% (before: 72, 53, 73). When the dribbling changes, raise FEET in online.ts so two different versions cannot play each other. Tests tests/star/live{Feet,Sticks,Kinds}.mts.
