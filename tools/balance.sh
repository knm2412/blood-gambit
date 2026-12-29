#!/bin/zsh
# All pairings, two at a time. Columns: Pawn Knight Bishop Rook Queen King (the defender).
cd "$(dirname "$0")"; J=/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc
printf '%s\n' 1 2 3 4 5 6 | xargs -P 3 -I{} $J -m balance.js -- {} ${1:-60} | sort
