# One VO take per cut. Each line = (id, spoken text). Shared body + a cut-specific ending.
HOOK_LOSS=[("q","Could Man United keep a clean sheet against a team with no players?")]
HOOK_WIN=[("q","United finally won. Can they beat a team with no players?")]
BODY=[
("noshow","The opposition do not show up."),
("nostriker","No striker."),
("nomid","No midfield."),
("nokeeper","No keeper."),
("nosub","Not even a sub."),
("eleven","United still have eleven players, ninety minutes, and one simple job."),
("concede","Do not concede."),
("tenmin","For ten minutes, everything goes exactly as planned,"),
("nobody","mostly because there is nobody there."),
("playout","Then United decide to play out from the back."),
("cb","One centre-back passes across his own box."),
("touch","The keeper takes an unnecessary touch,"),
("point","and suddenly three players are pointing at spaces that no opponent is actually occupying."),
("dorgu","Dorgu pushes forward."),
("why","Nobody knows why."),
("zirk","Zirkzee drops back to help."),
("asked","Nobody asked him to."),
("backpass","Bruno plays a back pass towards goal."),
("clear","The keeper gets there and clears it straight into his own captain."),
("loose","The ball drops loose inside the six-yard box."),
("still","There is still nobody attacking."),
("panic","United panic anyway."),
("hits","One clearance hits another defender."),
("rolls","The rebound rolls slowly towards the goal line."),
("watch","Everybody watches it."),
]
END={
"loss":[("getsthere","Nobody gets there."),("score","Manchester United, nil. Nobody, one."),
 ("deeper","United immediately drop ten yards deeper,"),("defeat","and spend the final twenty-three minutes seeing out the defeat."),
 ("tonight","Tonight, at Newcastle, they did not need the help."),("follow","Follow for more.")],
"draw":[("getsthere","Zirkzee gets there. With his face."),("score","Manchester United, nil. Nobody, nil."),
 ("deeper","United immediately drop ten yards deeper,"),("defeat","and spend the final twenty-three minutes protecting the point."),
 ("tonight","Tonight, at Newcastle, they managed exactly the same."),("follow","Follow for more.")],
"win":[("getsthere","Nobody gets there. It stops right on the line."),("lump","Bruno lumps it forward. It rolls all the way into the empty net."),
 ("score","Manchester United, one. Nobody, nil."),
 ("deeper","United immediately drop ten yards deeper,"),("defeat","and spend the final twenty-three minutes hanging on against nobody."),
 ("tonight","Tonight, at Newcastle, it was just as convincing."),("follow","Follow for more.")],
}
def lines(cut):
    return (HOOK_WIN if cut=="win" else HOOK_LOSS)+BODY+END[cut]
