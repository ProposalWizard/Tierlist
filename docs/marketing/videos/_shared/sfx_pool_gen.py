import os,json,urllib.request,concurrent.futures as cf
K=os.environ['ELEVENLABS_API_KEY']
S={
'metallic_riser':("Metallic riser, rising shimmering metallic whoosh building tension, ends abruptly, cinematic trailer",3.0),
'camera_click':("Single crisp DSLR camera click, dry, close mic",0.6),
'ding':("Single clean bright notification ding, soft bell, short decay",1.0),
'mouse_click':("Single computer mouse click, dry close mic",0.5),
'iphone_charging':("Smartphone charger connected chime, short two-note glassy chime",1.0),
'mac_typing':("Fast typing on a laptop keyboard, short burst of key presses, close mic",2.0),
'gear':("Mechanical gear ratchet click turning, metallic clockwork, short",1.2),
'camera_shutter':("Film camera shutter release and wind, mechanical, short",0.8),
'punch_stop_riser':("Riser whoosh that builds then stops dead with a hard punch hit, cinematic",2.5),
'cinematic_impact':("Deep cinematic boom impact hit with sub bass and short reverb tail, trailer",3.0),
}
def go(k):
    n,d=S[k]; body=json.dumps({"text":n,"duration_seconds":d,"prompt_influence":0.6}).encode()
    r=urllib.request.Request("https://api.elevenlabs.io/v1/sound-generation",data=body,headers={"xi-api-key":K,"Content-Type":"application/json"})
    open(f"{k}.mp3","wb").write(urllib.request.urlopen(r,timeout=120).read()); return k
with cf.ThreadPoolExecutor(5) as ex:
    for k in ex.map(go,S): print('ok',k)
