#!/usr/bin/env python3
"""
Standalone cut-scene beats (job I, 28 Nov 2026). Harry: "cut scenes can also start outside of
conversations, relating to certain stories." A beat that IS a cut scene, with no talk: fired by a game
moment like any beat, it plays, then its one outcome lands (its effects) and the story carries on.

Shape (the checker knows it: lib/star/life/validateArcs.ts): a side beat (no "n") with "cutscene", an
event with no talk and exactly ONE choice ("Carry on."), whose outcome holds the line shown after the
scene and its effects. It waits a week or two after the story's first beat, so it plays while the story
is open, whatever was answered.

Adds a new beat only (never changes a line that is there). Safe to re-run: a story that already has
its standalone beat is left alone.

  python3 scripts/life/cutscene-standalone.py
"""
import json

# story: (cut scene, moment, who it is about (a cast slot), title, what you see, the line after)
BEATS = {
    "hundred-balls": ("cs-car-park", "arrive:training", "kitman", "The van", "Half seven. {kitman.short}'s van is already in its space by the kit room, back doors open, a net of balls on the step.", "He lifts a hand without looking up. The balls are pumped."),
    "the-chairmans-car": ("cs-car-park", "arrive:training", "chairman", "The cream car", "You pull into the car park in a thirty-year-old cream car that smells of polish. Three of the lads stop to watch you park it.", "Somebody whistles. You park it very, very slowly."),
    "derby-week": ("cs-drive-past", "arrive:training", "rival", "The grey wall", "Monday morning. You drive past the wall where your mural was. It's grey paint now, and still wet.", "You keep your eyes on the road the rest of the way in."),
    "the-walkout": ("cs-tunnel", "walkout", "neighbour", "The banner", "The tunnel. Through the mouth you can see a banner going up behind the goal: the price of a ticket, in letters a yard high.", "The lad next to you reads it out loud. Nobody laughs."),
    "the-call-up": ("cs-anthem", "walkout", "mum", "The anthem", "The anthem. Somewhere in the second tier your mum is holding up a bedsheet with your name on it in marker pen.", "You don't find her in the crowd. You don't need to."),
    "the-last-number": ("cs-tunnel", "walkout", "kid", "Your number on his back", "The academy lad's first game. He comes down the tunnel in front of you wearing your old number, a size too big.", "He doesn't look round. You make sure he doesn't see you smile."),
    "his-last-season": ("cs-tunnel", "walkout", "vet", "The last tunnel", "{vet.short} stops at the mouth of the tunnel, longer than he needs to, and touches the sign above it.", "Then he runs out like it's any other Saturday."),
    "the-statue": ("cs-park-walk", "arrive:training", "legend", "The plinth", "On the way in you see the plinth outside the main stand, empty, wrapped in tape. {legend.short} is standing in front of it with a flask.", "He raises the flask at you. You raise a hand back."),
    "the-young-lad": ("cs-dressing-room", "arrive:training", "kid", "Your peg", "You walk in and {kid.short} has set his boots out under his peg the way you set yours: left one first, laces tucked.", "He looks up to see if you noticed. You did."),
    "the-haircut": ("cs-dressing-room", "arrive:training", "kid", "The haircut", "Monday. {kid.short} walks into the dressing room with your haircut, exactly. The room goes very quiet, then very loud.", "Somebody starts a chant. He goes red to the ears."),
    "the-team-photo": ("cs-quiet-moment", "arrive:training", "mate", "The back row", "Photo day. The squad in rows on the pitch, in the cold. {mate.short} stands at the end of the back row, very straight.", "The photographer counts to three. Nobody's looking at the camera."),
    "the-snow": ("cs-car-park", "arrive:training", "groundsman", "Six inches", "Six in the morning. The car park is white and silent except for {groundsman.short}, already on the pitch with a shovel.", "You get your gloves out of the boot."),
    "the-flood": ("cs-quiet-moment", "arrive:training", "groundsman", "The brown water", "The ground is a lake. You stand at the top of the stand with the others and look at the crossbars poking out of the water.", "Nobody says anything for a long time."),
    "the-lights": ("cs-tunnel", "walkout", "groundsman", "The floodlights", "The replay. As you come out the floodlights come on one bank at a time, and the crowd cheers each one.", "{groundsman.short} is by the generator with his thumbs up."),
    "the-hard-shoulder": ("cs-drive-call", "arrive:training", "manager", "Behind the coach", "The team coach on the hard shoulder, hazards going. You're three cars behind it with two of the lads, and the gaffer's on the phone.", "You put your foot down."),
    "the-wrong-coach": ("cs-drive-past", "arrive:training", "kidfan", "The coach park", "You come out of the signing and the coach park is empty. Just the supporters' bus, engine running, faces at every window.", "Forty people start banging on the glass."),
    "the-scarf-man": ("cs-drive-past", "arrive:training", "chairman", "The pram", "On the way to the ground you pass the old man with his pram of scarves on the corner, in the rain, where he's stood for thirty years.", "He's got a plastic bag over the scarves. Not over himself."),
    "the-lucky-scarf": ("cs-tunnel", "walkout", "fan", "The seat by the tunnel", "The walk-out. In the seat by the tunnel the old man has the scarf he gave you round his own neck again, a different one, just as old.", "He taps it twice. You tap your chest."),
    "the-superfan": ("cs-tunnel", "walkout", "fan", "The calf", "Out of the tunnel. The man in the season ticket by the tunnel has his trouser leg rolled up, showing everyone your face on his calf.", "The lad next to you nearly falls over laughing."),
    "the-sign": ("cs-tunnel", "walkout", "kidfan", "The sign", "The walk-out. At the front of the stand a cardboard sign, felt pen, your name and a birthday, held up with both arms.", "You find it before you find the ball."),
    "the-wall": ("cs-drive-past", "arrive:training", "mum", "The playground wall", "You drive past your old school. Through the railings, a painter on a ladder is filling in your shirt on the playground wall.", "Your mum is standing under the ladder pointing at things."),
    "the-christmas-lights": ("cs-handshake", "home:evening", "chairman", "The lights", "The town hall steps, dark and packed. The chairman shakes your hand in front of a big red button and a man from the council.", "Three, two, one. Half the lights come on. Everybody cheers anyway."),
    "the-chip-shop-special": ("cs-drive-past", "arrive:training", "reporter", "The board", "You drive past the chip shop by the ground. On the board outside, in chalk: your name, and a battered sausage.", "There's a queue."),
    "the-coach-retires": ("cs-guard-of-honour", "season-end", "coach", "The last session", "His last session. The squad lines up at the gate either side of the path and claps {coach.short} off the training ground.", "He walks it without looking at anyone, the way he'd want."),
    "your-grandad": ("cs-quiet-moment", "home:evening", "mum", "The window", "The care home. Your grandad is at the window in his chair, a blanket on his knees, watching the car park like he's waiting for the team bus.", "He doesn't turn round. You sit with him anyway."),
    "dads-last-shift": ("cs-car-park", "arrive:training", "dad", "The works gate", "Two on a Saturday. You're parked outside the works gate when the hooter goes and the men come out, and your dad comes out last.", "He sees the car and stops. Then he walks over slower than he needs to."),
    "the-first-wage": ("cs-sofa-text", "home:evening", "mum", "The payslip", "Your first proper wage, on your phone. You read the number four times.", "Then you ring your mum."),
    "the-mascot": ("cs-bench", "walkout", "groundsman", "The badger", "Before kick-off the seven-foot badger is doing keepy-ups on the touchline, badly, and the whole stand is counting.", "Eleven. The stand goes up like it's a goal."),
    "the-groundsmans-dog": ("cs-park-walk", "arrive:training", "groundsman", "The match ball", "Across the training pitch a small old dog trots past with Saturday's match ball in its mouth, and {groundsman.short} walks behind it, not hurrying.", "He says it'll give it back when it's ready."),
    "the-rec": ("cs-park-walk", "home:evening", "dad", "The Rec", "The Rec, on a Sunday, in the rain. The goalposts you scored your first goals in, and a sign on the fence about flats.", "Your dad pulls the sign straight, like that helps."),
    "the-grass": ("cs-car-park", "arrive:training", "groundsman", "The shed light", "Half six. The only light at the training ground is {groundsman.short}'s shed, and the sprinklers going on pitch one.", "He's been here since five. He's always been here since five."),
    "grass-at-the-rec": ("cs-park-walk", "home:evening", "groundsman", "The new grass", "The council pitch on a Sunday evening. {groundsman.short} is on his knees at the far end, cutting a straight edge on grass he laid himself.", "You walk the length of it. It's better than the club's."),
    "the-collapse": ("cs-quiet-moment", "arrive:training", "mate", "The empty peg", "The dressing room in the morning. {mate.short}'s peg, his boots under it, and nobody sits next to it.", "Somebody puts his shirt on the hook. Training starts late."),
    "the-dark-week": ("cs-car-park", "arrive:training", "mate", "The parked car", "You pull in and {mate.short}'s car is there again, engine off, him in it, looking at the dashboard.", "You park in the space next to his and wait."),
    "the-long-way-back": ("cs-physio-room", "arrive:training", "physio", "Six in the morning", "Six in the morning. The pool, the bike, the knee. {physio.short} writes a number on the board, and it's one more than yesterday.", "She doesn't say well done. She doesn't have to."),
    "the-ankle": ("cs-physio-room", "arrive:training", "physio", "The ice", "The physio room. Your ankle in a bucket of ice and a clock on the wall going very slowly.", "Saturday is four days away. It feels like four weeks."),
    "the-loan-lad": ("cs-drive-call", "arrive:training", "kid", "The score", "Saturday. You check the sixth tier scores at a red light. The loan lad's side won two-one, and he scored the second.", "You ring him before the light goes green."),
    "the-other-knee": ("cs-physio-room", "arrive:training", "physio", "His room", "The academy's physio room. The lad with your knee is on the bench with his hood up, looking at the brace.", "You sit down on the other bench. Neither of you says anything yet."),
    "released": ("cs-drive-past", "arrive:training", "lad", "The bus stop", "You drive out of the training ground and the released lad is at the bus stop with his bag, in his club tracksuit for the last time.", "In the mirror he's still standing there when you turn the corner."),
    "the-lift": ("cs-drive-call", "arrive:training", "kid", "The early start", "Quarter to eight, and {kid.short} is in your passenger seat with a bag on his knee, too nervous to touch the radio.", "Halfway in he starts talking and doesn't stop."),
    "the-wages": ("cs-car-park", "arrive:training", "canteen", "The canteen shutter", "You pull in. The canteen shutter is down, and there's a handwritten sign on it about the wages.", "The lads stand round the sign in their coats."),
    "the-kit-row": ("cs-kit-room", "arrive:training", "capt", "The new shirt", "The kit room. The new shirts on the pegs, the sponsor's name across every chest, and the kit man won't look at it.", "Somebody turns one round so the number faces out."),
    "the-new-signing": ("cs-dressing-room", "arrive:training", "rival", "His peg", "The dressing room. The centre half who has kicked you for six years is sitting at the peg next to yours, lacing his boots.", "He nods. You nod. The room watches."),
    "the-nemesis": ("cs-tunnel", "walkout", "rival", "The tunnel again", "The tunnel. {rival.short} is in the other line, a yard away, staring straight ahead like you're not there.", "You both know you're there."),
    "the-tackle": ("cs-quiet-moment", "after-match", "rival", "The stretcher", "The stretcher goes off down the touchline and the ground claps. You stand on the halfway line with your hands on your knees.", "The referee's still writing in his book."),
    "the-referee": ("cs-tunnel", "walkout", "referee", "The same referee", "The tunnel. The referee checks the studs down the line, and when he gets to yours he takes a second longer.", "He doesn't look up. You don't either."),
    "the-heckler": ("cs-tunnel", "walkout", "fan", "Row F", "Out of the tunnel. Row F is already standing, and you can pick his voice out of a whole ground.", "You know the words. So does everyone near him."),
    "row-f-again": ("cs-bench", "walkout", "fan", "Row F, for the lad", "The young lad warms up on the touchline in front of row F, and the man in row F is shouting his name. For him.", "The lad looks round to see who it is. You point."),
    "the-car-park": ("cs-car-park", "after-match", "man", "The car park, after", "The car park after the defeat. Phones up at the barrier, and the man from the video, back again, without a word.", "He stands there with his hands in his pockets till you've gone."),
    "the-chairmans-secret": ("cs-car-park", "arrive:training", "chairman", "Six in the morning", "Six in the morning. The chairman's car in the corner of the car park, the windows misted, his coat over him on the back seat.", "You go and get two teas from the machine."),
    "the-lantern": ("cs-drive-past", "after-match", "reporter", "The car park lights", "After the defeat. The car park lights, the reporter by your car with her notebook shut, and you drive past her.", "In the mirror she writes something down."),
    "her-shop": ("cs-drive-past", "arrive:training", "sister", "The high street", "The high street on the way in. Your sister's shop front with the shutter half up, the sign still in bubble wrap.", "She sees your car and holds up the scissors."),
    "the-cafe": ("cs-drive-past", "arrive:training", "pal", "The new café", "You drive past the ground on a Monday and the café on the corner has your mate's name over the door, in gold.", "He's in the window wiping a table that's already clean."),
    "the-van": ("cs-drive-past", "arrive:training", "pal", "The van", "A white van pulls out in front of you at the lights. On the side, in big letters, your mate's name and a phone number.", "He beeps twice and waves out of the window."),
    "the-scout": ("cs-bench", "walkout", "coach", "The man in the stand", "The under-18s on a Wednesday night. Up in the stand, a man in a big club's coat with a notebook on his knee.", "You stop looking at him after the first five minutes. Nearly."),
    "your-first-coach": ("cs-tunnel", "walkout", "dad", "The whistle", "The walk-out. In the front row an old man in a flat cap with a whistle on a bootlace round his neck, stood up for you.", "Your dad is next to him, holding his arm."),
    "the-crumble": ("cs-canteen", "arrive:training", "canteen", "The last bowl", "Monday dinner. On the counter, one bowl of crumble with a tea towel over it and your name on a bit of paper.", "{canteen.short} pushes it across without a word."),
    # job C2's last-season stories (job K, 28 Nov 2026: the book needs 60 standalone beats, 1 in 4)
    "the-kit-mans-goodbye": ("cs-drive-past", "arrive:training", "kitman", "Your first club", "On the way in you take the long road, past your first club. The kit room light is on. It's half six in the morning.", "You don't stop. You count the windows to his, the way you used to."),
    "your-last-derby": ("cs-car-park", "arrive:training", "rival", "Their colours", "Derby week. A car in their colours is parked across two spaces at the gate. On the dash: a programme from your first derby, his face and yours on the front.", "Security says he left it for you. He didn't leave a note. He didn't need to."),
    "the-last-away-trip": ("cs-car-park", "arrive:training", "lad", "Five in the morning", "Five in the morning. The coach is already running in the car park, lights on, the driver with a flask. {lad.short} is first there, sat on his bag in the dark.", "He stands up when he sees your car, like you're the gaffer. You're not. Not yet."),
    # job C1's club stories (job T, 28 Nov 2026: the book had 60 of the 66 it needs). The 7th item is the
    # beat's own place, where it is not the first beat's.
    "the-walk": ("cs-drive-past", "arrive:training", "legend", "The river path", "On the way in you drive along the river. {legend.short} is on the path in his flat cap, walking the way he walks on match days, a step at a time.", "He doesn't see you. You slow down anyway.", "driving"),
    "the-lap": ("cs-tunnel", "walkout", "legend", "The keeper's end", "Out of the tunnel. Behind the goal he kept for thirteen seasons, {legend.short} is in the front row with his hands in his pockets.", "He takes one hand out and lifts it. Just the once.", "stadium:tunnel"),
    "the-hill-run": ("cs-park-walk", "arrive:training", "lad", "The hill, early", "Half seven, before anyone. {lad.short} is on the hill on his own: walk it up, jog it down, walk it up again.", "He sees you at the gate and pretends he's stretching."),
    "the-swim": ("cs-drive-past", "arrive:training", "legend", "The sea front", "On the way in you drive along the front. Grey sea, grey sky, and one pink head out past the groyne, going steady along the line of the buoys.", "You'd know that stroke anywhere now.", "driving"),
    "the-stub": ("cs-quiet-moment", "arrive:training", "legend", "The empty shelf", "The trophy room on a Monday. Someone has dusted the empty shelf again. {legend.short} is standing in front of it with his cap in his hands.", "You stand next to him for a minute. Neither of you says a thing."),
    "the-flower": ("cs-tunnel", "walkout", "legend", "The carnation", "The walk-out. Up in the directors' box {legend.short} stands for the teams, and the carnation in his lapel is the only red in a row of blue.", "You touch your chest, where a lapel would be.", "stadium:tunnel"),
    "the-tea-towel": ("cs-drive-past", "arrive:training", "legend", "The towpath", "On the way in you drive over the bridge. Down on the towpath {legend.short} is walking by the river in his flat cap, the same way as every morning.", "He lifts the cap. You flash your lights.", "driving"),
}


