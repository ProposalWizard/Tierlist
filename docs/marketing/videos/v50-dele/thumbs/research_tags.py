#!/usr/bin/env python3
"""R-research: 38 real thumbnails, tagged by eye (11 Dec 2026), counted.

Reads .recordings/v50-dele/research_thumbs/index.json (views, age, channel, subs
from public YouTube search) and the tags below. Prints the pattern counts.
Tags per video: face size (huge >40% of height, big 25-40, medium 12-25,
small <12, none), people, words on the thumbnail, picture type
(C cut-out on graphic, P real photo, M match frame, D drawing), split
then-vs-now, title angle (D decline/mystery, G glory/prime, Q question,
N neutral), mood of the picture (S serious/sad, A action/joy, N neutral).
"""
import json, statistics as st, sys
IDX = '.recordings/v50-dele/research_thumbs/index.json'
# id: (face, people, words, text, type, split, angle, mood, colour, note)
T = {
 'LyDL9EUIdy0': ('big', 1, 2, 'DELE EXCLUSIVE', 'P', 0, 'N', 'N', 'blue', 'Interview: the source event, not a thumbnail lesson'),
 'umwyowf58ew': ('big', 1, 0, '', 'P', 0, 'D', 'S', 'grey', 'Documentary still of Mourinho; no Dele'),
 'YaxrlmPMG9E': ('big', 2, 0, '', 'P', 0, 'D', 'S', 'white', 'Dele + Keane side by side, no words'),
 'dAew9kqKMsQ': ('medium', 1, 4, '10 OF THE BEST', 'P', 0, 'G', 'A', 'navy', 'Club channel glory list: 0.19 views per sub'),
 'RWK39ZTZPL4': ('medium', 3, 4, 'DAY IN THE LIFE', 'P', 0, 'N', 'N', 'grey', "Dele's own channel"),
 'bzYTJ6o64VQ': ('big', 3, 4, 'SO HARD TO SEE', 'P', 0, 'D', 'S', 'dark', 'Three panels, quote in a white box'),
 'YWS57U8OKL0': ('big', 1, 3, 'calling... HARRY KANE', 'P', 0, 'D', 'S', 'warm', 'Phone pop-up: a moment you want to see. 422 views per sub'),
 'svTiz_Z_4Ag': ('none', 1, 3, "WHAT COULD'VE BEEN", 'D', 0, 'D', 'S', 'purple', 'Drawn, from behind, shirt 20'),
 'VBfN1oKDMCI': ('huge', 1, 3, 'WHY HE FAILED', 'C', 0, 'D', 'S', 'black', 'Huge face + 3 words, newspaper text, flames'),
 'iaaTEZFOtSA': ('big', 1, 2, 'WHAT HAPPENED?', 'C', 0, 'D', 'S', 'white', 'Up-then-down chart behind the face'),
 'OuY9u2gsGIM': ('small', 2, 0, '', 'M', 0, 'D', 'A', 'green', 'Match frame: Dele bearing down on the keeper, no words'),
 'L-JQH3NuqlU': ('big', 2, 2, 'WHAT HAPPENED?', 'P', 0, 'D', 'S', 'navy', 'Dele + Keane split, quote marks'),
 'BLtjwK6ZXv4': ('huge', 1, 3, 'MISSING 1252 DAYS', 'C', 0, 'D', 'S', 'dark red', 'Hand over eye, huge face, number'),
 'hGX7ipdJRxc': ('small', 1, 0, '', 'P', 0, 'D', 'S', 'navy', 'Small Dele head down in a full stadium. 159 views per sub'),
 'JWZltCcIOU0': ('medium', 2, 3, 'THE FALLEN EMPEROR', 'P', 1, 'D', 'S', 'green', 'Then (fit) vs now (not), caption across'),
 'GvIEpmQcn5M': ('huge', 1, 5, 'WHAT HAPPENED TO MARIO BALOTELLI', 'C', 0, 'D', 'S', 'dark', 'Huge crying face left, words right'),
 'pPX2fX_AD5E': ('medium', 2, 2, '2004 2024', 'P', 1, 'D', 'S', 'green', 'Two years, then vs now (subs look wrong)'),
 'zK46CEX94q0': ('small', 5, 3, 'WHY ALWAYS HIM?', 'P', 0, 'D', 'A', 'sky blue', 'Famous shirt line as the caption'),
 '1VCjbSaFkmk': ('medium', 2, 6, 'FROM SUPERSTAR WONDERKID TO BURNOUT GANGSTER', 'C', 1, 'D', 'S', 'dark', 'Then vs now, red line'),
 'tgzA1yahRsQ': ('small', 1, 0, '', 'M', 0, 'D', 'A', 'green', 'Match frame, no words'),
 '8v1-LAnkeOs': ('big', 1, 2, 'FUNKY BEHAVIOR', 'P', 0, 'D', 'N', 'white', 'Mask celebration'),
 'E8LRbSD-BUo': ('big', 2, 0, '', 'D', 1, 'D', 'S', 'neon', 'Drawn then vs now, arrows up/down'),
 'TldIYXzAKb0': ('small', 1, 3, 'WHAT WENT WRONG?', 'P', 0, 'D', 'S', 'green', 'Sat on the pitch, caption across the middle'),
 '7lN1PRN7C0w': ('small', 1, 2, 'WHAT HAPPENED?', 'P', 0, 'D', 'S', 'green', 'Sat on the pitch, caption across the middle'),
 'Ggam4fGI7RQ': ('small', 2, 0, '', 'M', 0, 'G', 'A', 'green', 'Match frame, no words. 19.8M'),
 'D5ue1K9_7rg': ('medium', 1, 0, '', 'P', 0, 'G', 'A', 'dark red', 'Kissing the Ballon d\'Or'),
 'iuGMhTpWK5o': ('big', 2, 0, '', 'P', 0, 'G', 'N', 'blue', 'Hazard + black-and-white Messi'),
 'Quy2oo9eyvk': ('small', 2, 0, '', 'M', 0, 'G', 'N', 'green', 'Match frame, no words'),
 'o2tDhbgYEdk': ('small', 3, 0, '', 'M', 0, 'G', 'A', 'green', 'Match frame, dribble'),
 'q5kyarYL1Jc': ('medium', 1, 0, '', 'P', 0, 'G', 'S', 'green', 'One player staring, pitch behind, no words. 1.06M in 2 weeks'),
 'zXYa6roaxTE': ('big', 1, 0, '', 'P', 0, 'G', 'S', 'green', 'One player staring, pitch behind, no words'),
 'ElkpnAS7G_Q': ('medium', 1, 0, '', 'C', 0, 'G', 'A', 'red', 'Cut-out + goal frame with an arrow'),
 'G5XjOFuQdw8': ('small', 2, 0, '', 'M', 0, 'G', 'A', 'green', 'Match frame, no words. 354 views per sub'),
 'h0N67Mh7htE': ('medium', 1, 0, '', 'P', 0, 'G', 'A', 'red', 'Celebration, arms out'),
 'Hasc5WtaEms': ('big', 3, 3, 'WHEN HE PEAKED!', 'C', 0, 'Q', 'S', 'red', 'Same man at three ages'),
 'TItHZ5kaeSM': ('big', 1, 1, 'PRIME', 'C', 0, 'G', 'A', 'blue', 'One giant word behind the head'),
 'NHU9bW0SGlM': ('big', 1, 5, 'JUST HOW GOOD WAS HE?', 'P', 0, 'Q', 'A', 'pink', 'Ballon d\'Or kiss + the question across the middle. 6.0M'),
 '_Y9XSUgSSL4': ('small', 3, 0, '', 'M', 0, 'G', 'A', 'green', 'Match frame, no words'),
}
SUSPECT_SUBS = {'umwyowf58ew', 'pPX2fX_AD5E', 'Hasc5WtaEms'}  # channel match looks wrong or missing

