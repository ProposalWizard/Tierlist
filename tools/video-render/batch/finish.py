# After renders: thumbnails + small board copies, and the board's "made" list. python3 finish.py
import json,os,subprocess,sys
H=os.path.dirname(os.path.abspath(__file__));V=os.path.abspath(os.path.join(H,'..','..','..','docs','marketing','videos'));B=os.path.join(H,'..','idea-board')
import specs
NAMES={k:v['title'].title().replace("D'Or","d'Or").replace('Vs','v') for k,v in specs.S.items()}
NAMES.update(transfers='Transfer probability: 15 players, illustrative odds of the moves people are talking about',ptsall='Most points in English top-flight history: Man United, Man City, Liverpool, Spurs, Chelsea, Arsenal (1892 to 2026)',ptspl='Most Premier League points: Man United, Man City, Liverpool, Spurs, Chelsea, Arsenal (1992 to 2026)',five='Most trophies: Messi, Ronaldo, Neymar, Benzema, Iniesta',clscorer='Champions League top scorer: every season 1955/56 to 2025/26',cltop5='Champions League: top 5 scorers every season 1997/98 to 2025/26, plus current',eriksen='Christian Eriksen: season-by-season goals, assists and trophies on a travelling globe, ending in retirement',dortmund='Borussia Dortmund: Bundesliga finish every year 2001 to 2026',mvr='Messi v Ronaldo: trophies + awards',am='Arsenal v Real Madrid: every trophy',bdo="Ballon d'Or winners (players)",bdoclub="Ballon d'Or by club")
ORDER=['five','mvr','am','pl','facup','wc','euro','bdo','bdoclub','gboot','wcboot','clloss','uefa','cwc','eng','liga','seriea','bund','copa','afcon','gglove','pots','lcup','libert','ered','ligue1','spl','clscorer','pichichi','capo','assists','young','dortmund','eriksen','cltop5','ptsall','ptspl','transfers']
D=json.load(open(f'{B}/ideas.json'));made=[]
for k in ORDER:
    f=f'{V}/b-{k}.mp4'
    if not os.path.exists(f):continue
    th=f'{V}/b-{k}-thumbnail.png'
    if not os.path.exists(th) or os.path.getmtime(th)<os.path.getmtime(f):subprocess.run(['python3',f'{H}/thumbs.py',k],check=True)
    c=f'{B}/clips/b-{k}.mp4';t=f'{B}/img/b-{k}.jpg'
    if not os.path.exists(c) or os.path.getmtime(c)<os.path.getmtime(f):
        subprocess.run(['ffmpeg','-v','error','-y','-i',f,'-vf','scale=540:960','-c:v','libx264','-crf','30','-preset','fast','-c:a','aac','-b:a','96k','-movflags','+faststart',c],check=True)
        subprocess.run(['ffmpeg','-v','error','-y','-i',th,'-vf','scale=720:1280','-q:v','4',t],check=True)
    d=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout)
    entry=dict(title=NAMES.get(k,k),len=f'{d:.0f} s',video=f'clips/b-{k}.mp4',thumb=f'img/b-{k}.jpg',poster=f'img/b-{k}.jpg')
    keep=[x for x in D.get('done',[])+D.get('uploaded',[]) if x['video']==entry['video']]
    if keep:keep[0].update(entry)
    else:made.append(entry)
D['made']=made;json.dump(D,open(f'{B}/ideas.json','w'),indent=1,ensure_ascii=False)
subprocess.run(['python3','build_board.py'],cwd=B,check=True);print(len(made),'made')
