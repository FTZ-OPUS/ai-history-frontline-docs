#!/bin/zsh
set -e
cd ~/.gemini/antigravity/scratch/zanj_part2
NODE=$HOME/.gemini/antigravity/theme-patch/runtime/node
FF=/opt/homebrew/bin/ffmpeg
rm -rf frames_v4_seg frames_v4_full
FORCE=1 PAGE=film_v4.html $NODE render.mjs 2555 3016 frames_v4_seg > rv4_0.log 2>&1 &
FORCE=1 PAGE=film_v4.html $NODE render.mjs 3016 3477 frames_v4_seg > rv4_1.log 2>&1 &
wait
echo seg=$(ls frames_v4_seg | wc -l)
cp -al frames_v3_full frames_v4_full
cp frames_v4_seg/*.jpg frames_v4_full/
echo full=$(ls frames_v4_full | wc -l)
$FF -y -v error -framerate 30 -i frames_v4_full/f%05d.jpg -i mix_v2.wav -vf format=yuv420p -c:v libx264 -preset medium -crf 20 -r 30 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv -c:a aac -b:a 192k -shortest -movflags +faststart out/ep2_v4_master.mp4
echo master_done
$FF -y -v error -i out/ep2_v4_master.mp4 -c:v libx264 -preset medium -b:v 1480k -pass 1 -passlogfile ffv4 -an -f null /dev/null
$FF -y -v error -i out/ep2_v4_master.mp4 -c:v libx264 -preset medium -b:v 1480k -pass 2 -passlogfile ffv4 -c:a aac -b:a 160k -movflags +faststart out/ep2_v4_share.mp4
echo share_done
$FF -y -v error -i out/ep2_v4_master.mp4 -vf fps=48/426.52,scale=480:270,tile=8x6:margin=4:padding=4 -frames:v 1 out/qa48_v4.jpg
# verify decode + probe
$FF -v error -i out/ep2_v4_master.mp4 -f null - && echo DECODE_MASTER_OK
$FF -v error -i out/ep2_v4_share.mp4 -f null - && echo DECODE_SHARE_OK
/opt/homebrew/bin/ffprobe -v error -show_entries stream=codec_type,width,height,r_frame_rate,color_space,color_range -show_entries format=duration,size -of default=noprint_wrappers=1 out/ep2_v4_master.mp4
/opt/homebrew/bin/ffprobe -v error -show_entries format=duration,size -of default=noprint_wrappers=1 out/ep2_v4_share.mp4
# desktop backup v3 then replace
cd ~/Desktop
for f in 赞吉之主_第二集_船舶日之战_1080p原片.mp4 赞吉之主_第二集_船舶日之战_分享版.mp4 赞吉之主_第二集_QA总览.jpg; do
  if [ -f "$f" ]; then mv -f "$f" "${f%.*}_v3.${f##*.}"; fi
done
cp ~/.gemini/antigravity/scratch/zanj_part2/out/ep2_v4_master.mp4 赞吉之主_第二集_船舶日之战_1080p原片.mp4
cp ~/.gemini/antigravity/scratch/zanj_part2/out/ep2_v4_share.mp4 赞吉之主_第二集_船舶日之战_分享版.mp4
cp ~/.gemini/antigravity/scratch/zanj_part2/out/qa48_v4.jpg 赞吉之主_第二集_QA总览.jpg
ls -la 赞吉之主_第二集*
md5 -q 赞吉之主_第二集_船舶日之战_1080p原片.mp4 ~/.gemini/antigravity/scratch/zanj_part2/out/ep2_v4_master.mp4
echo ALL_DONE > ~/.gemini/antigravity/scratch/zanj_part2/out/finish_v4_done.txt
