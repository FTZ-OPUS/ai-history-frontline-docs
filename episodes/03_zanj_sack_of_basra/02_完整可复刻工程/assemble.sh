#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

FFMPEG="${FFMPEG:-$(command -v ffmpeg || echo /opt/homebrew/bin/ffmpeg)}"
FFPROBE="${FFPROBE:-$(command -v ffprobe || echo /opt/homebrew/bin/ffprobe)}"
PY="${PY:-$( [ -x ./.venv/bin/python ] && echo ./.venv/bin/python || command -v python3 )}"

echo "=== 1. Symlink & Verify all 7,863 frames ==="
rm -rf frames_all
mkdir -p frames_all out

"$PY" - <<'PY'
import json, os
from pathlib import Path

base = Path(".")
tl = json.loads((base / "timeline.json").read_text(encoding="utf-8"))
total = int(tl["total_frames"])
edl = tl["edl"]
dst_dir = base / "frames_all"
missing = []
small = []

for f0, f1, folder, _ in edl:
    src_dir = base / folder
    for f in range(f0, f1):
        name = f"f{f:05d}.jpg"
        sp = src_dir / name
        if not sp.exists():
            missing.append((f, folder))
        elif sp.stat().st_size < 6000:
            small.append((f, folder, sp.stat().st_size))
        else:
            os.symlink(sp.resolve(), dst_dir / name)

count = len(list(dst_dir.glob("f*.jpg")))
print(f"Verified frames: {count}/{total} (missing={len(missing)}, small={len(small)})")
if missing or small or count != total:
    print("Missing sample:", missing[:10], "Small sample:", small[:10])
    raise SystemExit(1)
PY

echo "=== 2. Encode Master 1080p30 MP4 (Burned STHeiti Subtitles + -14 LUFS Loudness) ==="
"$PY" stream_subs.py | "$FFMPEG" -y -hide_banner -loglevel warning \
  -framerate 30 -i frames_all/f%05d.jpg \
  -f rawvideo -pix_fmt rgba -s 1920x140 -r 30 -i pipe:0 \
  -i mix.wav \
  -filter_complex "[0:v][1:v]overlay=0:940:shortest=1,format=yuv420p[vout];[2:a]loudnorm=I=-11:TP=-1.2:LRA=9,alimiter=limit=-1.2dB:attack=2:release=40:level=false[aout]" \
  -map "[vout]" -map "[aout]" \
  -c:v libx264 -preset medium -crf 20 -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv \
  -c:a aac -b:a 192k -ar 48000 \
  -movflags +faststart \
  out/zanj_ep3_master.mp4

echo "=== 3. Encode Share MP4 (<90 MB, 2-pass H.264) ==="
"$FFMPEG" -y -hide_banner -loglevel warning \
  -i out/zanj_ep3_master.mp4 \
  -c:v libx264 -preset medium -b:v 2450k -maxrate 3600k -bufsize 7200k \
  -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv \
  -pass 1 -an -f mp4 /dev/null

"$FFMPEG" -y -hide_banner -loglevel warning \
  -i out/zanj_ep3_master.mp4 \
  -c:v libx264 -preset medium -b:v 2450k -maxrate 3600k -bufsize 7200k \
  -pix_fmt yuv420p -color_primaries bt709 -color_trc bt709 -colorspace bt709 -color_range tv \
  -pass 2 -c:a aac -b:a 128k -ar 48000 \
  -movflags +faststart \
  out/zanj_ep3_share.mp4
rm -f ffmpeg2pass-0.log ffmpeg2pass-0.log.mbtree

echo "=== 4. Generate 48-Panel 6x8 QA Contact Sheet ==="
rm -rf out/_qa_tiles && mkdir -p out/_qa_tiles
"$FFMPEG" -y -hide_banner -loglevel warning \
  -i out/zanj_ep3_master.mp4 \
  -vf "fps=48/296.6,scale=400:225" \
  -q:v 3 out/_qa_tiles/t%02d.jpg
"$PY" - <<'PY'
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

tiles = sorted(Path("out/_qa_tiles").glob("t*.jpg"))[:48]
cols, rows, tw, th = 6, 8, 400, 225
sheet = Image.new("RGB", (cols * tw, rows * th), (8, 10, 14))
font = ImageFont.truetype("/System/Library/Fonts/STHeiti Medium.ttc", 16, index=0)
dur = 296.6
for idx, p in enumerate(tiles):
    im = Image.open(p).convert("RGB")
    d = ImageDraw.Draw(im)
    sec = (idx + 0.5) * dur / 48.0
    lbl = f"{int(sec//60):02d}:{sec%60:04.1f}"
    d.rectangle([6, 6, 80, 28], fill=(0, 0, 0))
    d.text((12, 9), lbl, font=font, fill=(248, 232, 188))
    sheet.paste(im, ((idx % cols) * tw, (idx // cols) * th))
sheet.save("out/contact_sheet_ep3.jpg", quality=90)
PY
rm -rf out/_qa_tiles

echo "=== 5. QA Audit (ffprobe + ebur128 + full decode) ==="
ls -lh out/zanj_ep3_master.mp4 out/zanj_ep3_share.mp4 out/contact_sheet_ep3.jpg
"$FFPROBE" -v error -show_entries format=duration,size,bit_rate -show_entries stream=codec_name,width,height,r_frame_rate,pix_fmt,color_space,color_range -of default=nw=1 out/zanj_ep3_master.mp4
"$FFMPEG" -hide_banner -i out/zanj_ep3_master.mp4 -af ebur128=peak=true -f null - 2>&1 | tail -n 15
echo "=== DONE ==="
