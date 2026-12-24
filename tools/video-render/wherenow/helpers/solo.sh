#!/bin/bash
# solo.sh <cmd...>: freeze the kit-swap job, run the command at full speed, let it go on again
( flock 9; p=$(pgrep -f "openedit/kq.py|\.\./openedit/kq.py" | tr '\n' ' '); [ -n "$p" ] && kill -STOP $p; "$@"; [ -n "$p" ] && kill -CONT $p ) 9>/tmp/solo.lock