def main():
    L = json.load(open(IDX)); by = {v['id']: v for v in L}
    rows = [dict(by[i], face=t[0], people=t[1], words=t[2], text=t[3], kind=t[4], split=t[5],
                 angle=t[6], mood=t[7], colour=t[8], note=t[9]) for i, t in T.items()]
    n = len(rows); med = lambda xs: int(st.median(xs)) if xs else 0
    def line(label, sel):
        s = [r for r in rows if sel(r)]
        vps = [r['v'] / r['subs'] for r in s if r.get('subs') and r['id'] not in SUSPECT_SUBS]
        print(f"{label:<44} {len(s):>2}/{n}  median views {med([r['v'] for r in s]):>9,}  median views/sub {st.median(vps) if vps else 0:6.2f}")
    print('== faces'); [line(f'face {f}', lambda r, f=f: r['face'] == f) for f in ('huge', 'big', 'medium', 'small', 'none')]
    print('== words'); line('0 words', lambda r: r['words'] == 0); line('1-3 words', lambda r: 1 <= r['words'] <= 3); line('4+ words', lambda r: r['words'] >= 4)
    print('== picture'); [line(f'type {k}', lambda r, k=k: r['kind'] == k) for k in 'PMCD']; line('then-vs-now split', lambda r: r['split'])
    line('one person only', lambda r: r['people'] == 1); line('two+ people', lambda r: r['people'] >= 2)
    line('green pitch the main colour', lambda r: r['colour'] == 'green')
    print('== angle'); [line(f'angle {k}', lambda r, k=k: r['angle'] == k) for k in 'DGQN']
    line('Dele videos: decline/mystery', lambda r: r['group'] == 'dele' and r['angle'] == 'D')
    line('Dele videos: glory', lambda r: r['group'] == 'dele' and r['angle'] == 'G')
    line('glory angle with 0 words', lambda r: r['angle'] == 'G' and r['words'] == 0)
    line('decline angle with 1-3 words', lambda r: r['angle'] == 'D' and 1 <= r['words'] <= 3)
    line('huge/big face + 1-3 words', lambda r: r['face'] in ('huge', 'big') and 1 <= r['words'] <= 3)
    line('a number in the words', lambda r: any(c.isdigit() for c in r['text']))
    line('a question mark', lambda r: '?' in r['text'])
    print('== mood'); [line(f'mood {k}', lambda r, k=k: r['mood'] == k) for k in 'SAN']
    print('== by group'); [line(f'group {g}', lambda r, g=g: r['group'] == g) for g in ('dele', 'whathappened', 'prime', 'howgood')]
    print('== top views per subscriber (suspect subs left out)')
    for r in sorted([r for r in rows if r.get('subs') and r['id'] not in SUSPECT_SUBS], key=lambda r: -r['v'] / r['subs'])[:8]:
        print(f"  {r['v']/r['subs']:7.1f}x  {r['v']:>10,}  {r['ch'][:22]:<22} face {r['face']:<6} words {r['words']} type {r['kind']}  {r['t'][:50]}")
    words = {}
    for r in rows:
        for w in r['text'].upper().replace('?', '').replace('!', '').split():
            words[w] = words.get(w, 0) + 1
    print('== words used more than once:', ', '.join(f'{w} {c}' for w, c in sorted(words.items(), key=lambda x: -x[1]) if c > 1))
    if '--json' in sys.argv:
        json.dump(rows, open(sys.argv[sys.argv.index('--json') + 1], 'w'), indent=0)

if __name__ == '__main__':
    main()
