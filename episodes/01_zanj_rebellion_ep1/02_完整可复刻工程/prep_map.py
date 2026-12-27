#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Bake high-resolution 3D Mesopotamia / Iranian Plateau / Persian Gulf / Eastern Arabia relief textures
(ZOOM=7 Terrarium DEM + 1:10m Natural Earth land, lakes, rivers),
12 soft territory masks (reg0..reg3.png), and a zoomed-in 1:10m Basra Salt Marsh / Barankhal
closeup DEM & texture (detail_marsh.jpg + height_marsh.png) for Engine 2.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import json, math, subprocess, time
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

BASE = Path(__file__).resolve().parent
ASSETS = BASE / "assets"
DATA = BASE / "data"
ASSETS.mkdir(parents=True, exist_ok=True)
DATA.mkdir(parents=True, exist_ok=True)

# Wide Strategic Map: Syria/Syrian Desert -> Iraq (Samarra, Baghdad, Wasit, Basra) ->
# Alborz/Rayy (Tehran) -> Zagros -> Persian Gulf -> Bahrain (Hajar, al-Ahsa) -> Eastern Arabia
LON0, LON1 = 38.0, 58.0   # 20 deg span
LAT0, LAT1 = 21.5, 38.0   # 16.5 deg span
W, H = 4000, 3300
HW, HH = 2000, 1650
RW, RH = 1000, 825

def fetch(url, path: Path):
    if path.exists() and path.stat().st_size > 100:
        return path
    path.parent.mkdir(parents=True, exist_ok=True)
    for i in range(4):
        try:
            data = subprocess.check_output(["curl", "-fLsS", "--max-time", "35", url])
            tmp = path.with_suffix(".tmp")
            tmp.write_bytes(data)
            tmp.replace(path)
            return path
        except Exception as e:
            if i == 3:
                raise RuntimeError(f"Failed fetching {url}: {e}")
            time.sleep(0.6 * (i + 1))

def load_geojson(name):
    local = DATA / f"{name}.geojson"
    if local.exists() and local.stat().st_size > 1000:
        return json.loads(local.read_text(encoding="utf-8"))["features"]
    url = f"https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/{name}.geojson"
    p = fetch(url, local)
    return json.loads(p.read_text(encoding="utf-8"))["features"]

def mx(lon, z):
    return (lon + 180.0) / 360.0 * 256.0 * (2 ** z)

def my(lat, z):
    latr = np.radians(lat)
    return (1.0 - np.arcsinh(np.tan(latr)) / np.pi) * 128.0 * (2 ** z)

