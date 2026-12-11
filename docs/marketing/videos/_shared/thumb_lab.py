#!/usr/bin/env python3
"""Thumbnail lab page for one video (video-concepting skill, section 3e).

Usage: thumb_lab.py <video folder>   e.g. docs/marketing/videos/v50-dele
Reads <folder>/thumb-lab.json. Images are paths under its "media" folder
(.recordings/..., never in git). Writes <media>/thumb-lab/index.html + img/
(full size max 1280 wide, plus a 320 px phone twin, all JPEG). The last line
printed is the files map for publishing as an artifact.

The page is a timeline, OLDEST FIRST (Harry, 11 Dec 2026: "I want to see every
iteration ... and why you're making them"):
  Why these top 3 -> Page 0 (what already works) -> every round in order
  -> Titles -> YouTube tests.

JSON format (top level):
  video, media            name, and the folder images live under
  titles                  [{text, note}]  every title option with its score
  headlines               [{num, text}]   3-5 plain numbers shown on Page 0
  page0_round             id of the research round (its options = the wall)
  top3_intro              one honest line above the top 3
  top3                    [{img, label, evidence, weak, fix}]
                          evidence = which hypothesis + which numbers;
                          weak = the honest weakness (never skip it);
                          fix = which round would fix it
  tests                   [{date, what, winner, ctr}]  real YouTube results
  planned_tests           [{what, status}]  thumbnail AND title tests to run
  rounds                  in the order they were made, each:
    id, date, idea        round name
    testing               the ONE idea this round tests
    why                   why we tried it: the research finding or the
                          previous round's result that led here (REQUIRED)
    learned               what we learned -> what the next round does
                          (REQUIRED once the round is done)
    notes                 [lines] shown above the pictures (optional)
    status                e.g. planned / building, when there are no pictures
    options               [{img, label, verdict, note}]
                          verdict: pick / drop / later / ref / test
                          note: the one-line reason for the verdict
"""
import json, os, sys, html, shutil
from PIL import Image

folder = sys.argv[1].rstrip('/')
lab = json.load(open(os.path.join(folder, 'thumb-lab.json')))
media = lab['media']
out = os.path.join(media, 'thumb-lab')
shutil.rmtree(os.path.join(out, 'img'), ignore_errors=True)
os.makedirs(os.path.join(out, 'img'), exist_ok=True)
E = html.escape
files = {}


def img(rel):
    """Full (<=1280 wide) and phone (320 wide) JPEGs; returns (full, small) paths."""
    src = os.path.join(media, rel)
    if not os.path.exists(src):
        return None
    base = rel.replace('/', '_').rsplit('.', 1)[0]
    full, small = f'img/{base}.jpg', f'img/{base}_320.jpg'
    if full not in files:
        im = Image.open(src).convert('RGB')
        a = im.copy(); a.thumbnail((1280, 1280)); a.save(os.path.join(out, full), quality=82)
        b = im.copy(); b.thumbnail((320, 320)); b.save(os.path.join(out, small), quality=82)
        files[full] = os.path.join(out, full); files[small] = os.path.join(out, small)
    return full, small


VERD = {'pick': ('Picked', 'pk'), 'drop': ('Dropped', 'dr'), 'later': ('Later', 'lt'),
        'ref': ('Reference', 'rf'), 'test': ('In YouTube test', 'ts')}


def card(o):
    p = img(o['img'])
    if not p:
        return ''
    v, cls = VERD.get(o.get('verdict', ''), ('Not picked', 'np'))
    return f'''<figure class="card"><img src="{p[0]}" alt="{E(o['label'])}" loading="lazy">
<div class="row"><div class="twin"><img src="{p[1]}" alt="" loading="lazy"><small>search size</small></div>
<div><b>{E(o['label'])}</b> <span class="v {cls}">{v}</span><p>{E(o.get('note', ''))}</p></div></div></figure>'''


def wall_card(o):
    p = img(o['img'])
    if not p:
        return ''
    return f'''<figure class="wcard"><img src="{p[1]}" alt="{E(o['label'])}" loading="lazy">
<figcaption><b>{E(o['label'])}</b><span>{E(o.get('note', ''))}</span></figcaption></figure>'''


def notes(r):
    n = ''.join(f'<li>{E(x)}</li>' for x in r.get('notes', []))
    return f'<ul class="notes">{n}</ul>' if n else ''


