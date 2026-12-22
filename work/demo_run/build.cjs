const {spring,interpolate,Easing}=require('../../Yuange-Remotion/node_modules/remotion')
const fs=require('fs')
const shots=['magician-card-flourish','aurora-bloom-bg-flip','comic-panel-split','basic-3d-scene','neon-frame-orbit-drop','spotlight-hero-card','palette-theme-ripple','card-stack','paper-title-card']
const names=['魔术翻牌','极光翻转','漫画分屏','立体空间','霓虹环绕','聚光特写','涟漪换色','卡片堆叠','纸张标题']
let cards=shots.map((s,i)=>{
fs.copyFileSync(process.env.HOME+'/.codex/skills/video-shotcraft/gallery/media/poster/'+s+'.jpg','work/demo_run/assets/'+i+'.jpg')
return '<article style="z-index:'+(10-i)+'"><img src="assets/'+i+'.jpg"><b>'+names[i]+'</b></article>'
}).join('')
const frames=[]
for(let f=0;f<=150;f++){
 const camera=interpolate(f,[12,59],[0,1],{extrapolateLeft:'clamp',extrapolateRight:'clamp',easing:Easing.bezier(.4,0,.15,1)})
 const pull=Math.sin(Math.PI*Math.min(1,Math.max(0,(f-21)/11)))
 frames.push({camera,pull,cards:shots.map((s,i)=>{
 const age=f-32-9*i+.39*i*(i-1)
 const travel=Math.max(0,Math.min(age/21,1))
 const ease=Easing.bezier(.44,0,.2,1)(travel)
 const settle=spring({frame:Math.max(0,age-14),fps:30,config:{stiffness:205,damping:13}})
 return [(i%3-1)*303*ease+pull*22,(Math.floor(i/3)-1)*276*ease+pull*20,(9-i)*7*(1-ease)+Math.sin(travel*Math.PI)*92+20*(1-settle)*ease,(i%3-1)*3*(1-ease)+Math.sin(Math.PI*travel)*14]
 })})
}
fs.writeFileSync('work/demo_run/index.html',`<!doctype html><meta charset="utf-8"><style>
*{margin:0;box-sizing:border-box}main{position:relative;width:1080px;height:1920px;overflow:hidden;background:radial-gradient(ellipse at 50% 50%,#384756,#151a21 54%,#090b10 85%);font-family:"PingFang SC",sans-serif;color:#fff}
#stage{position:absolute;inset:0;perspective:1800px}section{position:absolute;left:540px;top:955px;transform-style:preserve-3d}
article{position:absolute;width:282px;height:246px;left:-141px;top:-123px;background:linear-gradient(135deg,#faf9ef,#cad1cc);border-radius:19px;padding:9px;color:#131a21;box-shadow:0 5px #899194,0 18px 30px #0009}
img{width:264px;height:164px;border-radius:12px;object-fit:cover}b{display:block;font-size:30px;margin:8px 12px}
header,footer{position:absolute;width:100%;text-align:center}header{top:225px;font-size:41px;color:#cdff56;letter-spacing:3px}h1{font-size:89px;letter-spacing:-3px;color:white;margin-top:19px}footer{top:1490px;font-size:51px;font-weight:600}small{display:block;color:#cdff56;font:36px monospace;margin-top:24px}
</style><main data-composition-id="deck" data-width="1080" data-height="1920" data-duration="5"><div class="clip" id="stage" data-start="0" data-duration="5" data-track-index="0"><section>${cards}</section><header>源哥搞AI<h1>镜头，还在手搓？</h1></header><footer>试试这套镜头库<small>video-shotcraft</small></footer></div><audio id="fx" class="clip" data-start="0" data-duration="5" data-track-index="1" src="assets/mix.wav"></audio></main>
<script src="assets/gsap.min.js"></script><script>
const frames=${JSON.stringify(frames)},clock={f:0},deck=document.querySelector('section')
function paint(){const f=Math.round(clock.f),{camera,cards}=frames[f]
deck.style.transform='scale('+(2.1-1.12*camera+.035*f/150)+') rotateX('+(36-26*camera)+'deg) rotateY('+(-22+32*Math.min(1,f/40)-10*camera)+'deg) rotateZ('+(9-12*camera)+'deg)'
cards.forEach(([x,y,z,r],i)=>deck.children[i].style.transform='translate3d('+x+'px,'+y+'px,'+z+'px) rotateZ('+r+'deg)')}
paint();const tl=gsap.timeline({paused:true}).to(clock,{f:150,duration:5,ease:'none',onUpdate:paint});window.__timelines={deck:tl}
</script>`)
