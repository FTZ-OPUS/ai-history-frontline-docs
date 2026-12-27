#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Run rembg (isnet-general-use) cutout extraction on the 4 character portraits,
build 256x256 head-and-shoulders *_pin.jpg for 3D map tokens,
and normalize all widescreen 16:9 backgrounds to 1920x1080 JPG.
"""
from pathlib import Path
import numpy as np
from PIL import Image
from rembg import remove, new_session

BASE = Path(__file__).resolve().parent
IMG = BASE / "img"

PORTRAITS = ["ali_poet", "ali_rebel", "rayhan", "abbasid_lord"]
BACKGROUNDS = [
    "bg_marsh_uprising",
    "bg_samarra_court",
    "bg_bahrain_oasis",
    "bg_desert_retreat",
    "bg_basra_mosque",
    "bg_salt_marshes",
    "bg_wasit_prison",
]

def main():
    print("Initializing rembg isnet-general-use session...", flush=True)
    session = new_session("isnet-general-use")
    for name in PORTRAITS:
        src = IMG / f"{name}.jpg"
        cut = IMG / f"{name}_cut2.png"
        pin = IMG / f"{name}_pin.jpg"
        if not src.exists():
            print(f"[MISSING] {src.name}", flush=True)
            continue
        im = Image.open(src).convert("RGB").resize((864, 1152), Image.Resampling.LANCZOS)
        im.save(src, quality=94)

        if not (cut.exists() and cut.stat().st_size > 20000):
            rgba = remove(im, session=session)
            arr = np.array(rgba)
            a = arr[..., 3].astype(np.float32) / 255.0
            a = np.clip((a - 0.12) / 0.82, 0.0, 1.0)
            arr[..., 3] = (a * 255.0).astype(np.uint8)
            Image.fromarray(arr).save(cut)
            print(f"  [CUTOUT] {cut.name} ({cut.stat().st_size // 1024} KB)", flush=True)

        rgba = Image.open(cut)
        alpha = np.array(rgba)[..., 3]
        ys, xs = np.nonzero(alpha > 60)
        if len(ys) > 0:
            top_y = int(np.percentile(ys, 2))
            cx = int(np.median(xs))
        else:
            top_y, cx = 80, 432
        box_sz = 460
        x0 = max(0, min(864 - box_sz, cx - box_sz // 2))
        y0 = max(0, min(1152 - box_sz, max(0, top_y - 24)))
        im.crop((x0, y0, x0 + box_sz, y0 + box_sz)).resize((256, 256), Image.Resampling.LANCZOS).save(pin, quality=93)
        print(f"  [PIN] {pin.name}", flush=True)

    for name in BACKGROUNDS:
        bp = IMG / f"{name}.jpg"
        if not bp.exists():
            print(f"[SKIP MISSING BG] {bp.name}", flush=True)
            continue
        im = Image.open(bp).convert("RGB")
        # Crop cleanly to 16:9 if slightly different aspect ratio before resizing
        w, h = im.size
        target_ratio = 16.0 / 9.0
        cur_ratio = w / h
        if abs(cur_ratio - target_ratio) > 0.02:
            if cur_ratio > target_ratio:
                nw = int(h * target_ratio)
                im = im.crop(((w - nw) // 2, 0, (w + nw) // 2, h))
            else:
                nh = int(w / target_ratio)
                im = im.crop((0, (h - nh) // 2, w, (h + nh) // 2))
        im.resize((1920, 1080), Image.Resampling.LANCZOS).save(bp, quality=93)
        print(f"  [BG 1080p] {bp.name} ({bp.stat().st_size // 1024} KB)", flush=True)

    print("CUTOUTS, PINS, AND 1080P BGS DONE!", flush=True)

if __name__ == "__main__":
    main()
