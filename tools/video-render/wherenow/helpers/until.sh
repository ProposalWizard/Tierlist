#!/bin/bash
# until.sh team n : ends when that team has n edits done
while [ $(ls $1/edit | wc -l) -lt $2 ]; do sleep 5; done; ls $1/edit