def step(r, n, page0=False):
    head = 'Page 0' if page0 else r['id']
    if page0:
        nums = ''.join(f'<div class="num"><b>{E(h["num"])}</b><span>{E(h["text"])}</span></div>'
                       for h in lab.get('headlines', []))
        body = f'<div class="nums">{nums}</div>{notes(r)}<h3>The wall: {len(r.get("options", []))} real thumbnails</h3>' \
               f'<div class="wall">{"".join(wall_card(o) for o in r.get("options", []))}</div>'
    else:
        cards = ''.join(card(o) for o in r.get('options', []))
        body = notes(r) + (f'<div class="grid">{cards}</div>' if cards else
                           ('' if r.get('notes') else f'<p class="wait">{E(r.get("status", "no pictures yet"))}: pictures land here when ready.</p>'))
    learned = r.get('learned', '')
    learned = f'<div class="learned"><b>What we learned → next</b><p>{E(learned)}</p></div>' if learned else \
        f'<div class="learned todo"><b>What we learned → next</b><p>{E(r.get("status", "Not run yet"))}.</p></div>'
    return f'''<section class="step" id="{E(r['id'])}"><div class="dot"></div>
<p class="when"><span class="id">{E(head)}</span> {E(r['date'])}</p>
<h2>{E(r['idea'])}</h2>
<p class="test"><b>Testing:</b> {E(r.get('testing', r['idea']))}</p>
<p class="why"><b>Why we tried this:</b> {E(r.get('why', ''))}</p>
{body}{learned}</section>'''


p0id = lab.get('page0_round')
p0 = [r for r in lab['rounds'] if r['id'] == p0id]
rest = [r for r in lab['rounds'] if r['id'] != p0id]
timeline = (step(p0[0], 0, True) if p0 else '') + ''.join(step(r, i + 1) for i, r in enumerate(rest))
chips = ''.join(f'<a href="#{E(r["id"])}">{E(r["id"])}</a>' for r in (p0 + rest))

top = ''
for t in lab.get('top3', []):
    p = img(t['img'])
    pic = f'<img src="{p[0]}" alt="{E(t["label"])}">' if p else ''
    twin = f'<div class="twin"><img src="{p[1]}" alt=""><small>search size</small></div>' if p else ''
    top += f'''<article class="top">{pic}<div class="tb"><div class="row" style="padding:0">{twin}<h3>{E(t['label'])}</h3></div>
<p><b class="ok">Evidence:</b> {E(t['evidence'])}</p><p><b class="bad">Honest weakness:</b> {E(t['weak'])}</p>
<p><b class="fx">Fix:</b> {E(t['fix'])}</p></div></article>'''

titles = ''.join(f'<li><b>{E(t["text"])}</b><span>{E(t.get("note", ""))}</span></li>' for t in lab['titles'])
tests = ''.join(f'<tr><td>{E(t["date"])}</td><td>{E(t["what"])}</td><td>{E(t.get("winner", "running"))}</td><td>{E(str(t.get("ctr", "")))}</td></tr>' for t in lab.get('tests', []))
tests += ''.join(f'<tr><td>next</td><td>{E(t["what"])}</td><td>{E(t.get("status", "not started"))}</td><td></td></tr>' for t in lab.get('planned_tests', []))
tests = tests or '<tr><td colspan="4">No YouTube test yet.</td></tr>'

