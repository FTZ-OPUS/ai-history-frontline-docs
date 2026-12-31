#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Parallel 2-engine renderer orchestrator (Metal GPU headless Chrome).
Ep 3 《血洗巴士拉》 v2 timeline: 7,863 frames @ 30fps = 262.10s.
"""
import os, shutil, time
import subprocess
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

BASE = Path(__file__).resolve().parent
NODE = os.environ.get("NODE_BIN") or shutil.which("node") or "/Users/fengtianzhu/.gemini/antigravity/theme-patch/runtime/node"

# Exact frame chunks covering [0..8898) with zero gaps or overlaps (v3 with Historical Evaluation Act!)
JOBS = [
    # Cinema Engine (Canvas2D Opus 5.5 vibrant dynamic character scenes)
    ("cinema.html", "frames_cinema", 0,    580),
    ("cinema.html", "frames_cinema", 580,  1161),
    ("cinema.html", "frames_cinema", 1648, 2200),
    ("cinema.html", "frames_cinema", 2200, 2745),
    ("cinema.html", "frames_cinema", 2961, 3550),
    ("cinema.html", "frames_cinema", 3550, 4150),
    ("cinema.html", "frames_cinema", 4150, 4750),
    ("cinema.html", "frames_cinema", 4750, 5350),
    ("cinema.html", "frames_cinema", 5350, 5950),
    ("cinema.html", "frames_cinema", 5950, 6500),
    ("cinema.html", "frames_cinema", 6500, 7041),
    ("cinema.html", "frames_cinema", 7282, 7936),
    ("cinema.html", "frames_cinema", 7936, 8591),
    ("cinema.html", "frames_cinema", 8735, 8898),
    # 3D WebGL Strategic Map Engine (Maps 1-3 already cached; Map 4 shifted to 8591..8735)
    ("map3d.html",  "frames_map",    1161, 1648),
    ("map3d.html",  "frames_map",    2745, 2961),
    ("map3d.html",  "frames_map",    7041, 7282),
    ("map3d.html",  "frames_map",    8591, 8735),
]

def run_job(job):
    page, out_dir, f0, f1 = job
    env = os.environ.copy()
    env["ROOT"] = str(BASE)
    env["PAGE"] = page
    cmd = [NODE, str(BASE / "render.mjs"), str(f0), str(f1), str(BASE / out_dir)]
    p = subprocess.run(cmd, env=env, capture_output=True, text=True)
    if p.returncode != 0:
        raise RuntimeError(f"FAILED {page} {f0}..{f1}:\nSTDOUT:{p.stdout[-800:]}\nSTDERR:{p.stderr[-800:]}")
    return f"OK {page:11s} [{f0:4d}..{f1:4d}] ({f1-f0:3d}f) -> {out_dir}"

def main():
    t0 = time.time()
    workers = int(os.environ.get("WORKERS", "6"))
    total_f = sum(j[3] - j[2] for j in JOBS)
    print(f"Launching {len(JOBS)} chunks ({total_f} frames) with {workers} parallel Chrome workers...", flush=True)
    done = 0
    with ThreadPoolExecutor(max_workers=workers) as pool:
        futs = [pool.submit(run_job, j) for j in JOBS]
        for f in as_completed(futs):
            msg = f.result()
            done += 1
            print(f"[{done:2d}/{len(JOBS)}] {msg} ({time.time()-t0:.1f}s)", flush=True)
    print(f"\nALL {total_f} FRAMES RENDERED in {time.time()-t0:.1f}s!", flush=True)

if __name__ == "__main__":
    main()
