#!/usr/bin/env python3
# ep09 只换BGM重混: 云健配音/逐句时间戳不动(复用/tmp/ep09-voice.wav与timestamps json),无咔嚓
# BGM: Pixabay弦乐钢琴三段,-12dB垫底+侧链压低,段间1.2s交叉淡化;流水outro25%照旧
import json,re,subprocess
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]; EP=ROOT/'work/ep09'
meta=json.loads((EP/'ep09-timestamps-20261230.json').read_text())
total=meta['total_duration']; bounds=meta['bgm']['bounds']
anchor=meta['water_outro']['start']; span=total-anchor; atempo=min(1.0,5.0/span)
tracks=[EP/'bgm-pixabay/pixabay-atlasaudio-inspirational-636499.mp3',EP/'bgm-pixabay/pixabay-productionmusic-inspirational-388295.mp3',EP/'bgm-pixabay/pixabay-leberch-inspirational-music-586185.mp3']
offsets=[0,15,15]
for t in tracks: assert t.exists(), t
fc=[]
for i in range(3):
    d=bounds[i+1]-bounds[i]+(1.2 if i<2 else 0)
    fi=f"afade=t=in:st=0:d={0.3 if i==0 else 1.2},"
    fo=f"afade=t=out:st={d-1.2:.3f}:d=1.2," if i<2 else f"afade=t=out:st={max(0,d-0.4):.3f}:d=0.4,"
    fc.append(f"[{i+1}:a]atrim=start={offsets[i]}:duration={d:.3f},asetpts=PTS-STARTPTS,aresample=48000,volume=-12dB,{fi}{fo}adelay={int(bounds[i]*1000)}|{int(bounds[i]*1000)}[bg{i}]")
fc.append('[bg0][bg1][bg2]amix=inputs=3:normalize=0[bgm]')
fc.append('[0:a]aresample=48000,pan=stereo|c0=c0|c1=c0,asplit=2[voice][vkey]')
fc.append('[bgm][vkey]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350:makeup=1[bgduck]')
fc.append(f"[4:a]atrim=0:5,asetpts=PTS-STARTPTS,aresample=48000,atempo={atempo:.4f},atrim=0:{span:.3f},volume=0.25,afade=t=in:st=0:d=0.2,afade=t=out:st={max(0,span-0.15):.3f}:d=0.15,adelay={int(anchor*1000)}|{int(anchor*1000)}[water]")
fc.append('[voice][bgduck][water]amix=inputs=3:normalize=0,alimiter=limit=0.95[mix]')
premix=Path('/tmp/ep09-premix-pixabay.wav')
cmd=['ffmpeg','-v','error','-y','-i','/tmp/ep09-voice.wav']
for tr in tracks: cmd+=['-i',str(tr)]
cmd+=['-i',str(ROOT/'Yuange-Remotion/public/cognition/ep08-motion/closing-water.mp4'),'-filter_complex',';'.join(fc),'-map','[mix]','-t',f'{total:.3f}','-ar','48000','-ac','2',str(premix)]
subprocess.run(cmd,check=True)
r=subprocess.run(['ffmpeg','-i',str(premix),'-af','loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True)
meas=json.loads(re.search(r'\{[^{}]*"input_i"[^{}]*\}',r.stderr,re.S).group(0)); print('premix',meas,flush=True)
ln=(f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={meas['input_i']}:measured_TP={meas['input_tp']}:measured_LRA={meas['input_lra']}:measured_thresh={meas['input_thresh']}:offset={meas['target_offset']}:linear=true")
out=EP/'ep09-voice-mix-pixabay-20261230.mp3'
subprocess.run(['ffmpeg','-v','error','-y','-i',str(premix),'-af',ln+f",aresample=48000,atrim=0:{total:.3f}",'-c:a','libmp3lame','-b:a','192k','-ar','48000','-ac','2',str(out)],check=True)
sample=EP/'ep09-sample30-pixabay-20261230.mp3'
subprocess.run(['ffmpeg','-v','error','-y','-i',str(out),'-t','30','-af','afade=t=out:st=29.5:d=0.5','-c:a','libmp3lame','-b:a','192k',str(sample)],check=True)
print('DONE',out,sample,total,bounds)
