import json,os,subprocess,sys
import os; os.chdir("/home/user/Tierlist/.recordings/runnerkao"); i=sys.argv[1]  # which take
pos=["slow 1960s orchestral ballad","dark film trailer","solo young British female soul singer","husky intimate low voice","real live vocal take, audible breaths, natural vibrato","sparse piano","swelling low strings","long hall reverb","minor key","slow 12/8, 52 bpm","original melody"]
neg=["choir","backing vocals","autotune","drums","spoken word","upbeat","synth","humming"]
S=lambda n,ms,l,p:{"section_name":n,"positive_local_styles":p,"negative_local_styles":["instrumental intro"],"duration_ms":ms,"lines":l}
plan={"positive_global_styles":pos,"negative_global_styles":neg,"sections":[S("Opening",3200,["Relegation..."],["voice enters immediately, one long slow held word","almost bare piano"]),S("Middle",5200,["Now the sky's falling in","on the top flight"],["strings swell slowly","sung slowly and mournfully"]),S("End",4800,["And we can't buy a win","any more"],["heartbroken","last note held long with vibrato, strings ring out and fade"])]}
o=f"plan{i}.mp3";H=["-H","xi-api-key: "+os.environ["ELEVENLABS_API_KEY"]]
r=subprocess.run(["curl","-s","-m","55","-o",o,"-w","%{http_code}","https://api.elevenlabs.io/v1/music",*H,"-H","Content-Type: application/json","-d",json.dumps({"composition_plan":plan,"model_id":"music_v1"})],capture_output=True,text=True).stdout
if r!="200": print(i,r,open(o,errors="ignore").read()[:500]);sys.exit()
r=subprocess.run(["curl","-s","-m","40","https://api.elevenlabs.io/v1/speech-to-text",*H,"-F","model_id=scribe_v1","-F",f"file=@{o}"],capture_output=True,text=True).stdout
print(i,[(w["text"],round(w["start"],1),round(w["end"],1)) for w in json.loads(r)["words"] if w["type"]=="word"][:30])
