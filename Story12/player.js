(()=>{
const $=s=>document.querySelector(s),d=window.story,S=d.scenes,range=$('input'),stage=$('#stage'),view=$('#view'),title=$('#title'),bg=$('#back'),fg=$('#front'),cap=$('#caption span')
const clamp=x=>Math.max(0,Math.min(x,1)),pad=x=>String(x).padStart(2,'0'),fmt=x=>Math.floor(x/60)+':'+pad(Math.floor(x%60))
let t=0,idx=-1,run=false,at=0,fx=true,ac,an,bins,hit=false,raf
if(d.voice)$("small").textContent="空格播放或暂停　·　左右键切镜";const voice=d.voice?new Audio(d.voice):null
function resize(){let k=Math.min(view.clientWidth/1920,view.clientHeight/1080);stage.style.transform='translate('+((view.clientWidth-1920*k)/2)+'px,'+((view.clientHeight-1080*k)/2)+'px) scale('+k+')'}
new ResizeObserver(resize).observe(view);resize()
range.max=d.duration;$('#brand').textContent=d.brand;$('#notice').textContent=d.notice

const rails=[...document.querySelectorAll('.rail')]
const nodes=d.nodes.map((name,j)=>{
 const b=rails[j>>1].appendChild(document.createElement('button'))
 b.textContent=name;b.onclick=e=>{e.stopPropagation();seek(S[3*j].start)}
 return b
})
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
 nodes.forEach((b,j)=>b.classList.toggle('current',j===Math.floor(i/3)))
 bg.style.backgroundImage=fg.style.backgroundImage='url('+JSON.stringify(s.image)+')';fg.hidden=!inset
 title.replaceChildren();title.style.fontSize=Math.min(164,1510/(s.lead+s.key).length)+'px'
 Array.from(s.lead+s.key).forEach((c,j)=>{let a=title.appendChild(document.createElement('i'));a.textContent=c;a.style.color=j>=s.lead.length?(red?'#ff886d':'#ffda82'):'#fffdf6'})
 }
 const reveal=clamp(u/.42),z=1+.14*(1-Math.cos(p*Math.PI))/2
 bg.style.transform='scale('+(z+.06)+') translateX('+((1-reveal)**3*8)+'%)'
 bg.style.filter='blur('+((inset?14:0)+18*(1-reveal)**2)+'px)'
 fg.style.transform='scale('+(1+.08*p)+')';fg.style.opacity=reveal
 $('#flash').style.opacity=i&&red?.65*(1-clamp(u/.22)):0
 const delay=Math.min(.055,.75/title.children.length)
 Array.from(title.children).forEach((c,j)=>{let q=clamp((u-.21-(red?0:j*delay))/.34);c.style.opacity=clamp(q*3);c.style.transform='scale('+(red?.15+.85*(1-(1-q)**3):1+.75*(1-q)**3-.05*Math.sin(q*Math.PI))+')'})
 if(red)title.style.transform='scale('+(.6+.4*clamp((u-.18)/.39))+')';else title.style.transform=''
 if(u>=.34+(red?0:s.lead.length*delay)&&!hit){if(audible)sound(true);hit=true}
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
 const text=s.cues.findLast(c=>t>=c[0])?.[1]||''
 if(cap.dataset.value!==text){cap.dataset.value=text;cap.replaceChildren();const j=text.indexOf(s.key);if(j<0||!s.key)cap.textContent=text;else{cap.append(text.slice(0,j));cap.appendChild(document.createElement('em')).textContent=s.key;cap.append(text.slice(j+s.key.length))}cap.style.display=text?'inline-block':'none'}
 const group=Math.floor(i/3),a=S[group*3].start,b=S[group*3+3]?.start??d.duration
 const progress=(group+clamp((t-a)/(b-a)))/2
 rails.forEach((rail,k)=>{rail.style.setProperty('--progress',clamp(progress-k)*100+'%');rail.style.setProperty('--dot',k===Math.min(1,Math.floor(progress))?'block':'none')})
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
