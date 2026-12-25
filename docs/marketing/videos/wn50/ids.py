"""Collect media ids of every media_import_url result (by file order of the calls) into media.json."""
import json,os
B="/home/user/Tierlist/.recordings/wn50"; M=B+"/media.json"; J=json.load(open(M)) if os.path.exists(M) else {}
call={}
for l in open("/root/.claude/projects/-home-user-Tierlist/76f4d0c5-1862-51b7-a341-3a29312730d4.jsonl"):
    if "media_import_url" not in l and "source_url" not in l: continue
    try: m=json.loads(l).get("message",{}).get("content",[])
    except Exception: continue
    if not isinstance(m,list): continue
    for c in m:
        if c.get("type")=="tool_use" and c["name"].endswith("media_import_url"): call[c["id"]]=c["input"].get("filename","").split(".")[0]
        if c.get("type")=="tool_result" and c.get("tool_use_id") in call:
            t=c["content"] if isinstance(c["content"],str) else "".join(x.get("text","") for x in c["content"])
            try: J[call[c["tool_use_id"]]]=json.loads(t)["media_id"]
            except Exception: pass
json.dump(J,open(M,"w"),indent=1); print(len(J))
