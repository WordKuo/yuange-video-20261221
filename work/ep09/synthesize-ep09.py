#!/usr/bin/env python3
# ep09 云健配音混音: zh-CN-YunjianNeural, pitch +0Hz, 逐句合成, 句间0.08s(砸点0.24s)
# 无 ref-turn 咔嚓(源哥2026-12-30补充:开口咔嚓他自己配),配音0.00s直接进
# BGM 分段弦乐(Run Amok/Clash Defiant/Volatile Reaction) -12dB垫底+侧链压低,段间1.2s交叉淡化
# 结尾流水 outro: closing-water.mp4 音频,锚点「好了这里是财富认知局」段起,音量25%,说完即停
import asyncio, json, re, subprocess, sys, wave
from pathlib import Path
import edge_tts
ROOT=Path(__file__).resolve().parents[2]
EP=ROOT/'work/ep09'
VOICE='zh-CN-YunjianNeural'
SMASH=['真相','千万','本质','记住','而是清醒','高风险行为','别轻易借钱','好了这里是财富认知局','不是冷漠']
def parse():
    segs=[]
    for l in (EP/'script-clean-20261230.md').read_text().splitlines():
        m=re.match(r'(\d+)\. \[([0-9.]+)-([0-9.]+)s\] (.+)',l)
        if m: segs.append({'n':int(m.group(1)),'orig_start':float(m.group(2)),'orig_end':float(m.group(3)),'text':m.group(4).strip()})
    assert len(segs)==155, len(segs)
    return segs
def dur(p):
    return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(p)]))
async def synth(segs,rate):
    d=Path(f'/tmp/ep09seg-{rate}'); d.mkdir(exist_ok=True)
    sem=asyncio.Semaphore(8)
    async def one(s):
        mp3=d/f"{s['n']:03d}.mp3"; wav=d/f"{s['n']:03d}.wav"
        if not mp3.exists() or mp3.stat().st_size<1000:
            async with sem:
                for a in range(4):
                    try:
                        await edge_tts.Communicate(s['text'],VOICE,rate=f'+{rate}%',pitch='+0Hz').save(str(mp3)); break
                    except Exception as e:
                        if a==3: raise
                        await asyncio.sleep(2+a*2)
        if not wav.exists():
            subprocess.run(['ffmpeg','-v','error','-y','-i',str(mp3),'-af','silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.01,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.01,areverse','-ar','48000','-ac','1',str(wav)],check=True)
        s['wav']=str(wav); s['dur']=dur(wav)
    await asyncio.gather(*[one(s) for s in segs])
    return segs
def gap_after(s):
    if s['n']==151: return 0.30
    return 0.24 if any(k in s['text'] for k in SMASH) else 0.08
