#!/usr/bin/env python3
"""Build the Knowitball Content Library page (Harry, 8 Dec 2026).

"almost like a footage hub slash idea hub. So just the idea board, the scripts,
the scheduling, and being able to click in and see the current version of it."

Reads:
  marketing/board.json                         the video cards (stage, dates, links)
  docs/marketing/videos/<slug>/                scripts (script.md, youtube-long.md, lines.json, story.json ...)
  docs/marketing/videos/_backlog/*.md          YouTube idea backlog
  docs/marketing/video-ideas.md                Mikey's format ideas
  docs/marketing/week-plan-2026-12-08.html     the posting week
  .recordings/<vNN...>/                        renders and covers (NOT in git)

Writes:
  docs/marketing/content-library/content-library.html   the page (committed)
  docs/marketing/content-library/scripts.json           every script as HTML (committed)
  .recordings/content-library/img/*.jpg                 covers, 600 px (NOT committed)
  .recordings/content-library/clips/*.mp4               compressed clips (NOT committed)
  .recordings/content-library/files.json                the `files` map to publish with

Run:  python3 scripts/content-library/build.py [--no-clips]
Then publish content-library.html with files.json as the artifact's `files`.
"""
import datetime as dt
import glob
import html
import json
import os
import re
import subprocess
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
VID = os.path.join(ROOT, "docs/marketing/videos")
REC = os.path.join(ROOT, ".recordings")
OUT_DIR = os.path.join(ROOT, "docs/marketing/content-library")
MEDIA = os.path.join(REC, "content-library")
TODAY = dt.date(2026, 12, 8) if os.environ.get("CL_TODAY") is None else dt.date.fromisoformat(os.environ["CL_TODAY"])
MAX_CLIPS = 8
CLIP_MB = 11.5

# Planned long videos (Harry, 8 Dec 2026). Weeks run Tuesday to Monday, like the week plan.
PLANNED = {
    "v37-endrick-no-game": ("2026-12-08", "This week"),
    "v38-haaland-touches": ("2026-12-15", "Week of 15 Dec"),
    "v39-yamal-paradox": ("2026-12-22", "Week of 22 Dec"),
}
# Folders whose card id differs from the folder name, or whose renders live in an odd folder.
FOLDER_TO_CARD = {"ch03-mourinho-pep-2010": "ch-analysed-like-chess"}
EXTRA_REC = {"v34": ["glazer-long"]}
TITLE_FIX = {"v34-glazer-money": "How the Glazers bought Man United (long)", "ex15b-records-pep-cut": "Records that might never be beaten (Pep cut)"}
SKIP_FOLDERS = re.compile(r"^(_|look-print|matchday-)|-assets$")

STAGES = ["Idea", "Script", "Making", "Ready", "Scheduled", "Posted"]


def rel(p):
    return os.path.relpath(p, ROOT)


def esc(s):
    return html.escape(str(s), quote=True)


# ---------- little markdown to HTML (enough for our script files) ----------
def inline(s):
    s = esc(s)
    s = re.sub(r"`([^`]+)`", r"<code>\1</code>", s)
    s = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", s)
    s = re.sub(r"(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?!\w)", r"<i>\1</i>", s)
    s = re.sub(r"\[([^\]]+)\]\((https?://[^)\s]+)\)", r'<a href="\2">\1</a>', s)
    return s


