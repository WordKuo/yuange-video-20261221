function createIntro(canvas){
const c=canvas.getContext('2d'), W=1920,H=893
const ease=x=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,x)))
const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
const circle=(x,y,r,color)=>{c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,7);c.fill()}
function car(x,y,scale,color,t){
 c.save();c.translate(x,y);c.scale(scale,Math.abs(scale))
 c.fillStyle=color;c.beginPath();c.moveTo(-140,0);c.lineTo(-135,-48);c.lineTo(-83,-60);c.lineTo(-44,-94);c.lineTo(43,-94);c.lineTo(91,-57);c.lineTo(143,-44);c.lineTo(149,-9);c.lineTo(130,0);c.fill()
 c.fillStyle='#212138';c.beginPath();c.moveTo(-69,-60);c.lineTo(-39,-88);c.lineTo(39,-88);c.lineTo(78,-60);c.fill()
 rect(-11,-89,7,31,color);rect(-129,-49,251,4,'#ffc997');rect(125,-40,20,9,'#fff7bf');rect(-137,-41,18,11,'#ff4c31')
 for(let a of [-85,91]){circle(a,-6,28,'#111323');circle(a,-6,16,'#826a70');circle(a,-6,10,'#262032');c.save();c.translate(a,-6);c.rotate(t*15);rect(-12,-2,24,4,'#ffdcac');c.restore()}c.restore()
}
return t=>{
 const whip=[.68,2.14].reduce((v,a)=>v+ease((t-a+.16)/.32),0)
 const pan=t*48+whip*720
 const sky=c.createLinearGradient(0,0,0,760)
 ;['#263458','#945674','#f3895f','#ffd287','#f99558'].forEach((x,i)=>sky.addColorStop(i/4,x))
 rect(0,0,W,H,sky)
 const sx=1450-pan*.32
 const glow=c.createRadialGradient(sx,314,95,sx,314,470);glow.addColorStop(0,'#ffda8377');glow.addColorStop(1,'#ffae4700')
 rect(0,0,W,H,glow);circle(sx,314,131,'#ffebae')
 for(let i=0;i<18;i++)rect((i*433-t*12+2200)%2220-260,50+i*19,70+(i*111)%420,2+i%5,'#ffd0a338')
 for(let j=0;j<3;j++)for(let i=0;i<56;i++){
 const x=i*107-pan*(.35+j*.31)-95,h=105+((i*379+j*121)%233)+(i%7===3?175:0),y=585+j*75-h,col=['#ad6466','#663e55','#26233e'][j]
 if(x < -140||x>W)continue
 rect(x,y,110,h,col);rect(x+16,y-16,63,18,col);rect(x+34,y-53,4,55,col);rect(x,y,5,h,'#ffa66a88')
 for(let k=0;k<h-15;k+=23)for(let l=0;l<4;l++)if((k+i*l+j)%5<2)rect(x+14+l*22,y+k+9,10,6,'#ffd68b99')
 }
 for(let i=0;i<6;i++){let x=320+70*i+t*58-pan*.18,y=153+Math.sin(i)*36-t*10,a=12*Math.sin(7*t+i);c.beginPath();c.moveTo(x-19,y+a);c.lineTo(x,y);c.lineTo(x+19,y+a);c.strokeStyle='#251b30';c.lineWidth=4;c.stroke()}
 rect(0,690,W,210,'#171729');rect(0,690,W,7,'#feab6a');rect(0,773,W,5,'#654555')
 for(let i=0;i<16;i++){let x=i*460-pan*1.4;rect(x,265,11,430,'#14152a');rect(x,265,120,10,'#14152a');rect(x+73,275,47,7,'#ffe68d');rect(x,833,193,6,'#c47e59')}
 car(2050-t*420-pan*.27,742,-.76,'#513547',t)
 car(-300+t*374+pan*.24,822,1.21,'#b94e36',t)
 rect(0,854,W,14,'#070d1d');for(let i=0;i<36;i++)rect(210*i-pan*1.7,863,20,33,'#070d1d')
 const blur=Math.max(0,1-Math.min(Math.abs(t-.68),Math.abs(t-2.14))/.16)
 canvas.style.filter='blur('+blur*13+'px)'
 canvas.style.transform='scale('+(1.04+.03*t+blur*.08)+')'
}}