page = f'''<title>Thumbnail lab · {E(lab['video'])}</title>
<meta name="claude:search" content="A thumbnail lab for one YouTube video, laid out as a timeline oldest first: what already works (real thumbnails with numbers), then every round of thumbnail options with what it tested, why, the verdicts and what was learned. Also why the top three were picked with honest weaknesses, the title options and the YouTube A/B tests.">
<meta name="claude:viewport-fit-sides" content="cover">
<style>
/* VOICE work
   IDEA a lab notebook: one dated entry per round, a line down the side joining them
   PICTURE the thumbnails themselves, full size, each with its search-size twin
   COLOUR near-black ground, white ink, pitch green #1fd36b for picks, red for drops
   TYPE Poppins 800 + system sans
   LAYOUT top 3 first, then a single-column timeline oldest first; phone-first */
:root{{color-scheme:dark;--bg:#0f1112;--card:#191c1e;--ink:#f2f3f1;--mut:#a3aaa5;--g:#1fd36b;--r:#ff6a5f;--y:#ffd23f;--b:#4aa3ff}}
*{{box-sizing:border-box;min-width:0}}
body{{background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,sans-serif;margin:0;overflow-x:clip}}
.band{{padding-block:24px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));max-width:920px;margin:0 auto}}
h1{{font:800 clamp(28px,6vw,44px)/1.05 Poppins,system-ui,sans-serif;letter-spacing:-.02em;margin:0 0 8px}}
h2{{font:800 22px/1.2 Poppins,system-ui,sans-serif;margin:2px 0 8px}}
h3{{font:800 17px/1.25 Poppins,system-ui,sans-serif;margin:0}}
.lead{{color:var(--mut);margin:0}}
.chips{{display:flex;flex-wrap:wrap;gap:6px;margin:14px 0 0}}
.chips a{{background:var(--card);border-radius:20px;padding:4px 11px;color:var(--mut);text-decoration:none;font-size:14px}}
.box{{background:var(--card);border-radius:14px;padding:16px;margin-top:22px}}
.top{{background:#141719;border-radius:12px;overflow:hidden;margin-top:14px}}
.top>img{{display:block;width:100%;aspect-ratio:16/9;object-fit:cover}}
.tb{{padding:12px}}.tb p{{margin:8px 0 0;font-size:15px}}
.ok{{color:var(--g)}}.bad{{color:var(--r)}}.fx{{color:var(--y)}}
.timeline{{margin-top:28px;border-left:2px solid #2c3133;padding-left:18px}}
.step{{position:relative;margin-bottom:38px}}
.dot{{position:absolute;left:-26px;top:6px;width:14px;height:14px;border-radius:50%;background:var(--g);border:3px solid var(--bg)}}
.when{{margin:0;color:var(--mut);font-size:14px}}
.id{{background:var(--g);color:#06140b;border-radius:6px;padding:1px 8px;font-weight:700;margin-right:6px}}
.test,.why{{margin:6px 0}}
.why{{color:var(--mut)}}.why b,.test b{{color:var(--ink)}}
.nums{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:10px;margin:12px 0}}
.num{{background:var(--card);border-radius:12px;padding:12px}}
.num b{{display:block;font:800 24px/1.1 Poppins,system-ui,sans-serif;color:var(--y)}}
.num span{{color:var(--mut);font-size:14px}}
.wall{{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-top:10px}}
.wcard{{margin:0;background:var(--card);border-radius:8px;overflow:hidden}}
.wcard img{{display:block;width:100%;aspect-ratio:16/9;object-fit:cover}}
.wcard figcaption{{padding:6px 8px;font-size:12px;line-height:1.35}}
.wcard span{{display:block;color:var(--mut)}}
.grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr));gap:14px;margin-top:12px}}
.card{{margin:0;background:var(--card);border-radius:12px;overflow:hidden}}
.card>img{{display:block;width:100%;aspect-ratio:16/9;object-fit:cover}}
.row{{display:flex;gap:12px;padding:12px;align-items:flex-start}}
.twin{{flex:none;width:120px;text-align:center}}
.twin img{{display:block;width:120px;aspect-ratio:16/9;object-fit:cover;border-radius:4px}}
.twin small{{color:var(--mut);font-size:11px}}
.row p{{margin:4px 0 0;color:var(--mut);font-size:14px}}
.v{{font-size:12px;border-radius:5px;padding:1px 7px;white-space:nowrap}}
.pk{{background:var(--g);color:#06140b}}.dr{{background:var(--r);color:#fff}}.lt{{background:var(--y);color:#222}}.rf,.np{{background:#3a3f42}}.ts{{background:var(--b);color:#04121f}}
.notes{{background:var(--card);border-radius:12px;padding:12px 12px 12px 30px;margin:10px 0 0;display:grid;gap:5px;font-size:15px}}
.learned{{border-left:4px solid var(--y);background:#1d1b12;border-radius:0 12px 12px 0;padding:10px 14px;margin-top:14px}}
.learned p{{margin:4px 0 0}}.learned.todo{{border-color:#3a3f42;background:var(--card);color:var(--mut)}}
.wait{{background:var(--card);border-radius:12px;padding:20px;color:var(--mut);margin:12px 0 0}}
.titles{{list-style:none;padding:0;margin:12px 0 0;display:grid;gap:8px}}
.titles li{{background:var(--card);border-radius:10px;padding:10px 12px}}
.titles span{{display:block;color:var(--mut);font-size:14px}}
.scroll{{overflow-x:auto}}table{{border-collapse:collapse;width:100%;font-size:14px}}td,th{{text-align:left;padding:8px;border-bottom:1px solid #2a2e30}}
</style>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@800&display=swap" rel="stylesheet">
<div class="band"><h1>Thumbnail lab: {E(lab['video'])}</h1>
<p class="lead">Every thumbnail round, in order, oldest first. Each round tests one idea. Each says why we tried it and what we learned. The small picture beside each option is its size in YouTube search.</p>
<div class="chips"><a href="#top3">Top 3</a>{chips}<a href="#titles">Titles</a><a href="#tests">YouTube tests</a></div>
<section class="box" id="top3"><h2>Why these top 3</h2><p class="lead">{E(lab.get('top3_intro', ''))}</p>{top}</section>
<div class="timeline">{timeline}</div>
<section class="box" id="titles"><h2>Titles</h2><p class="lead">Every title option with its score. The top two go into YouTube's title test.</p><ul class="titles">{titles}</ul></section>
<section class="box" id="tests"><h2>YouTube tests (thumbnails and titles)</h2><div class="scroll"><table><tr><th>Date</th><th>What</th><th>Result</th><th>CTR</th></tr>{tests}</table></div></section>
</div>'''
open(os.path.join(out, 'index.html'), 'w').write(page)
print(os.path.join(out, 'index.html'))
print(json.dumps(files))
