#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Parallel 3-engine renderer orchestrator (Metal GPU headless Chrome).
v2 timeline: 13,473 frames @ 30fps = 449.10s.
"""
import os, time
import subprocess
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

BASE = Path(__file__).resolve().parent
NODE = "/Users/fengtianzhu/.gemini/antigravity/theme-patch/runtime/node"

# Exact frame ranges matching EDL (total = 13,473 frames @ 30fps = 449.10s)
JOBS = [
    # Panels
    ("panels.html", "frames_panel", 0,     228),
    ("panels.html", "frames_panel", 588,   1020),
    ("panels.html", "frames_panel", 1020,  1557),
    ("panels.html", "frames_panel", 2958,  3783),
    ("panels.html", "frames_panel", 5301,  5931),
    ("panels.html", "frames_panel", 6645,  7314),
    ("panels.html", "frames_panel", 7728,  8127),
    ("panels.html", "frames_panel", 8127,  8700),
    ("panels.html", "frames_panel", 8700,  9261),
    ("panels.html", "frames_panel", 9588,  10254),
    ("panels.html", "frames_panel", 10254, 10908),
    ("panels.html", "frames_panel", 11697, 12567),
    ("panels.html", "frames_panel", 13278, 13473),
    # 3D Strategic Map
    ("film.html",   "frames_map",   228,   588),
    ("film.html",   "frames_map",   1557,  2258),
    ("film.html",   "frames_map",   2258,  2958),
    ("film.html",   "frames_map",   3783,  4542),
    ("film.html",   "frames_map",   4542,  5301),
    ("film.html",   "frames_map",   5931,  6645),
    ("film.html",   "frames_map",   7314,  7728),
    ("film.html",   "frames_map",   9261,  9588),
    ("film.html",   "frames_map",   12966, 13278),
    # 3D Basra Salt Marsh Tactical Closeup
    ("marsh.html",  "frames_marsh", 10908, 11697),
    ("marsh.html",  "frames_marsh", 12567, 12966),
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
    print(f"Launching {len(JOBS)} render chunks (13,473 frames) with {workers} parallel Chrome workers...", flush=True)
    done = 0
    with ThreadPoolExecutor(max_workers=workers) as pool:
        futs = [pool.submit(run_job, j) for j in JOBS]
        for f in as_completed(futs):
            msg = f.result()
            done += 1
            print(f"[{done:2d}/{len(JOBS)}] {msg} ({time.time()-t0:.1f}s)", flush=True)
    print(f"\nALL 13,473 FRAMES RENDERED in {time.time()-t0:.1f}s!", flush=True)

if __name__ == "__main__":
    main()
