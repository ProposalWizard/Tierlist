import os; os.chdir("/home/user/Tierlist/.recordings/runnerkao")
import json,os,subprocess,sys,zipfile,glob
i=int(sys.argv[1]);K=["-H","xi-api-key: "+os.environ["ELEVENLABS_API_KEY"]];API="https://api.elevenlabs.io/v1/"
def post(o,url,*a):
    r=subprocess.run(["curl","-s","-m","55","-o",o,"-w","%{http_code}",API+url,*K,*a],capture_output=True,text=True).stdout
    if r!="200": print(i,url,r,open(o,errors="ignore").read()[:300]);sys.exit()
S=lambda n,ms,l,p:{"section_name":n,"positive_local_styles":p,"negative_local_styles":["instrumental intro"],"duration_ms":ms,"lines":l}
plan={"positive_global_styles":["amateur young British man singing badly at home","untrained ordinary voice, flat and slightly off key","deadpan, joking, half-hearted karaoke","dry phone recording","slow sad 1960s style ballad","quiet cheap karaoke piano","original melody"],
"negative_global_styles":["professional singer","vibrato","autotune","choir","harmonies","reverb","drums","female vocals","polished production"],
"sections":[S("Opening",3200,["Relegation..."],["voice enters immediately, one long wobbly held word"]),S("Middle",5200,["Now the sky's falling in","on the top flight"],["slow, mumbled, voice strains on the high note"]),S("End",4800,["And we can't buy a win","any more"],["last note held too long and going flat"])]}
post(f"g{i}.mp3","music","-H","Content-Type: application/json","-d",json.dumps({"composition_plan":plan,"model_id":"music_v1"}))
post(f"g{i}.zip","music/stem-separation","-F",f"file=@g{i}.mp3","-F","stem_variation_id=two_stems_v1")
os.makedirs(f"st{i}",exist_ok=True);zipfile.ZipFile(f"g{i}.zip").extractall(f"st{i}");v=[f for f in glob.glob(f"st{i}/**/*.*",recursive=True)];print(i,v)
voc=next(f for f in v if "vocal" in os.path.basename(f).lower() and "no" not in os.path.basename(f).lower())
post(f"h{i}.mp3","speech-to-speech/ISo8kyWKQQ06muEuLa7A","-F",f"audio=@{voc}","-F","model_id=eleven_multilingual_sts_v2","-F",'voice_settings={"stability":0.35,"similarity_boost":0.95,"style":0.0,"use_speaker_boost":true}')
post(f"h{i}.json","speech-to-text","-F","model_id=scribe_v1","-F",f"file=@h{i}.mp3")
print(i,[(w["text"],round(w["start"],1),round(w["end"],1)) for w in json.load(open(f"h{i}.json"))["words"] if w["type"]=="word"][:25])