async def main():
    mode=sys.argv[1] if len(sys.argv)>1 else 'calib'
    segs=parse(); chars=sum(len(s['text']) for s in segs)
    if mode=='calib':
        for rate in [10,15,20]:
            ss=await synth([dict(s) for s in segs[:24]],rate)
            sp=sum(s['dur'] for s in ss); ch=sum(len(s['text']) for s in ss)
            gaps=sum(gap_after(s) for s in ss[:-1])
            print(f"rate=+{rate}% chars={ch} speech={sp:.2f}s speech_cpm={ch/sp*60:.0f} with_gaps_cpm={ch/(sp+gaps)*60:.0f} est_total={chars/(ch/(sp+gaps)):.1f}s",flush=True)
        return
    rate=int(sys.argv[2])
    segs=await synth(segs,rate)
    t=0.0; frames=[]
    for i,s in enumerate(segs):
        s['start']=round(t,3); t+=s['dur']; s['end']=round(t,3)
        s['gap_after']=gap_after(s) if i<len(segs)-1 else 0.0
        t+=s['gap_after']
    total=segs[-1]['end']
    voice_wav=Path('/tmp/ep09-voice.wav')
    with wave.open(str(voice_wav),'wb') as out:
        out.setnchannels(1); out.setsampwidth(2); out.setframerate(48000)
        for s in segs:
            with wave.open(s['wav']) as w: out.writeframes(w.readframes(w.getnframes()))
            if s['gap_after']: out.writeframes(b'\x00\x00'*int(48000*s['gap_after']))
    # BGM boundaries at segment starts nearest thirds
    starts=[s['start'] for s in segs]
    b1=min(starts,key=lambda x:abs(x-total/3)); b2=min(starts,key=lambda x:abs(x-total*2/3))
    tracks=[ROOT/'work/ep07/audio/bgm/Run%20Amok.mp3',ROOT/'work/ep07/audio/bgm/Clash%20Defiant.mp3',ROOT/'work/ep07/audio/bgm/Volatile%20Reaction.mp3']
    bounds=[0.0,b1,b2,total]
    anchor=[s for s in segs if '好了这里是财富认知局' in s['text']][0]
    span=total-anchor['start']; atempo=min(1.0,5.0/span)
    print(f"rate=+{rate}% total={total:.2f}s chars={chars} cpm={chars/total*60:.1f} bgm_bounds={bounds} water_anchor_seg={anchor['n']} start={anchor['start']} span={span:.2f} atempo={atempo:.3f}",flush=True)
    fc=[]
    for i in range(3):
        d=bounds[i+1]-bounds[i]+(1.2 if i<2 else 0)
        fade_in=f"afade=t=in:st=0:d={0.3 if i==0 else 1.2},"
        fade_out=f"afade=t=out:st={d-1.2:.3f}:d=1.2," if i<2 else f"afade=t=out:st={max(0,d-0.4):.3f}:d=0.4,"
        fc.append(f"[{i+1}:a]atrim=0:{d:.3f},asetpts=PTS-STARTPTS,aresample=48000,volume=-12dB,{fade_in}{fade_out}adelay={int(bounds[i]*1000)}|{int(bounds[i]*1000)}[bg{i}]")
    fc.append('[bg0][bg1][bg2]amix=inputs=3:normalize=0[bgm]')
    fc.append('[0:a]aresample=48000,pan=stereo|c0=c0|c1=c0,asplit=2[voice][vkey]')
    fc.append('[bgm][vkey]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350:makeup=1[bgduck]')
    fc.append(f"[4:a]atrim=0:5,asetpts=PTS-STARTPTS,aresample=48000,atempo={atempo:.4f},atrim=0:{span:.3f},volume=0.25,afade=t=in:st=0:d=0.2,afade=t=out:st={max(0,span-0.15):.3f}:d=0.15,adelay={int(anchor['start']*1000)}|{int(anchor['start']*1000)}[water]")
    fc.append('[voice][bgduck][water]amix=inputs=3:normalize=0,alimiter=limit=0.95[mix]')
    premix=Path('/tmp/ep09-premix.wav')
    cmd=['ffmpeg','-v','error','-y','-i',str(voice_wav)]
    for tr in tracks: cmd+=['-i',str(tr)]
    cmd+=['-i',str(ROOT/'Yuange-Remotion/public/cognition/ep08-motion/closing-water.mp4'),'-filter_complex',';'.join(fc),'-map','[mix]','-t',f'{total:.3f}','-ar','48000','-ac','2',str(premix)]
    subprocess.run(cmd,check=True)
    # loudnorm two-pass to -14 LUFS
    r=subprocess.run(['ffmpeg','-i',str(premix),'-af','loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True)
    m=re.search(r'\{[^{}]*"input_i"[^{}]*\}',r.stderr,re.S); meas=json.loads(m.group(0))
    print('premix loudnorm meas',meas,flush=True)
    ln=(f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={meas['input_i']}:measured_TP={meas['input_tp']}:"
        f"measured_LRA={meas['input_lra']}:measured_thresh={meas['input_thresh']}:offset={meas['target_offset']}:linear=true")
    out_mp3=EP/'ep09-voice-mix-20261230.mp3'
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(premix),'-af',ln+f",aresample=48000,atrim=0:{total:.3f}",'-c:a','libmp3lame','-b:a','192k','-ar','48000','-ac','2',str(out_mp3)],check=True)
    meta={'voice':VOICE,'rate':f'+{rate}%','pitch':'+0Hz','ref_turn':'none (per 2026-12-30 supplement, voice starts at 0.00s)','total_duration':round(total,3),'chars':chars,'cpm':round(chars/total*60,1),'bgm':{'tracks':[t.name for t in tracks],'bounds':bounds,'gain':'-12dB + sidechain ducking','crossfade_s':1.2},'water_outro':{'anchor_segment':anchor['n'],'start':anchor['start'],'volume':0.25,'ends_at':round(total,3)},'loudnorm_target':'-14 LUFS TP -1.5','segments':[{k:s[k] for k in ('n','start','end','gap_after','text')} for s in segs]}
    (EP/'ep09-timestamps-20261230.json').write_text(json.dumps(meta,ensure_ascii=False,indent=1))
    lines=[f"# ep09 逐句时间戳 (云健 {VOICE} rate=+{rate}% pitch=+0Hz, 无咔嚓配音0.00s进)",f"总时长 {total:.2f}s, {chars}字, {chars/total*60:.1f}字/分; BGM分段弦乐-12dB bounds={bounds}; 流水outro seg{anchor['n']}@{anchor['start']}s音量25%至{total:.2f}s停",'']
    lines+=[f"{s['n']}. [{s['start']:.2f}-{s['end']:.2f}s] {s['text']}" for s in segs]
    (EP/'ep09-timestamps-20261230.md').write_text('\n'.join(lines)+'\n')
    print('DONE',out_mp3,total)
asyncio.run(main())
