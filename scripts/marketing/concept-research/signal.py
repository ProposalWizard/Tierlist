"""Concept research: is there interest in a video idea, and is there a gap?
Reads public YouTube search pages and YouTube/Google autocomplete. No login, no API key.

  python3 signal.py idea "<search words>" [--ac "<autocomplete start>"] [--word <must appear>] [--wide "<wider topic>"]
      Similar videos with views and age, plus the signal summary and a verdict.
  python3 signal.py ac "<topic>"
      Every autocomplete search around a topic (YouTube + Google): what people want to know.
  python3 signal.py plan <ideas.json>
      One line per idea. ideas.json = [["strand","name","search words","ac start","word"], ...]

Numbers are rough: search shows ~20 results and moves between runs. Use them to rank, not as facts.
"""
import re, json, sys, statistics, subprocess, urllib.parse
from concurrent.futures import ThreadPoolExecutor

def get(url, t=25):
    return subprocess.run(['curl', '-s', '-m', str(t), '-H', 'Accept-Language: en-GB',
                           '-H', 'User-Agent: Mozilla/5.0', url], capture_output=True, text=True).stdout

def num(t):
    m = re.match(r'([\d.,]+)\s*([KMBkmb]?)', t or '')
    if not m: return 0
    return int(float(m.group(1).replace(',', '')) * {'': 1, 'K': 1e3, 'M': 1e6, 'B': 1e9}[m.group(2).upper()])

def months(a):
    m = re.search(r'(\d+)\s*(s|min|h|d|w|mo|y)', (a or '').replace('Streamed ', ''))
    if not m: return 99
    n, u = int(m.group(1)), m.group(2)
    return {'s': 0, 'min': 0, 'h': 0, 'd': n / 30, 'w': n / 4.3, 'mo': n, 'y': 12 * n}[u]

def walk(o):
    if isinstance(o, dict):
        if 'videoRenderer' in o: yield o['videoRenderer']
        for v in o.values(): yield from walk(v)
    elif isinstance(o, list):
        for v in o: yield from walk(v)

def search(q):
    h = get('https://www.youtube.com/results?search_query=' + urllib.parse.quote(q))
    m = re.search(r'var ytInitialData = (\{.*?\});</script>', h, re.S)
    out = []
    if not m: return out
    for v in walk(json.loads(m.group(1))):
        try:
            raw = v.get('viewCountText', {}).get('simpleText', '') or v.get('shortViewCountText', {}).get('simpleText', '')
            age = v.get('publishedTimeText', {}).get('simpleText', '')
            out.append(dict(id=v['videoId'], t=v['title']['runs'][0]['text'], ch=v['ownerText']['runs'][0]['text'],
                            v=num(raw), age=age, mo=months(age), len=v.get('lengthText', {}).get('simpleText', 'live/short')))
        except Exception:
            pass
    return out

def suggest(q, yt=True):
    u = 'https://suggestqueries.google.com/complete/search?client=firefox&hl=en-GB&gl=gb' + ('&ds=yt' if yt else '') + '&q=' + urllib.parse.quote(q)
    try: return json.loads(get(u, 10))[1]
    except Exception: return []

def fmt(n): return f"{n/1e6:.1f}M" if n >= 1e6 else f"{n/1e3:.0f}k"

def summary(vids, sug, word):
    rec = [x for x in vids if x['mo'] <= 12]
    hit = [s for s in sug if (word or '') in s]
    med = statistics.median([x['v'] for x in rec]) if rec else 0
    s = dict(found=len(vids), recent=len(rec), recent100k=sum(1 for x in rec if x['v'] >= 1e5),
             top=max([x['v'] for x in vids], default=0), rtop=max([x['v'] for x in rec], default=0),
             rmedian=med, searched=len(hit) > 0, sug=hit[:6])
    watched = s['recent100k'] >= 1
    crowded = s['recent100k'] >= 8
    if s['found'] <= 8 and s['top'] < 1e5:
        v = 'EMPTY: a GAP only with a fresh trigger (Cunha); with no trigger, a DEAD ZONE (Haaland touches)'
    elif s['searched'] and watched: v = 'STRONG' + (' but CROWDED: need a different angle' if crowded else '')
    elif s['searched'] or watched: v = 'OK: 1 of the 2 measured checks'
    elif s['top'] >= 1e6: v = 'OLD PROOF only: evergreen, low priority'
    else: v = 'WEAK: only as a labelled swing'
    s['verdict'] = v
    return s

