(()=>{
const $=s=>document.querySelector(s),d=window.story,S=d.scenes,range=$('input'),stage=$('#stage'),view=$('#view'),title=$('#title'),bg=$('#back'),fg=$('#front'),cap=$('#caption span')
const clamp=x=>Math.max(0,Math.min(x,1)),pad=x=>String(x).padStart(2,'0'),fmt=x=>Math.floor(x/60)+':'+pad(Math.floor(x%60))
const FX=+new URLSearchParams(location.search).get('fx')||1
let t=0,idx=-1,bgI=-1,run=false,at=0,fx=true,ac,an,bins,hit=false,raf
if(d.voice)$("small").textContent="空格播放或暂停　·　左右键切镜";const voice=d.voice?new Audio(d.voice):null
function resize(){let k=Math.min(view.clientWidth/1920,view.clientHeight/1080);stage.style.transform='translate('+((view.clientWidth-1920*k)/2)+'px,'+((view.clientHeight-1080*k)/2)+'px) scale('+k+')'}
new ResizeObserver(resize).observe(view);resize()
S.forEach(sc=>{const im=new Image();im.src=sc.image;im.decode&&im.decode().catch(()=>{})});cap.parentElement.style.display='none';range.max=d.duration;$('#notice').textContent=d.notice

const PAGES=[[["只有想翻身的人","gold"],["才会刷到这条","fade"],["先别划走","right"],["这十件事","gold"],["件件决定你十年后","chars"],["过什么日子","fade"],["不是天赋不是本金","right"],["也不是运气","left"],["是你每天","chars"],["把时间花在了哪里","fade"],["听完你自己数一数","right"],["你做到了几件","left"]],[["第一现金","smash"],["先给自己留一笔现金","gold"],["工资一到先存五百","right"],["剩下的再花","left"],["这笔钱买的不是","chars"],["利息是底气","gold"],["遇到事的时候","right"],["你不用低头","left"],["手里有粮心里才不慌","chars"]],[["第二形象","smash"],["把自己收拾干净","gold"],["不用贵干净合身","gold"],["没异味就够了","chars"],["别人认识你","fade"],["第一眼看的就是这个","right"],["形象顺了","gold"],["很多门会自己开","chars"],["你对自己的态度","fade"],["别人都看得见","right"]],[["第三环境","smash"],["把身边清理一遍","chars"],["房间乱心就乱","fade"],["退掉只会消耗你的群","right"],["推掉没意义的饭局","left"],["你身边是什么人","chars"],["你慢慢就会变成什么人","fade"],["环境对了努力才不白费","gold"]],[["第四身体","smash"],["身体要定期维护","gold"],["一周动三次","fade"],["每次一小时","right"],["跑步也行拉伸也行","left"],["出一身汗","chars"],["脑子里的缓存就清了","fade"],["身体垮了什么都得停","gold"]],[["第五清晨","smash"],["每天早起一小时","chars"],["不刷手机","fade"],["读书写字学点东西","right"],["一年下来","left"],["就是三百多个小时","chars"],["很多人就是输在","fade"],["这一个小时上","right"],["清晨赢了","gold"],["一天就赢了一半","chars"]],[["第六认知","smash"],["每年认真读十几本书","right"],["不读爽文","left"],["读能改变你","chars"],["想法框架的","fade"],["认知差说到底","gold"],["是信息差加判断差","left"],["框架变了看同一件事","chars"],["结论就变了","fade"],["脑子升级了","right"],["赚钱的方式才会升级","left"]],[["第七见识","smash"],["每年去一个","fade"],["没去过的地方","right"],["不用远待两天","left"],["看看别人怎么生活","chars"],["见过不同的活法","fade"],["你才知道自己","right"],["还有别的选法","left"],["眼界就是这么撑大的","gold"],["人赚不到自己","fade"],["没见过的钱","right"]],[["第八财商","smash"],["把基本的财商补上","gold"],["分清什么是资产","gold"],["什么是负债","gold"],["资产是往口袋里放钱的","gold"],["负债是往外掏钱的","gold"],["别只靠卖时间换钱","fade"],["要让钱也干点活","right"],["不懂钱的规律","left"],["钱就留不住","chars"]],[["第九睡眠","smash"],["睡够七到八小时","right"],["熬夜硬撑","left"],["撑出来的是低效率","chars"],["睡好了第二天","fade"],["脑子才转得动","right"],["睡眠不是浪费时间","gold"],["是给大脑充电","chars"],["休息好了才有力气翻身","gold"]],[["第十心态","smash"],["遇到事先复盘别先抱怨","gold"],["慢一点没关系","chars"],["方向对就行","fade"],["能接受现在的自己","right"],["才有力气变成","left"],["更好的自己","chars"],["心态稳了路才走得远","gold"],["这十件事","gold"],["拼的从来不是","left"],["爆发是复利","gold"]],[["不用十件一起上","fade"],["今天先选一件坚持下去","gold"],["我自己先从存钱","left"],["和早睡开始","chars"],["你打算先从哪一件开始","fade"],["评论里聊聊","right"]]]

const PAGE_TIMES=S.map((s,si)=>{
 const queue=(PAGES[si]||[]).slice(),out=[]
 s.cues.forEach((cue,ci)=>{
  const stripped=cue[1].replace(/[，。！？、；：,.!?;:]/g,'')
  const punct=new Set();let cnt=0
  for(const ch of cue[1]){if(/[，。！？、；：,.!?;:]/.test(ch))punct.add(cnt);else cnt++}
  const mine=[];let got=0
  while(queue.length&&got<stripped.length){const p=queue.shift();mine.push(p);got+=p[0].length}
  const next=s.cues[ci+1]?.[0]
  const speakEnd=next!=null?next-.1:(S[si+1]?S[si+1].start+.35:d.duration-2.03)
  let pos=0;const weights=mine.map(p=>{pos+=p[0].length;return p[0].length+(punct.has(pos)&&pos<stripped.length?1.1:0)})
  const total=weights.reduce((a,b)=>a+b,0)||1;let acc=cue[0]
  mine.forEach((p,j)=>{const dur=Math.max(.12,(speakEnd-cue[0])*weights[j]/total);out.push({start:acc,end:acc+dur,text:p[0],anim:p[1]});acc+=dur})
 })
 return out
})
function updateFooter(i){}
if(PAGE_TIMES[0]&&PAGE_TIMES[0][0])PAGE_TIMES[0][0].start=0.21
const btns=S.map((s,i)=>{let b=$('nav').appendChild(document.createElement('button'));b.textContent=i===0?'引言':i===S.length-1?'结尾':pad(i);b.title=s.lead+s.key;b.onclick=()=>seek(s.start);return b})
function initAudio(){
 if(!window.AudioContext)return
 if(!ac){ac=new AudioContext();if(voice){an=ac.createAnalyser();an.fftSize=256;bins=new Uint8Array(an.frequencyBinCount);ac.createMediaElementSource(voice).connect(an).connect(ac.destination)}}
 ac.resume()
}
function sound(low){
 if(!fx||!ac)return
 let n=ac.currentTime,l=low?.26:.34,g=ac.createGain(),osc
 if(low){osc=ac.createOscillator();osc.frequency.setValueAtTime(132,n);osc.frequency.exponentialRampToValueAtTime(39,n+l)}
 else{let b=ac.createBuffer(1,Math.floor(ac.sampleRate*l),ac.sampleRate);let arr=b.getChannelData(0);for(let i=0;i<arr.length;i++)arr[i]=Math.random()*2-1
 osc=ac.createBufferSource();osc.buffer=b;let f=ac.createBiquadFilter();f.type='bandpass';f.frequency.setValueAtTime(260,n);f.frequency.exponentialRampToValueAtTime(2500,n+l);osc.connect(f);f.connect(g)}
 if(low)osc.connect(g)
 g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(low?.32:.13,n+(low?.01:.15));g.gain.exponentialRampToValueAtTime(.0001,n+l);g.connect(ac.destination);osc.start();osc.stop(n+l)
}
const intro=$('#intro'),paint=createIntro(intro)
const fg2=fg.cloneNode();fg2.id='front2';fg2.style.cssText='position:absolute;background-position:center;background-size:cover';fg.after(fg2);fg2.hidden=true
let lastTime=-1
function draw(audible=false){
 const i=S.findLastIndex(s=>t>=s.start),s=S[i],u=t-s.start,len=(S[i+1]?.start??d.duration)-s.start,p=clamp(u/len),red=s.style==='red',inset=s.style==='inset'
 if(idx!==i){
 idx=i;hit=false;if(audible)sound(false)
 btns.forEach((b,j)=>b.classList.toggle('on',i===j))
 }
 if(bgI!==i&&(i===0||u>=.05)){bgI=i;bg.style.backgroundImage=fg.style.backgroundImage='url('+JSON.stringify(s.image)+')';fg.hidden=false}
 // 每幕两层动画(?fx=1/2/3/5,fx4圆形已去掉):毛玻璃背景+前景图小窗,展开全屏平滑无闪白;人不动
 const fl=$('#flash');fl.style.background='#fff0b8'
 const enter=clamp(u/.9),ee=1-(1-enter)**3
 const expand=clamp((u-2.4)/.9),ex=expand<.5?2*expand*expand:1-((-2*expand+2)**2)/2
 fg.hidden=false;fg2.hidden=true
 fl.style.opacity=0
 fg.style.filter='brightness(1)'
 fg.style.opacity=1
 bg.style.opacity=1
 bg.style.filter='blur('+(20*(1-ex))+'px) grayscale('+(.6*(1-ex))+') brightness('+(.72+.28*ex)+')'
 fg.style.boxShadow='0 18px '+(70*(1-ex)+10)+'px rgba(0,0,0,'+(.75*(1-ex))+')'
 fg.style.border='2px solid rgba(255,255,255,'+(.38*(1-ex))+')'
 fg.style.clipPath=''
 fg.style.inset=(9*(1-ex))+'% '+(13*(1-ex))+'%'
 if(FX===2){ // 对向滑入反向:毛玻璃右→左,前景左→右
  bg.style.transform='translateX('+(100*(1-ee))+'%) scale(1.06)'
  fg.style.transform='translateX('+(-130*(1-ee))+'%)'
 }else if(FX===3){ // 上下对向:毛玻璃上→下,前景下→上
  bg.style.transform='translateY('+(-100*(1-ee))+'%) scale(1.06)'
  fg.style.transform='translateY('+(130*(1-ee))+'%)'
 }else if(FX===5){ // 前景倾斜卡片翻正落定,毛玻璃同步滑入
  bg.style.transform='translateX('+(-100*(1-ee))+'%) scale(1.06)'
  fg.style.transform='perspective(1400px) translateX('+(70*(1-ee))+'%) rotateY('+(38*(1-ee))+'deg) rotate('+(-6*(1-ee))+'deg) scale('+(.92+.08*ee)+')'
 }else{ // fx1 基准:毛玻璃左→右,前景右→左
  bg.style.transform='translateX('+(-100*(1-ee))+'%) scale(1.06)'
  fg.style.transform='translateX('+(130*(1-ee))+'%)'
 }
 const opening=i===0&&d.animatedIntro
 intro.hidden=!opening
 if(opening){
 paint(u)
 if(audible){for(const a of [.58,2.04,3.14])if(lastTime<a&&t>=a)sound(a>3)}
 $('#flash').style.opacity=0
 title.style.flexWrap='wrap';title.style.alignContent='center'
 Array.from(title.children).forEach((el,k)=>{
 const second=k>=s.lead.length,q=clamp((u-(second?3.15:.07))/.27)
 el.style.color=second?'#ff493c':'#ffda42';el.style.opacity=q
 el.style.transform='translateY('+(second?87:5-90*easeIn(u))+ 'px) scale('+(1+.42*(1-q)**3)+')'
 el.style.position='absolute';el.style.left=(960+((second?k-s.lead.length:k)-(second?s.key:s.lead).length/2)*parseFloat(title.style.fontSize))+'px'
 })
 }else title.style.flexWrap='wrap'
 lastTime=t
 document.documentElement.style.setProperty('--recop',(0.15+0.85*(0.5-0.5*Math.cos(Math.PI*t))).toFixed(3))
 function easeIn(v){return clamp((v-3.04)/.32)}
 const page=PAGE_TIMES[i].findLast(pg=>t>=pg.start)
 let text=page?page.text:'',pageStart=page?page.start:0,anim=page?page.anim:'fade'
 text=text.replace(/[，。！？、；：,.!?;:""''《》【】（）()…—·]/g,'')
 if(title.dataset.value!==text){title.dataset.value=text;title.replaceChildren()
  title.style.cssText='position:absolute;top:280px;left:0;width:100%;height:520px;display:flex;align-items:center;align-content:center;justify-content:center;flex-wrap:nowrap;text-align:center;font-family:"Noto Serif SC Black","Noto Serif SC","Songti SC",serif;font-weight:900;font-variation-settings:"wght" 900;letter-spacing:2px;line-height:1.3;padding:0 120px;box-sizing:border-box;text-shadow:0 5px 18px #000d,0 2px 4px #000b;-webkit-text-stroke:2px rgba(60,30,0,.45)'
  const L=text.length;title.style.fontSize=(L<=5?166:L<=7?147:L<=9?128:112)+'px'
  const kws=[s.key,'翻身','现金','十件事','投资','底气','干净','一小时','认知差','眼界','资产','负债','睡眠','复盘','复利','注意力','坚持','努力','维护','清晨','财商','心态','形象','环境','身体','现金'].filter(k=>k&&text.includes(k))
  let pos=0;const marks=[]
  kws.forEach(k=>{let j=text.indexOf(k);while(j>=0){marks.push([j,j+k.length]);j=text.indexOf(k,j+1)}})
  Array.from(text).forEach((c,j)=>{let a=title.appendChild(document.createElement('i'));a.textContent=c;const hot=marks.some(m=>j>=m[0]&&j<m[1]);a.dataset.hot=hot?'1':'';a.style.color=hot?'#ffda63':'#fffdf6';if(hot){a.style.fontSize='1.42em';a.style.margin='0 .07em'}})
 }
 const age=Math.max(0,t-pageStart),ease=x=>1-(1-clamp(x))**3
 let op=text?1:0,tx=0,ty=0,sc=1
 if(anim==='smash'){const q=clamp(age/.34),back=1+2.2*(q-1)**3+1.2*(q-1)**2;sc=1+.6*(1-back);op=clamp(age/.07);if(age<.42){tx=Math.sin(age*95)*(1-q)*7;ty=Math.cos(age*83)*(1-q)*5}}
 else if(anim==='left'){const q=ease(age/.38);tx=-460*(1-q);op=q}
 else if(anim==='right'){const q=ease(age/.38);tx=460*(1-q);op=q}
 else if(anim==='fade'){const q=ease(age/.42);ty=34*(1-q);op=q}
 else if(anim==='gold'){const q=ease(age/.34);ty=18*(1-q);sc=.96+.04*q;op=q}
 else if(anim==='chars'){op=1}
 if(i===0){const amp=pageStart<1?.25:.12,q2=ease(age/.34);title.style.opacity=text?1:0;title.style.transform='translate('+(age<.4?Math.sin(age*95)*(1-q2)*8:0)+'px,'+(age<.4?Math.cos(age*83)*(1-q2)*6:0)+'px) scale('+(1+amp*(1-q2))+')'}else{title.style.opacity=op;title.style.transform='translate('+tx+'px,'+ty+'px) scale('+sc+')'}
 Array.from(title.children).forEach((el,j)=>{
  if(i===0){const q=clamp((age-j*.055)/.27);el.style.opacity=q;el.style.transform='translateY('+(-14*(1-q))+'px) scale('+(1+.42*(1-q)**3)+')';el.style.textShadow=''}
  else if(anim==='chars'){const q=ease((age-j*.06)/.26);el.style.opacity=q;el.style.transform='translateY('+(26*(1-q))+'px)';el.style.textShadow=''}
  else if(anim==='gold'&&el.dataset.hot){const q=clamp(age/.5),b=Math.sin(q*Math.PI);el.style.opacity=1;el.style.transform='translateY('+(-8*b)+'px) scale('+(1+.07*b)+')';el.style.textShadow='0 0 '+(16*b)+'px #ffda63,0 5px 18px #000d'}
  else{el.style.opacity=1;el.style.transform='';el.style.textShadow=''}
 })
 updateFooter(i)
 range.value=t;$('time').textContent=fmt(t)+' / '+fmt(d.duration)
}
function seek(v){t=Math.min(d.duration,Math.max(0,v));at=performance.now()-t*1000;if(voice)voice.currentTime=t;draw()}
function pause(){run=false;cancelAnimationFrame(raf);voice?.pause();$('#play').textContent='播放'}
function tick(){if(!run)return;t=Math.min(d.duration,voice?voice.currentTime:(performance.now()-at)/1000);draw(true);if(t>=d.duration||voice?.ended)pause();else raf=requestAnimationFrame(tick)}
function toggle(){if(run)return pause();if(t>=d.duration||voice?.ended)seek(0);initAudio();if(t===0)sound(false);run=true;at=performance.now()-t*1000;voice?.play().catch(()=>{pause();$('small').textContent='配音加载失败，请检查文件路径。'});$('#play').textContent='暂停';tick()}
$('#sound').onclick=()=>{$('#sound').textContent=(fx=!fx)?'音效开':'音效关'}
$('#play').onclick=view.onclick=toggle;range.oninput=()=>seek(+range.value)
$('#full').onclick=()=>view.requestFullscreen?.()
document.onkeydown=e=>{if(e.code==='Space'){e.preventDefault();toggle()}if(e.key.startsWith('Arrow')&&e.target!==range)seek(S[idx+(e.key==='ArrowRight'?1:-1)]?.start??t)}
window.seekTo=seek;draw()
})()
