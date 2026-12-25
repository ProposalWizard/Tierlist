# foley.py : the sound shelf. Every sound is a real thing you can see on screen (RUL-KIB-010): no whooshes, risers, booms. Made once with ElevenLabs sound effects, kept in .recordings/shorts3d/foley/
import json,os,sys,urllib.request
from concurrent.futures import ThreadPoolExecutor as P
W=os.environ.get('SHORTS3D',os.path.abspath(os.path.dirname(os.path.abspath(__file__))+'/../../.recordings/shorts3d'));O=W+'/foley/';os.makedirs(O,exist_ok=True)
S={ # name: (what a microphone would hear, seconds, how literally)
'field_still':('quiet open grass field on a still winter afternoon, faint cold air, no birds, distant, field recording',8,.6),
'steps_grass':('one man walking slowly in heavy leather shoes on wet grass, close microphone, field recording',5,.7),
'run_grass':('several footballers running past on grass in studded boots, close microphone, field recording',4,.7),
'door_wood':('a heavy old wooden door swinging shut and latching in a brick corridor, recorded in the room',2.5,.7),
'watch_tick':('an old mechanical pocket watch ticking, close microphone, dry',5,.8),
'men_laugh':('four men laughing uncontrollably together in a small tiled changing room, natural recording',6,.7),
'crowd_old':('a large crowd of men murmuring and calling out at an outdoor football ground, distant, documentary recording',8,.6),
'crowd_roar':('a football stadium crowd suddenly roaring as a goal goes in, recorded from the stands',6,.7),
'crowd_hum':('steady murmur of a big football stadium crowd before kick off, recorded from the stands',10,.6),
'kick_ball':('a leather football kicked hard once, close microphone, outdoors',1,.8),
'net_ripple':('a football hitting a goal net, the net rustling, close microphone',1.6,.8),
'gasp_crowd':('a stadium crowd gasping together in surprise, recorded from the stands',3,.7)}
def one(n):
    f=O+n+'.mp3'
    if os.path.exists(f): return n,'kept'
    t,d,k=S[n]
    try: r=urllib.request.urlopen(urllib.request.Request('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128',data=json.dumps(dict(text=t,duration_seconds=d,prompt_influence=k)).encode(),headers={'xi-api-key':os.environ['ELEVENLABS_API_KEY'],'Content-Type':'application/json'}),timeout=90).read();open(f,'wb').write(r);return n,len(r)//1000
    except Exception as e: return n,repr(e)+str(getattr(e,'read',lambda:b'')()[:200])
if __name__=='__main__':
    with P(3) as p:
        for r in p.map(one,sys.argv[1:] or S): print(*r,flush=True)
