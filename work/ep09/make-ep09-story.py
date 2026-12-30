#!/usr/bin/env python3
# ep09 story plan/speech 生成: 19幕微动(无缝循环),逐句字幕,water outro,chapters=[],fx=1仅第一幕
import hashlib,json,shutil,subprocess,math,re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]; YR=ROOT/'Yuange-Remotion'; EP=ROOT/'work/ep09'
meta=json.loads((EP/'ep09-timestamps-20261230.json').read_text()); segs=meta['segments']
PROTECT=['财富认知局','现金流']
HOT=[]
import glob as _g
_builds=sorted(_g.glob(str(YR/'out/ep09/build-*/story.json')))
if _builds:
    _subs=json.loads(Path(_builds[-1]).read_text())['subtitles']
    _pal=['#42D6CE','#4DA3FF','#7CFC98','#C792EA','#FF6B6B','#FF7EB6','#FF9F43','#FFD23F']
    _kw=['钱很重要','借钱','真相','利息','信用','面子','关系','风险','清醒','认知','财富','担保','逾期','催收','借条','抵押','现金流','债务','人情','底线','拒绝','周转','翻身','代价','教训','醒悟','财富认知局','合同','亲戚','朋友','收入','生意','投资','亏损','机会','成本','帮忙','千万','本质','记住','本金']
    _seen=set()
    for _i,_sub in enumerate(_subs):
        _t=_sub['text']; _w=next((k for k in _kw if k in _t),None)
        if not _w:
            _m=len(_t)//2; _w=_t[max(0,_m-1):_m+2]
        if _w in _seen: continue
        _seen.add(_w); HOT.append({'word':_w,'color':_pal[len(HOT)%len(_pal)]})
def split_seg(s):
    t=s['text']; n=max(1,round(len(t)/2)); base=len(t)//n; rem=len(t)%n; parts=[]; i=0
    for k in range(n):
        sz=base+(1 if k<rem else 0); parts.append(t[i:i+sz]); i+=sz
    return parts
units=[]; first_unit={}
for s in segs:
    first_unit[s['n']]=len(units)
    parts=split_seg(s); total=len(s['text']); t0=s['start']; dur=s['end']-s['start']; acc=0
    for p in parts:
        st=t0+dur*acc/total; acc+=len(p); en=t0+dur*acc/total
        units.append({'start':round(st,3),'end':round(en,3),'text':p})
# audio + motions into public
pub=YR/'public/episodes/ep09'; pub.mkdir(parents=True,exist_ok=True)
audio_src=EP/'ep09-voice-bgm-nowater-20261230.mp3'
if not audio_src.exists():
    _pre=Path('/tmp/ep09-premix-pixabay.wav')
    if _pre.exists():
        _r=subprocess.run(['ffmpeg','-i',str(_pre),'-af','loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True)
        _meas=json.loads(re.search(r'\{[^{}]*"input_i"[^{}]*\}',_r.stderr,re.S).group(0))
        _ln=f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={_meas['input_i']}:measured_TP={_meas['input_tp']}:measured_LRA={_meas['input_lra']}:measured_thresh={_meas['input_thresh']}:offset={_meas['target_offset']}:linear=true,aresample=48000,atrim=0:224.16"
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(_pre),'-af',_ln,'-c:a','libmp3lame','-b:a','192k','-ar','48000','-ac','2',str(audio_src)],check=True)
    else:
        audio_src=EP/'ep09-voice-mix-pixabay-20261230.mp3'
shutil.copy(audio_src,pub/'audio.mp3')
for i in range(1,20): shutil.copy(EP/f'{i:02d}-motion-5s.mp4',pub/f'{i:02d}-motion-5s.mp4')
sha=hashlib.sha256((pub/'audio.mp3').read_bytes()).hexdigest()
(YR/'episodes/ep09').mkdir(parents=True,exist_ok=True)
(YR/'episodes/ep09/speech.json').write_text(json.dumps({'source':'tts','audioSha256':sha,'units':units},ensure_ascii=False,indent=1))
bounds=[0,11,24,38,44,55,65,82,96,108,123,135,145,158,168,180,191,201,213]
scenes=[]; bound_segs=[segs[0]]+[min(segs,key=lambda s:abs(s['start']-b)) for b in bounds[1:]]
for i,seg in enumerate(bound_segs):
    end=bound_segs[i+1]['start'] if i<18 else 218.312
    dur=end-seg['start']
    loop=pub/f'{i+1:02d}-loop.mp4'
    if not loop.exists(): subprocess.run(['ffmpeg','-v','error','-y','-stream_loop','-1','-i',str(EP/f'{i+1:02d}-motion-5s.mp4'),'-t',str(math.ceil(dur)+1),'-an','-c:v','libx264','-pix_fmt','yuv420p',str(loop)],check=True)
    scenes.append({'type':'micro','fx':1 if i==0 else 0,'src':f'episodes/ep09/{i+1:02d}-loop.mp4','unit':first_unit[seg['n']]})
    print(i+1,'seg',seg['n'],'start',seg['start'],'dur',round(dur,2),seg['text'])
plan={'text':''.join(s['text'] for s in segs),'audioSrc':'episodes/ep09/audio.mp3','durationInSeconds':224.16,'scenes':scenes,'outro':'water','chapters':[],'brand':'财富认知局','notice':'本视频为认知分享，不构成投资建议','showRec':True,'protect':PROTECT,'hot':HOT}
(YR/'episodes/ep09/plan.json').write_text(json.dumps(plan,ensure_ascii=False,indent=1))
print('units',len(units),'speechEnd seg155 end',segs[-1]['end'],'sha',sha[:12])