def md_to_html(text):
    out, para, lst, table = [], [], None, []

    def flush():
        nonlocal para, lst, table
        if para:
            out.append("<p>" + inline(" ".join(para)) + "</p>")
            para = []
        if lst:
            tag, items = lst
            out.append(f"<{tag}>" + "".join(f"<li>{inline(i)}</li>" for i in items) + f"</{tag}>")
            lst = None
        if table:
            rows = [r for r in table if not re.match(r"^\|?\s*:?-{2,}", r)]
            cells = [[c.strip() for c in r.strip().strip("|").split("|")] for r in rows]
            if cells:
                head = "".join(f"<th>{inline(c)}</th>" for c in cells[0])
                body = "".join("<tr>" + "".join(f"<td>{inline(c)}</td>" for c in r) + "</tr>" for r in cells[1:])
                out.append(f'<div class="scroll"><table><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></div>')
            table = []

    for raw in text.splitlines():
        line = raw.rstrip()
        s = line.strip()
        if not s:
            flush()
            continue
        if s.startswith("|"):
            if para or lst:
                flush()
            table.append(s)
            continue
        if table:
            flush()
        m = re.match(r"^(#{1,4})\s+(.*)", s)
        if m:
            flush()
            lvl = min(len(m.group(1)) + 1, 4)
            out.append(f"<h{lvl}>{inline(m.group(2))}</h{lvl}>")
            continue
        if s in ("---", "***"):
            flush()
            out.append("<hr>")
            continue
        if s.startswith(">"):
            flush()
            out.append("<blockquote>" + inline(s.lstrip("> ").strip()) + "</blockquote>")
            continue
        m = re.match(r"^([-*]|\d+\.)\s+(.*)", s)
        if m:
            tag = "ol" if m.group(1)[0].isdigit() else "ul"
            if para:
                flush()
            if lst and lst[0] != tag:
                flush()
            if not lst:
                lst = (tag, [])
            lst[1].append(m.group(2))
            continue
        if lst and raw.startswith("  "):
            lst[1][-1] += " " + s
            continue
        if lst:
            flush()
        para.append(s)
    flush()
    return "\n".join(out)


def lines_to_html(items):
    """[(chapter, text)] -> html, one heading per chapter change."""
    out, last = [], None
    for chap, text in items:
        if chap and chap != last:
            out.append(f"<h4>{esc(chap)}</h4>")
            last = chap
        out.append(f"<p>{esc(text)}</p>")
    return "\n".join(out)


def json_script(path):
    d = json.load(open(path))
    items = []
    if isinstance(d, dict):
        lines = d.get("lines") or []
        for x in lines:
            if isinstance(x, dict):
                t = x.get("text") or x.get("say") or ""
                if t:
                    items.append((None, t))
    elif isinstance(d, list):
        for x in d:
            if isinstance(x, list) and len(x) >= 3:
                items.append((x[1], x[2]))
            elif isinstance(x, dict):
                t = x.get("say") or x.get("text") or x.get("cap") or ""
                if t:
                    items.append((x.get("id"), t))
    return items


def word_count(h):
    return len(re.sub(r"<[^>]+>", " ", h).split())


def title_options(md_text):
    m = re.search(r"^##[^\n]*Title[^\n]*\n(.*?)(?=^## |\Z)", md_text, re.M | re.S)
    if not m:
        m = re.search(r"A/B test.*?\n(.*?)(?=\n\n|\Z)", md_text, re.S)
    if not m:
        return []
    opts = []
    for line in m.group(1).splitlines():
        mm = re.match(r"^\s*\d+\.\s+(.*)", line)
        if not mm:
            continue
        t = mm.group(1)
        b = re.search(r"\*\*(.+?)\*\*", t)
        q = re.search(r'"([^"]{8,})"', t)
        if b:
            t = b.group(1)
        elif q:
            t = q.group(1)
        else:
            t = re.split(r"\s\(", t)[0]
        opts.append(t.strip().rstrip("."))
    return opts[:6]


def first_heading(path):
    try:
        for line in open(path):
            if line.startswith("# "):
                return line[2:].strip()
    except Exception:
        pass
    return None


# ---------- media ----------
def probe(path):
    try:
        r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                            "stream=width,height:format=duration", "-of", "json", path],
                           capture_output=True, text=True, timeout=30)
        j = json.loads(r.stdout)
        st = (j.get("streams") or [{}])[0]
        return float(j["format"]["duration"]), st.get("width"), st.get("height")
    except Exception:
        return None, None, None


