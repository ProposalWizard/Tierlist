# The UK away-end set (Harry, 2 Jan 2027: "change the songs up, maybe making them more uk, more chant sounding"). Old tunes out of copyright, our own crowd.
import chants_make as C,sys
from concurrent.futures import ThreadPoolExecutor as TP
R="rough working class English lads in the away end, half shouting, a bit drunk and out of tune, "
C.T.update({
'UK_SINGING':(["You're not singing","You're not singing","You're not singing any more","You're not singing any more"],R+"to the old Welsh hymn tune Cwm Rhondda, mocking, every word clear"),
'UK_WHO':(["Who are ya?","Who are ya?","Who are ya?","Who are ya?"],R+"fast aggressive shout, who-are-ya, three sharp words, hand claps between, every word clear"),
'UK_LAUGH':(["United going down","You're having a laugh","United going down","You're having a laugh"],R+"shouted call and answer, mocking, every word clear"),
'UK_BRIDGE':(["Chelsea's going down again","down again, down again","Chelsea's going down again","Cheerio Chelsea"],R+"to the nursery rhyme tune London Bridge Is Falling Down, mocking and bouncing, every word clear"),
'UK_WATCHING':(["Are you watching","Are you watching","Are you watching Tottenham?","Are you watching Tottenham?"],R+"to the old Welsh hymn tune Cwm Rhondda, every word clear"),
'UK_SPURS':(["Spurs are going down the table","going down","Spurs are going down the table","going down"],R+"to the folk tune She'll Be Coming Round The Mountain, fast, clapping along, every word clear"),
'UK_REDS':(["Where's your famous atmosphere?","Where's your famous atmosphere?","Where's your famous atmosphere?"],R+"sung in unison at the other end, mocking, hand claps, every word clear"),
'UK_115':(["One hundred and fifteen!","One hundred and fifteen!","One hundred and fifteen!"],R+"shouted in unison, mocking, hand claps between, every word clear"),
'UK_WATCHLIV':(["Are you watching","Are you watching","Are you watching Liverpool?","Are you watching Liverpool?"],R+"to the old Welsh hymn tune Cwm Rhondda, every word clear"),
'UK_BYEUTD':(["Bye bye United","Bye bye, bye bye","Bye bye United","Bye bye, bye bye"],"rough working class English lads in the away end, waving goodbye, gloating and laughing, simple sing-song terrace chant, hand claps, every word clear"),
'UK_CHEERIO':(["Bye bye Arsenal","Bye bye, bye bye","Bye bye Arsenal","Bye bye, bye bye"],"rough working class English lads in the away end, waving goodbye, gloating and laughing, simple sing-song terrace chant, hand claps, every word clear")})
if __name__=='__main__':
    J=[(k,int(i)) for k in (sys.argv[2:] or [k for k in C.T if k.startswith('UK_')]) for i in sys.argv[1].split(',')]
    with TP(2) as ex:
        for r in ex.map(lambda a:C.go(*a),J): print(*r,sep=' | ',flush=True)
