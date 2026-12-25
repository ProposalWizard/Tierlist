"""A first story.json, made from the moments that were found. Every number in a caption was measured. A person then looks at the pictures and changes the words.
Called by: python3 make.py W draft [--test]   (--test: the stand-in coaches, so TEAM A / TEAM B and a TEST CUT mark)"""
import json, torch
NUM = {1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six'}
MUSIC = ['08-lobby', '02-working-it-out', '04-dribble', '07-find-a-way', '11-final-boss']


MODELS = ['Opus 5.6 · High', 'GPT-6.3 Astra · High']          # shown once, when each coach first appears. Only what the real chats show: check it against the screenshots
KICK = {0: 'One practice match first. It does not count.', 1: 'Best of five. First to <b>three</b>.', 2: 'They swap ends after every match'}


def words(kind, x):
    """(caption, who) for a moment, from its own numbers. him = the man it is about, helper = the man who passed to him"""
    n = x.get('n'); f = x.get('frm')
    return dict(
        untouched=(f'Nobody has touched the ball for <b>{n} seconds</b>', 'ball'), corner=(f'{{h}} has been stuck here for <b>{n} seconds</b>', 'him'),
        ignored=('The ball is right there. {h} leaves it.', 'him'), wrongway=(f'{{h}} runs <b>{n} metres</b> the wrong way', 'him'),
        mob=(f'<b>{NUM.get(n, str(n)).capitalize()}</b> players, one ball', 'ball'), pile=(f'<b>{NUM.get(n, str(n)).capitalize()}</b> robots on the floor', 'ball'),
        all3=('All three of them, one ball', 'ball'), keep=(f'<b>{n} seconds</b> on the ball. No shot.', 'him'),
        flat=(f'<b>{NUM.get(n, str(n)).capitalize()}</b> flat batteries', 'ball'), flat_him=("{h}'s battery is <b>flat</b>", 'him'), goal_fresh=('{h} saved his battery. They did not.', 'him'),
        alone=('{h} waits by their goal' if x.get('front') else '{h} stays home' if x.get('home') else '{h} stays out of it', 'him'), own_goal=('{h} scores in <b>his own net</b>', 'him'), miss=(f'{{h}} misses from <b>{n} metres</b>', 'him'),
        goal=(f'{{h}} from <b>{f} metres</b>' if f else '{h} walks it in', 'him'), goal_far=(f'{{h}} from <b>{f} metres</b>', 'him'), goal_run=(f'{{h}} runs <b>{x.get("ran")} metres</b> with it and scores', 'him'),
        goal_pass=('{o} finds {h}, and {h} scores', 'him'), steal_goal=('{h} takes it off him and scores', 'him'), passes=(f'<b>{n} passes</b> in a row', 'ball'),
        save=(f'{{h}} gets in front of a shot from <b>{n} metres</b>', 'him'))[kind]


def two_goals(f, most):
    """which goals of a match to show when there is no time for all of them: the last one, and the best of the others. The score board always tells the whole story"""
    G = [e[3] for e in f['events'] if e[1] == 'goal']; good = lambda i: 3 * (G[i]['assist'] >= 0) + 2 * G[i]['own'] + 2 * (G[i]['from_m'] > 10) + .01 * i
    return sorted(([len(G) - 1] if G else []) + sorted(range(len(G) - 1), key=good)[::-1][:most - 1])


class Draft:
    def __init__(s, w, M, test):
        s.w, s.M, s.used, s.sc, s.last = w, M, set(), [], -1; s.tags = [t for t in w.tags() if t in M]
        s.T = [torch.load(p, weights_only=True) for p in w.pair(w.best())]; s.who = ['TEAM A', 'TEAM B'] if test else ['CLAUDE', 'CHATGPT']; s.test = test

    def pick(s, tag, kinds, team=None):
        """the best moment of the first kind there is, turn and turn about between the teams"""
        for want in ([team] if team is not None else [1 - s.last, s.last] if s.last >= 0 else [None]):
            for k in kinds:
                for i, x in enumerate(s.M[tag]['moments'].get(k, [])):
                    t = x.get('team', None if x['who'] in ('ball', None) else int(x['who'] > 2)); t = 1 - t if k == 'own_goal' else t
                    if (tag, x['match']) in s.used or (want is not None and t is not None and t != want): continue
                    s.used.add((tag, x['match'])); s.last = t if t is not None else s.last; return k, i, x
        return None

    def clip(s, tag, kinds, secs=8.5, say=None, team=None, cap=None, **k):
        p = s.pick(tag, kinds, team)
        if not p: return False
        kd, i, x = p; L = (x['b'] - x['a']) / 30; cut = max(0, L - secs); goal = kd in ('goal', 'goal_far', 'goal_run', 'goal_pass', 'steal_goal', 'own_goal', 'goal_fresh') or x.get('goal')
        long = kd in ('untouched', 'corner', 'ignored', 'mob', 'alone', 'pile', 'flat', 'all3', 'keep'); trim = [0, -cut] if long else [cut, 0]; L = min(L, secs); nm = lambda q: s.T[int(q > 2)]['players'][q % 3]
        t, who = words(kd, x); t = t.replace('{h}', nm(x['who']) if isinstance(x['who'], int) else '').replace('{o}', nm(x['assist']) if x.get('assist', -1) is not None and x.get('assist', -1) >= 0 else '')
        a, b = (.4, min(L, 4.2)) if long or kd == 'passes' else (max(.3, L - 1.5), L + 1.5) if goal else (max(.3, L - 3.4), L + 1.2)
        z = dict(m=f'{tag}/{kd}/{i}', trim=[round(trim[0], 1), round(trim[1], 1)], says=[[round(a, 1), round(b, 1), t, who]] + (say(L) if say else []))
        if kd == 'alone': z.update(mark=x['who'], focus=x['who'], cam='watch')
        if cap: z['says'][0][:2] = [round(L + v, 1) for v in cap]
        if kd in ('own_goal', 'miss', 'corner', 'ignored', 'wrongway'): z['stare'] = 'him'
        s.sc.append({**z, **k}); return True

    def coach(s, t, i): return [f'{{{"AB"[t]}line{i}}}', dict(team=t, head=('CLAUDE' if t == 0 else 'CHATGPT') + ' WROTE' if not s.test else f'TEAM {"AB"[t]} COACH WROTE')]


def draft(w, test):
    M = json.loads((w.d / 'moments.json').read_text()); d = Draft(w, M, test); tags = d.tags; n = lambda t: int(t[1:]); pl = lambda k: f'After <b>{k:,}</b> practice games'
    A, B = d.T; names = lambda q: f'{q["players"][0]}, {q["players"][1]} and {q["players"][2]}'
    # ---- game 1, and who is who: 40 seconds at most
    # under a second of a goal from the last practice game (never from the final), then game 1. Who is fighting is on screen from the first frame
    flash = d.pick(tags[-1], ['goal_run', 'goal_far', 'goal_pass', 'goal', 'steal_goal']); fight = f"{'CLAUDE' if not test else 'TEAM A'} AGAINST {'CHATGPT' if not test else 'TEAM B'}.<br><b>NOBODY'S HOLDING A CONTROLLER.</b>"; st_last = 3 if n(tags[-1]) > 3000 else 2
    if flash: k, i, x = flash; L = (x['b'] - x['a']) / 30; d.sc.append(dict(m=f'{tags[-1]}/{k}/{i}', trim=[round(L - .65, 2), 0], hold=.25, stage=st_last, music=MUSIC[0], score=False, names_on=False, goal_zoom=False, hud=dict(clock='none'), title=fight, plate=''))
    d.clip('g0', ['own_goal', 'wrongway', 'ignored', 'goal', 'untouched'], 7, stage=0, plate='<b>GAME 1</b>', cap=(-1.2, 1.2), say=lambda L: [[2.9, max(4.6, L - 1.4), 'These robots have never seen a <b>football</b>', None]], title=fight, title_t=[0, 2.7], **({} if flash else dict(music=MUSIC[0])))
    d.sc += [dict(lineup=t, secs=3.4, says=[[.3, 3.3, f'<b>{d.who[t]}</b> coaches these three', None, dict(team=t, head=MODELS[t] if not test else 'TEST COACH')]]) for t in (0, 1)]
    d.sc.append(dict(clip=['g0', 2, 0, 285], says=[[.3, 4.5, 'The coaches can not move them. They only choose what gets rewarded.', None], [4.9, 9.3, 'They kick about at random and repeat whatever got rewarded.', None]]))
    d.sc.append(dict(clip=['g0', 3, 0, 200], says=[[.2, 3.3, *([d.coach(0, 1)[0], 1, d.coach(0, 1)[1]])], [3.5, 6.6, *([d.coach(1, 1)[0], 4, d.coach(1, 1)[1]])]]))
    chk = B.get('rule_check') or "TEST: ChatGPT's answer goes here, word for word"
    d.sc.append(dict(clip=['g0', 3, 201, 203], cam='wide', tail=5.6, score=False, names_on=False, hud=dict(clock='none'), cardT=[0, 99], card=f'<h2>Claude built this pitch.<br>So ChatGPT got to check the rules first.</h2><p>"{chk}"</p>'))
    d.sc.append(dict(series=0, secs=1.6))
    # ---- the practice
    big = n(tags[-1]) > 10000; stage = lambda k: 1 if k <= 1000 else 2 if k <= (10000 if big else 3000) else 3; last = 0; seen = 0
    for t in tags[1:]:
        k = n(t); st = stage(k); d.sc.append(dict(jump=[last, k], tag=tags[tags.index(t) - 1], secs=2.6 if st == 1 else 2.4)); x = dict(plate=pl(k)); last = k
        if st != seen: x.update(stage=st, music=MUSIC[st]); seen = st
        if st == 1:
            order = [['ignored', 'corner', 'wrongway', 'untouched'], ['goal', 'goal_far', 'miss', 'own_goal'], ['mob']][min(2, tags.index(t) - 1)]
            d.clip(t, order, **x)
            if t == 'g100': d.sc[-1]['says'].append([.2, 4.0, 'They run on <b>batteries</b>. Watch the light on the head.', None])
            if t == 'g300': d.sc[-1]['says'].append([.2, 3.6, f'After {n(tags[-1]):,} games they play <b>best of five</b>', None])
            if k == 1000: d.clip(t, ['own_goal', 'miss', 'wrongway'], 7); d.clip(t, ['goal_pass', 'goal_run', 'steal_goal', 'goal_far'], 7)
        elif st == 2:
            d.clip(t, ['goal_pass', 'steal_goal', 'miss', 'goal_run'] if k < 5000 else ['steal_goal', 'miss', 'goal_run', 'goal_pass'], 8, **x)
            if k in (3000, 10000): d.clip(t, ['own_goal', 'save', 'miss'], 7)
            if k == 10000: d.clip(t, ['passes', 'goal_pass'], 9)
        else:
            d.clip(t, ['passes', 'goal_pass', 'goal_run'] if k % 20000 else ['save', 'goal_run', 'steal_goal'], 9, **x)
            if t == tags[-1]: d.clip(t, ['goal_pass', 'passes'], 9)
    mid = [t for t in ('g1000', 'g10000') if t in tags and t != tags[-1]] or tags[1:-1][-2:]; four = ['g0'] + mid + [tags[-1]]
    d.sc.append(dict(row=four, stages=list(range(len(four) - 1)) + [st_last], secs=8, says=[[.4, 4.4, 'The same start, <b>' + NUM[len(four)] + '</b> times', None]]))
    # ---- the final
    R = json.loads((w.d / 'final.json').read_text()); m = len(R['matches']) - 1
    films = w.load('final')
    for q in range(m + 1): d.sc.append(dict(final=q, mode='live' if q == m else 'short', **({} if q == m else dict(show=two_goals(films[q], 1 if q == 0 else 2))), **(dict(stage=4, music=MUSIC[4]) if q == 0 else {}), **(dict(last_man=True) if q == m else dict(kick=KICK[q]) if q in KICK else {})))
    N = R['numbers']; row = lambda t, k, u='': f'<tr><td>{t}</td><td>{N[k][0]}{u}</td><td>{N[k][1]}{u}</td></tr>'; lose = int(R['wins'][0] > R['wins'][1])
    d.sc.append(dict(clip=['g0', 4, 0, 2], cam='wide', tail=6, score=False, names_on=False, plate='', hud=dict(clock='none'), cardT=[0, 99], card='<h2>The final, all matches</h2><table><tr><th></th><th>{A}</th><th>{B}</th></tr>' + row('Goals', 'goals') + row('Shots', 'shots') + row('Passes', 'passes') + row('Had the ball', 'possession', '%') + row('Balls won', 'won') + '</table>'))
    d.sc.append(dict(series=1, secs=2.6))
    d.sc.append(dict(clip=['g0', 4, 3, 5], cam='wide', tail=6, score=False, names_on=False, hud=dict(clock='none'), cardT=[0, 99], card=f'<h2>We asked {d.who[lose].title() if not test else d.who[lose]} why it lost.</h2><p>"TEST: its own answer goes here, word for word."</p>'))
    d.sc.append(dict(lineup=lose, secs=3.4, mood='sad', big='REMATCH?', big_from=.7))
    S = dict(names=d.who, test='TEST CUT' if test else '', lines=[A['lines'], B['lines']], scenes=d.sc); p = w.d / 'story.json'
    if p.exists(): p = w.d / 'story.new.json'
    p.write_text(json.dumps(S, indent=1, ensure_ascii=False)); print(p, len(d.sc), 'scenes')
    print('What each coach was afraid of (put its line back up when it really happens):', [q['lines'][2] for q in d.T]); print('Per match, [team A, team B]:')
    for t in tags: print(' ', t, {k: [round(v / M[t]['tally']['matches'], 1) if k != 'possession' else v for v in M[t]['numbers'][k]] for k in ('goals', 'shots', 'passes', 'possession', 'won', 'own')})


def short(w, test):
    """the 9:16 short: the same camera at game 1, 1,000, 10,000 and the last one, then kick-off. It never shows who wins"""
    M = json.loads((w.d / 'moments.json').read_text()); d = Draft(w, M, test); have = [int(t[1:]) for t in d.tags]; last = have[-1]
    mid = [k for k in (1000, 10000) if k in have and k < last] or have[1:-1][-2:]; steps = [0] + mid + [last]; L = [4.0, 7.0, 7.0, 7.0][:len(steps)]
    want = {0: ['ignored', 'untouched', 'own_goal'], 1: ['mob'], 2: ['goal_pass', 'passes', 'steal_goal'], 3: ['goal_pass', 'passes', 'goal_run', 'goal_far']}; full = lambda k: max(1, k)
    for i, k in enumerate(steps):
        j = 3 if k == last else i; d.clip(f'g{k}', want[j], L[i] - (1.0 if j > 1 else 0), hud=dict(clock='none'), score=False, plate='', names_on=False, stage=min(i, 3), hold=1.0, goal_zoom=False, **(dict(music='11-final-boss', title=f'<b>{last:,} GAMES</b><br>IN 30 SECONDS', title_t=[0, 2.6]) if i == 0 else {}))
        z = d.sc[-1]; z['says'] = []; z.pop('stare', None); nx = full(steps[i + 1]) if i + 1 < len(steps) else full(k); z['count'] = [[0, full(k)], [L[i] - .9, full(k)], [L[i], nx]]
    A, B = (f"{q}'S TEAM" if not test else q for q in d.who); d.sc.append(dict(lineup=2, secs=2.6, stage=4, says=[[.2, 2.6, f'<b>{A}</b> v <b>{B}</b>', None]], sfx=[['whistle-start', 1.9, .5]]))
    f = w.load('final')[1]; sh = [e for e in f['events'] if e[1] == 'shot']; a = sh[0][0] if sh else 90
    d.sc.append(dict(clip=['final', 1, 0, 66], hud=dict(clock='none'), score=False, names_on=False)); d.sc.append(dict(clip=['final', 1, max(67, a - 36), a + 1], hud=dict(clock='none'), score=False, names_on=False, tail=1.6, big='WHO WINS?', big_from=round((a + 1 - max(67, a - 36)) / 30 + .1, 2)))
    S = dict(names=d.who, test='TEST CUT' if test else '', size=[720, 1280], dir='short', lines=[q['lines'] for q in d.T], scenes=d.sc); p = w.d / 'short.json'
    if p.exists(): p = w.d / 'short.new.json'
    p.write_text(json.dumps(S, indent=1, ensure_ascii=False)); print(p, len(d.sc), 'scenes')
