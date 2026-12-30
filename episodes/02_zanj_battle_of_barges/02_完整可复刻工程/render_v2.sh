#!/bin/zsh
cd ~/.gemini/antigravity/scratch/zanj_part2
NODE=$HOME/.gemini/antigravity/theme-patch/runtime/node
mkdir -p frames_v2
FORCE=1 PAGE=film_v2.html $NODE render.mjs 0 3200 frames_v2 > rv2_0.log 2>&1 &
FORCE=1 PAGE=film_v2.html $NODE render.mjs 3200 6400 frames_v2 > rv2_1.log 2>&1 &
FORCE=1 PAGE=film_v2.html $NODE render.mjs 6400 9600 frames_v2 > rv2_2.log 2>&1 &
FORCE=1 PAGE=film_v2.html $NODE render.mjs 9600 12800 frames_v2 > rv2_3.log 2>&1 &
wait
ls frames_v2 | wc -l > render_v2_done.txt
