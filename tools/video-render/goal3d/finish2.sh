# waits for hero/run.sh, draws film frames 576-827 with him in, joins them to the unchanged start (from Maguire's touch, 0.7 s in) and adds the sound
O=/home/user/Tierlist/.recordings/goal3d; L=$1; until grep -q '^ALL' $L; do sleep 5; done; cd $(dirname $0); export GOAL=rashford2
python3 hero/clean.py 729 828  # white specks at the hem
n=$(ls $O/hero/r/h*.png | wc -l); [ $n = 252 ] || { echo "MISSING FRAMES $n"; exit 1; }
node render.cjs $O/n1.mp4 576 660 & node render.cjs $O/n2.mp4 660 744 & node render.cjs $O/n3.mp4 744 828 & wait
ffmpeg -v error -y -i $O/ras2.mp4 -i $O/n1.mp4 -i $O/n2.mp4 -i $O/n3.mp4 -ss 0.7 -i $O/ras2.wav -filter_complex "[0:v]trim=start_frame=21:end_frame=576,setpts=PTS-STARTPTS,fps=30[a];[1:v]setpts=PTS-STARTPTS[b];[2:v]setpts=PTS-STARTPTS[c];[3:v]setpts=PTS-STARTPTS[d];[a][b][c][d]concat=n=4:v=1[v];[4:a]afade=t=in:d=0.03[s]" -map "[v]" -map "[s]" -c:v libx264 -preset slow -crf 20 -maxrate 22M -bufsize 30M -pix_fmt yuv420p -r 30 -c:a aac -b:a 192k -shortest -movflags +faststart $O/ras4.mp4; echo FILM DONE
