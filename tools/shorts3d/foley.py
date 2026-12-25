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
'gasp_crowd':('a stadium crowd gasping together in surprise, recorded from the stands',3,.7),
'post_clang':('a football hitting a hollow metal goalpost once, a short dull ring, close microphone, outdoors',1.5,.8),
'run_one':('one footballer running up on grass, studs thudding faster and faster, close microphone',2.5,.7),
'helmet_breath':('a person breathing calmly inside a space helmet, close, dry',6,.7),
'crowd_night':('a big football stadium at night, crowd chanting far away and murmuring, recorded from pitch side',10,.6),
'sing_one':('one man alone in a quiet football stadium singing a slow wordless terrace chant, oh oh oh, untrained natural voice, close microphone',5,.7),
'sing_few':('about ten football fans singing a slow wordless terrace chant together, oh oh oh, untrained voices, recorded in the stand',6,.7),
'sing_all':('a whole football stadium singing a slow wordless terrace chant together, thousands of voices, oh oh oh, recorded from pitch side',12,.7),
'babies':('a quiet nursery room with a few babies cooing softly, natural recording',4,.7),
'street_day':('a calm small town street in the daytime, a few footsteps and birds, field recording',10,.6),
'class_room':('a quiet classroom of children murmuring and pencils, natural recording',4,.6),
'dust_steps':('soft slow footsteps in deep dry sand, close microphone',5,.7)}
def one(n):
    f=O+n+'.mp3'
    if os.path.exists(f): return n,'kept'
    t,d,k=S[n]
    try: r=urllib.request.urlopen(urllib.request.Request('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128',data=json.dumps(dict(text=t,duration_seconds=d,prompt_influence=k)).encode(),headers={'xi-api-key':os.environ['ELEVENLABS_API_KEY'],'Content-Type':'application/json'}),timeout=90).read();open(f,'wb').write(r);return n,len(r)//1000
    except Exception as e: return n,repr(e)+str(getattr(e,'read',lambda:b'')()[:200])
if __name__=='__main__':
    with P(3) as p:
        for r in p.map(one,sys.argv[1:] or S): print(*r,flush=True)
