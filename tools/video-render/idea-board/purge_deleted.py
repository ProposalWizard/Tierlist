# Removes videos Mikey deleted on the board for good: ideas.json card, board clip + thumbnail files, and the Cloudflare R2 copies (full video + thumbnail).
# Claude reads the board's "deleted" list (db_list on the artifact, docs with gone=true) and runs: python3 purge_deleted.py clips/b-x.mp4 [clips/b-y.mp4 ...]   then build_board.py and republish.
import json,os,sys,subprocess
A='92400a1015b88adfca5fd3184329b1eb';B='knowitball-videos'
H=os.path.dirname(os.path.abspath(__file__));D=json.load(open(H+'/ideas.json'));M=json.load(open(H+'/r2_manifest.json'))
def r2del(key):
    out=subprocess.run(['curl','-s','-m','60','-X','DELETE',f'https://api.cloudflare.com/client/v4/accounts/{A}/r2/buckets/{B}/objects/{key}','-H','Authorization: Bearer placeholder'],capture_output=True,text=True).stdout
    try:return json.loads(out).get('success')
    except Exception:return False
for vid in sys.argv[1:]:
    cards=[(k,c) for k in('done','made','uploaded') for c in D.get(k,[]) if c['video']==vid]
    if not cards:print('not on the board:',vid);continue
    k,c=cards[0];D[k].remove(c);name=os.path.basename(vid);th=os.path.basename(c['thumb'])
    for f in(H+'/'+vid,H+'/'+c['thumb']):
        if os.path.exists(f):os.remove(f)
    for dest in('board/'+name,'thumbnails/board/'+th):
        m=M.get(dest)
        if m:
            key=m['url'].split('.r2.dev/')[1];ok=r2del(key);print('R2',key,'deleted' if ok else 'FAILED');
            if ok:M.pop(dest)
    slug=name.replace('b-ef-','').replace('.mp4','')
    m=M.get('every-finish/'+slug+'.mp4')
    if name.startswith('b-ef-') and m:
        key=m['url'].split('.r2.dev/')[1];ok=r2del(key);print('R2',key,'deleted' if ok else 'FAILED')
        if ok:M.pop('every-finish/'+slug+'.mp4')
    print('removed',c['title'])
json.dump(D,open(H+'/ideas.json','w'),indent=1,ensure_ascii=False);json.dump(M,open(H+'/r2_manifest.json','w'),indent=1)
