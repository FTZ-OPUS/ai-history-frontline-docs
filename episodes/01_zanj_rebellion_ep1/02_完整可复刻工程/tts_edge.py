#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Synthesize all 43 narration lines with edge-tts (zh-CN-YunjianNeural, tuned rate/pitch),
trim leading/trailing silence, and compute exact frame-aligned layout.json.
"""
import asyncio, json, os, subprocess, sys
from pathlib import Path
import edge_tts
from lines import LINES, VOICE

BASE = Path(__file__).resolve().parent
TTS_DIR = BASE / "tts"
TTS_DIR.mkdir(parents=True, exist_ok=True)
FFMPEG = "/opt/homebrew/bin/ffmpeg"
FFPROBE = "/opt/homebrew/bin/ffprobe"

async def synth_one(sem, lid, rate, pitch, text):
    mp3 = TTS_DIR / f"{lid}.mp3"
    if mp3.exists() and mp3.stat().st_size > 2048:
        return
    async with sem:
        for attempt in range(4):
            try:
                tmp = TTS_DIR / f"{lid}.tmp.mp3"
                comm = edge_tts.Communicate(text=text, voice=VOICE, rate=rate, pitch=pitch)
                await comm.save(str(tmp))
                if tmp.stat().st_size > 1500:
                    tmp.replace(mp3)
                    print(f"  [TTS OK] {lid} ({mp3.stat().st_size // 1024} KB)", flush=True)
                    return
                raise RuntimeError("MP3 too small")
            except Exception as e:
                print(f"  [TTS WARN] {lid} attempt {attempt+1}: {e}", flush=True)
                await asyncio.sleep(1.5 * (attempt + 1))
        raise RuntimeError(f"TTS failed for {lid}")

async def synth_all():
    sem = asyncio.Semaphore(4)
    tasks = [synth_one(sem, lid, rate, pitch, text) for lid, act, rate, pitch, gap, text in LINES]
    await asyncio.gather(*tasks)

def build_layout():
    layout = []
    # 0.7s cinematic cold open breathing before L01
    prev_end = 0.35
    for lid, act, rate, pitch, gap, text in LINES:
        mp3 = TTS_DIR / f"{lid}.mp3"
        wav = TTS_DIR / f"{lid}.wav"
        subprocess.run([
            FFMPEG, "-loglevel", "error", "-y", "-i", str(mp3),
            "-af", "silenceremove=start_periods=1:start_threshold=-44dB,areverse,silenceremove=start_periods=1:start_threshold=-44dB,areverse",
            "-ar", "48000", "-ac", "1", str(wav)
        ], check=True)
        dur = float(subprocess.check_output([
            FFPROBE, "-v", "error", "-show_entries", "format=duration",
            "-of", "csv=p=0", str(wav)
        ]).decode().strip())

        start = round(prev_end + gap, 3)
        end = round(start + dur, 3)
        print(f"{lid} [{act:11s}] {start:6.2f}s -> {end:6.2f}s (dur={dur:5.2f}s, gap={gap:.2f}) | {text[:24]}", flush=True)
        layout.append([lid, start, round(dur, 3), text, act])
        prev_end = end

    total_dur = round(prev_end + 6.5, 1)  # 6.5s epilogue end card hold
    total_frames = int(round(total_dur * 30))
    total_dur = round(total_frames / 30.0, 4)
    out_obj = {"total_duration": total_dur, "total_frames": total_frames, "voice": VOICE, "lines": layout}
    (BASE / "layout.json").write_text(json.dumps(out_obj, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"\nDONE! layout.json written: {total_dur:.2f}s ({total_frames} frames @ 30fps)", flush=True)

if __name__ == "__main__":
    print(f"Synthesizing {len(LINES)} lines with {VOICE}...", flush=True)
    asyncio.run(synth_all())
    build_layout()