def code_of(slug):
    return slug.split("-")[0]


def rec_dirs(slug):
    code = code_of(slug)
    out = []
    if os.path.isdir(REC):
        for d in sorted(os.listdir(REC)):
            p = os.path.join(REC, d)
            if not os.path.isdir(p) or d == "content-library":
                continue
            rest = d[len(code):] if d.startswith(code) else None
            variant = rest is not None and re.match(r"^[a-z](-|$)", rest)
            if d == slug or (rest is not None and (rest == "" or not rest[0].isdigit()) and not variant):
                out.append(p)
    for d in EXTRA_REC.get(code, []):
        p = os.path.join(REC, d)
        if os.path.isdir(p):
            out.append(p)
    return out


def find_media(folder_paths):
    vids, imgs = [], []
    for base in folder_paths:
        for f in glob.glob(os.path.join(base, "*")) + glob.glob(os.path.join(base, "*", "*.mp4")):
            low = os.path.basename(f).lower()
            if low.endswith(".mp4") and "preview" not in low and not low.startswith("cam_"):
                vids.append(f)
            elif low.endswith((".jpg", ".png")) and re.match(r"^(cover|thumb|knowitball-.*cover)", low) and "contact" not in low and "sheet" not in low and not low.startswith("thumbs_"):
                imgs.append(f)
    return vids, imgs


def shrink_image(src, name):
    from PIL import Image
    dst = os.path.join(MEDIA, "img", name + ".jpg")
    if not os.path.exists(dst) or os.path.getmtime(dst) < os.path.getmtime(src):
        im = Image.open(src).convert("RGB")
        im.thumbnail((600, 600))
        im.save(dst, "JPEG", quality=78, optimize=True, progressive=True)
    return dst


def frame_from_video(src, name, at):
    tmp = os.path.join(MEDIA, "img", name + "-frame.png")
    if not os.path.exists(tmp):
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(at), "-i", src, "-frames:v", "1", tmp], timeout=60)
    return tmp if os.path.exists(tmp) else None


def make_clip(src, name, dur, w, h):
    dst = os.path.join(MEDIA, "clips", name + ".mp4")
    if os.path.exists(dst) and os.path.getmtime(dst) >= os.path.getmtime(src):
        return dst
    total_kbps = int(CLIP_MB * 8 * 1024 / max(dur, 1))
    v_kbps = max(250, min(1800, total_kbps - 80))
    vertical = (h or 0) > (w or 0)
    scale = "scale=-2:960" if vertical else "scale=960:-2"
    if not vertical and v_kbps < 700:
        scale = "scale=640:-2"
    base = ["ffmpeg", "-y", "-v", "error", "-i", src, "-vf", scale + ",fps=30", "-c:v", "libx264", "-preset", "medium",
            "-b:v", f"{v_kbps}k", "-maxrate", f"{int(v_kbps*1.3)}k", "-bufsize", f"{v_kbps*2}k"]
    log = os.path.join(MEDIA, "clips", name)
    subprocess.run(base + ["-pass", "1", "-passlogfile", log, "-an", "-f", "mp4", "/dev/null"], timeout=1800)
    subprocess.run(base + ["-pass", "2", "-passlogfile", log, "-c:a", "aac", "-b:a", "64k", "-ac", "2",
                           "-movflags", "+faststart", dst], timeout=1800)
    for f in glob.glob(log + "*.log*"):
        os.remove(f)
    return dst


# ---------- ideas ----------
def backlog_ideas():
    ideas = []
    for path in sorted(glob.glob(os.path.join(VID, "_backlog", "*.md"))):
        text = open(path).read()
        section = ""
        header = None
        for line in text.splitlines():
            if line.startswith("## "):
                section = line[3:].strip()
                header = None
                continue
            if not line.startswith("|"):
                continue
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if header is None:
                header = cells
                continue
            if set(cells[0]) <= set("-: "):
                continue
            row = dict(zip(header, cells))
            ideas.append({"code": row.get("#", ""), "title": row.get("Title", ""), "section": section,
                          "fields": [(k, v) for k, v in row.items() if k not in ("#", "Title") and v],
                          "source": rel(path)})
    return ideas


