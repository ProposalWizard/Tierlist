cd "$(dirname "$0")"; o=$1; shift; timeout 170 node run.mjs ../$o.jpg "$@" | grep -v "404\|GL Driver\|KHR_par\|late data"
