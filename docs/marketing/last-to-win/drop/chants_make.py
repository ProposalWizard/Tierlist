import json,os,subprocess,sys
from concurrent.futures import ThreadPoolExecutor as TP
W='/home/user/Tierlist/.recordings/last-to-win/chants/'
T={
'MAN_UNITED':(["Glory glory Man United","Glory glory Man United","Glory glory Man United","As the reds go marching on on on"],"sung in unison to the traditional march tune Battle Hymn of the Republic (Glory Glory Hallelujah)"),
'ARSENAL':(["And it's Arsenal","Arsenal FC","We're by far the greatest team","The world has ever seen"],"sung in unison, slow swaying old folk tune"),
'SPURS':(["Oh when the Spurs","go marching in","Oh when the Spurs go marching in"],"sung in unison to the traditional tune When the Saints Go Marching In, starting slow"),
'CHELSEA':(["Carefree, wherever you may be","We are the famous CFC","And we don't care","whoever you may be"],"sung in unison to the traditional Shaker tune Simple Gifts, bouncing"),
'LIVERPOOL':(["Liverpool","Liverpool","Liverpool","Liverpool"],"shouted in unison Li-ver-pool then three hand claps, over and over"),
'EVERTON':(["Everton","Everton","Everton","Everton"],"shouted in unison Ev-er-ton then three hand claps, over and over"),
'PALACE':(["Eagles","Eagles","Eagles","Eagles"],"long low chant, Eeeea-gles, with slow heavy drum beats between"),
'MAN_CITY':(["City, City","The best team in the land","and all the world"],"sung in unison, simple old terrace tune"),
'LEEDS':(["Leeds, Leeds, Leeds","Leeds, Leeds, Leeds"],"shouted in unison with fists in the air, three beats then a clap"),
'NEWCASTLE':(["Toon, toon","black and white army","Toon, toon","black and white army"],"shouted call and answer")}
T.update({
'MAN_UNITED':(["United! United! United!","United! United! United!"],"shouted in unison U-ni-ted, three clear syllables, then three hand claps, over and over"),
'CHELSEA':(["Chelsea! Chelsea! Chelsea!","Chelsea! Chelsea! Chelsea!"],"shouted in unison Chel-sea, two clear syllables, then hand claps, over and over"),
'LIVERPOOL':(["Come on Liverpool","Come on Liverpool","Come on Liverpool"],"sung slowly in unison by thousands of English men, every word clear"),
'PALACE':(["Come on Palace","Come on Palace","Come on Palace"],"shouted in unison by thousands of English men, fast drum beat, every word clear"),
'LEEDS':(["Come on Leeds","Come on Leeds","Come on Leeds"],"shouted in unison by thousands of English men, every word clear")})
T['DOWN']=(["Going down, going down, going down","Going down, going down, going down"],"mocking terrace chant in unison, slow and gloating, simple three-note tune, every word clear")
T['CELEBRATE']=(["Champions! Champions!","Ole, ole, ole","Champions! Champions!","Ole, ole, ole"],"joyful terrace chant in unison, title winners, jumping, every word clear")
T['LIVERPOOL']=(["Liverpool! Liverpool! Liverpool!","Liverpool! Liverpool! Liverpool!"],"shouted in unison by English men, three clear syllables with a hard P, hand claps in the gaps, over and over")
T['PALACE']=(["Palace! Palace! Palace!","Palace! Palace! Palace!"],"shouted in unison by English men, two clear syllables with a hard P, fast drum and hand claps in the gaps, over and over")
T['VILLA']=(["Villa! Villa! Villa!","Villa! Villa! Villa!"],"shouted in unison by English men, two clear syllables, hand claps in the gaps, over and over")
def go(k,i):
    L,st=T[k];o=f'{W}{k}_{i}.mp3'
    plan={"positive_global_styles":["English football stadium terrace chant","thousands of men singing together, a cappella","live crowd recording in a big stadium, huge natural echo","hand claps and one big bass drum",st],"negative_global_styles":["music","instruments","guitar","synth","piano","solo singer","choir","harmony","autotune","studio pop","verse"],"sections":[{"section_name":"Chant","positive_local_styles":["starts at once, everybody singing, loud"],"negative_local_styles":[],"duration_ms":13000,"lines":L+L}]}
    r=subprocess.run(["curl","-s","-m","100","-o",o,"-w","%{http_code}","https://api.elevenlabs.io/v1/music","-H","xi-api-key: "+os.environ["ELEVENLABS_API_KEY"],"-H","Content-Type: application/json","-d",json.dumps({"composition_plan":plan,"model_id":"music_v1"})],capture_output=True,text=True).stdout
    if r!='200': return k,i,r,open(o,errors='ignore').read()[:200]
    d=json.loads(subprocess.run(["curl","-s","-m","60","https://api.elevenlabs.io/v1/speech-to-text","-H","xi-api-key: "+os.environ["ELEVENLABS_API_KEY"],"-F","model_id=scribe_v1","-F","language_code=en","-F",f"file=@{o}"],capture_output=True,text=True).stdout);json.dump(d,open(o[:-3]+'json','w'));return k,i,d.get('text','')[:200]
if __name__=='__main__':
    J=[(k,int(i)) for k in sys.argv[2:] or T for i in sys.argv[1].split(',')]
    with TP(2) as ex:
        for r in ex.map(lambda a:go(*a),J): print(*r,sep=' | ',flush=True)
