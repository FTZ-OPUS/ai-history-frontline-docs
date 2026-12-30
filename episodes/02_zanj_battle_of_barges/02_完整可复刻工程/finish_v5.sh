#!/bin/zsh
set -e
cd ~/.gemini/antigravity/scratch/zanj_part2
FF=/opt/homebrew/bin/ffmpeg
$FF -y -v error -framerate 30 -i frames_v4_full/f%05d.jpg -i mix_v5.wav -vf format=yuv420p -c:v libx264 -preset medium -crf 20 -r 30 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv -c:a aac -b:a 192k -shortest -movflags +faststart out/ep2_v5_master.mp4
echo master_done
$FF -y -v error -i out/ep2_v5_master.mp4 -c:v libx264 -preset medium -b:v 1480k -pass 1 -passlogfile ffv5 -an -f null /dev/null
$FF -y -v error -i out/ep2_v5_master.mp4 -c:v libx264 -preset medium -b:v 1480k -pass 2 -passlogfile ffv5 -c:a aac -b:a 160k -movflags +faststart out/ep2_v5_share.mp4
echo share_done
$FF -v error -i out/ep2_v5_master.mp4 -f null - && echo DECODE_MASTER_OK
$FF -v error -i out/ep2_v5_share.mp4 -f null - && echo DECODE_SHARE_OK
/opt/homebrew/bin/ffprobe -v error -show_entries stream=codec_type,width,height,r_frame_rate,color_space,color_range -show_entries format=duration,size -of default=noprint_wrappers=1 out/ep2_v5_master.mp4
/opt/homebrew/bin/ffprobe -v error -show_entries format=duration,size -of default=noprint_wrappers=1 out/ep2_v5_share.mp4
cd ~/Desktop
for f in 赞吉之主_第二集_船舶日之战_1080p原片.mp4 赞吉之主_第二集_船舶日之战_分享版.mp4; do
  if [ -f "$f" ]; then mv -f "$f" "${f%.*}_v4.${f##*.}"; fi
done
cp ~/.gemini/antigravity/scratch/zanj_part2/out/ep2_v5_master.mp4 赞吉之主_第二集_船舶日之战_1080p原片.mp4
cp ~/.gemini/antigravity/scratch/zanj_part2/out/ep2_v5_share.mp4 赞吉之主_第二集_船舶日之战_分享版.mp4
ls -la 赞吉之主_第二集*.mp4
md5 -q 赞吉之主_第二集_船舶日之战_1080p原片.mp4 ~/.gemini/antigravity/scratch/zanj_part2/out/ep2_v5_master.mp4
md5 -q 赞吉之主_第二集_船舶日之战_分享版.mp4 ~/.gemini/antigravity/scratch/zanj_part2/out/ep2_v5_share.mp4
df -h / | tail -1
echo ALL_DONE > ~/.gemini/antigravity/scratch/zanj_part2/out/finish_v5_done.txt
