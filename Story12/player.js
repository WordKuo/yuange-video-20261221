(()=>{
const $=s=>document.querySelector(s),d=window.story,S=d.scenes,range=$('input'),stage=$('#stage'),view=$('#view'),title=$('#title'),bg=$('#back'),fg=$('#front'),cap=$('#caption span')
const clamp=x=>Math.max(0,Math.min(x,1)),pad=x=>String(x).padStart(2,'0'),fmt=x=>Math.floor(x/60)+':'+pad(Math.floor(x%60))
let t=0,idx=-1,run=false,at=0,fx=true,ac,an,bins,hit=false,raf
if(d.voice)$("small").textContent="空格播放或暂停　·　左右键切镜";const voice=d.voice?new Audio(d.voice):null
function resize(){let k=Math.min(view.clientWidth/1920,view.clientHeight/1080);stage.style.transform='translate('+((view.clientWidth-1920*k)/2)+'px,'+((view.clientHeight-1080*k)/2)+'px) scale('+k+')'}
new ResizeObserver(resize).observe(view);resize()
cap.parentElement.style.display='none';range.max=d.duration;$('#brand').textContent=d.brand;$('#notice').textContent=d.notice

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
  const html=i===0?'普通人最值得长期投入的<em>十件事</em>':'先挑一件，<em>坚持下去</em>'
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
 }else title.style.flexWrap='nowrap'
 lastTime=t
 function easeIn(v){return clamp((v-3.04)/.32)}
 const cue=s.cues.findLast(c=>t>=c[0]),text=cue?.[1]||''
 if(title.dataset.value!==text){title.dataset.value=text;title.replaceChildren()
  title.style.cssText='position:absolute;top:320px;width:100%;height:440px;display:flex;align-items:center;align-content:center;justify-content:center;flex-wrap:wrap;font-weight:900;letter-spacing:2px;line-height:1.3;padding:0 230px;box-sizing:border-box;text-shadow:0 5px 18px #000d,0 2px 4px #000b'
  const L=text.length;title.style.fontSize=(L<=6?150:L<=10?116:L<=14?94:L<=18?80:66)+'px'
  const kws=[s.key,'投资','底气','干净','一小时','认知差','眼界','资产','负债','睡眠','复盘','复利','注意力','坚持'].filter(k=>k&&text.includes(k))
  let pos=0;const marks=[]
  kws.forEach(k=>{let j=text.indexOf(k);while(j>=0){marks.push([j,j+k.length]);j=text.indexOf(k,j+1)}})
  Array.from(text).forEach((c,j)=>{let a=title.appendChild(document.createElement('i'));a.textContent=c;const hot=marks.some(m=>j>=m[0]&&j<m[1]);a.style.color=hot?'#ffda63':'#fffdf6';if(hot)a.style.fontSize='1.38em'})
 }
 const cq=cue?clamp((t-cue[0])/.35):1
 title.style.opacity=text?clamp(cq*2.5):0
 title.style.transform='scale('+(1+.22*(1-cq)**3)+')'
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