def format_ideas():
    path = os.path.join(ROOT, "docs/marketing/video-ideas.md")
    if not os.path.exists(path):
        return []
    text = open(path).read()
    names = dict(re.findall(r"^\|\s*([A-Z]{2})\s*\|\s*([^|]+?)\s*\|", text, re.M))
    out = []
    for code, ttl, rest in re.findall(r"^- \*\*([A-Z]{2}-\d\d)\*\* ([^.]+)\.\s*(.*)$", text, re.M):
        out.append({"code": code, "title": ttl.strip(), "line": rest.strip(), "format": names.get(code[:2], code[:2])})
    return out


def week_plan():
    path = os.path.join(ROOT, "docs/marketing/week-plan-2026-12-08.html")
    if not os.path.exists(path):
        return []
    text = open(path).read()
    days = []
    for m in re.finditer(r'\{d:"([^"]+)",full:"([^"]+)",sub:"([^"]*)",s:\[(.*?)\]\]\}', text, re.S):
        slots = re.findall(r'\["([^"]*)","([^"]*)","([^"]*)","([rmo])","([^"]*)"\]', m.group(4) + "]")
        days.append({"day": m.group(2), "sub": m.group(3), "slots": slots})
    return days


# ---------- main ----------
def main():
    do_clips = "--no-clips" not in sys.argv
    os.makedirs(os.path.join(MEDIA, "img"), exist_ok=True)
    os.makedirs(os.path.join(MEDIA, "clips"), exist_ok=True)
    os.makedirs(OUT_DIR, exist_ok=True)

    board = json.load(open(os.path.join(ROOT, "marketing/board.json")))
    cards, problems = [], []
    by_id = {}

    def folder_of(c):
        for k in ("script", "cover", "video"):
            p = c.get(k)
            if p and p.startswith("docs/marketing/videos/"):
                f = p.split("/")[3]
                if f == c["id"] or k != "script":
                    return f
        return c["id"] if os.path.isdir(os.path.join(VID, c["id"])) else None

    for c in board:
        c = dict(c)
        if isinstance(c.get("log"), str):
            problems.append(f"{c['id']}: history (log) is one long text, not a list of lines.")
            c["log"] = [x.strip() for x in c["log"].split(" | ") if x.strip()]
        c["log"] = c.get("log") or []
        c["links"] = c.get("links") or []
        c["onBoard"] = True
        c["folder"] = folder_of(c)
        cards.append(c)
        by_id[c["id"]] = c
    for src, cid in FOLDER_TO_CARD.items():
        if cid in by_id:
            by_id[cid]["folder"] = src

    used = {c["folder"] for c in cards if c.get("folder")}
    for f in sorted(os.listdir(VID)):
        p = os.path.join(VID, f)
        if not os.path.isdir(p) or SKIP_FOLDERS.search(f) or f in used:
            continue
        files = os.listdir(p)
        if not any(x.endswith((".mp4", ".md", ".json")) for x in files):
            continue
        title = None
        for cand in ("youtube-long.md", "script.md", "youtube-upload.md"):
            if cand in files:
                title = first_heading(os.path.join(p, cand))
                break
        if not title and "story.json" in files:
            title = json.load(open(os.path.join(p, "story.json"))).get("title")
        title = TITLE_FIX.get(f) or title or f.split("-", 1)[-1].replace("-", " ").capitalize()
        title = re.sub(r"\s*\((YouTube|\d)[^)]*\)\s*$", "", title)
        title = re.sub(r"^[a-z]{1,2}\d+\w*\s*(·|long:|[^:]{0,20}:)\s*", "", title, flags=re.I)
        c = {"id": f, "title": f"{code_of(f)} · {title}", "stage": None, "onBoard": False, "folder": f,
             "updated": None, "postOn": None, "line": "", "links": [], "log": []}
        cards.append(c)
        by_id[f] = c
        problems.append(f"{f}: has a folder in docs/marketing/videos but no card on the board.")

    scripts_out = {}
    clip_pool = []
    for c in cards:
        folder = os.path.join(VID, c["folder"]) if c.get("folder") else None
        dirs = ([folder] if folder and os.path.isdir(folder) else []) + rec_dirs(c["folder"] or c["id"])
        vids, imgs = find_media(dirs)
        for k in ("video", "cover"):
            p = c.get(k)
            if p and os.path.exists(os.path.join(ROOT, p)):
                (vids if k == "video" else imgs).append(os.path.join(ROOT, p))
            elif p:
                problems.append(f"{c['id']}: board {k} path does not exist ({p}).")
            elif c["onBoard"] and p == "":
                problems.append(f"{c['id']}: board {k} is an empty string.")
        vids = sorted(set(vids), key=os.path.getmtime, reverse=True)
        versions = []
        for v in vids:
            dur, w, h = probe(v)
            if not dur:
                continue
            versions.append({"name": os.path.basename(v), "date": dt.datetime.fromtimestamp(os.path.getmtime(v)).strftime("%Y-%m-%d %H:%M"),
                             "mb": round(os.path.getsize(v) / 1e6, 1), "sec": round(dur, 1),
                             "long": dur > 90, "inGit": not v.startswith(REC), "_path": v, "_w": w, "_h": h})
        c["versions"] = versions

        # scripts
        sc = []
        files = sorted(os.listdir(folder)) if folder and os.path.isdir(folder) else []
        bscript = c.get("script")
        if "youtube-long.md" in files:
            t = open(os.path.join(folder, "youtube-long.md")).read()
            sc.append({"label": "Long video", "file": rel(os.path.join(folder, "youtube-long.md")), "html": md_to_html(t)})
            c["titles"] = title_options(t)
        if "youtube-upload.md" in files:
            t = open(os.path.join(folder, "youtube-upload.md")).read()
            c.setdefault("titles", title_options(t))
            sc.append({"label": "Upload sheet", "file": rel(os.path.join(folder, "youtube-upload.md")), "html": md_to_html(t)})
        short = None
        for cand in ([bscript] if bscript else []) + [os.path.join(rel(folder), x) for x in ("script.md", "story.json", "script.json", "lines.json")] if folder else ([bscript] if bscript else []):
            if not cand or not os.path.exists(os.path.join(ROOT, cand)):
                continue
            if cand.endswith("lines.json") and "youtube-long.md" in files:
                continue
            if cand.endswith("research.md") or cand.endswith("README.md"):
                if short is None and not sc:
                    short = cand
                continue
            short = cand
            break
        if short:
            p = os.path.join(ROOT, short)
            h = md_to_html(open(p).read()) if p.endswith(".md") else lines_to_html(json_script(p))
            label = "Notes" if short.endswith(("research.md", "README.md")) else ("Short" if sc else "Script")
            sc.insert(0 if label != "Notes" else len(sc), {"label": label, "file": short, "html": h})
        if c["id"] == "v32-raphinha-explainer" and os.path.exists(os.path.join(folder, "research.md")) and not any(s["label"] == "Notes" for s in sc):
            sc.append({"label": "Notes", "file": rel(os.path.join(folder, "research.md")), "html": md_to_html(open(os.path.join(folder, "research.md")).read())})
        for s in sc:
            s["words"] = word_count(s["html"])
        if sc:
            scripts_out[c["id"]] = sc
        c["scripts"] = [{"label": s["label"], "file": s["file"], "words": s["words"]} for s in sc]
        c.setdefault("titles", [])

        # stage
        post = c.get("postOn") or None
        if c["id"] in PLANNED:
            post = post or PLANNED[c["id"]][0]
            c["planned"] = True
        c["postOn"] = post
        if c.get("stage") == "posted":
            st = "Posted"
        elif post and dt.date.fromisoformat(post) >= TODAY and versions:
            st = "Scheduled"
        elif versions:
            st = "Ready"
        elif sc and any(x.endswith(".py") for x in files) and len(files) > 3 and "youtube-long.md" not in files:
            st = "Making"
        elif sc:
            st = "Script"
        elif files:
            st = "Making"
        else:
            st = "Idea"
        c["stageLabel"] = st
        if c["onBoard"] and c.get("stage") == "check" and post and dt.date.fromisoformat(post) < TODAY:
            problems.append(f"{c['id']}: post date {post} has passed but the card is not marked posted.")
        if c["onBoard"] and c.get("stage") != "posted" and any(re.search(r"instagram|tiktok|youtu|facebook", json.dumps(l)) for l in c.get("links", [])):
            problems.append(f"{c['id']}: has a post link but is not marked posted.")

        # cover
        cover_src = None
        if c.get("cover") and os.path.exists(os.path.join(ROOT, c["cover"])):
            cover_src = os.path.join(ROOT, c["cover"])
        elif imgs:
            cover_src = max(imgs, key=os.path.getmtime)
        elif versions:
            v = versions[0]
            cover_src = frame_from_video(v["_path"], c["id"], round(v["sec"] * 0.3, 1))
        c["img"] = None
        if cover_src:
            try:
                shrink_image(cover_src, c["id"])
                c["img"] = f"img/{c['id']}.jpg"
                c["coverFrom"] = os.path.basename(cover_src)
            except Exception as e:
                problems.append(f"{c['id']}: cover could not be read ({e}).")
        c["date"] = post or (c.get("updated") or "")[:10] or (versions[0]["date"][:10] if versions else "")
        if st in ("Ready", "Scheduled", "Posted") and versions:
            clip_pool.append(c)

    # clips: newest ready/scheduled/posted, one short version each
    clip_pool.sort(key=lambda c: (c["versions"][0]["date"]), reverse=True)
    n = 0
    for c in clip_pool:
        if n >= MAX_CLIPS:
            break
        shorts = [v for v in c["versions"] if not v["long"]] or c["versions"]
        v = shorts[0]
        c["clipOf"] = v["name"]
        if do_clips:
            make_clip(v["_path"], c["id"], v["sec"], v["_w"], v["_h"])
        if os.path.exists(os.path.join(MEDIA, "clips", c["id"] + ".mp4")):
            c["clip"] = f"clips/{c['id']}.mp4"
            n += 1

    # ideas
    scripted = {"T1": "v37-endrick-no-game", "E1": "v38-haaland-touches", "E3": "v39-yamal-paradox"}
    idea_cards = []
    for i in backlog_ideas():
        if i["code"] in scripted:
            continue
        idea_cards.append({"id": "idea-" + i["code"].lower(), "title": i["title"], "stageLabel": "Idea", "onBoard": False,
                           "line": " · ".join(v for k, v in i["fields"][:1]), "fields": i["fields"], "group": i["section"],
                           "source": i["source"], "versions": [], "scripts": [], "titles": [i["title"]], "img": None,
                           "date": "", "links": [], "log": []})

    # schedule
    def week_start(d):
        return d - dt.timedelta(days=(d.weekday() - 1) % 7)  # Tuesday-start weeks, like the week plan

    weeks = {}

    def add(d, row):
        ws = week_start(d)
        weeks.setdefault(ws.isoformat(), []).append(row)

    for c in cards:
        when = c.get("postOn") or (c.get("updated", "")[:10] if c.get("stageLabel") == "Posted" else None)
        if not when:
            continue
        d = dt.date.fromisoformat(when)
        planned = c["id"] in PLANNED and c.get("stageLabel") != "Posted"
        add(d, {"date": when + ("~" if planned else ""), "time": "Day not set" if planned else d.strftime("%a %-d"), "what": c["title"], "id": c["id"], "stage": c["stageLabel"],
                "planned": bool(c.get("planned")), "note": "Week agreed; the day is not picked yet." if planned else ""})
    plan = week_plan()
    wp_start = dt.date(2026, 12, 8)
    for di, day in enumerate(plan):
        m = re.search(r"(\d+) Dec", day["day"])
        d = dt.date(2026, 12, int(m.group(1))) if m else wp_start
        for t, what, who, s, note in day["slots"]:
            link = None
            low = what.lower()
            if "raphinha" in low:
                link = "v32-raphinha-explainer"
            add(d, {"date": d.isoformat(), "time": f"{d.strftime('%a %-d')} · {t}", "what": what, "id": link,
                    "stage": {"r": "Ready", "m": "To make", "o": "Not decided"}[s], "who": who if who != "?" else "",
                    "note": note, "fromPlan": True})
    sched = []
    for ws in sorted(weeks):
        d0 = dt.date.fromisoformat(ws)
        rows = sorted(weeks[ws], key=lambda r: (r["date"], r["time"]))
        sched.append({"start": ws, "label": f"{d0.day} to {(d0 + dt.timedelta(days=6)).day} {(d0 + dt.timedelta(days=6)).strftime('%b')}",
                      "now": d0 <= TODAY < d0 + dt.timedelta(days=7), "past": d0 + dt.timedelta(days=7) <= TODAY, "rows": rows})

    for c in cards:
        for v in c["versions"]:
            for k in ("_path", "_w", "_h"):
                v.pop(k, None)
        for k in ("script", "cover", "video", "owner", "seconds", "stage"):
            c.pop(k, None)
        c["frameio"] = next((l.get("url") if isinstance(l, dict) else l for l in c.get("links", [])
                             if "frame.io" in (l.get("url") if isinstance(l, dict) else l)), None)
        c["links"] = [l if isinstance(l, dict) else {"label": "Page", "url": l} for l in c.get("links", [])]

    order = {s: i for i, s in enumerate(STAGES)}
    cards.sort(key=lambda c: (-order[c["stageLabel"]], c["date"] or ""), reverse=False)
    cards.sort(key=lambda c: c["date"] or "", reverse=True)

    data = {"built": dt.datetime.now().strftime("%-d %b %Y, %H:%M"), "today": TODAY.isoformat(),
            "videos": cards, "ideas": idea_cards, "moreIdeas": format_ideas(), "schedule": sched, "stages": STAGES}

    json.dump(scripts_out, open(os.path.join(OUT_DIR, "scripts.json"), "w"), ensure_ascii=False, separators=(",", ":"))
    tpl = open(os.path.join(os.path.dirname(__file__), "template.html")).read()
    page = tpl.replace("/*__DATA__*/null", json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/"))
    open(os.path.join(OUT_DIR, "content-library.html"), "w").write(page)

    files = {"scripts.json": os.path.join(OUT_DIR, "scripts.json")}
    for c in cards + idea_cards:
        if c.get("img"):
            files[c["img"]] = os.path.join(MEDIA, c["img"])
        if c.get("clip"):
            files[c["clip"]] = os.path.join(MEDIA, c["clip"])
    json.dump(files, open(os.path.join(MEDIA, "files.json"), "w"), indent=1)
    total = sum(os.path.getsize(p) for p in files.values()) + len(page)
    json.dump(problems, open(os.path.join(MEDIA, "problems.json"), "w"), indent=1)
    print(f"videos {len(cards)} (on board {sum(c['onBoard'] for c in cards)}), ideas {len(idea_cards)} + {len(data['moreIdeas'])}, "
          f"scripts {len(scripts_out)}, clips {sum(1 for c in cards if c.get('clip'))}, files {len(files)}, total {total/1e6:.1f} MB")
    from collections import Counter
    print(Counter(c["stageLabel"] for c in cards))
    for p in problems:
        print(" -", p)


if __name__ == "__main__":
    main()
