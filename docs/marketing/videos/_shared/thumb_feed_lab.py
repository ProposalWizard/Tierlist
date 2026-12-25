#!/usr/bin/env python3
"""The multi-video THUMBNAIL LAB page: one tab per video, every option shown at phone-feed size inside a mock
YouTube home feed row, plus full size (Harry, 14 Dec 2026).

    python3 thumb_feed_lab.py [tabs.json]        default: thumb-feed-tabs.json next to this file

Add a video = make <video folder>/thumb-feed.json (see thumb_feed_make.py for the thumbnail fields; the page also
reads tab, video, slug, note, titles, feed, len, top3), render it with thumb_feed_make.py, add the folder to
"tabs" in thumb-feed-tabs.json, run this, publish.

NICHE MODE (Harry, 14 Dec 2026: "you used the same two thumbnails for research every time"). If thumb-feed.json has
"niche": {"pools": ["niche", "football_bornas"], "per_pool": [30, 15], "n": 4, "search": "raw/01.json",
"query": "...", "at": 3, "sheets": ["niche", "football_bornas"], "brief": [...], "findings": [...]},
every option's feed row gets a DIFFERENT seeded random set of real niche videos from yt_niche.py's niche.json
(.recordings/thumbs/<slug>/niche/), and the tab adds a search-results page for the query with our video at
position "at" (the option shown is switchable). The old fixed "feed" list is only used without "niche".

Writes <out>/index.html + img/ (1280 full + 720 feed copies, JPEG), and copies each video's top 3 as PNG to
.recordings/thumbs/<slug>/recommended/ (for Frame.io). Images stay in .recordings/, never in git.
The last line printed is the files map for publishing as an artifact.
"""
import html, json, os, random, re, shutil, sys
import datetime as dt
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "../../../.."))
E = html.escape
cfg = json.load(open(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "thumb-feed-tabs.json")))
out = os.path.join(REPO, cfg["out"])
shutil.rmtree(os.path.join(out, "img"), ignore_errors=True)
os.makedirs(os.path.join(out, "img"), exist_ok=True)
files = {}


def P(p):
    return p if os.path.isabs(p) else os.path.join(REPO, p)


