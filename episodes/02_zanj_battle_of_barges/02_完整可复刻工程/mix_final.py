import json,subprocess
TL=json.load(open('timeline.json')); total=TL['total']; sing=TL['lines'][38]['end']+0.4; sd=int(sing*1000)
fc=(f"[0:a]asplit=2[voice][vkey];"
f"[1:a]atrim=start=0.19,asetpts=PTS-STARTPTS,aresample=48000,volume=0.16,equalizer=f=2000:width_type=o:width=1.4:g=-7,afade=t=out:st={total-6}:d=6,atrim=0:{total}[bgmraw];"
f"[2:a]aresample=48000,volume=1.0,afade=t=in:d=0.8,afade=t=out:st=13:d=3,adelay={sd}|{sd}[sing];"
f"[bgmraw][vkey]sidechaincompress=threshold=0.01:ratio=10:attack=5:release=420[bgmduck];"
f"[bgmduck]volume=enable='between(t,{sing},{sing+16})':volume=0.05[bgm];"
f"[voice][bgm][sing]amix=inputs=3:normalize=0,alimiter=limit=0.89[aout]")
cmd=['/opt/homebrew/bin/ffmpeg','-y','-v','error','-i','voice_stem.wav','-stream_loop','-1','-i','assets/we_never_user.mp3','-ss','198','-t','34','-i','assets/we_never_user.mp3','-filter_complex',fc,'-map','[aout]','-t',str(total),'-ac','2','-ar','48000','mix_v2_raw.wav']
r=subprocess.run(cmd,capture_output=True,text=True); print(r.returncode,r.stderr[-500:])
