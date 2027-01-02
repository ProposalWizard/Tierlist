# bash chk.sh <dir> : the finished-film checks, side by side
cd $1; F=film.mp4
(ffmpeg -nostdin -hide_banner -i $F -vf "blackdetect=d=0.3:pix_th=0.06,freezedetect=n=-60dB:d=1.5" -an -f null - > r1 2>&1 || echo "CHECK FAILED: picture"; tr "\r" "\n" < r1 | grep -E "black_start|freeze_(start|dur)|Error" > c1; grep -q "frame=" r1 || echo "CHECK DID NOT RUN: picture") &
(ffmpeg -nostdin -hide_banner -i $F -af "silencedetect=n=-45dB:d=0.8,ebur128=peak=true" -vn -f null - > r2 2>&1 || echo "CHECK FAILED: sound"; tr "\r" "\n" < r2 | grep -E "silence_|^ +I:|Peak:|Error" > c2; grep -q "Peak:" c2 || echo "CHECK DID NOT RUN: sound") &
(W=240; T=10x11; [[ $1 == *short* ]] && W=180 && T=12x3; ffmpeg -nostdin -v error -y -i $F -vf "fps=1/2.5,scale=$W:-1,tile=$T" -frames:v 1 all.jpg) &
(ffmpeg -nostdin -v error -y -i $F -vn -ac 1 -b:a 64k a.mp3; curl -s -m 100 -X POST https://api.elevenlabs.io/v1/speech-to-text -H "xi-api-key: $ELEVENLABS_API_KEY" -F model_id=scribe_v1 -F file=@a.mp3 > stt.json) & wait
cat c1 c2; python3 - <<'P'
import json,re,difflib
n=lambda s:re.findall(r"[a-z0-9']+",re.sub(r"\(.*?\)","",s.lower().replace("-"," ").replace("’","'")))
a=n(" ".join(x["text"] for x in json.load(open("run/timings.json"))["lines"]));b=n(json.load(open("stt.json")).get("text",""))
for t,i,j,k,l in difflib.SequenceMatcher(None,a,b,False).get_opcodes():
    if t!="equal":print(t,a[i:j],"->",b[k:l])
P
