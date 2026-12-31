R=/dev/shm/v88
for m in bank_win banana_win coin_win kneecap_win; do python3 ref.py $m | tail -1 | cut -c1-90; done
for s in 41 42; do
 WT=260 DUR=2.3 NTH=1 python3 learn.py bank_win 256 $s 3 & WT=260 DUR=2.6 NTH=1 python3 learn.py banana_win 192 $s 3 & WT=260 DUR=2.4 NTH=1 python3 learn.py coin_win 192 $s 3 & WT=260 DUR=2.3 NTH=1 python3 learn.py kneecap_win 256 $s 3 & wait
done 2>&1 | cut -c1-120
python3 touches.py $R/run_{bank_win_256,banana_win_192,coin_win_192,kneecap_win_256}_4[12].npz
