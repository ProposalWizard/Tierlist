"""A first story.json, made from the moments that were found. Every number in a caption was measured. A person then looks at the pictures and changes the words.
Called by: python3 make.py W draft [--test]   (--test: the stand-in coaches, so TEAM A / TEAM B and a TEST CUT mark)"""
import itertools, json, sys, numpy as np, torch
from make import unanswered
from pitch import SUB
# which kind of moment is the thing a coach said it was afraid of. A person reads the line and fills this in: the line only goes back up when that really happens
FEAR = {'Direct FC': 'all3', 'Pass Town': 'keep', 'Paper Comets': 'guard'}
WHAT = dict(steal='of goals: win it, then score', one_two='of goals straight after a pass', far='of goals from over 12 metres', run='of goals are long runs', close='of goals from close range')
NUM = {1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six'}
MUSIC = ['08-lobby', '02-working-it-out', '04-dribble', '07-find-a-way', '11-final-boss']


MODELS = ['Opus 5.6 · High', 'GPT-6.3 Astra · High']          # shown once, when each coach first appears. Only what the real chats show: check it against the screenshots
KICK = {0: 'One practice match first. It does not count.', 1: 'Best of five. First to <b>three</b>.', 2: 'They swap ends after every match'}


def words(kind, x, turn=0):
    """(caption, who) for a moment, from its own numbers. him = the man it is about, helper = the man who passed to him"""
    n = x.get('n'); f = x.get('frm')
    return dict(
        untouched=(f'Nobody has touched the ball for <b>{n} seconds</b>', 'ball'), corner=(f'{{h}} has been stuck here for <b>{n} seconds</b>', 'him'),
        ignored=('The ball is right there. {h} leaves it.', 'him'), wrongway=(f'{{h}} runs <b>{n} metres</b> the wrong way', 'him'),
        mob=(f'<b>{NUM.get(n, str(n)).capitalize()}</b> players, one ball', 'ball'), pile=(f'<b>{NUM.get(n, str(n)).capitalize()}</b> robots on the floor', 'ball'),
        all3=(['All three of them, one ball', 'All three of them, <b>again</b>'][turn % 2], 'ball'), keep=(f'They keep the ball for <b>{n} seconds</b>. No shot.', 'him'), guard=(f'<b>{NUM.get(n, str(n)).capitalize()}</b> men guard an empty half', 'him'),
        flat=(f'<b>{NUM.get(n, str(n)).capitalize()}</b> flat batteries', 'ball'), flat_him=("{h}'s battery is <b>flat</b>", 'him'), goal_fresh=('{h} saved his battery. They did not.', 'him'),
        alone=('{h} waits by their goal' if x.get('front') else '{h} stays home' if x.get('home') else '{h} stays out of it', 'him'), own_goal=('{h} scores in <b>his own net</b>', 'him'), miss=(f'{{h}} misses from <b>{n} metres</b>', 'him'),
        goal=(f'{{h}} from <b>{f} metres</b>' if f else '{h} walks it in', 'him'), goal_far=(f'{{h}} from <b>{f} metres</b>', 'him'), goal_run=(f'{{h}} runs <b>{x.get("ran")} metres</b> with it and scores', 'him'),
        goal_pass=(['{o} finds {h}, and {h} scores', f'A pass over <b>{x.get("plen")} metres</b>, and {{h}} finishes' if x.get('plen', 0) > 11 else 'A short pass, and {h} finishes', 'One pass, one shot' if x.get('how') == 1 else '{o} gives it, {h} walks it in', f'{{h}} from <b>{f} metres</b>, after a pass from {{o}}' if x.get('how') == 1 and f and f > 9 else 'From {o} to {h}, and in', 'From {o} to {h}, and in'][turn % 5], 'him'), steal_goal=('{h} takes it off him and scores', 'him'), passes=(f'<b>{n} passes</b> in a row', 'ball'),
        save=(f'{{h}} gets in front of a shot from <b>{n} metres</b>', 'him'), home=('{h} <b>stays home</b>', 'him'), goal_wall=('Off the <b>wall</b>, and {h} scores', 'him'))[kind]


def halves(x, most=12):
    """an answer in two parts, cut at a comma, a colon or a full stop: the first part has 12 words at most. Every word is on screen once"""
    if len(x.split()) <= most: return x, ''
    c = [i for i, q in enumerate(x) if (q in '.:;,' or any(x.startswith(k, i) for k in (' because ', ' but ', ' so ', ' and ', ' which '))) and 3 < len(x[:i].split()) <= most]; i = c[-1] if c else len(' '.join(x.split()[:most])); return x[:i], x[i:].lstrip('.:;, ')


def two_goals(f, most):
    """which goals of a match to show when there is no time for all of them: the last one, and the best of the others. The score board always tells the whole story"""
    G = [e[3] for e in f['events'] if e[1] == 'goal']; good = lambda i: 3 * (G[i]['assist'] >= 0) + 2 * G[i]['own'] + 2 * (G[i]['from_m'] > 10) + .01 * i
    return sorted(([len(G) - 1] if G else []) + sorted(range(len(G) - 1), key=good)[::-1][:most - 1])


class Draft:
    def __init__(s, w, M, test):
        s.w, s.M, s.used, s.sc, s.last, s.feared, s.turn = w, M, set(), [], -1, [0, 0], {}; s.tags = [t for t in w.tags() if t in M]
        s.told = set(); s.T = [torch.load(p, weights_only=True) for p in w.pair(w.best())]; s.who = ['TEAM A', 'TEAM B'] if test else ['CLAUDE', 'CHATGPT']; s.test = test

    home_told = None            # the team whose man at home was the last chapter
    last_choice = None          # a rule for moments that are only taken when there is nothing else

    def pick(s, tag, kinds, team=None):
        """the best moment of the first kind there is, turn and turn about between the teams"""
        for want in ([team] if team is not None else [1 - s.last, s.last] if s.last >= 0 else [None]):
            for bad, k in [(b, k) for b in ((0, 1) if s.last_choice else (0,)) for k in kinds]:
                for i, x in enumerate(s.M[tag]['moments'].get(k, [])):
                    if s.last_choice and s.last_choice(tag, x) != bool(bad): continue
                    t = x.get('team', None if x['who'] in ('ball', None) else int(x['who'] > 2)); t = 1 - t if k == 'own_goal' else t
                    if (tag, x['match']) in s.used or (want is not None and t is not None and t != want): continue
                    s.used.add((tag, x['match'])); s.last = t if t is not None else s.last; return k, i, x
        return None

    def clip(s, tag, kinds, secs=8.5, say=None, team=None, cap=None, **k):
        p = s.pick(tag, kinds, team)
        if not p: return False
        kd, i, x = p; secs = min(secs, 3.0) if kd == 'corner' else secs; L = (x['b'] - x['a']) / 30; cut = max(0, L - secs); goal = kd in ('goal', 'goal_far', 'goal_run', 'goal_pass', 'steal_goal', 'own_goal', 'goal_fresh', 'goal_wall') or x.get('goal')
        long = kd in ('untouched', 'corner', 'ignored', 'mob', 'alone', 'pile', 'flat', 'all3', 'keep', 'guard', 'home'); trim = [0, -cut] if long else [cut, 0]; L = min(L, secs); nm = lambda q: s.T[int(q > 2)]['players'][q % 3]
        name = lambda t: t.replace('{h}', nm(x['who']) if isinstance(x['who'], int) else '').replace('{o}', nm(x['assist']) if x.get('assist', -1) is not None and x.get('assist', -1) >= 0 else '')
        for _ in range(6):                                  # the same words never come back later in the film, as long as there is another true way to say it
            t, who = words(kd, x, s.turn.get(kd, 0)); s.turn[kd] = s.turn.get(kd, 0) + 1; t = name(t)
            if t not in s.told: break
        s.told.add(t)
        # words that tell how it ends never come before it happens: a goal caption arrives as the ball crosses the line, a save or a miss as the ball gets there. The picture then stays long enough to read it
        result = dict(save=40 / 30, miss=25 / 30).get(kd); on = .7 if result else 0; L += on; trim[1] += on
        if goal: k = {'hold': 2.4, **k}
        a, b = (.15 if kd == 'corner' else .4, min(L, 4.2)) if long or kd == 'passes' else (L + .1, L + k['hold'] - .1) if goal else (L - on - result, L + .7) if result else (max(.3, L - 3.4), L + 1.2)
        z = dict(m=f'{tag}/{kd}/{i}', trim=[round(trim[0], 1), round(trim[1], 1)], says=[[round(a, 1), round(b, 1), t, who]] + (say(L) if say else []))
        if kd == 'untouched' and x.get('whole'):            # one kick at the start, and then nobody touches the ball for the rest of the match: all of it, played fast
            wk = x['walk'] > 2; T = 9.4 if wk else 7.6; z.update(trim=[-x['a'] / 30, 0], speed=round(x['b'] / 30 / T, 2), says=[[.3, 1.9, 'One kick', None], [2.1, 5.3 if wk else 7.4, 'Then <b>nobody</b> touched the ball again', None]] + ([[5.5, 9.2, f'<b>{x["walk"]} times</b> somebody walked right past it', None]] if wk else []))
        if kd in ('alone', 'home'): z.update(mark=x['who'], focus=x['who'], cam='watch')
        if cap: z['says'][0][:2] = [round(L + v, 1) for v in cap]
        if kd in ('own_goal', 'miss', 'corner', 'ignored', 'wrongway'): z['stare'] = 'him'
        s.sc.append({**z, **k}); return True

    def fear(s, tag, **k):
        """the thing a coach said it was afraid of, when it really happens: its own line comes back, in its own words. Twice for each coach at most, turn and turn about"""
        for t in sorted((0, 1), key=lambda q: s.feared[q]):
            kd = FEAR.get(s.T[t]['name']); n0 = len(s.sc)
            if not kd or s.feared[t] > 1 or not s.clip(tag, [kd], 8.5, team=t, **k): continue
            z = s.sc[n0]; c = z['says'][0]; c[1] = min(c[1], 3.2); w = ('CLAUDE' if t == 0 else 'CHATGPT') if not s.test else f'TEAM {"AB"[t]} COACH'; s.feared[t] += 1
            z['says'].append([c[1] + .1, 8.4, f'{{{"AB"[t]}line3}}', c[3] if isinstance(c[3], int) else 'him', dict(team=t, head=w + (' WAS AFRAID OF THIS' if s.feared[t] == 1 else ' DID WARN US'))]); return True
        return False

    def battery(s, tag, plate):
        """the first time a battery runs flat with the ball at his feet: a shot of its own"""
        if not s.clip(tag, ['flat_him'], 6.5, plate=plate): return False
        s.sc[-1].update(says=[[.3, 2.2, 'They run on <b>batteries</b>', None], [2.3, 4.9, 'Sprint too much and the light goes <b>red</b>', None]], stare='him', stare_secs=2.0, stare_says=[[.1, 1.9, '<b>Out of breath.</b>', None]], stare_sfx=[['power-down', .3, .22]]); return True

    def three(s, tags, at):
        """the best three moments of the long stretch before the last stage: a block, a run and a goal after a pass, each from another stage, in the order they happened"""
        def top(t, kd):
            v = [x for x in s.M[t]['moments'].get(kd, []) if (t, x['match']) not in s.used]; x = v[0] if v else None
            return -1 if not x else (x.get('n') or 0) / 20 if kd == 'save' else (x.get('ran') or 0) / 20 if kd == 'goal_run' else ((x.get('plen') or 0) + (x.get('frm') or 0)) / 40
        own = [t for t in tags if t != at]; kinds = ['save', 'goal_run', 'goal_pass'][:3 - (at in tags)]; best = max(((sum(top(t, kd) for t, kd in zip(ts, ks)), [-tags.index(t) for t in ts], dict(zip(ts, ks))) for ts in itertools.permutations(own, len(kinds)) for ks in [kinds]), key=lambda q: q[:2], default=None)
        return {t: kd if top(t, kd) > 0 else 'goal_pass' for t, kd in best[2].items()} if best else {}

    def chapter(s, tag, c, **k):
        """the last chapter: what chapter.py found in these teams, never what we hoped for. The words follow the verdict: an order of the coach is called an order"""
        n0 = len(s.sc)
        if c['kind'] == 'keeper':
            t = c['team']; old, now = c['was'], c['now']
            if not s.clip(tag, ['home'], 8.5, team=t, **k): return False
            z = s.sc[n0]; h = s.M[tag]['moments']['home'][int(z['m'].split('/')[2])]['who']; nm = s.T[t]['players'][h % 3]; who = s.who[t] if not s.test else f'TEAM {"AB"[t]} COACH'
            s.home_told = t; z['cam'] = 'over'; told_ = c['why'] != 'unknown'
            z['says'] = [[.3, 2.9, 'There is <b>no goalkeeper rule</b>' if c['why'] == 'discovery' else f'<b>{who}</b> asked for a man at home' if c['why'] == 'order' else f'{nm} <b>stays home</b>', None, dict(y=300)]] + ([[3.0, 5.4, f'{nm} <b>stays home</b> anyway' if c['why'] == 'discovery' else f'{nm} does as he is <b>told</b>', None, dict(y=300)]] if told_ else []) + [[5.5 if told_ else 3.0, 8.4, f'Ball far away, man at home: <b>{now}%</b>. At {c["old"]} games: {old}%', None, dict(y=300)]]
            s.clip(tag, ['save'], 7, team=t); return True
        kinds = dict(passes=['goal_pass', 'passes'], after_pass=['goal_pass'], walls=['goal_wall', 'goal_pass'], stops=['save'], let_in=['save'], ball_s=['keep', 'goal_run'], home=['home'], stay=['home'], ahead=['alone', 'goal_pass'], apart=['goal_pass', 'passes'], crowd=['mob', 'goal_pass'])
        if c['what'] in ('home', 'stay', 'stops') and c['now'] < c['was']: kinds[c['what']] = ['goal_pass', 'goal_run', 'goal']      # less of it: no picture of a man at home
        if c['kind'] != 'change' or not s.clip(tag, kinds[c['what']], 9, team=c['team'], **k): return False
        s.sc[n0]['says'].insert(0, [.2, 3.4, f'{s.T[c["team"]]["name"]} {c["words"]}', None]); q = s.sc[n0]['says'][1]; q[0] = max(3.5, q[0]); q[1] = max(q[1], q[0] + 1.6); return True

    def scout(s, tag, t):
        """what this team does most, over its own favourite kind of goal"""
        H, N, m = s.M[tag]['habits'][t], s.M[tag]['numbers'], s.M[tag]['tally']['matches']; k = {q: v for q, v in H['kinds'].items() if q != 'gift'}; top = max(k, key=k.get); al = max(1, sum(H['kinds'].values()))
        kinds = dict(steal=['steal_goal'], one_two=['goal_pass'], far=['goal_far'], run=['goal_run'], close=['goal'])[top] + ['goal_pass', 'steal_goal', 'goal', 'goal_far', 'goal_run']; rows = [(f'{round(100 * k[top] / al)}%', WHAT[top]), (f'{N["passes"][t] / m:.0f}', 'passes a match'), (f'{N["won"][t] / m:.0f}', 'balls won a match')]
        if t == s.home_told: pass          # the film has just told how often he is home, measured another way: no second number
        elif H['man_back'] > .4: rows[2] = (f'{round(100 * H["man_back"])}%', 'of the time one stays home')
        elif H['man_ahead'] > .4: rows[2] = (f'{round(100 * H["man_ahead"])}%', 'of the time one waits up front')
        if not s.clip(tag, kinds, 8, team=t): return False
        c = '<em>' if t == 0 else '<u>'; s.sc[-1].update(says=[], names_on=False, lite=True, goal_zoom=False, cardT=[0, 99], card=f'<small>SCOUTING REPORT</small><h2 class="t">{c}{s.T[t]["name"]}{c.replace("<", "</")}</h2><div class="scout">' + ''.join(f'<div><b>{a}</b><span>{b}</span></div>' for a, b in rows) + '</div>'); s.sc[-1].pop('stare', None); return True

    def inview(s, F):
        """how many robots the low camera sees in every frame, 3 at most: near enough, and not at the edge"""
        P = F[:, :12].reshape(-1, 6, 2); B = F[:, 24:26]; m = P[np.arange(len(P)), np.hypot(*(P - B[:, None]).transpose(2, 0, 1)).argmin(1)]; cam = np.maximum(-26.2, np.minimum(B[:, 0], m[:, 0] + 3.4) - 9.4)
        a = P[..., 0] - cam[:, None]; return np.minimum(((a > 5) & (a < 15) & (np.abs(P[..., 1] - B[:, 1:2]) < .38 * a)).sum(1), 3)

    def quiet(s, tag, secs, skip=()):
        """a stretch of one match with no goal in it, where the ball is on the move and robots are in the picture: something to look at behind words"""
        n = int(secs * 30); best = (-1, 0, 0)
        for k, f in enumerate(s.w.load(tag)):
            if k in skip: continue
            F = f['frames']; G = [e[0] + 6 for e in f['events'] if e[1] == 'goal']; v = np.abs(np.diff(F[:, 24:26], axis=0)).sum(1); v = np.where(v > 2, 0, v); c = np.concatenate([[0], np.cumsum(v + .02 * (F[1:, 26] >= 0) - .04 * (np.abs(F[1:, 24]) > 15) + .06 * s.inview(F)[1:])])
            for a in range(0, len(F) - n - 2, 15):
                if not any(a - 5 <= g <= a + n + 5 for g in G) and c[a + n] - c[a] > best[0]: best = (float(c[a + n] - c[a]), k, a)
        return best[1:]

    def coach(s, t, i): return [f'{{{"AB"[t]}line{i}}}', dict(team=t, head=('CLAUDE' if t == 0 else 'CHATGPT') + ' WROTE' if not s.test else f'TEAM {"AB"[t]} COACH WROTE')]


def draft(w, test):
    M = json.loads((w.d / 'moments.json').read_text()); d = Draft(w, M, test); tags = d.tags; n = lambda t: int(t[1:]); pl = lambda k: f'After <b>{k:,}</b> practice games'
    A, B = d.T; names = lambda q: f'{q["players"][0]}, {q["players"][1]} and {q["players"][2]}'
    # ---- game 1, and who is who: 40 seconds at most
    # under a second of a goal from the last practice game (never from the final), then game 1. Who is fighting is on screen from the first frame
    flash = d.pick(tags[-1], ['goal_run', 'goal_far', 'goal_pass', 'goal', 'steal_goal']); fight = f"{'CLAUDE' if not test else 'TEAM A'} AGAINST {'CHATGPT' if not test else 'TEAM B'}.<br><b>NOBODY'S HOLDING A CONTROLLER.</b>"; st_last = 3 if n(tags[-1]) > 3000 else 2
    if flash: k, i, x = flash; L = (x['b'] - x['a']) / 30; d.sc.append(dict(m=f'{tags[-1]}/{k}/{i}', trim=[round(L - .65, 2), 0], hold=.25, stage=st_last, music=MUSIC[0], score=False, names_on=False, goal_zoom=False, hud=dict(clock='none'), title=fight, plate=''))
    d.last = -1                 # the opening: the best kind first (an own goal), whichever team it is
    d.clip('g0', ['own_goal', 'wrongway', 'ignored', 'goal', 'untouched'], 7, stage=0, plate='<b>GAME 1</b>', cap=(.1, 2.3), say=lambda L: [[2.9, max(4.6, L - 1.4), 'These robots have never seen a <b>football</b>', None]], title=fight, title_t=[0, 2.7], **({} if flash else dict(music=MUSIC[0])))
    d.sc += [dict(lineup=t, secs=3.4, says=[[.3, 3.3, f'<b>{d.who[t]}</b> coaches {d.T[t]["name"]}', None, dict(team=t, head=MODELS[t] if not test else 'TEST COACH')]]) for t in (0, 1)]
    k1, a1 = d.quiet('g0', 9.6); k2, a2 = d.quiet('g0', 6.8, skip=(k1,))
    d.sc.append(dict(clip=['g0', k1, a1, a1 + 285], says=[[.3, 2.4, 'The coaches can not move them', None], [2.5, 4.9, 'They only choose what gets <b>rewarded</b>', None], [5.1, 7.1, 'The robots kick about at random', None], [7.2, 9.4, 'and repeat whatever got <b>rewarded</b>', None]]))
    d.sc.append(dict(clip=['g0', k2, a2, a2 + 200], says=[[.2, 3.3, d.coach(0, 1)[0], 'A', d.coach(0, 1)[1]], [3.5, 6.6, d.coach(1, 1)[0], 'B', d.coach(1, 1)[1]]]))
    # the rules, 4 seconds, over a match that goes on: the first part of both answers, word for word, ChatGPT's first. The rest of a long answer comes at the toss before the final
    dummy = ['TEST: its answer goes here, word for word: a long answer comes back here with its other half, at the toss before the final.', 'TEST: its answer goes here, word for word.']; no = {d.who[t]: unanswered(q.get('rule_check')) for t, q in enumerate(d.T)} if not test else {}
    if any(no.values()): sys.exit(f'Stopped. The film says "ChatGPT got to check the rules first", but there is no real answer from: { {k: v for k, v in no.items() if v} }')
    ans = [q['rule_check'] if not test else dummy[t] for t, q in enumerate(d.T)]; d.ans = [halves(x) for x in ans]; seal = w.d / 'sealed.json'; seal = json.loads(seal.read_text()) if seal.exists() else None
    sealed = bool(seal and len(seal['coaches']) == 2 and all(c['sealed'] < seal['first_game'] for c in seal['coaches'].values()))
    q = lambda t: f'<div class="q {"tatb"[2 * t:2 * t + 2]}"><i>{d.who[t]} ON THE RULES</i>"{d.ans[t][0]}{"..." if d.ans[t][1] else chr(34)}</div>'; qm, c0 = d.quiet('g0', 4.2, skip=(k1, k2))
    d.sc.append(dict(clip=['g0', qm, c0, c0 + 119], score=False, names_on=False, goal_zoom=False, hud=dict(clock='none', plate=''), lite='open', cardT=[0, 4.0], card='<h2>Claude built this pitch.<br><b>So ChatGPT got to check the rules first.</b></h2><div class="qs">' + q(1) + q(0) + '</div>'))
    # ---- the practice
    big = n(tags[-1]) > 10000; stage = lambda k: 1 if k <= 1000 else 2 if k <= (10000 if big else 3000) else 3; last = 0; seen = 0; flat = False
    ch = w.d / 'chapter.json'; ch = json.loads(ch.read_text()) if ch.exists() else None; last_ch = ch and ch['chapter']; at = last_ch and last_ch.get('stage', tags[-1])
    if last_ch and last_ch['kind'] == 'keeper': st_ = ch['stages']; o_ = ch['old']; last_ch.update(old=f'{n(o_):,}', was=round(100 * st_[o_][last_ch['team']]['home']), now=round(100 * st_[tags[-1] if tags[-1] in st_ else at][last_ch['team']]['home'])); at = tags[-1]      # shown at the last stage, with the last stage's number
    # between the third stage and the last one the football never stops: the best three moments, and the number in the corner runs up once. It always stands still on the true number of games these teams have played
    late = [t for t in tags[1:-1] if stage(n(t)) == 3]; pick3 = d.three(late, at) if len(late) > 2 else {}; run = lambda t, frm: dict(plate='After <b>{n}</b> practice games', count=[[0, frm], [1.5, n(t)]])
    for t in tags[1:]:
        if pick3 and (t in late or t == tags[-1]):
            k = n(t); st = stage(k); x = run(t, last)
            if t in late and t not in pick3 and t != at: continue
            if st != seen: x.update(stage=st, music=MUSIC[st]); seen = st
            last = k; flat = flat or d.battery(t, pl(k))
            if last_ch and t == at and d.chapter(t, last_ch, **x): x = dict(plate=pl(k))
            if t in late:
                if t in pick3: d.last = -1; d.clip(t, [pick3[t]], 8, **x)      # the best one there is, whichever team it is
                continue
            d.clip(t, ['goal_run', 'steal_goal', 'goal_pass'], 8, **x); d.clip(t, ['goal_pass', 'passes'], 8, plate=pl(k)); continue
        k = n(t); st = stage(k); d.sc.append(dict(jump=[last, k], tag=tags[tags.index(t) - 1], secs=2.6 if st == 1 else 2.4, **(dict(says=[[.1, 2.6, 'Both files were sealed before either team played a game', None]]) if sealed and k == n(tags[1]) else dict(says=[[.1, 2.6, f'After {n(tags[-1]):,} games they play <b>best of five</b>', None]]) if t == tags[2] else {}))); x = dict(plate=pl(k)); last = k
        if st != seen: x.update(stage=st, music=MUSIC[st]); seen = st
        if st == 1:
            i_ = min(2, tags.index(t) - 1); order = [['ignored', 'corner', 'wrongway', 'untouched'], ['goal', 'goal_far', 'miss', 'own_goal'], ['mob']][i_]
            if i_ == 0 and any(q.get('whole') for q in M[t]['moments'].get('untouched', [])[:1]): d.clip(t, ['untouched'], **x); x = {}; order = order[:-1]
            d.clip(t, order, **x)
            if i_ == 1: d.clip(t, ['wrongway', 'corner', 'own_goal', 'miss'], 7)
            flat = flat or d.battery(t, pl(k))
            if k == 1000: d.clip(t, ['own_goal', 'miss', 'wrongway'], 7); d.fear(t); d.clip(t, ['goal_pass', 'goal_run', 'steal_goal', 'goal_far'], 7)
        elif st == 2:
            d.clip(t, ['goal_pass', 'steal_goal', 'miss', 'goal_run'] if k < 5000 else ['steal_goal', 'miss', 'goal_run', 'goal_pass'], 8, **x)
            flat = flat or d.battery(t, pl(k))
            if k in (3000, 10000): d.clip(t, ['own_goal', 'save', 'miss'], 7)
            if k in (2000, 5000, 10000): d.fear(t)
            if k == 10000: d.clip(t, ['passes', 'goal_pass'], 9)
        else:
            flat = flat or d.battery(t, pl(k))
            if last_ch and t == at and d.chapter(t, last_ch, **x): x = {}
            d.clip(t, ['passes', 'goal_pass', 'goal_run'] if k % 20000 else ['save', 'goal_run', 'steal_goal'], 9, **x)
            if t == tags[-1]: d.clip(t, ['goal_pass', 'passes'], 9)
    mid = [t for t in ('g1000', 'g10000') if t in tags and t != tags[-1]] or tags[1:-1][-2:]; four = ['g0'] + mid + [tags[-1]]
    d.sc.append(dict(row=four, stages=list(range(len(four) - 1)) + [st_last], secs=8, says=[[.4, 4.4, 'The same start, <b>' + NUM[len(four)] + '</b> times', None]]))
    # ---- the scouting report: what each team has turned into, measured over every match that was watched at the last stage. It never says who is better
    for t in (0, 1): d.scout(tags[-1], t)
    # ---- the final
    R = json.loads((w.d / 'final.json').read_text()); m = len(R['matches']) - 1
    films = w.load('final')
    for q in range(m + 1):
        if q == 1:
            for t in (1, 0):                                # the rest of a long answer about the rules: now, at the toss, where it means something. Seen from behind the other team, so we look its own team in the face
                if d.ans[t][1]: d.sc.append(dict(lineup=2, dir=1 if t else -1, secs=round(1.6 + len(d.ans[t][1].split()) / 3.4, 1), stage=4, names_on=False, says=[[.2, 60, f'"...{d.ans[t][1]}"', None, dict(team=t, head=f'{d.who[t]} ON THE RULES')]]))
            d.sc.append(dict(lineup=2, secs=3.0, stage=4, names_on=False, says=[[.3, 2.9, '<b>Pick a side.</b><br>The next one counts.', None]]))
        d.sc.append(dict(final=q, mode='live' if q == m else 'short', **({} if q == m else dict(show=two_goals(films[q], 1 if q == 0 else 2))), **(dict(stage=4, music=MUSIC[4]) if q == 0 else {}), **(dict(last_man=True) if q == m else dict(kick=KICK[q]) if q in KICK else {})))
    d.sc.append(dict(series=1, secs=3.2))                   # straight after the last whistle, when the score has just changed
    N = R['numbers']; row = lambda t, k, u='': f'<tr><td>{t}</td><td>{N[k][0]}{u}</td><td>{N[k][1]}{u}</td></tr>'; lose = int(R['wins'][0] > R['wins'][1])
    # the last two cards stand beside goals of the final, so football never stops for long: a goal of the winner for the numbers, the last goal the loser let in for its answer
    gl = [(q, e[0] + SUB) for q in range(1, m + 1) for e in films[q]['events'] if e[1] == 'goal' and e[2] == 1 - lose and not e[3]['own']]; beside = lambda g: dict(clip=['final', g[0], max(0, g[1] - 135), g[1]], replay=True, hold=1.6, lite=True) if gl else dict(clip=['g0', 4, 0, 2], cam='wide', tail=6)
    d.sc.append(dict(**beside(gl[0] if gl else 0), score=False, names_on=False, plate='', hud=dict(clock='none'), cardT=[0, 99], card='<h2>The final, all matches</h2><table><tr><th></th><th>{A}</th><th>{B}</th></tr>' + row('Goals', 'goals') + (row('Own goals', 'own') if sum(N['own']) else '') + row('Shots', 'shots') + row('Passes', 'passes') + row('Had the ball', 'possession', '%') + row('Balls won', 'won') + '</table>'))
    d.sc.append(dict(**beside(gl[-1] if gl else 0), score=False, names_on=False, hud=dict(clock='none'), cardT=[0, 99], card=f'<h2>We asked {d.who[lose].title() if not test else d.who[lose]} why it lost.</h2><p>"TEST: its own answer goes here, word for word."</p>'))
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
    # upright, a ball right behind the near goal line fills the bottom of the picture with an empty wall: such moments go last
    d.last_choice = lambda tag, x: float(np.mean(w.load(tag)[x['match']]['frames'][x['a']:x['b'], 24] < -12)) > .4
    for i, k in enumerate(steps):
        j = 3 if k == last else i; d.clip(f'g{k}', want[j], L[i] - (1.5 if j > 1 else 0), hud=dict(clock='none'), score=False, plate='', names_on=False, stage=min(i, 3), hold=1.5, goal_zoom=False, lock=True, **(dict(music='11-final-boss', title=f'<b>{last:,} GAMES</b><br>IN 30 SECONDS', title_t=[0, 2.6]) if i == 0 else {}))
        z = d.sc[-1]; z['says'] = []; z.pop('stare', None); nx = full(steps[i + 1]) if i + 1 < len(steps) else full(k); z['count'] = [[0, full(k)], [-.4, full(k)], [-.01, nx]]; z.update(dict(still=True) if i == 1 else {})
    A, B = (f"{q}'S TEAM" if not test else q for q in d.who); d.sc.append(dict(lineup=2, secs=2.6, stage=4, says=[[.2, 2.6, f'<b style="color:var(--a)">{A}</b> v <b style="color:var(--b)">{B}</b>', None]], sfx=[['whistle-start', 1.9, .5]]))
    f = w.load('final')[1]; sh = [e for e in f['events'] if e[1] == 'shot']; a = sh[0][0] if sh else 90
    d.sc.append(dict(clip=['final', 1, 0, 66], hud=dict(clock='none'), score=False, names_on=False)); d.sc.append(dict(clip=['final', 1, max(67, a - 36), a + 1], hud=dict(clock='none'), score=False, names_on=False, tail=1.6, big='<span style="position:relative;top:130px">WHO WINS?</span>', big_from=round((a + 1 - max(67, a - 36)) / 30 + .1, 2)))
    S = dict(names=d.who, test='TEST CUT' if test else '', size=[720, 1280], dir='short', lines=[q['lines'] for q in d.T], scenes=d.sc); p = w.d / 'short.json'
    if p.exists(): p = w.d / 'short.new.json'
    p.write_text(json.dumps(S, indent=1, ensure_ascii=False)); print(p, len(d.sc), 'scenes')
