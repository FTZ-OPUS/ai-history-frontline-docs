#!/usr/bin/env bash
set -euo pipefail

BASE="$(cd "$(dirname "$0")" && pwd)"
PY="$BASE/.venv/bin/python"
FFMPEG="/opt/homebrew/bin/ffmpeg"
FFPROBE="/opt/homebrew/bin/ffprobe"
cd "$BASE"

echo "=== [1/5] Linking 13,473 frames into frames_all and checking completeness ==="
"$PY" - << 'EOF'
import os, sys
from pathlib import Path

BASE = Path.cwd()
ALL = BASE / "frames_all"
ALL.mkdir(parents=True, exist_ok=True)
for old in ALL.iterdir():
    if old.is_symlink() or old.is_file():
        old.unlink()

EDL = [
    (0,     228,   "frames_panel"),
    (228,   588,   "frames_map"),
    (588,   1020,  "frames_panel"),
    (1020,  1557,  "frames_panel"),
    (1557,  2958,  "frames_map"),
    (2958,  3783,  "frames_panel"),
    (3783,  5301,  "frames_map"),
    (5301,  5931,  "frames_panel"),
    (5931,  6645,  "frames_map"),
    (6645,  7314,  "frames_panel"),
    (7314,  7728,  "frames_map"),
    (7728,  8127,  "frames_panel"),
    (8127,  9261,  "frames_panel"),
    (9261,  9588,  "frames_map"),
    (9588,  10254, "frames_panel"),
    (10254, 10908, "frames_panel"),
    (10908, 11697, "frames_marsh"),
    (11697, 12567, "frames_panel"),
    (12567, 12966, "frames_marsh"),
    (12966, 13278, "frames_map"),
    (13278, 13473, "frames_panel"),
]

missing, corrupt = [], []
total = 0
for f0, f1, folder in EDL:
    src_dir = BASE / folder
    for f in range(f0, f1):
        fn = f"f{f:05d}.jpg"
        src = src_dir / fn
        dst = ALL / fn
        if not src.exists():
            missing.append((f, folder)); continue
        if src.stat().st_size <= 8000:
            corrupt.append((f, folder, src.stat().st_size)); continue
        os.symlink(src, dst)
        total += 1

if missing or corrupt or total != 13473:
    print(f"ERROR: total={total}, missing={len(missing)}, corrupt={len(corrupt)}")
    if missing: print("Sample missing:", missing[:10])
    if corrupt: print("Sample corrupt:", corrupt[:10])
    sys.exit(1)

print("VERIFIED: 13,473 / 13,473 frames present and linked cleanly into frames_all!")
EOF

mkdir -p "$BASE/out"

echo "=== [2/5] Encoding Master 1080p30 Film (out/zanj_ep1_v2_full.mp4, CRF 20, -14 LUFS, Burned Subtitles) ==="
"$PY" "$BASE/stream_subs.py" | "$FFMPEG" -loglevel error -y \
  -framerate 30 -i "$BASE/frames_all/f%05d.jpg" \
  -i "$BASE/mix.wav" \
  -f rawvideo -pix_fmt rgba -s 1920x140 -framerate 30 -i - \
  -filter_complex "[0:v]scale=in_range=pc:out_range=tv[bg];[bg][2:v]overlay=0:940:format=auto,format=yuv420p[vout]" \
  -map "[vout]" -map 1:a \
  -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:v libx264 -profile:v high -preset medium -crf 20 -maxrate 16M -bufsize 32M -threads 8 \
  -c:a aac -b:a 192k -af "loudnorm=I=-14:TP=-1.5:LRA=11" -ar 48000 \
  -shortest -movflags +faststart \
  "$BASE/out/zanj_ep1_v2_full.tmp.mp4"
mv "$BASE/out/zanj_ep1_v2_full.tmp.mp4" "$BASE/out/zanj_ep1_v2_full.mp4"
ls -lh "$BASE/out/zanj_ep1_v2_full.mp4"

echo "=== [3/5] Encoding Share Edition (out/zanj_ep1_v2_share.mp4, 2-pass ~1500k < 95MB) ==="
"$FFMPEG" -loglevel error -y -i "$BASE/out/zanj_ep1_v2_full.mp4" \
  -vf "hqdn3d=2:1.5:3:3" \
  -c:v libx264 -preset medium -b:v 1500k -maxrate 3400k -bufsize 6800k \
  -pass 1 -passlogfile /tmp/zanj_ep1_v2_x264 -an -f mp4 /dev/null

"$FFMPEG" -loglevel error -y -i "$BASE/out/zanj_ep1_v2_full.mp4" \
  -vf "hqdn3d=2:1.5:3:3" \
  -c:v libx264 -preset medium -b:v 1500k -maxrate 3400k -bufsize 6800k \
  -pass 2 -passlogfile /tmp/zanj_ep1_v2_x264 \
  -c:a copy -movflags +faststart \
  "$BASE/out/zanj_ep1_v2_share.tmp.mp4"
mv "$BASE/out/zanj_ep1_v2_share.tmp.mp4" "$BASE/out/zanj_ep1_v2_share.mp4"
ls -lh "$BASE/out/zanj_ep1_v2_share.mp4"

echo "=== [4/5] Generating QA Contact Sheet (out/contact_sheet_v2.jpg) ==="
"$FFMPEG" -loglevel error -y -i "$BASE/out/zanj_ep1_v2_full.mp4" \
  -vf "fps=1/9.4,scale=480:-1,tile=6x8" -frames:v 1 -update 1 -q:v 3 \
  "$BASE/out/contact_sheet_v2.jpg"

echo "=== [5/5] Running QA Verification ==="
"$FFMPEG" -v error -i "$BASE/out/zanj_ep1_v2_full.mp4" -f null -
"$FFMPEG" -v error -i "$BASE/out/zanj_ep1_v2_share.mp4" -f null -
"$FFPROBE" -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames,color_space,color_range -show_entries format=duration,size -of default=noprint_wrappers=1 "$BASE/out/zanj_ep1_v2_full.mp4"
"$FFPROBE" -v error -select_streams v:0 -show_entries stream=nb_frames -show_entries format=duration,size -of default=noprint_wrappers=1 "$BASE/out/zanj_ep1_v2_share.mp4"
"$FFMPEG" -nostats -i "$BASE/out/zanj_ep1_v2_full.mp4" -af ebur128=peak=true -f null - 2>&1 | tail -n 12
echo "ALL ASSEMBLY & QA PASSED!"
