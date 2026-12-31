#!/bin/bash
# h.sh : lines "tag url" on stdin, 5 pages at a time, 55 s each
xargs -P 5 -L 1 bash -c 'timeout 55 ../openedit/venv/bin/python hunt.py $0 "$1" 2>/dev/null | grep -E "kept|PAGE" | cut -c1-140'
