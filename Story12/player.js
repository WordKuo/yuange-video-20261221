(()=>{
const $=s=>document.querySelector(s),d=window.story,S=d.scenes,range=$('input'),stage=$('#stage'),view=$('#view'),title=$('#title'),bg=$('#back'),fg=$('#front'),cap=$('#caption span')
const clamp=x=>Math.max(0,Math.min(x,1)),pad=x=>String(x).padStart(2,'0'),fmt=x=>Math.floor(x/60)+':'+pad(Math.floor(x%60))
let t=0,idx=-1,run=false,at=0,fx=true,ac,an,bins,hit=false,raf
if(d.voice)$("small").textContent="空格播放或暂停　·　左右键切镜";const voice=d.voice?new Audio(d.voice):null
function resize(){let k=Math.min(view.clientWidth/1920,view.clientHeight/1080);stage.style.transform='translate('+((view.clientWidth-1920*k)/2)+'px,'+((view.clientHeight-1080*k)/2)+'px) scale('+k+')'}
new ResizeObserver(resize).observe(view);resize()
cap.parentElement.style.display='none';range.max=d.duration;$('#brand').textContent=d.brand;$('#notice').textContent=d.notice

const PAGES=[] // subtitle pages injected per episode: [[["text","smash|gold|fade|left|right|chars"],...],...] per scene

const PAGE_TIMES=S.map((s,si)=>{
 const queue=(PAGES[si]||[]).slice(),out=[]
 s.cues.forEach((cue,ci)=>{
  const stripped=cue[1].replace(/[，。！？、；：,.!?;:]/g,'')
  const punct=new Set();let cnt=0
  for(const ch of cue[1]){if(/[，。！？、；：,.!?;:]/.test(ch))punct.add(cnt);else cnt++}
  const mine=[];let got=0
  while(queue.length&&got<stripped.length){const p=queue.shift();mine.push(p);got+=p[0].length}
  const next=s.cues[ci+1]?.[0]
  const speakEnd=next!=null?next-.28:(S[si+1]?S[si+1].start-.38:d.duration-2.03)
  let pos=0;const weights=mine.map(p=>{pos+=p[0].length;return p[0].length+(punct.has(pos)&&pos<stripped.length?1.1:0)})
  const total=weights.reduce((a,b)=>a+b,0)||1;let acc=cue[0]
  mine.forEach((p,j)=>{const dur=Math.max(.12,(speakEnd-cue[0])*weights[j]/total);out.push({start:acc,end:acc+dur,text:p[0],anim:p[1]});acc+=dur})
 })
 return out
})
const chaptersEl=$('#chapters'),foottext=$('#foottext'),progressFill=$('#progressFill')
const chapterNames=S.slice(1,11).map(s=>s.key)
const chapterEls=chapterNames.map((name,j)=>{
 const el=document.createElement('span');el.dataset.name=name;el.textContent=name;chaptersEl.appendChild(el);return el
})
function updateFooter(i){
 progressFill.style.width=(clamp(t/d.duration)*100)+'%'
 const inChapters=i>=1&&i<=10
 chaptersEl.style.display=inChapters?'flex':'none'
 foottext.style.display=inChapters?'none':'block'
 if(inChapters){
  chapterEls.forEach((el,j)=>{
   const state=j<i-1?'done':j===i-1?'current':''
   if(el.className!==state){el.className=state;el.innerHTML=(state==='done'?'<b>✓</b>':'')+el.dataset.name}
  })
 }else{
  const html=i===0?(d.footOpen||''):(d.footEnd||'')
  if(foottext.innerHTML!==html)foottext.innerHTML=html
 }
}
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
let lastTime=-1
function draw(audible=false){
 const i=S.findLastIndex(s=>t>=s.start),s=S[i],u=t-s.start,len=(S[i+1]?.start??d.duration)-s.start,p=clamp(u/len),red=s.style==='red',inset=s.style==='inset'
 if(idx!==i){
 idx=i;hit=false;if(audible)sound(false)
 btns.forEach((b,j)=>b.classList.toggle('on',i===j))
 bg.style.backgroundImage=fg.style.backgroundImage='url('+JSON.stringify(s.image)+')';fg.hidden=!inset
 }
 const reveal=clamp(u/.42),z=1+.14*(1-Math.cos(p*Math.PI))/2
 bg.style.transform='scale('+(z+.06)+') translateX('+((1-reveal)**3*8)+'%)'
 bg.style.filter='blur('+((inset?14:0)+18*(1-reveal)**2)+'px)'
 fg.style.transform='scale('+(1+.08*p)+')';fg.style.opacity=reveal
 $('#flash').style.opacity=i&&red?.65*(1-clamp(u/.22)):0
 const opening=i===0&&d.animatedIntro
 intro.hidden=!opening
 if(opening){
 paint(u)
 if(audible){for(const a of [.58,2.04,3.14])if(lastTime<a&&t>=a)sound(a>3)}
 $('#flash').style.opacity=.81*(1-clamp(Math.abs(u-3.15)/.115))
 title.style.flexWrap='wrap';title.style.alignContent='center'
 Array.from(title.children).forEach((el,k)=>{
 const second=k>=s.lead.length,q=clamp((u-(second?3.15:.07))/.27)
 el.style.color=second?'#ff493c':'#ffda42';el.style.opacity=q
 el.style.transform='translateY('+(second?87:5-90*easeIn(u))+ 'px) scale('+(1+.42*(1-q)**3)+')'
 el.style.position='absolute';el.style.left=(960+((second?k-s.lead.length:k)-(second?s.key:s.lead).length/2)*parseFloat(title.style.fontSize))+'px'
 })
 }else title.style.flexWrap='wrap'
 lastTime=t
 function easeIn(v){return clamp((v-3.04)/.32)}
 const page=PAGE_TIMES[i].findLast(pg=>t>=pg.start)
 let text=page?page.text:'',pageStart=page?page.start:0,anim=page?page.anim:'fade'
 text=text.replace(/[，。！？、；：,.!?;:""''《》【】（）()…—·]/g,'')
 if(title.dataset.value!==text){title.dataset.value=text;title.replaceChildren()
  title.style.cssText='position:absolute;top:280px;left:0;width:100%;height:520px;display:flex;align-items:center;align-content:center;justify-content:center;flex-wrap:nowrap;text-align:center;font-family:"Noto Serif SC Black","Noto Serif SC","Songti SC",serif;font-weight:900;font-variation-settings:"wght" 900;letter-spacing:2px;line-height:1.3;padding:0 120px;box-sizing:border-box;text-shadow:0 5px 18px #000d,0 2px 4px #000b'
  const L=text.length;title.style.fontSize=(L<=5?166:L<=7?147:L<=9?128:112)+'px'
  const kws=[s.key,...(d.keywords||[])].filter(k=>k&&text.includes(k))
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
 title.style.opacity=op
 title.style.transform='translate('+tx+'px,'+ty+'px) scale('+sc+')'
 Array.from(title.children).forEach((el,j)=>{
  if(anim==='chars'){const q=ease((age-j*.06)/.26);el.style.opacity=q;el.style.transform='translateY('+(26*(1-q))+'px)';el.style.textShadow=''}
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
