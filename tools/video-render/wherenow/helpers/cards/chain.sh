#!/bin/bash
# chain.sh PID : when that job has ended, the rest one after another
while kill -0 $1 2>/dev/null; do sleep 4; done
rm -f yp/out/b-now-{kopa19,plyp25,plyp24,bar22,mun22,tot26,bay20}.done
python3 yp/run.py kopa19 plyp25 plyp24 bar22 mun22 tot26 bay20 pots19 pots20 pots21 pots22 pots23
python3 ../../tools/video-render/wherenow/cards.py plyp22 1
echo CHAIN
