#!/usr/bin/env bash
set -euo pipefail

BASE="$(cd "$(dirname "$0")" && pwd)"
PY="$BASE/.venv/bin/python"
FFMPEG="/opt/homebrew/bin/ffmpeg"
FFPROBE="/opt/homebrew/bin/ffprobe"
cd "$BASE"

echo "=== [1/5] Linking 11,517 frames into frames_all and checking completeness ==="
"$PY" - << 'EOF'
import os, sys
from pathlib import Path

BASE = Path.cwd()
ALL = BASE / "frames_all"
ALL.mkdir(parents=True, exist_ok=True)

EDL = [
    (0,     255,   "frames_panel"),
    (255,   780,   "frames_map"),
    (780,   1395,  "frames_panel"),
    (1395,  2796,  "frames_map"),
    (2796,  3621,  "frames_panel"),
    (3621,  5106,  "frames_map"),
    (5106,  5736,  "frames_panel"),
    (5736,  6450,  "frames_map"),
    (6450,  7062,  "frames_panel"),
    (7062,  7344,  "frames_map"),
    (7344,  7662,  "frames_panel"),
    (7662,  7947,  "frames_map"),
    (7947,  9270,  "frames_panel"),
    (9270,  9777,  "frames_marsh"),
    (9777,  10692, "frames_panel"),
    (10692, 11010, "frames_marsh"),
    (11010, 11322, "frames_map"),
    (11322, 11517, "frames_panel"),
]

missing, corrupt = [], []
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
        if dst.is_symlink() or dst.exists():
            dst.unlink()
        os.symlink(src, dst)

if missing or corrupt:
    print(f"ERROR: missing={len(missing)}, corrupt={len(corrupt)}")
    if missing: print("Sample missing:", missing[:10])
    if corrupt: print("Sample corrupt:", corrupt[:10])
    sys.exit(1)

print("VERIFIED: 11,517 / 11,517 frames present and linked cleanly into frames_all!")
EOF

mkdir -p "$BASE/out"

echo "=== [2/5] Encoding Master 1080p30 Film (out/zanj_ep1_full.mp4, CRF 20, -14 LUFS, Burned Subtitles) ==="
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
  "$BASE/out/zanj_ep1_full.tmp.mp4"
mv "$BASE/out/zanj_ep1_full.tmp.mp4" "$BASE/out/zanj_ep1_full.mp4"
ls -lh "$BASE/out/zanj_ep1_full.mp4"

echo "=== [3/5] Encoding Share Edition (out/zanj_ep1_share.mp4, 2-pass ~1700k < 90MB) ==="
"$FFMPEG" -loglevel error -y -i "$BASE/out/zanj_ep1_full.mp4" \
  -vf "hqdn3d=2:1.5:3:3" \
  -c:v libx264 -preset medium -b:v 1650k -maxrate 3800k -bufsize 7600k \
  -pass 1 -passlogfile /tmp/zanj_ep1_x264 -an -f mp4 /dev/null

"$FFMPEG" -loglevel error -y -i "$BASE/out/zanj_ep1_full.mp4" \
  -vf "hqdn3d=2:1.5:3:3" \
  -c:v libx264 -preset medium -b:v 1650k -maxrate 3800k -bufsize 7600k \
  -pass 2 -passlogfile /tmp/zanj_ep1_x264 \
  -c:a copy -movflags +faststart \
  "$BASE/out/zanj_ep1_share.tmp.mp4"
mv "$BASE/out/zanj_ep1_share.tmp.mp4" "$BASE/out/zanj_ep1_share.mp4"
ls -lh "$BASE/out/zanj_ep1_share.mp4"

echo "=== [4/5] Generating QA Contact Sheet (out/contact_sheet.jpg) ==="
"$FFMPEG" -loglevel error -y -i "$BASE/out/zanj_ep1_full.mp4" \
  -vf "fps=1/8.0,scale=480:-1,tile=6x8" -frames:v 1 -update 1 -q:v 3 \
  "$BASE/out/contact_sheet.jpg"

echo "=== [5/5] Running QA Verification ==="
"$FFMPEG" -v error -i "$BASE/out/zanj_ep1_full.mp4" -f null -
"$FFMPEG" -v error -i "$BASE/out/zanj_ep1_share.mp4" -f null -
"$FFPROBE" -v error -select_streams v:0 -show_entries stream=width,height,r_frame_rate,nb_frames,color_space,color_range -show_entries format=duration,size -of default=noprint_wrappers=1 "$BASE/out/zanj_ep1_full.mp4"
"$FFPROBE" -v error -select_streams v:0 -show_entries stream=nb_frames -show_entries format=duration,size -of default=noprint_wrappers=1 "$BASE/out/zanj_ep1_share.mp4"
"$FFMPEG" -nostats -i "$BASE/out/zanj_ep1_full.mp4" -af ebur128=peak=true -f null - 2>&1 | tail -n 12
echo "ALL ASSEMBLY & QA PASSED!"
