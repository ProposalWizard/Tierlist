"""relist.py ids... : forget the old upload and thumbnail of a remade video, so ship.sh sends the new one"""
import json,sys
B='/home/user/Tierlist/tools/video-render/idea-board/';m=json.load(open(B+'r2_manifest.json'));t=json.load(open(B+'thumbs.json'))
for n in sys.argv[1:]:m.pop(f'board/b-now-{n}.mp4',0);m.pop(f'thumbnails/board/b-now-{n}.jpg',0);t.pop(f'img/b-now-{n}.jpg',0)
json.dump(m,open(B+'r2_manifest.json','w'),indent=1);json.dump(t,open(B+'thumbs.json','w'),indent=0)