def side_beat(arc, story, spec):
    scene, moment, slot, title, seen, line = spec[:6]
    first = arc["beats"][0]["id"]
    code = arc["id"].replace("arc-", "")
    cast = [c for c in arc["cast"] if c["slot"] == slot] or arc["cast"][:1]
    who = cast[0]["slot"]
    return {
        "id": f"{code}-cs-seen",
        "title": title,
        "hint": title,
        "after": {"beat": first, "weeks": [1, 3]},
        "cutscene": scene,
        "event": {
            "id": f"arc-{code}-cs-seen",
            "title": title,
            "category": "story",
            "place": spec[6] if len(spec) > 6 else arc["beats"][0]["event"]["place"],
            "size": "small",
            "rarity": "follow-up",
            "template": "talk-scene",
            "screen": "card",
            "speaker": who,
            "trigger": {"when": [moment]},
            "setup": [seen],
            "choices": [{"id": "on", "label": "Carry on.", "outcomes": [{"text": line, "npc": [{"slot": who, "bond": 2}]}]}],
            "callbacks": [],
            "cast": [{"slot": c["slot"], "pick": c["pick"], **{k: v for k, v in c.items() if k not in ("slot", "pick")}} for c in cast],
        },
    }


done = 0
for story, spec in BEATS.items():
    f = f"lib/star/life/book/arcs/{story}.json"
    raw = open(f, encoding="utf-8").read()
    arc = json.loads(raw)
    if any(b.get("id", "").endswith("-cs-seen") for b in arc["beats"]):
        continue
    arc["beats"].append(side_beat(arc, story, spec))
    open(f, "w", encoding="utf-8").write(json.dumps(arc, indent=1, ensure_ascii=False) + ("\n" if raw.endswith("\n") else ""))
    done += 1
print(f"standalone cut-scene beats added to {done} stories ({len(BEATS)} in the list)")