def pic(src, name, full=True):
    """Feed copy (720 wide, sharp at 360 css px) and optional full 1280 copy. Returns (feed, full)."""
    im = Image.open(P(src)).convert("RGB")
    if abs(im.width / im.height - 16 / 9) > 0.02:          # YouTube crops to 16:9
        w = min(im.width, int(im.height * 16 / 9)); h = int(w * 9 / 16)
        im = im.crop(((im.width - w) // 2, (im.height - h) // 2, (im.width - w) // 2 + w, (im.height - h) // 2 + h))
    f = f"img/{name}_720.jpg"
    im.resize((720, 405), Image.LANCZOS).save(os.path.join(out, f), quality=84)
    files[f] = os.path.join(out, f)
    g = None
    if full:
        g = f"img/{name}.jpg"
        im.resize((1280, 720), Image.LANCZOS).save(os.path.join(out, g), quality=86)
        files[g] = os.path.join(out, g)
    return f, g


def sheet(src, name):
    f = f"img/{name}.jpg"
    im = Image.open(P(src)).convert("RGB")
    im.thumbnail((1600, 1600))
    im.save(os.path.join(out, f), quality=80)
    files[f] = os.path.join(out, f)
    return f


def _k(n):
    return f"{n/1e6:.1f}M" if n >= 1e6 else f"{n/1e3:.0f}K" if n >= 1e3 else str(int(n))


def _age(days):
    for n, w in ((365, "year"), (30, "month"), (7, "week"), (1, "day")):
        if days >= n:
            c = int(days // n)
            return f"{c} {w}{'s' if c > 1 else ''} ago"
    return "today"


def _len(d):
    d = (d or "").split(":")
    while len(d) > 2 and d[0] in ("00", "0"):
        d = d[1:]
    return ":".join([d[0].lstrip("0") or "0"] + d[1:]) if d and d[0] else ""


def card(img, title, ch, meta, length, ours=False):
    av = '<span class="av k">K</span>' if ours else f'<span class="av">{E(ch[:1])}</span>'
    return (f'<div class="yt{" ours" if ours else ""}"><div class="th"><img src="{img}" alt="" loading="lazy"><span class="len">{E(length)}</span></div>'
            f'<div class="meta">{av}<div><p class="tt"{" data-ours" if ours else ""}>{E(title)}</p><p class="ch">{E(ch)} · {E(meta)}</p></div></div></div>')


tabs, panels, recs = [], [], {}
for folder in cfg["tabs"]:
    v = json.load(open(os.path.join(P(folder), "thumb-feed.json")))
    slug, media = v["slug"], P(v["media"])
    top = {t["id"]: (i + 1, t["reason"]) for i, t in enumerate(v.get("top3", []))}
    nb = []
    NI = v.get("niche")
    ncard = {}
    if NI:
        nb_dir = os.path.join(REPO, ".recordings/thumbs", slug, "niche")
        NV = {x["id"]: x for x in json.load(open(os.path.join(nb_dir, "niche.json")))["videos"]}
        G = json.load(open(os.path.join(nb_dir, "groups.json")))
        pool = []
        for g, n in zip(NI["pools"], NI["per_pool"]):
            pool += [i for i in G[g] if i not in pool and os.path.exists(os.path.join(nb_dir, "img", i + ".jpg"))][:n]

        def ncard_of(i):
            if i not in ncard:
                x = NV[i]
                f, _ = pic(os.path.join(nb_dir, "img", i + ".jpg"), f"n_{i}", full=False)
                ncard[i] = card(f, x["title"], x["channel"], f'{_k(x["views"])} views · {_age(x["age_days"])}', _len(x["duration"]))
            return ncard[i]
    else:
        for j, n in enumerate(v.get("feed", [])):
            f, _ = pic(n["img"], f"{slug}_feed{j}", full=False)
            nb.append(card(f, n["title"], n["ch"], f'{n["views"]} · {n["age"]}', n.get("len", "")))
    first = v["titles"][0]["text"]
    opts, toprow = [], {}
    rec_dir = os.path.join(REPO, ".recordings/thumbs", slug, "recommended")
    shutil.rmtree(rec_dir, ignore_errors=True); os.makedirs(rec_dir, exist_ok=True)
    for t in v["thumbs"]:
        src = os.path.join(media, t["id"] + ".jpg")
        if not os.path.exists(src):
            continue
        f, g = pic(src, f"{slug}_{t['id']}")
        ours = card(f, first, "Knowitball", "New", v.get("len", ""), ours=True)
        if NI:
            pick = random.Random(t["id"]).sample(pool, NI.get("n", 4))
            nb = [ncard_of(i) for i in pick]
        row = (nb[0] if nb else "") + ours + "".join(nb[1:])
        words = " / ".join(x["t"].replace("|", " ") for x in t.get("text", [])) or t.get("stamp", {}).get("t", "")
        rk = top.get(t["id"])
        badge = f'<span class="rk">Top {rk[0]}</span>' if rk else ""
        why = f'<p class="why">{E(rk[1])}</p>' if rk else ""
        opts.append(f'''<article class="opt" id="{slug}-{t['id']}"><div class="feed"><div class="row">{row}</div></div>
<div class="cap"><h3>{badge}{E(t['id'].split('_', 1)[0].upper())}. {E(words)}</h3><p>{E(t['idea'])}</p>{why}
<details><summary>Full size, 1280 × 720</summary><img src="{g}" alt="{E(words)}" loading="lazy"></details></div></article>''')
        if rk:
            toprow[rk[0]] = (f, t, words, rk[1])
            dst = os.path.join(rec_dir, f"{rk[0]}_{t['id']}.png")
            Image.open(src).convert("RGB").save(dst)
            recs.setdefault(slug, []).append(dst)
    tops = "".join(f'''<a class="top" href="#{slug}-{t['id']}"><span class="n">{n}</span><img src="{f}" alt="{E(w)}"><b>{E(w)}</b><span>{E(r)}</span></a>'''
                   for n, (f, t, w, r) in sorted(toprow.items()))
    titles = "".join(f'<li><button type="button" class="tbtn{" on" if i == 0 else ""}" data-t="{E(x["text"])}">{E(x["text"])}</button><span>{E(x.get("note", ""))}</span></li>'
                     for i, x in enumerate(v["titles"]))
    research, feedhint = "", "Each row is a phone-size home feed (360 px cards) with two real videos from this topic beside ours. Swipe the row. Open \"Full size\" for 1280 × 720."
    if NI:
        feedhint = (f"Each row is a phone-size home feed (360 px cards). The {NI.get('n', 4)} videos around ours are a DIFFERENT random draw for every row, "
                    f"from the top {len(pool)} real videos of this niche (the winners and the {NI['per_pool'][-1]} best football copies). Swipe the row. Open \"Full size\" for 1280 × 720.")
        sr = [x for x in json.load(open(os.path.join(nb_dir, NI["search"]))) if x.get("type") == "video" and x.get("id") in NV][:NI.get("rows", 10)]
        def srow(x):
            f, _ = pic(os.path.join(nb_dir, "img", x["id"] + ".jpg"), f"n_{x['id']}", full=False) if os.path.exists(os.path.join(nb_dir, "img", x["id"] + ".jpg")) else (None, None)
            y = NV[x["id"]]
            return f'<div class="sr"><div class="th"><img src="{f}" alt=""><span class="len">{E(_len(y["duration"]))}</span></div><div class="srm"><p class="tt">{E(y["title"])}</p><p class="ch">{_k(y["views"])} views · {_age(y["age_days"])}</p><p class="ch">{E(y["channel"])}{" · " + _k(y["subs"]) + " subscribers" if y.get("subs") else ""}</p></div></div>'
        ids = [t["id"] for t in v["thumbs"] if os.path.exists(os.path.join(media, t["id"] + ".jpg"))]
        ours_sr = (f'<div class="sr ours"><div class="th"><img id="sr-{slug}" src="img/{slug}_{ids[0]}_720.jpg" alt=""><span class="len">{E(v.get("len", ""))}</span></div>'
                   f'<div class="srm"><p class="tt" data-ours>{E(first)}</p><p class="ch">New</p><p class="ch">Knowitball</p></div></div>')
        rows = [srow(x) for x in sr]
        rows.insert(NI.get("at", 3) - 1, ours_sr)
        picks = "".join(f'<button type="button" class="pk{" on" if i == 0 else ""}" data-img="img/{slug}_{tid}_720.jpg" data-to="sr-{slug}">{E(tid.split("_", 1)[0].upper())}</button>' for i, tid in enumerate(ids))
        sheets = "".join(f'<figure><img src="{sheet(os.path.join(nb_dir, "sheet_" + g + ".jpg"), f"{slug}_sheet_{g}")}" alt="Contact sheet: {E(g)}" loading="lazy"><figcaption>{E(c)}</figcaption></figure>'
                         for g, c in NI.get("sheets", {}).items())
        research = (f'<h3 class="sh">What the niche research found</h3><ul class="find">{"".join(f"<li>{E(x)}</li>" for x in NI.get("findings", []))}</ul>'
                    f'<h3 class="sh">The new brief</h3><ol class="find">{"".join(f"<li>{E(x)}</li>" for x in NI.get("brief", []))}</ol>'
                    f'<details><summary>Contact sheets: the real thumbnails, ranked by views a day</summary>{sheets}</details>'
                    f'<h3 class="sh">Search: “{E(NI["query"])}”</h3><p class="hint">The real top {len(sr)} results for this search ({E(NI.get("source", "Apify"))}, {E(NI.get("date", ""))}), with ours at number {NI.get("at", 3)}. Tap an option to put it in.</p>'
                    f'<div class="pks">{picks}</div><div class="srl">{"".join(rows)}</div>')
    tabs.append(f'<button type="button" role="tab" class="tab" data-tab="{slug}">{E(v["tab"])}</button>')
    panels.append(f'''<section class="panel" id="tab-{slug}" data-slug="{slug}" role="tabpanel" hidden>
<h2>{E(v['video'])}</h2><p class="lead">{E(v.get('note', ''))}</p>
<h3 class="sh">Recommended top 3</h3><div class="tops">{tops}</div>
<h3 class="sh">Titles</h3><p class="hint">Tap one to put it under every option below.</p><ul class="titles">{titles}</ul>
{research}
<h3 class="sh">All {len(opts)} options in the feed</h3><p class="hint">{feedhint}</p>
{''.join(opts)}</section>''')

page = f'''<title>{E(cfg['title'])}</title>
<meta name="claude:search" content="A thumbnail lab with one tab per YouTube video. Each tab shows 8 to 10 thumbnail options at phone home-feed size inside a mock YouTube feed row, with real competitor videos beside them, plus full size, the recommended top three with a reason each, and title options you can swap in.">
<meta name="claude:viewport-fit-sides" content="cover">
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@800&family=Roboto:wght@400;500&display=swap" rel="stylesheet">
<style>
/* VOICE work
   IDEA the YouTube home feed on a phone: our card sits between two real videos, at real size
   PICTURE the thumbnails themselves, 360 px wide in feed rows; full size on tap
   COLOUR near-black ground, white ink, yellow #ffd23f for top picks, YouTube red only on the tab underline
   TYPE Poppins 800 for headings, Roboto (YouTube's face) in the feed cards
   LAYOUT tabs on top, then top 3, titles, and one feed row per option; phone-first, 390 px checked */
:root{{color-scheme:dark;--bg:#0f1112;--card:#191c1e;--ink:#f2f3f1;--mut:#a3aaa5;--y:#ffd23f;--r:#ff3b30;--fbg:#0f0f0f;--fink:#f1f1f1;--fmut:#aaaaaa}}
:root.light-feed{{--fbg:#ffffff;--fink:#0f0f0f;--fmut:#606060}}
*{{box-sizing:border-box;min-width:0}}
body{{background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,sans-serif;margin:0;overflow-x:clip}}
.band{{max-width:1180px;margin:0 auto;padding-block:20px 40px;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px))}}
h1{{font:800 clamp(28px,6vw,42px)/1.05 Poppins,system-ui,sans-serif;letter-spacing:-.02em;margin:0 0 6px}}
h2{{font:800 22px/1.2 Poppins,system-ui,sans-serif;margin:18px 0 6px}}
.lead{{color:var(--mut);margin:0;max-width:70ch}}
.bar{{position:sticky;top:env(safe-area-inset-top,0px);z-index:5;background:var(--bg);padding-block:10px;display:flex;gap:8px;align-items:center;border-bottom:1px solid #2a2e30;overflow-x:auto;margin-top:14px}}
body::before{{content:"";position:fixed;top:0;left:0;right:0;height:env(safe-area-inset-top,0px);background:var(--bg);z-index:6}}
.tab{{flex:none;white-space:nowrap;font:600 15px/1 system-ui,sans-serif;background:var(--card);color:var(--mut);border:0;border-radius:20px;padding:10px 14px;min-height:40px;cursor:pointer}}
.tab[aria-selected=true]{{background:var(--ink);color:#0f1112}}
.mode{{flex:none;white-space:nowrap;margin-left:auto;font:500 14px/1 system-ui,sans-serif;background:none;color:var(--mut);border:1px solid #3a3f42;border-radius:20px;padding:9px 12px;cursor:pointer}}
.sh{{font:800 17px/1.25 Poppins,system-ui,sans-serif;margin:26px 0 6px}}
.hint{{color:var(--mut);font-size:14px;margin:0 0 10px}}
.tops{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:12px}}
.top{{display:block;background:var(--card);border-radius:12px;overflow:hidden;color:var(--ink);text-decoration:none;position:relative}}
.top img{{display:block;width:100%;aspect-ratio:16/9}}
.top b{{display:block;padding:10px 12px 0;font:800 16px/1.25 Poppins,system-ui,sans-serif}}
.top span:last-child{{display:block;padding:4px 12px 12px;color:var(--mut);font-size:14px}}
.n{{position:absolute;top:8px;left:8px;background:var(--y);color:#111;font:800 16px/1 Poppins,sans-serif;border-radius:8px;padding:6px 9px}}
.titles{{list-style:none;margin:0;padding:0;display:grid;gap:8px}}
.titles span{{display:block;color:var(--mut);font-size:14px}}
.tbtn{{font:600 16px/1.35 system-ui,sans-serif;color:var(--ink);background:none;border:0;padding:2px 0;text-align:left;cursor:pointer;text-decoration:underline dotted #555;text-underline-offset:4px}}
.tbtn.on{{color:var(--y);text-decoration:none}}.tbtn.on::after{{content:"  ✓ in the feed";font-size:13px;color:var(--mut)}}
.opt{{margin-top:22px;background:var(--card);border-radius:14px;overflow:hidden}}
.feed{{background:var(--fbg);overflow-x:auto;scroll-snap-type:x mandatory;padding:14px 0}}
.row{{display:flex;gap:16px;width:max-content;padding-inline:16px}}
.yt{{width:360px;flex:none;scroll-snap-align:center;font-family:Roboto,system-ui,sans-serif}}
.th{{position:relative}}.th img{{display:block;width:360px;height:202.5px;border-radius:12px;object-fit:cover}}
.len{{position:absolute;right:6px;bottom:6px;background:rgba(0,0,0,.8);color:#fff;font:500 12px/1 Roboto,sans-serif;padding:3px 4px;border-radius:4px}}
.meta{{display:flex;gap:12px;padding:10px 2px 0}}
.av{{flex:none;width:36px;height:36px;border-radius:50%;background:#555;color:#fff;display:grid;place-items:center;font:500 15px/1 Roboto,sans-serif}}
.av.k{{background:#1fd36b;color:#06140b;font-weight:700}}
.tt{{margin:0;color:var(--fink);font:500 16px/1.35 Roboto,sans-serif;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}}
.ch{{margin:3px 0 0;color:var(--fmut);font:400 14px/1.3 Roboto,sans-serif}}
.cap{{padding:12px 16px 14px}}
.cap h3{{font:800 17px/1.3 Poppins,system-ui,sans-serif;margin:0}}
.cap p{{margin:4px 0 0;color:var(--mut);font-size:15px}}
.cap .why{{color:var(--ink)}}
.rk{{background:var(--y);color:#111;border-radius:6px;padding:1px 8px;margin-right:8px;font-size:14px;vertical-align:2px}}
details{{margin-top:10px}}summary{{cursor:pointer;color:var(--mut);font-size:14px;min-height:32px}}
details img{{display:block;width:100%;max-width:1280px;margin-top:8px;border-radius:8px}}
.foot{{color:var(--mut);font-size:13px;margin-top:30px}}
.find{{margin:0;padding-left:22px;max-width:80ch}}.find li{{margin:4px 0}}
figure{{margin:10px 0}}figure img{{display:block;width:100%;border-radius:8px}}figcaption{{color:var(--mut);font-size:14px;margin-top:4px}}
.pks{{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}}
.pk{{font:700 14px/1 system-ui,sans-serif;background:var(--card);color:var(--ink);border:1px solid #3a3f42;border-radius:16px;padding:8px 11px;min-height:36px;cursor:pointer}}
.pk.on{{background:var(--y);color:#111;border-color:var(--y)}}
.srl{{background:var(--fbg);border-radius:14px;padding:12px;display:grid;gap:14px;max-width:560px}}
.sr{{font-family:Roboto,system-ui,sans-serif}}.sr .th img{{display:block;width:100%;height:auto;aspect-ratio:16/9;border-radius:12px}}
.sr.ours{{outline:3px solid var(--y);outline-offset:4px;border-radius:12px}}
.srm{{padding:8px 2px 0}}
</style>
<div class="band"><h1>{E(cfg['title'])}</h1><p class="lead">{E(cfg['why'])}</p>
<div class="bar" role="tablist">{''.join(tabs)}<button type="button" class="mode" id="mode">Feed: dark</button></div>
{''.join(panels)}
<p class="foot">Faces are real press and Wikimedia Commons photos, cut out, never AI-made or AI-altered. Drawn scenes are our own drawings from the video. Feed and search neighbours are real YouTube thumbnails from our niche research, for comparison only.</p></div>
<script>
{{
const tabs=[...document.querySelectorAll('.tab')],panels=[...document.querySelectorAll('.panel')];
function centre(p){{p.querySelectorAll('.feed').forEach(f=>{{const o=f.querySelector('.ours');if(o)f.scrollLeft=o.offsetLeft-(f.clientWidth-o.offsetWidth)/2;}});}}
function show(id){{
  if(!panels.some(p=>p.dataset.slug===id))id=panels[0].dataset.slug;
  tabs.forEach(t=>t.setAttribute('aria-selected',t.dataset.tab===id));
  panels.forEach(p=>{{p.hidden=p.dataset.slug!==id;if(!p.hidden)centre(p);}});
}}
function fromHash(){{const h=location.hash.slice(1);const p=panels.find(p=>h===p.dataset.slug||h.startsWith(p.dataset.slug+'-'));show(p?p.dataset.slug:'');if(p&&h!==p.dataset.slug){{const el=document.getElementById(h);if(el)el.scrollIntoView();}}else window.scrollTo(0,0);}}
tabs.forEach(t=>t.addEventListener('click',()=>{{history.replaceState(null,'','#'+t.dataset.tab);show(t.dataset.tab);window.scrollTo(0,0);}}));
window.addEventListener('hashchange',fromHash);fromHash();
document.querySelectorAll('.panel').forEach(p=>p.querySelectorAll('.tbtn').forEach(b=>b.addEventListener('click',()=>{{
  p.querySelectorAll('.tbtn').forEach(x=>x.classList.toggle('on',x===b));
  p.querySelectorAll('[data-ours]').forEach(x=>x.textContent=b.dataset.t);
}})));
document.querySelectorAll('.pk').forEach(b=>b.addEventListener('click',()=>{{
  b.parentNode.querySelectorAll('.pk').forEach(x=>x.classList.toggle('on',x===b));
  document.getElementById(b.dataset.to).src=b.dataset.img;
}}));
const m=document.getElementById('mode');
m.addEventListener('click',()=>{{const l=document.documentElement.classList.toggle('light-feed');m.textContent='Feed: '+(l?'light':'dark');}});
window.addEventListener('resize',()=>{{const p=panels.find(p=>!p.hidden);if(p)centre(p);}});
}}
</script>'''
open(os.path.join(out, "index.html"), "w").write(page)
for s, l in recs.items():
    print("recommended", s, *l, sep="\n  ")
print(os.path.join(out, "index.html"))
print(json.dumps(files))
