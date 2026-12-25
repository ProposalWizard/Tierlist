#!/bin/bash
# old_serve.sh start|stop <copy> : one old version at a time, port 3183, nice 10. Stops only the server it started.
D=/dev/shm/old/$2
if [ "$1" = start ]; then cd $D && NODE_OPTIONS=--max-old-space-size=3500 nohup nice -n 10 node node_modules/next/dist/bin/next dev -p 3183 > dev.log 2>&1 & echo $! > /tmp/v81-old.pid; for i in $(seq 40); do curl -s -o /dev/null http://localhost:3183/robots.txt --max-time 1 && break; grep -q Ready $D/dev.log && break; sleep 1; done; curl -s -o /dev/null -w "%{http_code}\n" --max-time 112 http://localhost:3183/${3:-star-dev}
else P=$(cat /tmp/v81-old.pid); K=$(pgrep -P $P); kill $(for k in $K; do pgrep -P $k; done) $K $P 2>/dev/null; rm /tmp/v81-old.pid; sleep 1; fi
