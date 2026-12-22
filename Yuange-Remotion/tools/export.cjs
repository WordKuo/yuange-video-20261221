const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),{once}=require('node:events'),es=require('esbuild'),puppeteer=require('puppeteer-core');
(async()=>{
const dir=fs.mkdtempSync(path.join(process.cwd(),'.frames-'));
let browser;
try{
const source=JSON.parse(fs.readFileSync(process.argv[2]||'example.json','utf8'));
const count=Math.ceil(source.cues.at(-1).endMs*.03);
es.buildSync({entryPoints:['tools/player.tsx'],bundle:true,outdir:dir,loader:{'.woff2':'file'},define:{'process.env.NODE_ENV':'"production"'},minify:true});
fs.writeFileSync(dir+'/index.html','<!doctype html><meta charset=utf-8><link rel=stylesheet href=player.css><style>body{margin:0}*{box-sizing:border-box}</style><div id=root></div><script src=player.js></script>');
browser=await puppeteer.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,timeout:90000});
const page=await browser.newPage();page.on('pageerror',console.error);
await page.setViewport({width:1080,height:1920});
await page.goto(require('node:url').pathToFileURL(dir+'/index.html').href);
fs.mkdirSync('out',{recursive:true});
for(const theme of process.argv[3]?[process.argv[3]]:['dark','paper']){
const data=JSON.parse(JSON.stringify({...source,theme}));
function images(x){if(!x||typeof x!=='object')return;for(const [k,v] of Object.entries(x)){if(k==='image'&&v&&!v.startsWith('data:'))x[k]='data:image/'+(v.endsWith('.png')?'png':'jpeg')+';base64,'+fs.readFileSync(path.join('public',v)).toString('base64');else images(v)}}
images(data);
await page.evaluate((s,n)=>window.mount(s,n),data,count);
const id=theme==='dark'?'DemoDark':'DemoPaper';
const enc=spawn('ffmpeg',['-loglevel','error','-y','-framerate','30','-f','image2pipe','-vcodec','mjpeg','-i','-',...(data.audio?['-i',path.join('public',data.audio),'-c:a','aac','-b:a','160k']:[]),'-c:v','libx264','-threads','2','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart','-t',String(count/30),'out/'+id+'.mp4'],{stdio:['pipe','inherit','inherit']});
const done=once(enc,'close');
for(let i=0;i<count;i++){
const n=await page.evaluate(f=>window.seek(f),i);if(n!==i)throw Error('Frame '+i+' vs '+n);
await page.evaluate(async()=>{await Promise.all([...document.images].map(x=>x.decode()))});
const buf=await page.screenshot({type:'jpeg',quality:96,optimizeForSpeed:true});
if(i%60===0){console.log(id,i);fs.writeFileSync('out/'+id+i+'.jpg',buf)}
if(!enc.stdin.write(buf))await once(enc.stdin,'drain');
}
enc.stdin.end();if((await done)[0])throw Error('ffmpeg');
}
}finally{if(browser)await browser.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1});
