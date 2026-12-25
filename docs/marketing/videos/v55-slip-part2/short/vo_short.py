"""v55 short: the guide voice (ElevenLabs Axell, vo55.py's voice and settings; never the clone). Lines come from ../short-v2.md:
  > {KEY} (old: LONGKEY) text           the long film's guide line, used again
  > {KEY} (old: LONGKEY from WORD) text  only its second half   |   (old: LONGKEY to WORD)  only its first half
  > {KEY} (new) text                     made now, once
  > {hook B0} (new) text                 version B's opening line (the Facebook A/B test), in its own section of that file
  python3 vo_short.py -> .recordings/v55-slip2/short2/lines/<KEY>.wav + .json (word times) + lines.json
Harry's own take: python3 ../long/drop_in.py <take> --short (its own folder; nothing here is touched)."""
import base64, json, os, re, sys, urllib.request
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); LONG = os.path.abspath(HERE + "/../long"); sys.path.insert(0, LONG); sys.path.insert(0, LONG + "/../../v32-raphinha-explainer/long")
import timings as T32, vo55
REC = os.path.abspath(HERE + "/../../../../../.recordings/v55-slip2"); OUT = REC + "/short2"; SR = T32.SR
def lines():
    out, chap = [], None
    for ln in open(HERE + "/../short-v2.md").read().split("## The script")[1].split("\n## ")[0].splitlines():
        if ln.startswith("### "): chap = ln[4:].strip()
        m = re.match(r"> \{(\w+)\} \((new|old: (\w+)(?: (from|to) (\w+))?)\) (.+)", ln)
        if m: out.append((m[1], chap, m[6].strip(), m[3], m[4], m[5]))
    return out
def hook_b():
    """Version B's opening line, as one more row for lines(). It is read last (line 10 of the recording) and opens version B."""
    m = re.search(r"^> \{hook (B0)\} \(new\) (.+)$", open(HERE + "/../short-v2.md").read(), re.M); return (m[1], lines()[0][1], m[2].strip(), None, None, None)
def tts(text, f):
    sp = text
    for a, b in vo55.SPOKEN: sp = sp.replace(a, b)
    body = json.dumps({"text": sp, "model_id": "eleven_multilingual_v2", "voice_settings": {"stability": 0.4, "similarity_boost": 0.8, "style": 0.3, "use_speaker_boost": True, "speed": vo55.SPEED}}).encode()
    rq = urllib.request.Request("https://api.elevenlabs.io/v1/text-to-speech/2mltbVQP21Fq8XgIfRQJ/with-timestamps?output_format=mp3_44100_192", data=body, headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"})
    d = json.loads(urllib.request.urlopen(rq, timeout=180).read()); open(f + ".mp3", "wb").write(base64.b64decode(d["audio_base64"])); json.dump({"spoken": sp, "alignment": d.get("alignment") or d["normalized_alignment"]}, open(f + ".json", "w")); print("made", f)
if __name__ == "__main__":
    os.makedirs(OUT + "/lines", exist_ok=True); os.makedirs(OUT + "/new", exist_ok=True); L = lines() + [hook_b()]; xs = {}
    for k, ch, text, old, how, wd in L:
        if old: f = f"{REC}/v6/lines/{old}"
        else:
            f = f"{OUT}/new/{k}"
            if not (os.path.exists(f + ".json") and json.load(open(f + ".json")).get("text") == text): tts(text, f); d = json.load(open(f + ".json")); d["text"] = text; json.dump(d, open(f + ".json", "w"))
        x = T32.load_audio(next(f + e for e in (".wav", ".mp3") if os.path.exists(f + e))).astype(np.float32); al = json.load(open(f + ".json"))["alignment"]
        ch_, st, en = al["characters"], list(al["character_start_times_seconds"]), list(al["character_end_times_seconds"]); i0, i1 = 0, len(ch_)
        if how:
            txt = "".join(ch_); p = re.search(r"(?<![A-Za-z])" + wd + r"\b", txt).start(); prev = max(i for i in range(p) if not ch_[i].isspace()); cut = (en[prev] + st[p]) / 2
            a, b, i0, i1 = (cut, len(x) / SR, p, len(ch_)) if how == "from" else (0, cut, 0, prev + 1)
            x = x[int(a * SR):int(b * SR)]; st = [t - a for t in st]; en = [t - a for t in en]
        e = np.sqrt(np.convolve(x ** 2, np.ones(480) / 480, "same")); on = np.where(e > 10 ** (-42 / 20))[0]; a = max(0, on[0] - int(0.03 * SR)); b = min(len(x), on[-1] + int(0.10 * SR)); x = x[a:b].copy(); n = int(0.008 * SR); x[:n] *= np.linspace(0, 1, n); x[-n:] *= np.linspace(1, 0, n)
        xs[k] = (x, dict(characters=ch_[i0:i1], character_start_times_seconds=[max(0, t - a / SR) for t in st[i0:i1]], character_end_times_seconds=[max(0, t - a / SR) for t in en[i0:i1]]))
    lv = {k: 20 * np.log10(np.sqrt(np.mean(x[np.abs(x) > 0.01] ** 2))) for k, (x, _) in xs.items()}; med = np.median([v for k, v in lv.items() if k != "B0"])
    for k, (x, al) in xs.items(): sf.write(f"{OUT}/lines/{k}.wav", x * 10 ** (np.clip(med - lv[k], -4, 4) / 20), SR, subtype="FLOAT"); json.dump(dict(alignment=al), open(f"{OUT}/lines/{k}.json", "w")); print(k, f"{len(x) / SR:.2f} s, level {lv[k]:.1f} dB")
    json.dump([[k, c, t] for k, c, t, *_ in L], open(OUT + "/lines.json", "w"), indent=0, ensure_ascii=False); print("total", round(sum(len(x) for x, _ in xs.values()) / SR, 1))
