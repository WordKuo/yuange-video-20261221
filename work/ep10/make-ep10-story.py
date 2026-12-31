import json,glob,hashlib,math,os,shutil,subprocess
R=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
Y=os.path.join(R,'Yuange-Remotion');W=os.path.join(R,'work/ep10')
segs=json.load(open(glob.glob(os.path.join(W,'script-clean-*.json'))[0]))
for s in segs: s['t']=s['t'].replace(' ','')
assert len(segs)==179 and segs[-1]['t']=='好了这里是财富认知局'
SC=258.79/segs[-1]['e'];END=258.79;text=''.join(s['t'] for s in segs)
ct=[];bounds=[];pos=0
for s in segs:
 bounds.append(pos);n=len(s['t'])
 ct+=[(s['s']+(s['e']-s['s'])*i/n)*SC for i in range(n)];pos+=n
ct.append(258.79)
HOT=['未来十年','一大批富豪','财务自由','第一桶金','执行地图','三个阶段','第一阶段','第二阶段','第三阶段','财富认知局','现金流','资产配置','复利','时间杠杆','认知差','信息差','执行力','普通人','赚钱','风口','红利','杠杆','资产','收入','机会','长期主义']
HOT=[h for h in HOT if h in text];PROT=list(dict.fromkeys(HOT+['好了这里是财富认知局']))
forced=set(bounds[i] for i in range(0,180,9))|{bounds[-1],len(text)};segset=set(bounds)
N=len(text);dp=[1e18]*(N+1);dp[0]=0;pre=[-1]*(N+1)
part=set('的了是就都也而把被给让在到从和与或但却吗呢吧啊')
starts=('因为','所以','但是','如果','只要','其实','真正','未来','现在','第一','第二','第三','最后','然后','同时','而且','不是','没有','可以','需要','必须','不要','一定','已经','开始','通过','普通','赚钱','财富')
occ=[]
for p in PROT:
 a=text.find(p)
 while a>=0: occ.append((a,a+len(p)));a=text.find(p,a+1)
for i in range(N):
 if dp[i]>1e17: continue
 for L in range(4,11):
  j=i+L
  if j>N or any(i<k<j for k in forced): continue
  c=abs(L-7)*1.2-(6 if j in segset else 0)-(2 if j<N and text[j-1] in part else 0)-(2 if text[j:j+2] in starts else 0)
  c+=30*sum(1 for a,b in occ if a<j<b or a<i<b)
  if dp[i]+c<dp[j]: dp[j]=dp[i]+c;pre[j]=i
spans=[];j=N
while j>0: i=pre[j];spans.append((i,j));j=i
spans.reverse();units=[{'start':round(ct[i],3),'end':round(ct[j],3),'text':text[i:j]} for i,j in spans]
assert all(4<=len(u['text'])<=10 for u in units)
pub=os.path.join(Y,'public/episodes/ep10');os.makedirs(pub,exist_ok=True);os.makedirs(os.path.join(Y,'episodes/ep10'),exist_ok=True)
A='/tmp/ep10-voice-huan.mp3'
for d in [os.path.join(pub,'ep10-voice-huan.mp3'),os.path.join(W,'ep10-voice-huan.mp3')]: shutil.copy(A,d)
sha=hashlib.sha256(open(A,'rb').read()).hexdigest()
bs=list(range(0,180,9));ua={i:k for k,(i,j) in enumerate(spans)};scenes=[]
for x,b in enumerate(bs):
 st=segs[b]['s']*SC;en=(segs[bs[x+1]]['s']*SC if x+1<len(bs) else segs[-1]['s']*SC)
 src=os.path.join(W,f'{x+1:02d}-motion-5s.mp4');shutil.copy(src,os.path.join(pub,f'{x+1:02d}-motion-5s.mp4'))
 sar=subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries','stream=sample_aspect_ratio','-of','csv=p=0',src]).decode().strip()
 codec=['-c','copy'] if sar in ('1:1','N/A') else ['-vf','setsar=1','-c:v','libx264','-crf','18','-preset','veryfast','-an']
 subprocess.run(['ffmpeg','-v','error','-y','-stream_loop','-1','-i',src,'-t',str(math.ceil(en-st)+1)]+codec+[os.path.join(pub,f'{x+1:02d}-loop.mp4')],check=True)
 scenes.append({'type':'micro','fx':1 if x==0 else 0,'src':f'episodes/ep10/{x+1:02d}-loop.mp4','unit':ua[bounds[b]]})
cols=['#FFD166','#7BDFF2','#F7A8B8','#B2F7A5','#FFB703','#90E0EF']
plan={'text':text,'audioSrc':'episodes/ep10/ep10-voice-huan.mp3','durationInSeconds':END,'scenes':scenes,'outro':'water','chapters':[],'brand':'财富认知局','notice':'内容仅供参考，不构成投资建议','showRec':True,'protect':PROT,'hot':[{'word':w,'color':cols[i%6]} for i,w in enumerate(HOT)]}
speech={'source':'forced','audioSha256':sha,'units':units}
for n,o in [('plan',plan),('speech',speech)]:
 json.dump(o,open(os.path.join(Y,f'episodes/ep10/{n}.json'),'w'),ensure_ascii=False,indent=2)
 json.dump(o,open(os.path.join(W,f'ep10-{n}-20261231.json'),'w'),ensure_ascii=False,indent=2)
print('segs',len(segs),'scale',round(SC,6),'units',len(units),'scenes',len(scenes),'hot',HOT)
print(units[:6]);print(units[-3:])
# build: cd Yuange-Remotion && npm run story:plan -- build ep10; then set story.speechEnd=258.197 (silencedetect -45dB tail start) in episodes/ep10/story.json and work copy; npm run story -- check episodes/ep10/story.json
