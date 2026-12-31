#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Episode 3 《血洗巴士拉》 (871.9.7—9.10) — Master Timeline, Mix & Subtitle Builder
- Reuses all 64 existing MiniMax-Speech (onyx) MP3 files in tts/000.mp3..063.mp3
- Silence-trims each line cleanly to 48kHz mono WAV
- Choreographs cinematic pauses:
    * 0.00s instant BGM start (`we never` trimmed 0.19s leading digital silence)
    * 17.05s exact beat drop lands DEAD-ON Cold Open Title Slam (15.0s -> 21.6s)
    * 1.0s dead theater silence at the heavy bolted gate slam (Line 48 -> Line 49 kīlū!)
    * 17.5s `we never` Chinese sung vocal tragic elegy right after Line 50 (no VO overlap!)
    * 6.5s epic finale hold
- Produces: timeline.json, layout.json (for stream_subs.py), subs.ass (<=17 chars single-line), mix.wav
- ZERO white-noise static crackle; pure low-passed sub-impacts + clean wood slam + loud clear VO!
"""
import json, math, re, shutil, subprocess
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile
from scipy.ndimage import maximum_filter1d

BASE = Path(__file__).resolve().parent
SR = 48000
FFMPEG = shutil.which("ffmpeg") or "/opt/homebrew/bin/ffmpeg"
FFPROBE = shutil.which("ffprobe") or "/opt/homebrew/bin/ffprobe"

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

# Custom dramatic pause BEFORE each line index (seconds)
# Default gap = 0.42s; scene/act transitions & high-drama lines get tailored breathing room!
CUSTOM_GAPS = {
    0:  0.42,   # Cold open starts right as `we never` pluck hits!
    1:  0.34,
    2:  0.36,
    3:  9.60,   # HUGE cold-open flash montage (11.5..17.05s) + 17.05s BEAT DROP TITLE SLAM (17.05..21.05s)!
    7:  0.75,   # Cut into 3D Strategic Map encirclement
    11: 0.55,   # "现在，只剩下最后一口。"
    12: 0.75,   # Cut back to al-Mukhtara terrace
    14: 1.05,   # Act 2: Ensemble generals showdown!
    16: 0.60,   # Second general: Yahya
    18: 0.85,   # Switch to Basra's desperate defense (50 riders!)
    22: 0.75,   # Aug 31 alert -> 3D map & cavalry charge
    26: 0.55,   # "巴士拉的城门，就这样敞开着。"
    27: 1.15,   # Act 3: Friday Sept 7!
    29: 0.70,   # Enter Ibn Sim'an Door-Crack POV!
    32: 0.55,   # Freeze-frame reveal: Ali ibn Aban ("那个人，就是我")
    33: 0.75,   # Three quarters ignite on Basra city map!
    36: 0.65,   # Retreat to outer cemetery camp
    38: 1.15,   # Act 4: Sunday Yahya attacks!
    40: 0.70,   # Monday collapse!
    42: 0.75,   # Ibrahim ibn Yahya al-Muhallabi steps forward
    45: 0.55,   # Starving crowd floods in
    46: 0.65,   # 20+ clay ovens appear!
    48: 0.75,   # "就在这时，大门关上了。" -> HEAVY GATE SLAM!
    49: 1.25,   # 1.0s TOTAL THEATER SILENCE -> "暗号响起：kīlū，称量吧。"
    50: 0.55,   # "门外的人，几乎无一幸免。"
    51: 17.60,  # 17.6s `we never` CHINESE VOCAL TRAGIC ELEGY (zero VO, pure visual cinema!)
    53: 0.85,   # Dual Eyewitness Chronicles: Shibl & Ibn Sim'an
    55: 0.75,   # Great Mosque & Mirbad "火从一座山烧到另一座山"
    57: 0.65,   # ">10,000" solemn ink tally
    58: 1.10,   # Act 6: 3D Strategic Map aftermath + Muwallad night raid
    60: 0.85,   # Bookend return to al-Mukhtara terrace + half-eaten bread/moon
    62: 0.65,   # "但这场起义，还要再打十二年。"
    64: 1.05,   # Act 7: Historical Evaluation — Freedom Victory vs Bloody Vengeance!
    67: 0.85,   # Pivot to complex/impure nature ("但这场胜利，也带着历史难以回避的残酷与不纯粹。")
    69: 0.65,   # Concluding poetic synthesis ("自由的烈火...")
    63: 1.05,   # Ep 4 cliffhanger: Baghdad arrow on 3D map!
}

def build_timeline():
    raw_lines = json.loads((BASE / "lines.json").read_text(encoding="utf-8"))
    lines_out = []
    layout_lines = []
    t_cur = 0.0

    for item in raw_lines:
        i = int(item["i"])
        sc = int(item["scene"])
        txt = item["text"]
        mp3 = BASE / "tts" / f"{i:03d}.mp3"
        wav = BASE / "tts" / f"{i:03d}.wav"
        subprocess.run([
            FFMPEG, "-loglevel", "error", "-y", "-i", str(mp3),
            "-af", "silenceremove=start_periods=1:start_threshold=-44dB,areverse,silenceremove=start_periods=1:start_threshold=-44dB,areverse",
            "-ar", str(SR), "-ac", "1", str(wav)
        ], check=True)
        dur = float(subprocess.check_output([
            FFPROBE, "-v", "error", "-show_entries", "format=duration",
            "-of", "csv=p=0", str(wav)
        ]).decode().strip())

        gap = CUSTOM_GAPS.get(i, 0.42)
        start = round(t_cur + gap, 3)
        end = round(start + dur, 3)
        t_cur = end
        lines_out.append({
            "i": i, "scene": sc, "text": txt,
            "start": start, "end": end, "dur": round(dur, 3)
        })
        layout_lines.append([f"L{i:02d}", start, round(dur, 3), txt, f"S{sc}"])

    # Add 6.8s epilogue hold after last line
    total_dur = round(t_cur + 6.8, 1)
    total_frames = int(round(total_dur * 30))
    total_dur = round(total_frames / 30.0, 4)

    # Compute exact visual cue anchors for ALL engines!
    by_i = {l["i"]: l for l in lines_out}
    cues = {
        "cold_end":       round(by_i[3]["start"] - 0.15, 3),
        "title_slam":     17.05,  # Locked to exact `we never` beat drop!
        "act1_start":     round(by_i[3]["start"] - 0.15, 3),
        "map1_start":     round(by_i[7]["start"] - 0.25, 3),
        "map1_end":       round(by_i[12]["start"] - 0.25, 3),
        "act2_start":     round(by_i[14]["start"] - 0.35, 3),
        "map2_start":     round(by_i[22]["start"] - 0.25, 3),
        "map2_end":       round(by_i[24]["start"] - 0.20, 3),
        "act3_start":     round(by_i[27]["start"] - 0.40, 3),
        "door_pov_start": round(by_i[29]["start"] - 0.25, 3),
        "door_pov_end":   round(by_i[33]["start"] - 0.25, 3),
        "act4_start":     round(by_i[38]["start"] - 0.40, 3),
        "gate_slam_t":    round(by_i[48]["end"] + 0.12, 3),
        "kilu_t":         round(by_i[49]["start"], 3),
        "vocal_start":    round(by_i[50]["end"] + 0.35, 3),
        "vocal_end":      round(by_i[51]["start"] - 0.30, 3),
        "act5_start":     round(by_i[51]["start"] - 0.30, 3),
        "act6_start":     round(by_i[58]["start"] - 0.35, 3),
        "map3_start":     round(by_i[58]["start"] - 0.35, 3),
        "map3_end":       round(by_i[60]["start"] - 0.25, 3),
        "eval_start":     round(by_i[64]["start"] - 0.45, 3),
        "eval_pivot":     round(by_i[67]["start"] - 0.30, 3),
        "eval_end":       round(by_i[63]["start"] - 0.35, 3),
        "map4_start":     round(by_i[63]["start"] - 0.35, 3),
        "map4_end":       round(by_i[63]["end"] + 1.40, 3),
        "epilogue_start": round(by_i[63]["end"] + 1.40, 3),
    }

    # Exact frame-aligned EDL between cinema.html (2D/2.5D high-art animation) and map3d.html (Three.js 3D terrain)
    def f(sec): return int(round(sec * 30))
    edl = [
        [0,                      f(cues["map1_start"]), "frames_cinema", "Cold Open + Act1 Mukhtara Terrace"],
        [f(cues["map1_start"]),  f(cues["map1_end"]),   "frames_map",    "Map1: 869-871 Encirclement (Ubulla/Jubba/Ahwaz)"],
        [f(cues["map1_end"]),    f(cues["map2_start"]), "frames_cinema", "Act1 End + Act2 Generals & 50 Riders"],
        [f(cues["map2_start"]),  f(cues["map2_end"]),   "frames_map",    "Map2: Aug 31 Bedouin+Zanj Pincer on Basra"],
        [f(cues["map2_end"]),    f(cues["map3_start"]), "frames_cinema", "Act2 End + Act3 Door POV & Fire + Act4 Ovens/Kilu/Vocal + Act5 Clan & Mountain Fire"],
        [f(cues["map3_start"]),  f(cues["map3_end"]),   "frames_map",    "Map3: Sept 7-10 Fall + Sept 20 Muwallad Night Raid"],
        [f(cues["map3_end"]),    f(cues["map4_start"]), "frames_cinema", "Act6 Mukhtara Bookend + Act7 Historical Evaluation Animated Finale"],
        [f(cues["map4_start"]),  f(cues["map4_end"]),   "frames_map",    "Map4: Ep4 Cliffhanger Arrow to Baghdad"],
        [f(cues["map4_end"]),    total_frames,          "frames_cinema", "Epilogue Title Card"],
    ]

    # Snap cues back to exact frame boundaries so map3d.js and cinema.js agree to the millisecond!
    for key in ["map1_start", "map1_end", "map2_start", "map2_end", "map3_start", "map3_end", "map4_start", "map4_end"]:
        cues[key] = round(f(cues[key]) / 30.0, 4)

    tl_obj = {
        "total": total_dur,
        "total_frames": total_frames,
        "cues": cues,
        "edl": edl,
        "lines": lines_out,
    }
    (BASE / "timeline.json").write_text(json.dumps(tl_obj, ensure_ascii=False, indent=2), encoding="utf-8")

    layout_obj = {
        "total_duration": total_dur,
        "total_frames": total_frames,
        "voice": "minimax-onyx",
        "lines": layout_lines,
    }
    (BASE / "layout.json").write_text(json.dumps(layout_obj, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"TIMELINE BUILT: {total_dur:.2f}s ({total_frames} frames @ 30fps)")
    for k, v in cues.items():
        print(f"  cue {k:16s} = {v:7.2f}s (frame {f(v):5d})")
    print("EDL:")
    for f0, f1, folder, desc in edl:
        print(f"  [{f0:5d}..{f1:5d}] ({(f1-f0)/30:5.1f}s) {folder:14s} | {desc}")
    return tl_obj, layout_lines

def extend_we_never_instrumental(bgm: np.ndarray, target_len: int) -> np.ndarray:
    """
    Use the pure instrumental core (0.19s..117.57s, period=117.38s, env corr=0.90)
    so 0.00s hits immediately on frame 0 and 17.05s beat drop hits DEAD-ON title slam!
    (The Chinese sung vocal section 198s..216s is placed surgically at the `kīlū` tragic climax!)
    """
    trim_n = int(round(0.19 * SR))
    bgm_t = bgm[trim_n:].copy()
    loop_end = int(round(117.38 * SR))
    xfade = int(round(3.0 * SR))

    body_rms = float(np.sqrt(np.mean(bgm_t[:loop_end] ** 2))) + 1e-6
    bgm_t = np.tanh((bgm_t * (0.31 / body_rms)) * 0.94) / 0.94

    out = np.zeros((target_len, 2), dtype=np.float32)
    src = bgm_t[:loop_end + xfade].copy()
    fi = int(0.015 * SR)
    src[:fi] *= np.linspace(0.0, 1.0, fi, dtype=np.float32)[:, None]

    take0 = min(len(src), target_len)
    out[:take0] = src[:take0]
    cursor = take0

    alpha = np.linspace(0.0, 1.0, xfade, dtype=np.float32)[:, None]
    w_out = np.cos(alpha * math.pi * 0.5)
    w_in = np.sin(alpha * math.pi * 0.5)

    while cursor < target_len:
        pos = cursor - xfade
        rem = target_len - pos
        seg = src[:min(len(src), rem)].copy()
        xf = min(xfade, len(seg))
        out[pos:pos + xf] = out[pos:pos + xf] * w_out[:xf] + seg[:xf] * w_in[:xf]
        if len(seg) > xf:
            out[pos + xf:pos + len(seg)] = seg[xf:]
        cursor = pos + len(seg)
    return out

def build_audio(tl_obj):
    DUR = float(tl_obj["total"])
    N = int(round(DUR * SR))
    cues = tl_obj["cues"]
    lines = tl_obj["lines"]
    t_ax = np.arange(N, dtype=np.float32) / SR
    sigm = lambda z: 1.0 / (1.0 + np.exp(np.clip(z, -40.0, 40.0)))

    raw_bgm = load_stereo_48k(BASE / "assets" / "we_never_user.mp3")
    music = extend_we_never_instrumental(raw_bgm, N)

    # Extract the beloved Chinese sung vocal section (198.0s .. 216.5s) cleanly normalized!
    v_s0 = int(round(198.0 * SR))
    v_len = int(round(18.5 * SR))
    vocal_clip = raw_bgm[v_s0:v_s0 + v_len].copy()
    raw_rms = float(np.sqrt(np.mean(raw_bgm[:int(117 * SR)] ** 2))) + 1e-6
    vocal_clip = np.tanh((vocal_clip * (0.31 / raw_rms)) * 0.94) / 0.94
    v_fi = int(round(0.9 * SR)); v_fo = int(round(2.4 * SR))
    vocal_clip[:v_fi] *= np.linspace(0.0, 1.0, v_fi, dtype=np.float32)[:, None]
    vocal_clip[-v_fo:] *= np.linspace(1.0, 0.0, v_fo, dtype=np.float32)[:, None]

    vocal_bus = np.zeros((N, 2), dtype=np.float32)
    vi0 = int(round(cues["vocal_start"] * SR))
    vln = min(len(vocal_clip), N - vi0)
    if vln > 0:
        vocal_bus[vi0:vi0 + vln] = vocal_clip[:vln] * 0.92

    # Clean, ZERO-STATIC low-frequency cinema sub-booms & resonant wood door slam
    sfx = np.zeros((N, 2), dtype=np.float32)
    def add_sub(sig, t_sec, gain=1.0):
        i = int(round(t_sec * SR))
        if i >= N or i + len(sig) <= 0: return
        s0 = max(0, -i); d0 = max(0, i); ln = min(len(sig) - s0, N - d0)
        if ln > 0:
            sfx[d0:d0 + ln, 0] += sig[s0:s0 + ln] * gain
            sfx[d0:d0 + ln, 1] += sig[s0:s0 + ln] * gain

    def sub_boom(dur=2.4, f0=92.0, f1=24.0):
        t = np.arange(int(dur * SR), dtype=np.float32) / SR
        f = f1 + (f0 - f1) * np.exp(-t * 6.2)
        ph = 2.0 * np.pi * np.cumsum(f) / SR
        w = np.sin(ph) * np.exp(-t / 0.56) * np.minimum(1.0, t / 0.010)
        return lp(w, 175.0, o=2)

    def wood_gate_slam():
        # Resonant heavy timber thud (low-passed, zero harsh hiss!)
        dur = 1.6
        t = np.arange(int(dur * SR), dtype=np.float32) / SR
        rng = np.random.default_rng(871)
        body = np.sin(2*np.pi*62.0*t) * np.exp(-t / 0.18) * 0.9
        body += np.sin(2*np.pi*138.0*t) * np.exp(-t / 0.08) * 0.55
        thump = lp(rng.standard_normal(len(t)).astype(np.float32), 420.0, o=3) * np.exp(-t / 0.045) * 0.8
        return np.tanh((body + thump) * 1.3) * 0.85

    def heartbeat_pair():
        a = sub_boom(0.45, 66.0, 32.0) * 0.72
        b = sub_boom(0.48, 56.0, 28.0) * 0.52
        out = np.zeros(int(0.85 * SR), dtype=np.float32)
        out[:len(a)] += a
        k = int(0.24 * SR)
        out[k:k + len(b)] += b
        return out

    # Key musical/dramatic impacts
    add_sub(sub_boom(1.8, 84, 26), 0.02, 0.42)                     # Cold open eclipse entrance
    add_sub(sub_boom(1.6, 88, 28), 7.80, 0.48)                     # Bread cracks in half ("啃掉一半，城将毁灭")
    add_sub(sub_boom(3.0, 98, 21), 17.05, 0.82)                    # MASSIVE 17.05s BEAT DROP TITLE SLAM!!
    add_sub(sub_boom(1.8, 82, 26), cues["act2_start"], 0.45)       # Act 2 generals showdown
    add_sub(sub_boom(1.8, 86, 26), cues["act3_start"], 0.48)       # Act 3 Friday Sept 7
    add_sub(wood_gate_slam(), cues["door_pov_start"] + 1.8, 0.52)  # Ibn Sim'an bolts his door!
    add_sub(sub_boom(2.0, 88, 25), cues["act4_start"], 0.46)       # Act 4 Sunday -> Monday
    add_sub(wood_gate_slam(), cues["gate_slam_t"], 0.92)           # CLIMAX: MANSION GATES SLAM SHUT!!
    add_sub(heartbeat_pair(), cues["gate_slam_t"] + 0.35, 0.55)    # Heartbeat inside the 1.0s silence!
    add_sub(sub_boom(2.6, 94, 22), cues["kilu_t"] + 0.15, 0.72)    # "kīlū，称量吧" impact!
    add_sub(sub_boom(2.2, 86, 24), cues["act5_start"], 0.50)       # Clan split lightning!
    add_sub(sub_boom(2.0, 80, 24), cues["eval_start"], 0.48)       # Act 7: Historical Evaluation rise!
    add_sub(sub_boom(2.0, 84, 24), cues["eval_pivot"], 0.46)       # Pivot to complex vengeance!
    add_sub(sub_boom(2.4, 88, 24), cues["map4_start"], 0.56)       # Ep4 Baghdad cliffhanger arrow!

    # Voiceover stem
    vo = np.zeros(N, dtype=np.float32)
    for l in lines:
        w = load_mono_48k(BASE / "tts" / f"{l['i']:03d}.wav")
        wpk = float(np.abs(w).max())
        if wpk > 1e-4:
            w = w * (0.90 / max(0.90, wpk))
        i0 = int(round(l["start"] * SR))
        ln = min(len(w), N - i0)
        if ln > 0:
            vo[i0:i0 + ln] += w[:ln]

    # Broadcast-clean VO: 75Hz HPF (clear sub clash) + gentle 2-4.6kHz presence lift
    vo_clean = hp(vo, 75.0, o=2)
    vo_bus = vo_clean + 0.22 * bp(vo_clean, 1900.0, 4600.0, o=1)
    vo_rms = float(np.sqrt(np.mean(vo_bus[np.abs(vo_bus) > 0.02] ** 2))) + 1e-6
    vo_scaled = vo_bus * (0.27 / vo_rms)

    # Smooth sidechain ducking + intro 22s punch + theater hushes!
    env = maximum_filter1d(np.abs(vo_clean), size=int(0.18 * SR))
    duck_mask = np.clip(lp(env, 4.5) * 4.0, 0.0, 1.0)

    intro_boost = 0.26 * sigm((t_ax - 22.0) * 0.8)  # Extra epic first 22s!
    late_swell = 0.14 * np.clip((t_ax - 170.0) / 120.0, 0.0, 1.0)
    boost = (1.0 + intro_boost + late_swell).astype(np.float32)

    # Warm clean sub-bass weight on first 22s (especially 17.05s drop!)
    sub_L = lp(music[:, 0], 105.0, o=2)
    sub_R = lp(music[:, 1], 105.0, o=2)
    music = music + np.stack([sub_L, sub_R], axis=-1) * (0.28 * sigm((t_ax - 22.5) * 0.7))[:, None]

    # Theater silence dips:
    # 1) 1.0s silence right after gate slams closed before "kīlū"
    gs = cues["gate_slam_t"]; kt = cues["kilu_t"]
    hush_gate = 1.0 - 0.92 * sigm(-(t_ax - gs) * 14.0) * sigm((t_ax - (kt + 0.05)) * 12.0)
    # 2) Mute instrumental bed underneath the 18s Chinese vocal elegy so ONLY the vocal track shines!
    vs = cues["vocal_start"]; ve = cues["vocal_end"]
    hush_vocal = 1.0 - 0.95 * sigm(-(t_ax - (vs - 0.25)) * 6.0) * sigm((t_ax - (ve + 0.4)) * 5.0)
    # 3) Fade out smoothly at end
    fo = int(4.5 * SR)
    end_fade = np.ones(N, dtype=np.float32)
    end_fade[-fo:] = np.linspace(1.0, 0.0, fo, dtype=np.float32)

    music_gain = ((0.76 - 0.46 * duck_mask) * boost * hush_gate * hush_vocal * end_fade)[:, None]
    mix = music * music_gain + vocal_bus + sfx * 0.72 + np.stack([vo_scaled, vo_scaled], axis=-1)
    mix = np.tanh(mix * 0.88) / 0.88
    mpk = float(np.abs(mix).max())
    if mpk > 0.92:
        mix *= 0.92 / mpk

    wavfile.write(str(BASE / "mix.wav"), SR, (np.clip(mix, -1.0, 1.0) * 32767.0).astype(np.int16))
    act_mask = (duck_mask > 0.8) & (t_ax > 2.0) & (t_ax < 20.0)
    vo_db = 20 * math.log10(float(np.sqrt(np.mean(vo_scaled[act_mask] ** 2))) + 1e-9)
    bg_db = 20 * math.log10(float(np.sqrt(np.mean((music * music_gain)[act_mask] ** 2))) + 1e-9)
    print(f"Saved mix.wav ({DUR:.2f}s @ 48kHz stereo, peak={mpk:.3f}, intro VO={vo_db:.1f}dB vs BGM={bg_db:.1f}dB -> {vo_db-bg_db:+.1f}dB)")

PUNCT_SPLIT = re.compile(r"[。！？；：]")
SUB_SPLIT = re.compile(r"[，、]")

def clean_display(s: str) -> str:
    s = s.replace("——", " ")
    s = re.sub(r"[，。！？；：、“”‘’—\-《》]", " ", s)
    return re.sub(r"\s+", " ", s).strip()

def split_chunks_17(text: str, maxc: int = 17):
    raw_sents = [s.strip() for s in PUNCT_SPLIT.split(text) if s.strip()]
    pieces = []
    for sent in raw_sents:
        subs = [x.strip() for x in SUB_SPLIT.split(sent) if x.strip()]
        cur = ""
        for sub in subs:
            sub = clean_display(sub)
            if not sub: continue
            while len(sub) > maxc:
                cut = maxc
                for k in range(maxc - 1, 6, -1):
                    if sub[k] in " 的了在把被向与和却只从到为更连个这那":
                        cut = k + 1; break
                if cur: pieces.append(cur); cur = ""
                pieces.append(sub[:cut].strip()); sub = sub[cut:].strip()
            cand = (cur + " " + sub).strip() if cur else sub
            if len(cand) <= maxc: cur = cand
            else:
                if cur: pieces.append(cur)
                cur = sub
        if cur: pieces.append(cur)
    merged = []
    for p in pieces:
        p = clean_display(p)
        if not p: continue
        if merged and len(p) <= 3 and len(merged[-1]) + 1 + len(p) <= maxc:
            merged[-1] = merged[-1] + " " + p
        else:
            merged.append(p)
    final = []
    for m in merged:
        while len(m) > maxc:
            final.append(m[:maxc].strip()); m = m[maxc:].strip()
        if m: final.append(m)
    return final

def fmt_ass(sec: float) -> str:
    sec = max(0.0, sec)
    h = int(sec // 3600); m = int((sec % 3600) // 60); s = sec % 60
    return f"{h}:{m:02d}:{s:05.2f}"

def build_subs(layout_lines):
    header = [
        "[Script Info]", "ScriptType: v4.00+", "PlayResX: 1920", "PlayResY: 1080", "WrapStyle: 2", "",
        "[V4+ Styles]",
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
        "Style: Default,STHeiti Medium,44,&H00F6F6F6,&H00FFFFFF,&H00101012,&H96000000,0,0,0,0,100,100,2,0,1,3.5,2,2,40,40,56,1", "",
        "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ]
    ev_lines = []
    max_len = 0
    for lid, start, dur, text, act in layout_lines:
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
    print(f"Saved subs.ass ({len(ev_lines)} events, max_chars={max_len})")

if __name__ == "__main__":
    tl_obj, layout_lines = build_timeline()
    build_audio(tl_obj)
    build_subs(layout_lines)
