#!/usr/bin/env python3
import json, subprocess, re, os
FF='/opt/homebrew/bin/ffmpeg'
TL=json.load(open('timeline.json')); total=TL['total']
# ---- ASS subtitles ----
def ts(s):
    h=int(s//3600); m=int(s%3600//60); sec=s%60
    return f"{h}:{m:02d}:{sec:05.2f}"
def chunks(text):
    parts=re.split(r'(?<=[，。；！？、])',text); parts=[p for p in parts if p]
    out=[]; cur=''
    for p in parts:
        if len(cur)+len(p)<=17: cur+=p
        else:
            if cur: out.append(cur)
            while len(p)>17: out.append(p[:17]); p=p[17:]
            cur=p
    if cur: out.append(cur)
    return out
ass=["[Script Info]","ScriptType: v4.00+","PlayResX: 1920","PlayResY: 1080","",
"[V4+ Styles]",
"Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
"Style: Default,Songti SC,54,&H00F6EAD2,&H000000FF,&H00100805,&H90000000,-1,0,0,0,100,100,2,0,1,3,1,2,80,80,86,1","",
"[Events]","Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
for l in TL['lines']:
    cs=chunks(l['text']); dur=l['end']-l['start']; tot=sum(len(c) for c in cs); t=l['start']
    for c in cs:
        d=dur*len(c)/tot
        ass.append(f"Dialogue: 0,{ts(t)},{ts(t+d)},Default,,0,0,0,,{c}")
        t+=d
open('subs.ass','w').write('\n'.join(ass))
print('subs ok')
# ---- audio ----
inputs=[]; filters=[]; labels=[]
for l in TL['lines']:
    inputs += ['-i', f"tts/{l['i']:03d}.mp3"]
    delay=int(l['start']*1000)
    filters.append(f"[{l['i']}:a]aresample=48000,adelay={delay}|{delay}[v{l['i']}]")
    labels.append(f"[v{l['i']}]")
n=len(TL['lines'])
filters.append(''.join(labels)+f"amix=inputs={n}:normalize=0,highpass=f=75,equalizer=f=3000:width_type=o:width=1.2:g=3,acompressor=threshold=-24dB:ratio=4:attack=5:release=200:makeup=8dB,volume=1.6,apad=whole_dur={total}[voice]")
# BGM input index n
inputs += ['-stream_loop','-1','-i','assets/we_never_user.mp3']
filters.append(f"[{n}:a]atrim=start=0.19,asetpts=PTS-STARTPTS,aresample=48000,volume=0.16,equalizer=f=2000:width_type=o:width=1.4:g=-7,afade=t=out:st={total-6}:d=6,atrim=0:{total}[bgmraw]")
# singing insert input n+1 at capsize silence
sing_start=TL['lines'][38]['end']+0.4
inputs += ['-ss','198','-t','34','-i','assets/we_never_user.mp3']
filters.append(f"[{n+1}:a]aresample=48000,volume=1.0,afade=t=in:d=0.8,afade=t=out:st=13:d=3,adelay={int(sing_start*1000)}|{int(sing_start*1000)}[sing]")
# duck bgm under voice + extra duck during singing window
filters.append("[bgmraw][voice]sidechaincompress=threshold=0.01:ratio=10:attack=5:release=420[bgmduck]")
filters.append(f"[bgmduck]volume=enable='between(t,{sing_start},{sing_start+16})':volume=0.05[bgm]")
filters.append("[voice][bgm][sing]amix=inputs=3:normalize=0,alimiter=limit=0.89[aout]")
cmd=[FF,'-y','-hide_banner']+inputs+['-filter_complex',';'.join(filters),'-map','[aout]','-t',str(total),'-ac','2','-ar','48000','mix_v2_raw.wav']
print('running ffmpeg mix...')
r=subprocess.run(cmd,capture_output=True,text=True)
print(r.returncode); print(r.stderr[-2000:])
