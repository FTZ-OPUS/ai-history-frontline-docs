#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Compose a completely original 383.90s 48kHz stereo Middle Eastern historical epic soundtrack
(Hijaz / D Phrygian-Dominant scale: drone, oud-like plucked motifs, darbuka/taiko percussion,
desert wind, whip crack, stamp slams, war horns, risers, theater hushes & heartbeat),
mix with edge-tts voiceover via smooth sidechain ducking, and export QA-compliant <=17-char subs.ass.
"""
import json, math, re, subprocess
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
from scipy.ndimage import maximum_filter1d

BASE = Path(__file__).resolve().parent
SR = 48000
FFMPEG = "/opt/homebrew/bin/ffmpeg"

def lp(x, f, o=2): return sosfilt(butter(o, min(f, SR * 0.45), 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, max(12.0, f), 'high', fs=SR, output='sos'), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [max(15.0, a), min(b, SR * 0.45)], 'band', fs=SR, output='sos'), x)

def load_mono_48k(path: Path) -> np.ndarray:
    sr, w = wavfile.read(str(path))
    assert sr == SR
    if w.dtype == np.int16:
        return w.astype(np.float32) / 32768.0
    return w.astype(np.float32)

def main():
    meta = json.loads((BASE / "layout.json").read_text(encoding="utf-8"))
    DUR = float(meta["total_duration"])
    lines = meta["lines"]
    N = int(round(DUR * SR))
    rng = np.random.default_rng(869)

    L = np.zeros(N, dtype=np.float32)
    R = np.zeros(N, dtype=np.float32)

    def add(sig, t, gain=1.0, pan=0.0):
        i = int(round(t * SR))
        if i >= N or i + len(sig) <= 0:
            return
        s0 = max(0, -i)
        d0 = max(0, i)
        ln = min(len(sig) - s0, N - d0)
        if ln <= 0:
            return
        s = sig[s0:s0 + ln].astype(np.float32) * gain
        gl = math.sqrt(max(0.0, (1.0 - pan) * 0.5)) * 1.414
        gr = math.sqrt(max(0.0, (1.0 + pan) * 0.5)) * 1.414
        L[d0:d0 + ln] += s * gl
        R[d0:d0 + ln] += s * gr

    # ---- Instruments (Original Middle Eastern Hijaz palette in D) ----
    # D2, Eb2, F#2, G2, A2, Bb2, C#3, D3, Eb3, F#3, G3, A3
    def taiko(f0=92, f1=40, dec=0.52, dur=1.5, noise=0.45):
        t = np.arange(int(dur * SR), dtype=np.float32) / SR
        f = f1 + (f0 - f1) * np.exp(-t * 19.0)
        ph = 2.0 * np.pi * np.cumsum(f) / SR
        body = np.sin(ph) * np.exp(-t / dec)
        n = lp(rng.standard_normal(len(t)).astype(np.float32), 850.0) * np.exp(-t / 0.045) * noise
        return np.tanh(1.55 * (body + n)) * 0.85

    def doumbek_dum():
        return taiko(118, 58, 0.24, 0.55, 0.22) * 0.72

    def doumbek_tek():
        t = np.arange(int(0.16 * SR), dtype=np.float32) / SR
        tone = np.sin(2.0 * np.pi * 420.0 * t) * np.exp(-t / 0.025) * 0.45
        snap = bp(rng.standard_normal(len(t)).astype(np.float32), 1800, 5600) * np.exp(-t / 0.018) * 0.65
        return (tone + snap) * 0.55

    def frame_drum_roll(dur, f_base=88):
        t = np.arange(int(dur * SR), dtype=np.float32) / SR
        # Build quick tremolo pulse
        sig = np.zeros_like(t)
        step = 0.068
        p = 0.0
        while p < dur:
            amp = 0.35 + 0.65 * (p / max(0.1, dur)) ** 1.5
            d = taiko(f_base + rng.uniform(-6, 8), f_base * 0.52, 0.14, 0.26, 0.35) * amp
            idx = int(p * SR)
            ln = min(len(d), len(sig) - idx)
            if ln > 0:
                sig[idx:idx + ln] += d[:ln]
            p += step * rng.uniform(0.88, 1.12)
        return sig * 0.48

    def oud_note(freq, dur=1.9, bright=0.6):
        # Karplus-Strong-like plucked resonant body
        n = int(dur * SR)
        t = np.arange(n, dtype=np.float32) / SR
        harm = np.zeros(n, dtype=np.float32)
        for k in range(1, 9):
            det = 1.0 + 0.0012 * (k - 1)
            dec = 0.85 / (1.0 + 0.48 * (k - 1))
            amp = (bright ** (k - 1)) / (k ** 0.85)
            harm += np.sin(2.0 * np.pi * freq * k * det * t) * np.exp(-t / dec) * amp
        # Pluck transient
        plk = bp(rng.standard_normal(min(n, int(0.03 * SR))).astype(np.float32), freq * 1.4, min(freq * 6.0, 9000.0))
        plk *= np.exp(-np.arange(len(plk), dtype=np.float32) / (0.006 * SR)) * 0.35
        harm[:len(plk)] += plk
        # Warm oud wooden body resonance
        env = np.minimum(1.0, t / 0.005) * np.minimum(1.0, (dur - t) / 0.08)
        return np.tanh(harm * 1.2) * env * 0.34

    def pad_hijaz(freqs, dur, att=2.2, rel=2.8, cut=680.0):
        t = np.arange(int(dur * SR), dtype=np.float32) / SR
        s = np.zeros_like(t)
        for f in freqs:
            for d in (-0.22, 0.0, 0.24):
                fv = f * (1.0 + d / 100.0) * (1.0 + 0.0015 * np.sin(2.0 * np.pi * 0.17 * t + d * 10.0))
                ph = np.cumsum(fv) / SR
                s += 2.0 * (ph % 1.0) - 1.0
        s = lp(s / (3.0 * len(freqs)), cut, 3)
        env = np.minimum(1.0, t / max(0.05, att)) * np.minimum(1.0, (dur - t) / max(0.05, rel))
        return s * env * 0.42

    def ney_phrase(freq, dur, vib_depth=0.008):
        # Breathy Middle Eastern bamboo flute melody tone
        t = np.arange(int(dur * SR), dtype=np.float32) / SR
        fv = freq * (1.0 + vib_depth * np.sin(2.0 * np.pi * 4.8 * t) * np.minimum(1.0, t / 0.45))
        ph = 2.0 * np.pi * np.cumsum(fv) / SR
        tone = 0.72 * np.sin(ph) + 0.22 * np.sin(2.0 * ph) + 0.07 * np.sin(3.0 * ph)
        breath = bp(rng.standard_normal(len(t)).astype(np.float32), freq * 1.3, freq * 3.8) * 0.16
        env = np.minimum(1.0, t / 0.28) * np.minimum(1.0, (dur - t) / 0.45)
        return (tone + breath) * env * 0.18

    def horn_epic(f, dur):
        t = np.arange(int(dur * SR), dtype=np.float32) / SR
        fv = f * (1.0 + 0.005 * np.sin(2.0 * np.pi * 4.6 * t) * np.minimum(1.0, t / 0.5)) * (1.0 - 0.03 * np.exp(-t * 7.0))
        ph = 2.0 * np.pi * np.cumsum(fv) / SR
        s = sum(np.sin(k * ph) / (k ** 1.08) for k in range(1, 9))
        env = np.minimum(1.0, t / 0.30) * np.minimum(1.0, (dur - t) / 0.90)
        return lp(s, 1450.0) * env * 0.28

    def boom(dur=3.2, f0=86, f1=24):
        t = np.arange(int(dur * SR), dtype=np.float32) / SR
        f = f1 + (f0 - f1) * np.exp(-t * 5.8)
        ph = 2.0 * np.pi * np.cumsum(f) / SR
        sub = np.sin(ph) * np.exp(-t / 0.95)
        n = lp(rng.standard_normal(len(t)).astype(np.float32), 360.0) * np.exp(-t / 0.32) * 0.72
        c = hp(rng.standard_normal(len(t)).astype(np.float32), 3500.0) * np.exp(-t / 0.65) * 0.08
        return np.tanh(1.45 * (sub + n)) + c

    def stamp_slam():
        # Heavy stone/seal slam for the 4 "惨败!" beats
        b = boom(1.5, 96, 30) * 0.75
        crack = bp(rng.standard_normal(int(0.18 * SR)).astype(np.float32), 900, 4200) * np.exp(-np.arange(int(0.18 * SR), dtype=np.float32) / (0.025 * SR)) * 0.55
        b[:len(crack)] += crack
        return b

    def whip_crack():
        # Iconic cinematic snap for L40/L41 "第一鞭!"
        n = int(0.95 * SR)
        t = np.arange(n, dtype=np.float32) / SR
        out = np.zeros(n, dtype=np.float32)
        # Swoosh lead-in (0..0.28s)
        sw = bp(rng.standard_normal(int(0.28 * SR)).astype(np.float32), 500, 3200)
        sw *= (np.arange(len(sw), dtype=np.float32) / len(sw)) ** 2.4 * 0.45
        out[:len(sw)] += sw
        # Razor crack at 0.28s
        i0 = int(0.28 * SR)
        ln = int(0.14 * SR)
        ct = np.arange(ln, dtype=np.float32) / SR
        cr = hp(rng.standard_normal(ln).astype(np.float32), 2000.0) * np.exp(-ct / 0.011) * 1.15
        cr += bp(rng.standard_normal(ln).astype(np.float32), 700, 2600) * np.exp(-ct / 0.028) * 0.70
        out[i0:i0 + ln] += cr
        # Sub impact tail right after crack
        bt = boom(1.8, 110, 26)[:n - i0] * 0.85
        out[i0:i0 + len(bt)] += bt
        return np.tanh(out * 1.4) * 0.90

    def whoosh(dur=0.65, up=True):
        t = np.arange(int(dur * SR), dtype=np.float32) / SR
        x = rng.standard_normal(len(t)).astype(np.float32)
        out = np.zeros_like(x)
        ch = int(0.02 * SR)
        for k in range(0, len(t), ch):
            fr = k / max(1, len(t))
            fc = (380 + 4200 * fr) if up else (4400 - 3900 * fr)
            out[k:k + ch] = bp(x[k:k + ch], fc * 0.65, min(fc * 1.5, 16000))
        return out * (np.sin(np.pi * t / dur) ** 2.0) * 0.45

    def riser(dur=2.4):
        t = np.arange(int(dur * SR), dtype=np.float32) / SR
        x = rng.standard_normal(len(t)).astype(np.float32)
        out = np.zeros_like(x)
        ch = int(0.04 * SR)
        for k in range(0, len(t), ch):
            fr = k / max(1, len(t))
            fc = 260 + 4600 * (fr ** 2.2)
            out[k:k + ch] = bp(x[k:k + ch], fc * 0.72, min(fc * 1.38, 16000))
        return out * ((t / dur) ** 2.4) * 0.36

    def heartbeat():
        a = taiko(62, 34, 0.11, 0.42, 0.08) * 0.85
        b = taiko(54, 30, 0.13, 0.45, 0.08) * 0.60
        s = np.zeros(int(0.85 * SR), dtype=np.float32)
        s[:len(a)] += a
        k = int(0.24 * SR)
        s[k:k + len(b)] += b
        return lp(s, 155.0)

    def desert_wind(dur):
        t = np.arange(int(dur * SR), dtype=np.float32) / SR
        x = rng.standard_normal(len(t)).astype(np.float32)
        w1 = bp(x, 180, 620) * (0.55 + 0.45 * np.sin(2.0 * np.pi * 0.11 * t))
        w2 = bp(x, 700, 1800) * (0.35 + 0.35 * np.sin(2.0 * np.pi * 0.07 * t + 1.4)) * 0.35
        env = np.minimum(1.0, t / 2.0) * np.minimum(1.0, (dur - t) / 2.5)
        return (w1 + w2) * env * 0.16

    def darbuka_groove(t0, t1, bpm=104, gain=0.50, ramp_fn=None):
        # Classic Middle Eastern Maqsum / Baladi rhythm: D-T- -T D- -T
        beat = 60.0 / bpm
        sub = beat / 2.0
        pattern = ['D', 't', '-', 't', 'D', '-', 't', '-']
        t = t0
        k = 0
        while t < t1:
            g = gain * (ramp_fn(t) if ramp_fn else 1.0)
            tok = pattern[k % 8]
            if tok == 'D':
                add(doumbek_dum(), t, g * 0.85, rng.uniform(-0.18, 0.18))
                if k % 8 == 0:
                    add(taiko(88, 38, 0.42, 1.0, 0.25), t, g * 0.42, 0.0)
            elif tok == 't':
                add(doumbek_tek(), t, g * 0.60, rng.uniform(-0.45, 0.45))
            t += sub
            k += 1

    # D Hijaz frequencies
    D1, A1, D2, Eb2, Fs2, G2, A2, Bb2, Cs3, D3, Eb3, Fs3, G3, A3, D4 = (
        36.71, 55.0, 73.42, 77.78, 92.50, 98.00, 110.00, 116.54,
        138.59, 146.83, 155.56, 185.00, 196.00, 220.00, 293.66
    )

    print("Composing original Middle Eastern Hijaz score...", flush=True)

    # ===== S0: Cold Open Hook (0.0 -> 46.5s) =====
    add(pad_hijaz([D1, D2, A2], 26.0, 0.8, 1.8, 520), 0.0, 0.65)
    add(boom(2.8), 0.15, 0.80)
    add(oud_note(D3, 2.2), 1.4, 0.40, -0.25)
    add(oud_note(Eb3, 1.8), 3.1, 0.36, 0.2)
    add(oud_note(D3, 2.0), 4.6, 0.35, -0.1)
    add(oud_note(A2, 2.4), 6.2, 0.40, 0.15)
    # 4 rapid "惨败!" stamp slams aligned with L02, L03, L04, L05!
    for ts in [11.6, 15.6, 19.7, 24.4]:
        add(stamp_slam(), ts, 0.72)
    # Subtle pulse through the 4 failures
    darbuka_groove(8.5, 25.4, bpm=118, gain=0.44)
    # Epiphany hush & build into marshland fist-raise (26.0 -> 44.5s)
    add(pad_hijaz([Bb2 / 2, D2, A2, D3], 19.0, 1.4, 2.5, 760), 26.0, 0.58)
    add(ney_phrase(A3, 4.2), 27.5, 0.42, -0.2)
    add(ney_phrase(Fs3, 3.8), 31.8, 0.38, 0.15)
    add(frame_drum_roll(4.2, 82), 36.2, 0.55)
    add(riser(2.8), 37.8, 0.52)
    # BIG TITLE BOOM on L08 "就此点燃!" (~40.8s -> 43.2s)
    add(boom(4.2, 92, 22), 40.9, 1.05)
    add(horn_epic(D2, 4.5), 40.95, 0.75, -0.15)
    add(horn_epic(A2, 4.2), 41.05, 0.62, 0.2)
    add(horn_epic(D3, 3.8), 41.2, 0.48, 0.0)
    # Heartbeat & rewind hush before positive narrative (L09 @ 46.5s)
    add(heartbeat(), 44.8, 0.55)
    add(whoosh(0.85, up=False), 45.65, 0.50)

    # ===== S1: Positive Narrative — Varzin / Rayy & Samarra Court (46.5 -> 120.7s) =====
    add(pad_hijaz([D1, D2, A2, Eb3], 74.0, 2.8, 3.0, 560), 46.6, 0.52)
    add(desert_wind(46.0), 46.8, 0.42, -0.15)
    # Gentle reflective oud arpeggio over Varzin origin
    s1_notes = [(D3, 48.0), (Fs3, 50.8), (G3, 53.6), (A3, 56.2), (Fs3, 59.5), (Eb3, 62.6),
                (D3, 66.0), (A2, 69.5), (D3, 73.2), (Fs3, 76.5), (G3, 80.2), (A3, 83.8),
                (Fs3, 87.5), (Eb3, 91.0)]
    for freq, t0 in s1_notes:
        add(oud_note(freq, 2.8, 0.56), t0, 0.44, rng.uniform(-0.35, 0.35))
    add(ney_phrase(D3 * 2, 5.5), 54.0, 0.35, 0.22)
    add(ney_phrase(A3, 5.2), 75.5, 0.36, -0.25)
    # Transition to Samarra opulent-yet-decaying court (93.2 -> 120.7s)
    add(whoosh(0.75, up=True), 92.6, 0.45)
    add(boom(2.6, 80, 26), 93.2, 0.65)
    darbuka_groove(94.0, 111.0, bpm=82, gain=0.28)
    for freq, t0 in [(D3, 95.0), (Eb3, 98.2), (Fs3, 101.6), (G3, 105.0), (Eb3, 108.5)]:
        add(oud_note(freq, 2.5, 0.65), t0, 0.46, rng.uniform(-0.3, 0.3))
    # Snapping the reed pen climax (110.9 -> 119.6s)
    add(riser(2.2), 112.0, 0.36)
    add(stamp_slam(), 114.2, 0.62)
    add(horn_epic(D2, 3.8), 114.4, 0.48)

    # ===== S2: Bahrain Hajar & al-Ahsa Desert (120.7 -> 191.3s) =====
    add(whoosh(0.70, up=True), 120.1, 0.48)
    add(boom(2.4), 120.7, 0.68)
    add(pad_hijaz([A1, D2, A2, Fs2], 70.0, 2.2, 2.8, 660), 120.8, 0.50)
    darbuka_groove(121.5, 143.0, bpm=100, gain=0.40, ramp_fn=lambda t: 0.72 + 0.28 * (t - 121.5) / 21.5)
    # 1st revolt split/failure at Hajar (~148.5s)
    add(stamp_slam(), 149.2, 0.60)
    # 2nd revolt al-Ahsa rally (153.6 -> 170.2s)
    darbuka_groove(154.0, 170.0, bpm=108, gain=0.44)
    add(oud_note(A2, 2.2), 154.2, 0.46, -0.2)
    add(oud_note(D3, 2.2), 156.6, 0.48, 0.2)
    add(oud_note(Fs3, 2.4), 159.4, 0.48, -0.1)
    add(oud_note(Eb3, 2.4), 162.8, 0.45, 0.15)
    add(oud_note(D3, 2.6), 166.0, 0.48, 0.0)
    # Desert storm retreat (170.2 -> 191.2s)
    add(desert_wind(21.5), 170.0, 0.92, 0.1)
    add(stamp_slam(), 175.8, 0.58)
    add(ney_phrase(Eb3, 5.2), 182.2, 0.46, -0.18)
    add(ney_phrase(D3, 5.0), 186.8, 0.42, 0.12)

    # ===== S3: Basra Revolts #3 & #4 + Wasit Prison + Baghdad (191.3 -> 265.0s) =====
    add(whoosh(0.65, up=True), 190.7, 0.46)
    add(pad_hijaz([D1, Eb2, A2, Bb2], 73.5, 2.0, 2.5, 620), 191.3, 0.52)
    darbuka_groove(192.0, 214.5, bpm=104, gain=0.38)
    add(stamp_slam(), 212.2, 0.62)  # 3rd revolt fails
    # 4th revolt: Abbad Mosque tense build -> dead silence!
    add(frame_drum_roll(4.2, 90), 217.5, 0.50)
    add(stamp_slam(), 224.2, 0.68)  # Sudden dead silence at mosque!
    # Chase to Wasit (235.4 -> 244.8s)
    darbuka_groove(235.5, 243.5, bpm=124, gain=0.46)
    add(stamp_slam(), 240.0, 0.66)  # Iron chains shut!
    # Wasit prison silver-tongue escape (244.8 -> 255.4s)
    for freq, t0 in [(D3, 245.8), (Eb3, 248.4), (Fs3, 250.8), (A3, 253.2)]:
        add(oud_note(freq, 2.6, 0.62), t0, 0.46, rng.uniform(-0.25, 0.25))
    # Sneak into Baghdad (255.4 -> 264.9s)
    add(ney_phrase(A3, 4.5), 256.4, 0.36, 0.2)

    # ===== S4: Epiphany Ledger & Salt Marshes Hell (264.9 -> 309.0s) =====
    add(boom(2.8, 76, 24), 264.9, 0.66)
    add(pad_hijaz([D1, A1, D2, Fs2], 44.0, 2.0, 2.2, 540), 265.0, 0.56)
    # 4 quiet seal ticks during failure ledger
    for tk in [268.2, 270.0, 271.8, 273.5]:
        add(taiko(95, 42, 0.26, 0.5, 0.25), tk, 0.42)
    add(horn_epic(D2, 4.0), 278.5, 0.48)
    # Salt Marshes bleak oppression (286.8 -> 309.0s)
    add(desert_wind(22.0), 287.0, 0.60)
    for freq, t0 in [(D2 * 2, 289.0), (Eb3, 293.0), (D3, 297.2), (Bb2, 301.0), (A2, 304.5)]:
        add(oud_note(freq, 3.0, 0.42), t0, 0.42, rng.uniform(-0.3, 0.3))
    add(riser(2.6), 305.5, 0.42)

    # ===== S5: Barankhal, Translators, THE FIRST WHIP & IGNITION (309.0 -> 383.9s) =====
    add(pad_hijaz([D1, D2, A2, D3], 74.5, 1.5, 4.0, 820), 309.0, 0.58)
    darbuka_groove(309.5, 337.8, bpm=108, gain=0.42, ramp_fn=lambda t: 0.72 + 0.28 * (t - 309.5) / 28.0)
    # Dramatic heartbeat theater hush right before L40 (337.9 -> 339.6s)
    add(heartbeat(), 338.1, 0.78)
    add(heartbeat(), 338.95, 0.88)
    # THE FIRST WHIP CRACK right as L40 lands on "第一鞭"!
    add(whip_crack(), 347.2, 0.95)
    # Full wildfire climax (348.8 -> 377.4s)
    add(horn_epic(D2, 6.0), 349.0, 0.72, -0.2)
    add(horn_epic(A2, 5.8), 349.2, 0.62, 0.2)
    add(horn_epic(Fs3, 5.0), 356.5, 0.52, 0.0)
    darbuka_groove(349.2, 374.5, bpm=122, gain=0.58)
    add(boom(4.5, 96, 22), 356.45, 0.95)
    add(boom(3.8, 86, 24), 367.1, 0.75)
    # Epilogue hold & warm somber fade (377.4 -> 383.9s)
    add(oud_note(D3, 5.0), 377.8, 0.44, -0.15)
    add(oud_note(A2, 5.0), 379.5, 0.40, 0.15)

    # Apply lush desert-canyon impulse reverb to music bus
    ir_len = int(2.1 * SR)
    irt = np.arange(ir_len, dtype=np.float32) / SR
    ir = rng.standard_normal(ir_len).astype(np.float32) * np.exp(-irt / 0.44)
    ir = lp(ir, 4200.0)
    ir /= max(1e-6, math.sqrt(float((ir ** 2).sum())))
    wl = fftconvolve(L, ir)[:N]
    wr = fftconvolve(R, np.roll(ir, 41))[:N]
    music = np.stack([L + 0.30 * wl, R + 0.30 * wr], axis=-1)
    music = np.stack([hp(music[:, 0], 28.0), hp(music[:, 1], 28.0)], axis=-1)
    pk = float(np.abs(music).max())
    if pk > 1e-6:
        music = music / pk * 0.78

    # Smooth fade in/out + theater hush dips right at 44.6-46.3s and 337.9-339.4s
    t_ax = np.arange(N, dtype=np.float32) / SR
    fi = int(0.8 * SR)
    fo = int(4.2 * SR)
    music[:fi] *= np.linspace(0.0, 1.0, fi, dtype=np.float32)[:, None]
    music[-fo:] *= np.linspace(1.0, 0.0, fo, dtype=np.float32)[:, None]
    sigm = lambda z: 1.0 / (1.0 + np.exp(np.clip(z, -40.0, 40.0)))
    hush_rewind = 1.0 - 0.72 * sigm(-(t_ax - 44.4) * 7.0) * sigm((t_ax - 46.4) * 6.0)
    hush_whip = 1.0 - 0.85 * sigm(-(t_ax - 337.9) * 10.0) * sigm((t_ax - 339.4) * 8.0)
    music *= (hush_rewind * hush_whip)[:, None]

    # Assemble voiceover stem
    vo = np.zeros(N, dtype=np.float32)
    for lid, start, dur, text, act in lines:
        w = load_mono_48k(BASE / "tts" / f"{lid}.wav")
        i0 = int(round(start * SR))
        ln = min(len(w), N - i0)
        if ln > 0:
            # Gentle peak normalize each line slightly for consistent presence
            wpk = float(np.abs(w).max())
            if wpk > 1e-4:
                w = w * (0.86 / max(0.86, wpk))
            vo[i0:i0 + ln] += w[:ln]

    # Sidechain ducking: drop music bed softly when narrator speaks, swell during pauses/hits
    env = np.abs(vo)
    win = int(0.18 * SR)
    env = maximum_filter1d(env, size=win)
    # Smooth envelope with lowpass
    duck_mask = np.clip(lp(env, 4.5) * 3.8, 0.0, 1.0)
    music_gain = (0.58 - 0.34 * duck_mask)[:, None]

    # Re-inject clean whip crack dry above music ducking so it hits crisp!
    whip_dry = np.zeros((N, 2), dtype=np.float32)
    wc = whip_crack()
    wi = int(347.2 * SR)
    wl_n = min(len(wc), N - wi)
    whip_dry[wi:wi + wl_n, 0] = wc[:wl_n] * 0.42
    whip_dry[wi:wi + wl_n, 1] = wc[:wl_n] * 0.42

    mix = music * music_gain + np.stack([vo * 0.96, vo * 0.96], axis=-1) + whip_dry
    mix = np.tanh(mix * 1.05) / 1.05
    mpk = float(np.abs(mix).max())
    if mpk > 0.96:
        mix *= 0.96 / mpk

    wavfile.write(str(BASE / "mix.wav"), SR, (np.clip(mix, -1.0, 1.0) * 32767.0).astype(np.int16))
    print(f"Saved mix.wav ({DUR:.2f}s @ 48kHz stereo, peak={mpk:.3f})", flush=True)

    # ===== Build QA-compliant <=17-char ASS subtitles =====
    build_subs(lines)

PUNCT_SPLIT = re.compile(r"[。！？；：]")
SUB_SPLIT = re.compile(r"[，、]")

def clean_display(s: str) -> str:
    s = s.replace("——", " ")
    s = re.sub(r"[，。！？；：、“”‘’·—\-]", " ", s)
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