def idea(q, ac=None, word=None, wide=None):
    vids = search(q); sug = suggest(ac or q)
    s = summary(vids, sug, word)
    print(f"\nSimilar videos for: {q}\n")
    for x in sorted(vids, key=lambda x: -x['v'])[:20]:
        print(f"{fmt(x['v']):>7} | {x['age']:>10} | {x['len']:>9} | {x['t'][:70]} | {x['ch']}")
    print(f"\nAutocomplete ({ac or q}): {', '.join(sug[:10]) or 'none'}")
    print(f"Recent (12 mo): {s['recent']} videos, {s['recent100k']} over 100k, median {fmt(s['rmedian'])}, top {fmt(s['rtop'])}. All-time top {fmt(s['top'])}.")
    print(f"VERDICT: {s['verdict']}  (add the trigger check by hand: news, a viral clip, a big account posting it)")
    if wide:
        w = [x for x in search(wide) if x['mo'] <= 12]
        print(f"\nINTEREST in the wider topic ({wide}), last 12 mo: {len(w)} videos, "
              f"{sum(1 for x in w if x['v'] >= 1e5)} over 100k, median {fmt(statistics.median([x['v'] for x in w]) if w else 0)}")
        for x in sorted(w, key=lambda x: -x['v'])[:6]: print(f"  {fmt(x['v']):>7} | {x['age']:>10} | {x['t'][:70]}")

def ac_mode(topic):
    starts = [topic, topic + ' '] + [topic + ' ' + c for c in 'abcdefghijklmnopqrstuvwxyz'] + \
             [p + ' ' + topic for p in ['why is', 'why did', 'is', 'how good was', 'how good is', 'what happened to', 'how does', 'why does']] + \
             [topic + ' ' + w for w in ['vs', 'now', 'stream', 'interview', 'prime', 'explained', 'goal', '2026']]
    seen = {}
    with ThreadPoolExecutor(8) as ex:
        for src, yt in (('YouTube', True), ('Google', False)):
            for res in ex.map(lambda s: suggest(s, yt), starts):
                for r in res:
                    if topic.split()[0].lower() in r.lower(): seen.setdefault(r, set()).add(src)
    both = sorted(k for k, v in seen.items() if len(v) == 2)
    print(f"{len(seen)} searches. On BOTH YouTube and Google ({len(both)}):")
    for k in both: print(' ', k)
    print('Only one source:')
    for k in sorted(k for k, v in seen.items() if len(v) == 1): print(f"  {k}  [{list(seen[k])[0]}]")

def plan(path):
    items = json.load(open(path))
    def run(it):
        s, name, q, ac, w = (list(it) + ['', ''])[:5]
        return s, name, summary(search(q), suggest(ac or q), w)
    with ThreadPoolExecutor(6) as ex: R = list(ex.map(run, items))
    print('strand | idea | top in 12 mo | 100k+ in 12 mo | searched | verdict')
    for s, n, r in R:
        print(f"{s} | {n} | {fmt(r['rtop'])} | {r['recent100k']} | {'yes' if r['searched'] else 'no'} | {r['verdict']}")

if __name__ == '__main__':
    a = sys.argv[1:]
    if not a: print(__doc__); sys.exit()
    opt = lambda k: a[a.index(k) + 1] if k in a else None
    if a[0] == 'idea': idea(a[1], opt('--ac'), opt('--word'), opt('--wide'))
    elif a[0] == 'ac': ac_mode(a[1])
    elif a[0] == 'plan': plan(a[1])
