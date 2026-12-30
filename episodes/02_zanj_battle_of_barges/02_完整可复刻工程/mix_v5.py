import json,subprocess
TL=json.load(open('timeline.json')); total=TL['total']; sing=TL['lines'][38]['end']+0.4; sd=int(sing*1000)
fc=(f"[0:a]volume=1.25,asplit=2[voice][vkey];"
f"[1:a]atrim=start=0.19,asetpts=PTS-STARTPTS,aresample=48000,volume='0.30+0.20*clip((t-170)/140,0,1)':eval=frame,equalizer=f=2000:width_type=o:width=1.4:g=-4,afade=t=out:st={total-6}:d=6,atrim=0:{total}[bgmraw];"
f"[2:a]aresample=48000,volume=1.15,afade=t=in:d=0.8,afade=t=out:st=13:d=3,adelay={sd}|{sd}[sing];"
f"[bgmraw][vkey]sidechaincompress=threshold=0.02:ratio=6:attack=5:release=420[bgmduck];"
f"[bgmduck]volume=enable='between(t,{sing},{sing+16})':volume=0.10[bgm];"
f"[voice][bgm][sing]amix=inputs=3:normalize=0,alimiter=limit=0.92[aout]")
cmd=['/opt/homebrew/bin/ffmpeg','-y','-v','error','-i','voice_stem.wav','-stream_loop','-1','-i','assets/we_never_user.mp3','-ss','198','-t','34','-i','assets/we_never_user.mp3','-filter_complex',fc,'-map','[aout]','-t',str(total),'-ac','2','-ar','48000','mix_v5_raw.wav']
r=subprocess.run(cmd,capture_output=True,text=True); print(r.returncode,r.stderr[-800:])
