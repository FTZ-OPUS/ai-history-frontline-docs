#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Parallel 3-engine renderer orchestrator (Metal GPU headless Chrome, resumable per-frame JPGs).
Uses the bundled node binary at /Users/fengtianzhu/.gemini/antigravity/theme-patch/runtime/node.
"""
import os, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

BASE = Path(__file__).resolve().parent
NODE = "/Users/fengtianzhu/.gemini/antigravity/theme-patch/runtime/node"

# Exact frame ranges matching EDL (total = 11,517 frames @ 30fps = 383.90s)
JOBS = [
    # Panels
    ("panels.html", "frames_panel", 0,     255),
    ("panels.html", "frames_panel", 780,   1395),
    ("panels.html", "frames_panel", 2796,  3621),
    ("panels.html", "frames_panel", 5106,  5736),
    ("panels.html", "frames_panel", 6450,  7062),
    ("panels.html", "frames_panel", 7344,  7662),
    ("panels.html", "frames_panel", 7947,  8604),
    ("panels.html", "frames_panel", 8604,  9270),
    ("panels.html", "frames_panel", 9777,  10692),
    ("panels.html", "frames_panel", 11322, 11517),
    # 3D Strategic Map
    ("film.html",   "frames_map",   255,   780),
    ("film.html",   "frames_map",   1395,  2096),
    ("film.html",   "frames_map",   2096,  2796),
    ("film.html",   "frames_map",   3621,  4364),
    ("film.html",   "frames_map",   4364,  5106),
    ("film.html",   "frames_map",   5736,  6450),
    ("film.html",   "frames_map",   7062,  7344),
    ("film.html",   "frames_map",   7662,  7947),
    ("film.html",   "frames_map",   11010, 11322),
    # 3D Basra Salt Marsh Tactical Closeup
    ("marsh.html",  "frames_marsh", 9270,  9777),
    ("marsh.html",  "frames_marsh", 10692, 11010),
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
    return f"OK {page} [{f0}..{f1}] -> {out_dir}"

def main():
    t0 = time.time()
    workers = int(os.environ.get("WORKERS", "4"))
    print(f"Launching {len(JOBS)} render chunks with {workers} parallel Chrome workers...", flush=True)
    done = 0
    with ThreadPoolExecutor(max_workers=workers) as pool:
        futs = [pool.submit(run_job, j) for j in JOBS]
        for f in as_completed(futs):
            msg = f.result()
            done += 1
            print(f"[{done:2d}/{len(JOBS)}] {msg} ({time.time()-t0:.1f}s)", flush=True)
    print(f"\nALL 11,517 FRAMES RENDERED in {time.time()-t0:.1f}s!", flush=True)

if __name__ == "__main__":
    main()