def fetch_terrarium_grid(lon0, lon1, lat0, lat1, gw, gh, zoom):
    xa, xb = int(mx(lon0, zoom) // 256), int(mx(lon1, zoom) // 256)
    ya, yb = int(my(lat1, zoom) // 256), int(my(lat0, zoom) // 256)
    coords = [(x, y) for y in range(ya, yb + 1) for x in range(xa, xb + 1)]
    print(f"[DEM z={zoom}] downloading/loading {len(coords)} tiles (x={xa}..{xb}, y={ya}..{yb})...", flush=True)

    def get_tile(pair):
        x, y = pair
        url = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{zoom}/{x}/{y}.png"
        p = fetch(url, DATA / "tiles" / f"{zoom}_{x}_{y}.png")
        return pair, np.asarray(Image.open(p).convert("RGB"), dtype=np.float32)

    mos = np.zeros(((yb - ya + 1) * 256, (xb - xa + 1) * 256), dtype=np.float32)
    with ThreadPoolExecutor(max_workers=16) as pool:
        for (x, y), arr in pool.map(get_tile, coords):
            elev_tile = arr[..., 0] * 256.0 + arr[..., 1] + arr[..., 2] / 256.0 - 32768.0
            mos[(y - ya) * 256:(y - ya + 1) * 256, (x - xa) * 256:(x - xa + 1) * 256] = elev_tile

    lon = lon0 + (np.arange(gw) + 0.5) / gw * (lon1 - lon0)
    lat = lat1 - (np.arange(gh) + 0.5) / gh * (lat1 - lat0)
    LON, LAT = np.meshgrid(lon, lat)
    px = mx(LON, zoom) - xa * 256.0 - 0.5
    py = my(LAT, zoom) - ya * 256.0 - 0.5
    elev = ndimage.map_coordinates(mos, [py, px], order=1, mode="nearest").astype(np.float32)
    return elev, LON, LAT

def ramp(h, stops):
    hs_ = [s[0] for s in stops]
    out = np.zeros(h.shape + (3,), np.float32)
    for c in range(3):
        out[..., c] = np.interp(h, hs_, [s[1][c] for s in stops])
    return out

def bake_main_map():
    elev, LON, LAT = fetch_terrarium_grid(LON0, LON1, LAT0, LAT1, W, H, zoom=7)
    print("Loading 1:10m Natural Earth land, lakes, rivers...", flush=True)
    land_feats = load_geojson("ne_10m_land")
    lake_feats = load_geojson("ne_10m_lakes")
    river_feats = load_geojson("ne_10m_rivers_lake_centerlines")

    SS = 2
    img = Image.new("L", (W * SS, H * SS), 0)
    dr = ImageDraw.Draw(img)

    def tp(pts):
        return [((p[0] - LON0) / (LON1 - LON0) * W * SS, (LAT1 - p[1]) / (LAT1 - LAT0) * H * SS) for p in pts]

    def ring_in_box(ring, m=2.5):
        xs = [p[0] for p in ring]
        ys = [p[1] for p in ring]
        return not (max(xs) < LON0 - m or min(xs) > LON1 + m or max(ys) < LAT0 - m or min(ys) > LAT1 + m)

    for feat, val in [(f, 255) for f in land_feats] + [(f, 0) for f in lake_feats]:
        g = feat["geometry"]
        if not g:
            continue
        polys = [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
        for poly in polys:
            if not poly or not ring_in_box(poly[0]):
                continue
            dr.polygon(tp(poly[0]), fill=val)
            for hole in poly[1:]:
                dr.polygon(tp(hole), fill=255 - val)

    # Also treat Caspian Sea (-28m large body north of Iran) — Natural Earth ne_10m_lakes includes Caspian!
    land = np.asarray(img.resize((W, H), Image.Resampling.BOX), dtype=np.float32) / 255.0
    print(f"Main land fraction: {land.mean():.3f}", flush=True)

    # Rivers — highlight Tigris, Euphrates, Shatt al-Arab, Karun, Karkheh, Diyala
    rv = Image.new("L", (W * SS, H * SS), 0)
    rd = ImageDraw.Draw(rv)
    major_rivers = {"Tigris", "Euphrates", "Shatt", "Karun", "Karkheh", "Diyala", "Sefid", "Aras", "Kura"}
    for f in river_feats:
        g = f["geometry"]
        if not g:
            continue
        nm = str(f.get("properties", {}).get("name", "")) + " " + str(f.get("properties", {}).get("name_en", ""))
        is_maj = any(k.lower() in nm.lower() for k in major_rivers)
        lines = [g["coordinates"]] if g["type"] == "LineString" else g["coordinates"]
        for ln in lines:
            if len(ln) >= 2 and ring_in_box(ln):
                rd.line(tp(ln), fill=255 if is_maj else 170, width=7 if is_maj else 3)
    # Manually reinforce Shatt al-Arab & Lower Euphrates/Tigris marsh arteries around Basra for clarity
    shatt = [(47.44, 31.00), (47.74, 30.65), (47.84, 30.50), (48.05, 30.35), (48.46, 29.96)]
    rd.line(tp(shatt), fill=255, width=9)
    tigris_lo = [(45.35, 32.50), (46.29, 32.19), (47.14, 31.84), (47.44, 31.00)]
    rd.line(tp(tigris_lo), fill=255, width=7)
    euph_lo = [(44.40, 32.03), (45.28, 31.32), (46.25, 31.04), (46.95, 30.98), (47.44, 31.00)]
    rd.line(tp(euph_lo), fill=255, width=7)

    river = np.asarray(rv.resize((W, H), Image.Resampling.BOX), dtype=np.float32) / 255.0 * land

    # Relief shading + raymarched cast shadows + AO
    print("Baking relief lighting & cast shadows (Zagros, Alborz, Arabian desert)...", flush=True)
    hl = np.where(land > 0.5, np.maximum(elev, 0.0), 0.0).astype(np.float32)
    hs = ndimage.gaussian_filter(hl, 1.0)
    degpx = (LON1 - LON0) / W
    kmpx = degpx * 111.0
    EX = 8.4
    gy, gx = np.gradient(hs * EX / 1000.0 / kmpx)
    nx, ny, nz = -gx, gy, np.ones_like(gx)
    nn = np.sqrt(nx * nx + ny * ny + nz * nz)
    nx /= nn; ny /= nn; nz /= nn
    az, alt = math.radians(312), math.radians(33)
    L = np.array([math.sin(az) * math.cos(alt), math.cos(az) * math.cos(alt), math.sin(alt)])
    lam = np.clip(nx * L[0] + ny * L[1] + nz * L[2], 0.0, 1.0)

    sh_ = np.ones_like(hs)
    hm = hs * EX / 1000.0 / kmpx
    dxs, dys = L[0], -L[1]
    tanA = math.tan(alt)
    for k in range(1, 140, 2):
        ox, oy = int(round(dxs * k)), int(round(dys * k))
        sh2 = np.roll(np.roll(hm, -oy, 0), -ox, 1)
        sh_ = np.minimum(sh_, np.clip(1.0 - (sh2 - (hm + k * tanA)) * 0.58, 0.0, 1.0))
    sh_ = ndimage.gaussian_filter(sh_, 1.2)
    ao = np.clip(1.0 + (hs - ndimage.gaussian_filter(hs, 13)) / 820.0, 0.56, 1.18)

    # Rich Middle Eastern palette: warm sunlit desert sandstone, fertile emerald Tigris-Euphrates plain,
    # russet Zagros ridges, snow-dusted Alborz peaks (Damavand near Rayy!)
    col = ramp(hl, [
        (0,    (0.41, 0.36, 0.25)),   # alluvial Mesopotamian flats
        (160,  (0.50, 0.41, 0.27)),   # warm sandy desert ochre
        (650,  (0.52, 0.39, 0.26)),   # stony steppe & plateau foothills
        (1400, (0.48, 0.34, 0.24)),   # Zagros burnt-sienna ridges
        (2400, (0.44, 0.37, 0.33)),   # high Iranian mountain crests
        (3400, (0.66, 0.64, 0.62)),   # high Alborz stone
        (4200, (0.88, 0.89, 0.92)),   # Damavand snow cap
    ])
    # Extra arid golden warmth south of 30°N (Arabian desert)
    arid = np.clip((30.5 - LAT) / 7.0, 0.0, 1.0)[..., None] * np.clip(1.0 - hl / 1200.0, 0.0, 1.0)[..., None]
    col = col * (1.0 - 0.35 * arid) + np.array([0.58, 0.43, 0.24]) * (0.35 * arid)

    # Fertile Sawad green along Tigris & Euphrates & Shatt al-Arab marshes
    fert = np.clip(ndimage.gaussian_filter(river, 11) * 7.8, 0.0, 1.0)[..., None] * np.clip(1.0 - hl / 650.0, 0.0, 1.0)[..., None]
    col = col * (1.0 - 0.62 * fert) + np.array([0.16, 0.29, 0.14]) * (0.62 * fert)

    # Basra/Batiha marshland slightly darker teal-olive tint
    marsh_d = np.hypot((LON - 47.45) / 1.15, (LAT - 30.85) / 0.72)
    marsh = np.clip(1.0 - marsh_d, 0.0, 1.0)[..., None] * (land > 0.5)[..., None]
    col = col * (1.0 - 0.45 * marsh) + np.array([0.14, 0.25, 0.18]) * (0.45 * marsh)

    # Al-Ahsa Oasis emerald speck
    ahsa_d = np.hypot((LON - 49.56) / 0.35, (LAT - 25.38) / 0.28)
    ahsa = np.clip(1.0 - ahsa_d, 0.0, 1.0)[..., None] * (land > 0.5)[..., None]
    col = col * (1.0 - 0.45 * ahsa) + np.array([0.17, 0.31, 0.14]) * (0.45 * ahsa)

    light = (0.24 + 0.96 * lam * sh_) * ao
    landc = col * light[..., None]
    landc = landc * (1.0 - river[..., None] * 0.85) + np.array([0.07, 0.26, 0.39]) * (river[..., None] * 0.85)

    # Persian Gulf & Caspian bathymetry (smooth Caspian tile seam using distance-from-coast!)
    depth = np.clip(-elev, 0.0, 900.0)
    dist_coast = ndimage.distance_transform_edt(land < 0.5)
    caspian = (LAT > 36.2) & (LON > 47.8) & (LON < 55.2) & (land < 0.5)
    depth_casp = np.clip(dist_coast * 4.2, 0.0, 480.0)
    depth_clean = np.where(caspian, depth_casp, depth)
    # Also gently smooth water depths overall to kill any DEM tile step artifacts
    depth_clean = ndimage.gaussian_filter(depth_clean, 3.5)
    sea = ramp(depth_clean, [
        (0,   (0.064, 0.215, 0.288)),
        (25,  (0.038, 0.138, 0.222)),
        (95,  (0.020, 0.076, 0.152)),
        (480, (0.009, 0.032, 0.080)),
    ])
    sea *= (1.0 + 0.30 * np.exp(-dist_coast / 10.0))[..., None]

    out = landc * land[..., None] + sea * (1.0 - land[..., None])
    out = np.clip(out, 0.0, 1.0) ** (1.0 / 2.2)
    Image.fromarray((out * 255.0).astype(np.uint8)).save(ASSETS / "color.jpg", quality=94, subsampling=0)

    h2 = np.asarray(Image.fromarray(hl).resize((HW, HH), Image.Resampling.BILINEAR))
    land2 = np.asarray(Image.fromarray(land).resize((HW, HH), Image.Resampling.BILINEAR))
    q = (np.clip(h2, 0.0, 5600.0) / 5600.0 * 65535.0).astype(np.uint16)
    hp = np.stack([(q >> 8).astype(np.uint8), (q & 255).astype(np.uint8), (land2 * 255.0).astype(np.uint8)], -1)
    Image.fromarray(hp).save(ASSETS / "height.png")
    Image.fromarray((land2 * 255.0).astype(np.uint8)).save(ASSETS / "land.png")
    print("Saved color.jpg, height.png, land.png.", flush=True)

    # ---- 12 Organic Region Masks (R0..R11, natural irregular shapes!) ----
    def poly_mask(polys, blur=5.5, warp=18.0, seed=1):
        im = Image.new("L", (RW, RH), 0)
        d = ImageDraw.Draw(im)
        for pts in polys:
            # Subdivide edges organically before drawing
            dense = []
            for idx in range(len(pts)):
                x0, y0 = pts[idx]
                x1, y1 = pts[(idx + 1) % len(pts)]
                for s in range(6):
                    u = s / 6.0
                    dense.append((x0 + (x1 - x0) * u, y0 + (y1 - y0) * u))
            px_pts = [((p[0] - LON0) / (LON1 - LON0) * RW, (LAT1 - p[1]) / (LAT1 - LAT0) * RH) for p in dense]
            d.polygon(px_pts, fill=255)
        arr = np.asarray(im.filter(ImageFilter.GaussianBlur(blur)), dtype=np.float32) / 255.0
        # Organic domain warp so zero straight boxy borders exist!
        rng_m = np.random.default_rng(seed * 97 + 13)
        dx = ndimage.gaussian_filter(rng_m.standard_normal((RH // 12, RW // 12)).astype(np.float32), 2.0)
        dy = ndimage.gaussian_filter(rng_m.standard_normal((RH // 12, RW // 12)).astype(np.float32), 2.0)
        dx = np.asarray(Image.fromarray(dx).resize((RW, RH), Image.Resampling.BICUBIC))
        dy = np.asarray(Image.fromarray(dy).resize((RW, RH), Image.Resampling.BICUBIC))
        dx = (dx / max(1e-5, np.std(dx))) * warp
        dy = (dy / max(1e-5, np.std(dy))) * warp
        yy_m, xx_m = np.mgrid[0:RH, 0:RW].astype(np.float32)
        arr = ndimage.map_coordinates(arr, [np.clip(yy_m + dy, 0, RH - 1), np.clip(xx_m + dx, 0, RW - 1)], order=1, mode="nearest")
        return np.clip(arr, 0.0, 1.0)

    # Irregular historical-shape region polygons (curved Mesopotamia basin, Zagros flank, Gulf oases)
    ABBASID_IRAQ = [(42.6,35.3),(44.1,35.5),(45.2,34.8),(46.1,33.7),(46.8,32.4),(46.4,31.3),(45.2,30.9),(43.9,31.1),(42.8,32.1),(42.1,33.6)]
    RAYY_JIBAL = [(49.2,36.2),(51.0,36.5),(52.9,36.2),(53.8,35.1),(53.2,33.9),(51.4,33.5),(49.6,34.1),(48.8,35.2)]
    BAHRAIN_HAJAR = [(49.1,26.6),(49.9,26.8),(50.4,26.1),(50.2,25.3),(49.4,25.2),(48.9,25.8)]
    AL_AHSA = [(48.6,25.5),(49.6,25.7),(50.0,24.8),(49.6,24.0),(48.7,24.1),(48.3,24.8)]
    ARAB_DESERT = [(45.6,27.8),(47.4,27.9),(48.6,26.8),(48.3,24.8),(47.2,23.5),(45.4,23.7),(44.6,25.5),(44.9,26.9)]
    BASRA_CITY = [(47.0,30.9),(47.7,31.0),(48.1,30.5),(47.9,29.9),(47.2,29.9),(46.8,30.4)]
    BATIHA_WASIT = [(45.8,32.6),(46.8,32.4),(47.5,31.7),(47.4,30.8),(46.5,30.7),(45.9,31.4),(45.6,32.1)]
    ZANJ_CORE = [(47.75,30.65),(48.35,30.68),(48.62,30.32),(48.45,29.92),(47.90,29.95),(47.62,30.28)]
    ZANJ_EXPAND = [(47.45,31.18),(48.45,31.26),(49.15,30.82),(49.10,29.88),(48.20,29.68),(47.42,29.98),(47.28,30.62)]
    KHUZESTAN = [(48.2,32.6),(49.5,32.7),(50.6,32.0),(50.8,30.8),(49.9,30.1),(48.8,30.3),(48.2,31.4)]
    ABBASID_WEST = [(38.4,37.2),(42.5,37.5),(46.8,36.6),(48.2,34.8),(47.8,31.2),(46.0,29.8),(42.8,29.5),(39.2,30.6),(38.2,33.5)]
    EAST_PERSIA = [(52.8,36.2),(57.8,36.2),(57.8,27.6),(54.2,27.4),(52.2,29.8),(52.0,33.2)]

    REG_POLYS = [
        [ABBASID_IRAQ],  # R0
        [RAYY_JIBAL],    # R1
        [BAHRAIN_HAJAR], # R2
        [AL_AHSA],       # R3
        [ARAB_DESERT],   # R4
        [BASRA_CITY],    # R5
        [BATIHA_WASIT],  # R6
        [ZANJ_CORE],     # R7
        [ZANJ_EXPAND],   # R8
        [KHUZESTAN],     # R9
        [ABBASID_WEST],  # R10
        [EAST_PERSIA],   # R11
    ]

    masks = [
        poly_mask(ps, blur=4.8 if i in (2, 3, 5, 7) else 7.2, warp=13.0 if i in (2, 3, 5, 7) else 24.0, seed=i + 1)
        for i, ps in enumerate(REG_POLYS)
    ]
    for g in range(4):
        rgb = np.stack([masks[g * 3], masks[g * 3 + 1], masks[g * 3 + 2]], axis=-1)
        Image.fromarray((rgb * 255.0).astype(np.uint8)).save(ASSETS / f"reg{g}.png")

    reg_meta = []
    for ps in REG_POLYS:
        pts = [pt for poly in ps for pt in poly]
        reg_meta.append(pts)
    (ASSETS / "regions.json").write_text(json.dumps(reg_meta, indent=2), encoding="utf-8")
    print("Saved reg0..reg3.png and regions.json.", flush=True)

def bake_marsh_closeup():
    # Engine 2: Organic High-Res Basra & Shatt al-Arab Salt Marshes (Barankhal / Shaytan Canal)
    mlon0, mlon1 = 47.45, 48.55
    mlat0, mlat1 = 30.00, 30.82
    mw, mh = 2048, 1536
    elev, LON, LAT = fetch_terrarium_grid(mlon0, mlon1, mlat0, mlat1, mw, mh, zoom=9)
    print("Baking organic Basra Salt Marsh closeup (detail_marsh.jpg + height_marsh.png)...", flush=True)

    rng = np.random.default_rng(869)
    def fbm_field(octaves):
        acc = np.zeros((mh, mw), dtype=np.float32)
        tot = 0.0
        for scale, w in octaves:
            gh, gw = max(4, mh // scale), max(4, mw // scale)
            g = rng.standard_normal((gh, gw)).astype(np.float32)
            g = ndimage.gaussian_filter(g, 1.4)
            g = np.asarray(Image.fromarray(g).resize((mw, mh), Image.Resampling.BICUBIC))
            acc += g * w
            tot += w
        acc /= max(1e-5, tot)
        return (acc - acc.min()) / max(1e-5, acc.max() - acc.min())

    n_macro = fbm_field([(96, 1.0), (48, 0.6), (20, 0.35)])
    n_micro = fbm_field([(16, 0.8), (6, 0.5), (2, 0.25)])
    wx_warp = (fbm_field([(64, 1.0), (24, 0.5)]) - 0.5) * 0.055
    wy_warp = (fbm_field([(64, 1.0), (24, 0.5)]) - 0.5) * 0.042

    def spline_pts(ctrl, segs=30, amp=0.014, freq=3.2, phase=0.0):
        out = []
        pts = np.array(ctrl, dtype=np.float64)
        for i in range(len(pts) - 1):
            p0 = pts[max(0, i - 1)]
            p1 = pts[i]
            p2 = pts[i + 1]
            p3 = pts[min(len(pts) - 1, i + 2)]
            for s in range(segs):
                u = s / float(segs)
                u2, u3 = u * u, u * u * u
                pt = 0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3)
                tg = p2 - p1
                ln = max(1e-6, math.hypot(tg[0], tg[1]))
                nx, ny = -tg[1] / ln, tg[0] / ln
                g = (i + u) / max(1, len(pts) - 1)
                wob = math.sin(g * math.pi * 2.0 * freq + phase) * amp * (0.4 + 0.6 * math.sin(g * math.pi))
                out.append((pt[0] + nx * wob, pt[1] + ny * wob))
        out.append((pts[-1][0], pts[-1][1]))
        return out

    def mp(lon, lat):
        return ((lon - mlon0) / (mlon1 - mlon0) * mw, (mlat1 - lat) / (mlat1 - mlat0) * mh)

    # Render variable-width organic water channels (main river + meandering canals + sloughs)
    water_im = Image.new("L", (mw, mh), 0)
    wd = ImageDraw.Draw(water_im)

    shatt = spline_pts([(47.62, 30.82), (47.74, 30.66), (47.84, 30.51), (47.96, 30.39), (48.14, 30.27), (48.32, 30.14), (48.50, 30.00)], segs=36, amp=0.018, freq=2.6, phase=0.4)
    for k in range(len(shatt) - 1):
        g = k / len(shatt)
        wpx = int(34 + 34 * g + 6 * math.sin(g * 14.0))
        wd.line([mp(*shatt[k]), mp(*shatt[k + 1])], fill=255, width=wpx)

    canals = [
        ([(47.79, 30.50), (47.87, 30.46), (47.96, 30.39)], 18, 0.008, 1.5, 0.2),
        ([(47.91, 30.45), (48.00, 30.51), (48.14, 30.55), (48.30, 30.60), (48.48, 30.66)], 14, 0.014, 3.0, 1.1),
        ([(47.96, 30.39), (48.08, 30.44), (48.20, 30.42), (48.35, 30.47), (48.53, 30.45)], 13, 0.013, 3.4, 2.2),
        ([(48.02, 30.35), (48.13, 30.37), (48.26, 30.32), (48.40, 30.30), (48.55, 30.25)], 12, 0.012, 2.8, 0.7),
        ([(47.74, 30.66), (47.88, 30.67), (48.03, 30.71), (48.22, 30.68), (48.46, 30.74)], 11, 0.015, 3.2, 1.9),
        ([(47.84, 30.51), (47.75, 30.43), (47.64, 30.35), (47.49, 30.27)], 10, 0.014, 2.6, 0.5),
        ([(47.96, 30.39), (47.91, 30.26), (47.84, 30.15), (47.76, 30.02)], 11, 0.013, 2.5, 2.7),
        ([(48.14, 30.27), (48.23, 30.18), (48.35, 30.17), (48.52, 30.11)], 9, 0.012, 2.9, 1.4),
        ([(48.08, 30.44), (48.09, 30.54), (48.05, 30.63), (48.03, 30.71)], 8, 0.010, 2.2, 0.9),
        ([(48.20, 30.42), (48.22, 30.50), (48.25, 30.60)], 7, 0.009, 2.0, 1.8),
        ([(48.13, 30.37), (48.14, 30.26), (48.17, 30.15)], 7, 0.009, 2.1, 3.1),
        ([(47.98, 30.50), (48.03, 30.47), (48.08, 30.44)], 8, 0.006, 1.8, 0.3),
    ]
    for pts, basew, amp, freq, ph in canals:
        sp = spline_pts(pts, segs=22, amp=amp, freq=freq, phase=ph)
        for k in range(len(sp) - 1):
            taper = max(2, int(basew * (1.0 - 0.52 * k / len(sp))))
            wd.line([mp(*sp[k]), mp(*sp[k + 1])], fill=255, width=taper)

    # Domain-warp the water mask organically with FBM noise (no artificial ovals!)
    yy, xx = np.mgrid[0:mh, 0:mw].astype(np.float32)
    wy_i = np.clip(yy + wy_warp * 1.45 / (mlat1 - mlat0) * mh, 0, mh - 1)
    wx_i = np.clip(xx + wx_warp * 1.45 / (mlon1 - mlon0) * mw, 0, mw - 1)
    w_raw = np.asarray(water_im, dtype=np.float32) / 255.0
    w_warped = ndimage.map_coordinates(w_raw, [wy_i, wx_i], order=1, mode="nearest")
    wblur = ndimage.gaussian_filter(w_warped, 3.0)
    w_solid = np.clip((wblur - 0.16) / 0.56, 0.0, 1.0)

    # Natural organic shallow marsh lagoons driven by low noise + east marsh basin proximity
    el_n = np.clip((elev - 0.0) / 14.0, 0.0, 1.0)
    basin = np.clip(1.0 - np.hypot((LON - 48.10) / 0.42, (LAT - 30.45) / 0.34), 0.0, 1.0)
    lagoon_raw = (0.48 - (n_macro * 0.72 + n_micro * 0.28) + basin * 0.14)
    pool = np.clip(lagoon_raw * 4.5, 0.0, 1.0) * np.clip(1.0 - el_n * 1.5, 0.0, 1.0) * 0.85
    w_all = np.maximum(w_solid, pool)

    # Earthy Iraqi alluvial marshland: warm mud, olive reedbeds, pale white-ochre sabkha salt crusts!
    base = np.zeros((mh, mw, 3), dtype=np.float32)
    base[..., 0] = 0.25 + 0.13 * el_n + 0.15 * n_macro + 0.06 * n_micro
    base[..., 1] = 0.23 + 0.11 * el_n + 0.13 * n_macro + 0.05 * n_micro
    base[..., 2] = 0.15 + 0.06 * el_n + 0.11 * n_macro + 0.04 * n_micro

    # Chalky white-cream nitrous salt crusts (sabkha) on flat patches east of Shatt al-Arab
    east_bias = np.clip((LON - 47.90) / 0.32, 0.0, 1.0)
    salt = np.clip((n_macro * 0.65 + n_micro * 0.35 - 0.52) * 3.6, 0.0, 1.0) * (1.0 - w_all) * (0.38 + 0.62 * east_bias)
    base = base * (1.0 - salt[..., None] * 0.64) + np.array([0.80, 0.76, 0.64]) * (salt[..., None] * 0.64)

    # Lush dark olive reed fringes hugging the waterways
    bank = np.clip(ndimage.gaussian_filter(w_all, 16.0) * 2.5 - w_all * 0.90, 0.0, 1.0)
    base = base * (1.0 - bank[..., None] * 0.60) + np.array([0.13, 0.25, 0.12]) * (bank[..., None] * 0.60)

    # Smooth shallow turquoise-mud edge -> deep brackish blue-teal river
    shallow = np.clip(w_all * 1.4, 0.0, 1.0) * (1.0 - np.clip((w_all - 0.35) * 1.6, 0.0, 1.0))
    deep = np.clip((w_all - 0.15) * 1.35, 0.0, 1.0)
    base = base * (1.0 - shallow[..., None] * 0.72) + np.array([0.10, 0.22, 0.22]) * (shallow[..., None] * 0.72)
    base = base * (1.0 - deep[..., None] * 0.90) + np.array([0.04, 0.11, 0.17]) * (deep[..., None] * 0.90)

    # Subtle micro-relief hillshading on mud levees & salt ridges
    h_surf = (el_n * 0.45 + n_macro * 0.35 + n_micro * 0.20) * (1.0 - w_all * 0.78)
    gy, gx = np.gradient(h_surf * 6.0)
    nl = np.sqrt(gx * gx + gy * gy + 1.0)
    shade = np.clip((-gx * 0.55 + gy * 0.45 + 1.0) / nl, 0.55, 1.30)
    base = base * shade[..., None]

    Image.fromarray((np.clip(base, 0.0, 1.0) * 255.0).astype(np.uint8)).save(ASSETS / "detail_marsh.jpg", quality=93)

    h_carved = np.clip(0.28 + elev / 38.0 + n_macro * 0.10, 0.0, 1.0) * (1.0 - w_all * 0.68)
    hq = (h_carved * 65535.0).astype(np.uint16)
    hm_out = np.stack([(hq >> 8).astype(np.uint8), (hq & 255).astype(np.uint8), (w_all * 255.0).astype(np.uint8)], axis=-1)
    Image.fromarray(hm_out).save(ASSETS / "height_marsh.png")
    print("Saved organic detail_marsh.jpg & height_marsh.png.", flush=True)

if __name__ == "__main__":
    bake_main_map()
    bake_marsh_closeup()
    print("ALL ZANJ MAPS READY!", flush=True)
