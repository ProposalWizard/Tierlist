"""PUT up/<file> to the presigned URL the latest media_upload printed for it (read from this session's transcript)."""
import re,subprocess,sys,json,os
B="/home/user/Tierlist/.recordings/wn50"; M=B+"/media.json"; J=json.load(open(M)) if os.path.exists(M) else {}
t=open("/root/.claude/projects/-home-user-Tierlist/76f4d0c5-1862-51b7-a341-3a29312730d4.jsonl").read()
for f in sys.argv[1:]:
    u=re.findall(r"--data-binary @"+re.escape(f)+r" '(https://upload\.higgsfield\.ai/[^']+)'",t)[-1].replace("\\u0026","&"); i=re.search(r"/([0-9a-f-]{36})\.jpg",u).group(1)
    for k in range(4):
        c=subprocess.run(["curl","-s","-o","/dev/null","-w","%{http_code}","-X","PUT","-H","Content-Type: image/jpeg","-H","If-None-Match: *","--data-binary","@"+B+"/up/"+f,u],capture_output=True,text=True).stdout
        if c in("200","412"): break
    J[f]=i; print(f,c,i)
json.dump(J,open(M,"w"),indent=1)
