# PUT a request file to the presigned url of the media_upload call named wn_<x>.csv (read from the transcript)
import glob,os,re,subprocess,sys
T=open(max(glob.glob('/root/.claude/projects/-home-user-Tierlist/*.jsonl'),key=os.path.getmtime)).read().replace('\\"','"').replace('\\\\','\\')
f,i=sys.argv[1],sys.argv[2]
u=re.findall(r"https://upload\.higgsfield\.ai/[^\"'\s]*"+i+r"[^\"'\s]*",T)[-1].replace('\\u0026','&').rstrip('\\')
print(subprocess.run(["curl","-s","-o","/dev/null","-w","%{http_code}","-X","PUT","-H","Content-Type: text/csv","-H","If-None-Match: *","--data-binary","@"+f,u],capture_output=True,text=True).stdout)
