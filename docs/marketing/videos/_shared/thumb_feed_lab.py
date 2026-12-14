#!/usr/bin/env python3
"""The multi-video THUMBNAIL LAB page: one tab per video, every option shown at phone-feed size inside a mock
YouTube home feed row, plus full size (Harry, 14 Dec 2026).

    python3 thumb_feed_lab.py [tabs.json]        default: thumb-feed-tabs.json next to this file

Add a video = make <video folder>/thumb-feed.json (see thumb_feed_make.py for the thumbnail fields; the page also
reads tab, video, slug, note, titles, feed, len, top3), render it with thumb_feed_make.py, add the folder to
"tabs" in thumb-feed-tabs.json, run this, publish.

Writes <out>/index.html + img/ (1280 full + 720 feed copies, JPEG), and copies each video's top 3 as PNG to
.recordings/thumbs/<slug>/recommended/ (for Frame.io). Images stay in .recordings/, never in git.
The last line printed is the files map for publishing as an artifact.
"""
import html, json, os, shutil, sys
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
    tabs.append(f'<button type="button" role="tab" class="tab" data-tab="{slug}">{E(v["tab"])}</button>')
    panels.append(f'''<section class="panel" id="tab-{slug}" data-slug="{slug}" role="tabpanel" hidden>
<h2>{E(v['video'])}</h2><p class="lead">{E(v.get('note', ''))}</p>
<h3 class="sh">Recommended top 3</h3><div class="tops">{tops}</div>
<h3 class="sh">Titles</h3><p class="hint">Tap one to put it under every option below.</p><ul class="titles">{titles}</ul>
<h3 class="sh">All {len(opts)} options in the feed</h3><p class="hint">Each row is a phone-size home feed (360 px cards) with two real videos from this topic beside ours. Swipe the row. Open "Full size" for 1280 × 720.</p>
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
</style>
<div class="band"><h1>{E(cfg['title'])}</h1><p class="lead">{E(cfg['why'])}</p>
<div class="bar" role="tablist">{''.join(tabs)}<button type="button" class="mode" id="mode">Feed: dark</button></div>
{''.join(panels)}
<p class="foot">Faces are real press and Wikimedia Commons photos, cut out, never AI-made or AI-altered. Feed neighbours are real YouTube thumbnails from our research, for scale only.</p></div>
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
