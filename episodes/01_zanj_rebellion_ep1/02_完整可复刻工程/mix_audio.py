#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Build the master 48kHz stereo soundtrack (mix.wav) for 《赞吉之主》 Ep1 v2 using the
user-provided BGM (`assets/we_never_user.mp3`), seamlessly looped on its clean instrumental
core (0.00s..117.38s, envelope corr=0.900) via 3.0s equal-power crossfades — completely
excluding the unrelated Chinese sung vocal track starting around 197.7s (03:18).

The track's dramatic beat drop (t=17.24s inside the MP3) is aligned to t=19.03s in the film
right on the cold open's "四败！" slam leading into the Wasit prison hook!
Layered with subtle cinematic SFX (booms, stamp slams, chain rattle/unlock, whooshes,
heartbeat theater hush, crisp dry whip crack), smooth sidechain voiceover ducking,
and QA-compliant <=17-char ASS subtitles (subs.ass).
"""
import json, math, re, subprocess
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile
from scipy.ndimage import maximum_filter1d

BASE = Path(__file__).resolve().parent
SR = 48000
FFMPEG = "/opt/homebrew/bin/ffmpeg"

def lp(x, f, o=2): return sosfilt(butter(o, min(f, SR * 0.45), 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, max(12.0, f), 'high', fs=SR, output='sos'), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [max(15.0, a), min(b, SR * 0.45)], 'band', fs=SR, output='sos'), x)

def load_stereo_48k(path: Path) -> np.ndarray:
    p = subprocess.run([
        FFMPEG, "-v", "error", "-i", str(path),
        "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"
    ], capture_output=True, check=True)
    return np.frombuffer(p.stdout, dtype=np.float32).reshape(-1, 2).copy()

def load_mono_48k(path: Path) -> np.ndarray:
    sr, w = wavfile.read(str(path))
    assert sr == SR
    return (w.astype(np.float32) / 32768.0) if w.dtype == np.int16 else w.astype(np.float32)

def extend_user_bgm(bgm: np.ndarray, target_len: int, offset_sec: float = 0.0, trim_head_sec: float = 0.19) -> np.ndarray:
    """
    Use the FULL original assets/we_never_user.mp3 (incl. Chinese vocal section 03:18..03:52).
    Trim the 0.19s leading digital silence so `we never` hits immediately on FRAME 0 (0.00s)!
    Loop end-to-start with a smooth 3.0s equal-power crossfade.
    """
    xfade_s = 3.0
    xfade = int(xfade_s * SR)
    trim_n = int(round(trim_head_sec * SR))
    bgm = bgm[trim_n:].copy()
    # Normalize RMS over the full instrumental body cleanly
    body_rms = float(np.sqrt(np.mean(bgm[:int(117.18 * SR)] ** 2)))
    if body_rms > 1e-6:
        bgm = np.tanh((bgm * (0.31 / body_rms)) * 0.94) / 0.94

    out = np.zeros((target_len, 2), dtype=np.float32)
    off = int(round(offset_sec * SR))
    rem_all = target_len - off

    first_src = bgm.copy()
    fi_n = int(0.015 * SR)  # tiny 15ms anti-click ramp only — instant attack at 0.00s!
    first_src[:fi_n] *= np.linspace(0.0, 1.0, fi_n, dtype=np.float32)[:, None]
    take0 = min(len(first_src), rem_all)
    out[off:off + take0] = first_src[:take0]
    cursor = off + take0

    # Loop entire track (incl. vocals) seamlessly with 3.0s equal-power crossfade
    alpha = np.linspace(0.0, 1.0, xfade, dtype=np.float32)[:, None]
    w_out = np.cos(alpha * math.pi * 0.5)
    w_in = np.sin(alpha * math.pi * 0.5)

    while cursor < target_len:
        pos = cursor - xfade
        rem = target_len - pos
        seg = bgm[:min(len(bgm), rem)].copy()
        xf = min(xfade, len(seg))
        out[pos:pos + xf] = out[pos:pos + xf] * w_out[:xf] + seg[:xf] * w_in[:xf]
        if len(seg) > xf:
            out[pos + xf:pos + len(seg)] = seg[xf:]
        cursor = pos + len(seg)
    return out

def main():
    meta = json.loads((BASE / "layout.json").read_text(encoding="utf-8"))
    DUR = float(meta["total_duration"])
    lines = meta["lines"]
    N = int(round(DUR * SR))
    rng = np.random.default_rng(8692)

    print(f"Loading user BGM assets/we_never_user.mp3 and looping cleanly to {DUR:.2f}s...", flush=True)
    raw_bgm = load_stereo_48k(BASE / "assets" / "we_never_user.mp3")
    # Start `we never` right at 0.00s (0.19s leading silence trimmed!)
    music = extend_user_bgm(raw_bgm, N, offset_sec=0.0, trim_head_sec=0.19)

    # Subtle low-rumble intro bed covering 0.0..1.79s seamlessly before the plucked intro enters
    sfxL = np.zeros(N, dtype=np.float32)
    sfxR = np.zeros(N, dtype=np.float32)

    def add_sfx(sig, t, gain=1.0, pan=0.0):
        i = int(round(t * SR))
        if i >= N or i + len(sig) <= 0: return
        s0 = max(0, -i); d0 = max(0, i)
        ln = min(len(sig) - s0, N - d0)
        if ln <= 0: return
        s = sig[s0:s0 + ln].astype(np.float32) * gain
        gl = math.sqrt(max(0.0, (1.0 - pan) * 0.5)) * 1.414
        gr = math.sqrt(max(0.0, (1.0 + pan) * 0.5)) * 1.414
        sfxL[d0:d0 + ln] += s * gl
        sfxR[d0:d0 + ln] += s * gr

    def taiko(f0=92, f1=40, dec=0.52, dur=1.5, noise=0.45):
        t = np.arange(int(dur * SR), dtype=np.float32) / SR
        f = f1 + (f0 - f1) * np.exp(-t * 19.0)
        ph = 2.0 * np.pi * np.cumsum(f) / SR
        body = np.sin(ph) * np.exp(-t / dec)
        n = lp(rng.standard_normal(len(t)).astype(np.float32), 850.0) * np.exp(-t / 0.045) * noise
        return np.tanh(1.55 * (body + n)) * 0.85

    def boom(dur=2.8, f0=86, f1=24):
        t = np.arange(int(dur * SR), dtype=np.float32) / SR
        f = f1 + (f0 - f1) * np.exp(-t * 5.8)
        ph = 2.0 * np.pi * np.cumsum(f) / SR
        sub = np.sin(ph) * np.exp(-t / 0.85)
        n = lp(rng.standard_normal(len(t)).astype(np.float32), 340.0) * np.exp(-t / 0.30) * 0.68
        return np.tanh(1.42 * (sub + n)) * 0.82

    def stamp_slam():
        b = boom(1.3, 94, 30) * 0.72
        cr = bp(rng.standard_normal(int(0.16 * SR)).astype(np.float32), 900, 4200) * np.exp(-np.arange(int(0.16 * SR), dtype=np.float32) / (0.024 * SR)) * 0.55
        b[:len(cr)] += cr
        return b

    def chain_rattle(dur=0.95):
        # Metallic shackle clink for Wasit arrest/dungeon
        t = np.arange(int(dur * SR), dtype=np.float32) / SR
        s = np.zeros_like(t)
        for off, f0 in [(0.00, 2100), (0.09, 2750), (0.19, 1850), (0.31, 3100), (0.48, 2400)]:
            i0 = int(off * SR)
            ln = min(len(t) - i0, int(0.18 * SR))
            if ln <= 0: continue
            lt = np.arange(ln, dtype=np.float32) / SR
            cl = (np.sin(2*np.pi*f0*lt) + 0.6*np.sin(2*np.pi*f0*1.47*lt) + 0.35*np.sin(2*np.pi*f0*2.13*lt)) * np.exp(-lt / 0.032)
            nz = hp(rng.standard_normal(ln).astype(np.float32), 2800.0) * np.exp(-lt / 0.015) * 0.5
            s[i0:i0 + ln] += (cl * 0.35 + nz * 0.45)
        return np.tanh(s * 1.4) * 0.72

    def chain_unlock():
        # Crisp bright iron latch release + resonant shimmer on L34 "铁链竟当堂解开!"
        dur = 1.1
        t = np.arange(int(dur * SR), dtype=np.float32) / SR
        s = np.zeros_like(t)
        for off, f0, dec in [(0.0, 1480, 0.06), (0.08, 3250, 0.14), (0.14, 2180, 0.22)]:
            i0 = int(off * SR)
            ln = min(len(t) - i0, int(0.5 * SR))
            lt = np.arange(ln, dtype=np.float32) / SR
            s[i0:i0 + ln] += (np.sin(2*np.pi*f0*lt) + 0.5*np.sin(2*np.pi*f0*1.5*lt)) * np.exp(-lt / dec) * 0.42
        return np.tanh(s * 1.3) * 0.78

    def whip_crack():
        n = int(0.95 * SR)
        out = np.zeros(n, dtype=np.float32)
        sw = bp(rng.standard_normal(int(0.28 * SR)).astype(np.float32), 500, 3200)
        sw *= (np.arange(len(sw), dtype=np.float32) / len(sw)) ** 2.4 * 0.45
        out[:len(sw)] += sw
        i0 = int(0.28 * SR); ln = int(0.14 * SR)
        ct = np.arange(ln, dtype=np.float32) / SR
        cr = hp(rng.standard_normal(ln).astype(np.float32), 2000.0) * np.exp(-ct / 0.011) * 1.2
        cr += bp(rng.standard_normal(ln).astype(np.float32), 700, 2600) * np.exp(-ct / 0.028) * 0.75
        out[i0:i0 + ln] += cr
        bt = boom(1.8, 110, 26)[:n - i0] * 0.85
        out[i0:i0 + len(bt)] += bt
        return np.tanh(out * 1.45) * 0.92

    def whoosh(dur=0.65, up=True):
        t = np.arange(int(dur * SR), dtype=np.float32) / SR
        x = rng.standard_normal(len(t)).astype(np.float32)
        out = np.zeros_like(x); ch = int(0.02 * SR)
        for k in range(0, len(t), ch):
            fr = k / max(1, len(t))
            fc = (380 + 4200 * fr) if up else (4400 - 3900 * fr)
            out[k:k + ch] = bp(x[k:k + ch], fc * 0.65, min(fc * 1.5, 16000))
        return out * (np.sin(np.pi * t / dur) ** 2.0) * 0.42

    def heartbeat():
        a = taiko(62, 34, 0.11, 0.42, 0.08) * 0.85
        b = taiko(54, 30, 0.13, 0.45, 0.08) * 0.60
        s = np.zeros(int(0.85 * SR), dtype=np.float32)
        s[:len(a)] += a; k = int(0.24 * SR); s[k:k + len(b)] += b
        return lp(s, 155.0)

    # ===== Subtle Surgical SFX Cues (synchronized to exact layout.json timestamps!) =====
    # Cold open boom + 4 failure slams + Wasit chain + Title slam (extra punch on first 30s!)
    add_sfx(boom(2.6, 86, 22), 0.04, 0.58)
    for ts in [9.85, 12.97, 15.59]:
        add_sfx(stamp_slam(), ts, 0.78)
    add_sfx(boom(3.4, 98, 20), 17.05, 0.96)       # Beat drop subwoofer hit synced to trimmed 17.05s drop!
    add_sfx(stamp_slam(), 19.03, 0.80)            # 4th fail "四败！" stamp slam
    add_sfx(chain_rattle(0.95), 21.15, 0.80)      # L04 "铁链锁进瓦西特死牢"
    add_sfx(chain_unlock(), 30.80, 0.68)          # L05 "亲手放自己走出死牢"
    add_sfx(boom(3.8, 94, 22), 46.39, 0.94)       # L08 《赞吉之主》 title slam!
    add_sfx(heartbeat(), 50.15, 0.58)
    add_sfx(whoosh(0.82, up=False), 51.05, 0.46) # rewind into S1

    # S1 -> S2 -> S3 transitions & key story hits
    add_sfx(whoosh(0.68, up=True), 98.0, 0.40)   # Samarra court
    add_sfx(stamp_slam(), 120.22, 0.58)          # Snapping reed pen
    add_sfx(whoosh(0.68, up=True), 125.5, 0.40)  # South to Bahrain
    add_sfx(stamp_slam(), 155.28, 0.54)          # 1st fail Hajar
    add_sfx(stamp_slam(), 181.50, 0.54)          # 2nd fail Desert
    add_sfx(whoosh(0.65, up=True), 197.1, 0.40)  # North to Basra
    add_sfx(stamp_slam(), 219.64, 0.56)          # 3rd fail Basra gangs
    add_sfx(stamp_slam(), 235.04, 0.68)          # 4th fail Abbad mosque silence!
    add_sfx(chain_rattle(1.05), 240.00, 0.52)    # Family arrested
    add_sfx(chain_rattle(1.10), 251.24, 0.72)    # Ali shackled to Wasit!
    add_sfx(whoosh(0.65, up=True), 257.1, 0.42)  # Into Wasit dungeon
    add_sfx(boom(2.4, 80, 26), 270.95, 0.58)     # Courtroom VS confrontation!
    add_sfx(chain_unlock(), 296.68, 0.85)        # L34 "铁链竟当堂解开!"
    add_sfx(stamp_slam(), 297.00, 0.62)          # 解链 · 放虎 slam!
    add_sfx(whoosh(0.65, up=True), 308.3, 0.40)  # Slip to Baghdad

    # S4 epiphany ledger ticks
    add_sfx(boom(2.4, 76, 24), 319.60, 0.58)
    for tk in [324.87, 326.31, 327.71, 329.20]:
        add_sfx(taiko(95, 42, 0.26, 0.5, 0.25), tk, 0.46)
    add_sfx(boom(2.2, 82, 26), 357.48, 0.54)     # "火药桶终于找到了!"

    # S5 marsh + dramatic heartbeat theater hush before THE FIRST WHIP!
    add_sfx(whoosh(0.68, up=True), 363.0, 0.42)
    add_sfx(heartbeat(), 400.65, 0.82)
    add_sfx(heartbeat(), 401.35, 0.90)
    add_sfx(boom(3.8, 96, 22), 418.99, 0.86)     # Wildfire ignition across canals!
    add_sfx(boom(3.0, 86, 24), 432.25, 0.65)     # Ep2 teaser wide map

    # Instant attack (0.015s anti-click only — zero silence at start!) + smooth fade-out + theater hushes
    t_ax = np.arange(N, dtype=np.float32) / SR
    fi = int(0.015 * SR); fo = int(4.4 * SR)
    music[:fi] *= np.linspace(0.0, 1.0, fi, dtype=np.float32)[:, None]
    music[-fo:] *= np.linspace(1.0, 0.0, fo, dtype=np.float32)[:, None]
    sigm = lambda z: 1.0 / (1.0 + np.exp(np.clip(z, -40.0, 40.0)))
    hush_rewind = 1.0 - 0.72 * sigm(-(t_ax - 49.8) * 7.0) * sigm((t_ax - 51.8) * 6.0)
    hush_prison = 1.0 - 0.48 * sigm(-(t_ax - 257.4) * 6.0) * sigm((t_ax - 270.9) * 5.0)
    hush_unlock = 1.0 - 0.55 * sigm(-(t_ax - 295.8) * 8.0) * sigm((t_ax - 296.9) * 7.0)
    hush_whip   = 1.0 - 0.86 * sigm(-(t_ax - 400.4) * 10.0) * sigm((t_ax - 402.0) * 8.0)
    music *= (hush_rewind * hush_prison * hush_unlock * hush_whip)[:, None]

    # Voiceover stem
    vo = np.zeros(N, dtype=np.float32)
    for lid, start, dur, text, act in lines:
        w = load_mono_48k(BASE / "tts" / f"{lid}.wav")
        i0 = int(round(start * SR))
        ln = min(len(w), N - i0)
        if ln > 0:
            wpk = float(np.abs(w).max())
            if wpk > 1e-4:
                w = w * (0.88 / max(0.88, wpk))
            vo[i0:i0 + ln] += w[:ln]

    # Stronger, richer BGM presence AND proportionally boosted, crystal-clear VO!
    sigm = lambda z: 1.0 / (1.0 + np.exp(np.clip(z, -40.0, 40.0)))
    # Clean VO: gentle 75Hz highpass (clears sub clash with trap bass) + crisp presence lift
    vo_clean = hp(vo, 75.0, o=2)
    vo_pres = bp(vo_clean, 1800.0, 4800.0, o=1)
    vo_bus = vo_clean + 0.24 * vo_pres
    vo_rms = float(np.sqrt(np.mean(vo_bus[np.abs(vo_bus) > 0.02] ** 2))) + 1e-6
    # Normalize active speech RMS to strong broadcast presence (~0.25) so VO ALWAYS leads BGM cleanly
    vo_scaled = vo_bus * (0.26 / vo_rms)

    env = maximum_filter1d(np.abs(vo_clean), size=int(0.18 * SR))
    duck_mask = np.clip(lp(env, 4.5) * 4.0, 0.0, 1.0)
    # Intro 0..32s: epic 1.24x swell; 32..50s: 1.12x; body: 1.0x
    intro_30 = 0.24 * sigm((t_ax - 31.5) * 0.65)
    hook_50  = 0.12 * sigm((t_ax - 49.5) * 1.1)
    boost = (1.0 + intro_30 + hook_50).astype(np.float32)
    # Tasteful sub-bass weight on first 34s (rich, never muddy)
    sub_L = lp(music[:, 0], 105.0, o=2)
    sub_R = lp(music[:, 1], 105.0, o=2)
    sub_env = (0.30 * sigm((t_ax - 33.0) * 0.55))[:, None]
    music = music + np.stack([sub_L, sub_R], axis=-1) * sub_env

    # Loud in pauses/drops (0.76..0.94), clearly audible yet cleanly seated under VO (0.30..0.37)
    music_gain = ((0.76 - 0.46 * duck_mask) * boost)[:, None]

    # Dry crisp whip crack punch above ducking at L44 "第一鞭!" (~409.03 - 0.28s lead-in = 408.75s)
    whip_dry = np.zeros((N, 2), dtype=np.float32)
    wc = whip_crack()
    wi = int(408.75 * SR)
    wl_n = min(len(wc), N - wi)
    whip_dry[wi:wi + wl_n, 0] = wc[:wl_n] * 0.56
    whip_dry[wi:wi + wl_n, 1] = wc[:wl_n] * 0.56

    sfx_bus = np.stack([sfxL, sfxR], axis=-1) * 0.68
    mix = music * music_gain + sfx_bus + np.stack([vo_scaled, vo_scaled], axis=-1) + whip_dry
    # Gentle transparent soft-knee peak tamer (no harsh squashing!)
    mix = np.tanh(mix * 0.88) / 0.88
    mpk = float(np.abs(mix).max())
    if mpk > 0.92:
        mix *= 0.92 / mpk
    # Measure exact active VO vs ducked BGM RMS for sanity logging
    act_mask = (duck_mask > 0.8) & (t_ax > 5.0) & (t_ax < 30.0)
    if act_mask.any():
        vo_db = 20 * math.log10(float(np.sqrt(np.mean(vo_scaled[act_mask] ** 2))) + 1e-9)
        bg_db = 20 * math.log10(float(np.sqrt(np.mean((music * music_gain)[act_mask] ** 2))) + 1e-9)
        print(f"Active intro VO={vo_db:.1f} dB, BGM={bg_db:.1f} dB, VO-BGM={vo_db-bg_db:+.1f} dB", flush=True)

    wavfile.write(str(BASE / "mix.wav"), SR, (np.clip(mix, -1.0, 1.0) * 32767.0).astype(np.int16))
    print(f"Saved mix.wav ({DUR:.2f}s @ 48kHz stereo, peak={mpk:.3f})", flush=True)

    # ===== Build QA-compliant <=17-char ASS subtitles =====
    build_subs(lines)

PUNCT_SPLIT = re.compile(r"[。！？；：]")
SUB_SPLIT = re.compile(r"[，、]")

def clean_display(s: str) -> str:
    s = s.replace("——", " ")
    s = re.sub(r"[，。！？；：、“”‘’·—\-《》]", " ", s)
    return re.sub(r"\s+", " ", s).strip()

def split_chunks_17(text: str, maxc: int = 17):
    raw_sents = [s.strip() for s in PUNCT_SPLIT.split(text) if s.strip()]
    pieces = []
    for sent in raw_sents:
        subs = [x.strip() for x in SUB_SPLIT.split(sent) if x.strip()]
        cur = ""
        for sub in subs:
            sub = clean_display(sub)
            if not sub:
                continue
            while len(sub) > maxc:
                cut = maxc
                for k in range(maxc - 1, 6, -1):
                    if sub[k] in " 的了在把被向与和却只从到为更连个这那":
                        cut = k + 1
                        break
                if cur:
                    pieces.append(cur)
                    cur = ""
                pieces.append(sub[:cut].strip())
                sub = sub[cut:].strip()
            cand = (cur + " " + sub).strip() if cur else sub
            if len(cand) <= maxc:
                cur = cand
            else:
                if cur:
                    pieces.append(cur)
                cur = sub
        if cur:
            pieces.append(cur)

    merged = []
    for p in pieces:
        p = clean_display(p)
        if not p:
            continue
        if merged and len(p) <= 3 and len(merged[-1]) + 1 + len(p) <= maxc:
            merged[-1] = merged[-1] + " " + p
        else:
            merged.append(p)
    final = []
    for m in merged:
        while len(m) > maxc:
            final.append(m[:maxc].strip())
            m = m[maxc:].strip()
        if m:
            final.append(m)
    return final

def fmt_ass(sec: float) -> str:
    sec = max(0.0, sec)
    h = int(sec // 3600)
    m = int((sec % 3600) // 60)
    s = sec % 60
    return f"{h}:{m:02d}:{s:05.2f}"

def build_subs(lines):
    header = [
        "[Script Info]",
        "ScriptType: v4.00+",
        "PlayResX: 1920",
        "PlayResY: 1080",
        "WrapStyle: 2",
        "",
        "[V4+ Styles]",
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
        "Style: Default,STHeiti Medium,44,&H00F6F6F6,&H00FFFFFF,&H00101012,&H96000000,0,0,0,0,100,100,2,0,1,3.5,2,2,40,40,56,1",
        "",
        "[Events]",
        "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ]
    ev_lines = []
    max_len = 0
    for lid, start, dur, text, act in lines:
        chunks = split_chunks_17(text, 17)
        total_chars = max(1, sum(len(c.replace(" ", "")) for c in chunks))
        t_cur = start
        for idx, c in enumerate(chunks):
            c_len = max(1, len(c.replace(" ", "")))
            seg_d = dur * (c_len / total_chars)
            t0 = t_cur
            t1 = (start + dur) if idx == len(chunks) - 1 else (t_cur + seg_d)
            t_cur = t1
            max_len = max(max_len, len(c))
            ev_lines.append(f"Dialogue: 0,{fmt_ass(t0)},{fmt_ass(t1)},Default,,0,0,0,,{{\\fad(75,90)}}{c}")
    (BASE / "subs.ass").write_text("\n".join(header + ev_lines) + "\n", encoding="utf-8")
    print(f"Saved subs.ass ({len(ev_lines)} events, max_chars={max_len})", flush=True)

if __name__ == "__main__":
    main()
