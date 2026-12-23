const {spawn}=require('child_process');
const WebSocket=require(process.env.WS_MODULE||'ws');
const chrome=process.env.CHROME_HEADLESS_SHELL||'chrome-headless-shell';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const START=parseFloat(process.argv[2]), DUR=parseFloat(process.argv[3]), OUT=process.argv[4], PORT=process.argv[5], FPS=30, N=Math.ceil(DUR*FPS);
(async()=>{
 const proc=spawn(chrome,['--remote-debugging-port='+PORT,'--no-sandbox','--disable-gpu','--window-size=1920,1080','about:blank'],{stdio:'ignore'});
 let targets; for(let i=0;i<50;i++){try{targets=await(await fetch(`http://127.0.0.1:${PORT}/json`)).json();break}catch{await sleep(200)}}
 const ws=new WebSocket(targets[0].webSocketDebuggerUrl); await new Promise(r=>ws.on('open',r));
 let id=0;const pending=new Map(); ws.on('message',m=>{const d=JSON.parse(m);if(d.id&&pending.has(d.id)){pending.get(d.id)(d);pending.delete(d.id)}});
 const send=(method,params={})=>new Promise(r=>{const i=++id;pending.set(i,r);ws.send(JSON.stringify({id:i,method,params}))});
 await send('Page.enable');await send('Runtime.enable');
 await send('Emulation.setDeviceMetricsOverride',{width:1920,height:1080,deviceScaleFactor:1,mobile:false});
 await send('Page.navigate',{url:'file://'+require('path').join(__dirname,'index.html')}); await sleep(1000);
 const fontOk=await send('Runtime.evaluate',{expression:`document.fonts.load('900 100px "Noto Serif SC Black"','字体测试').then(()=>document.fonts.ready).then(()=>document.fonts.check('900 100px "Noto Serif SC Black"','字体'))`,awaitPromise:true,returnByValue:true});
 if(fontOk.result?.result?.value!==true){console.error('FONT NOT LOADED, abort render',JSON.stringify(fontOk.result));proc.kill();process.exit(1)}
 console.log('font loaded: Noto Serif SC Black 900');
 await send('Runtime.evaluate',{expression:`document.querySelectorAll('section,nav,small').forEach(e=>e.style.display='none');document.querySelector('main').style.cssText='width:100vw;margin:0';document.querySelector('#view').style.cssText='width:100vw;height:100vh;aspect-ratio:auto';window.dispatchEvent(new Event('resize'))`});
 await sleep(600);
 const ff=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-framerate','30','-i','-','-t',String(DUR),'-c:v','libx264','-preset','veryfast','-crf','19','-pix_fmt','yuv420p','-an',OUT],{stdio:['pipe','inherit','inherit']});
 for(let n=0;n<N;n++){
   await send('Runtime.evaluate',{expression:`window.seekTo(${START+n/FPS})`});
   const shot=await send('Page.captureScreenshot',{format:'jpeg',quality:85});
   if(!ff.stdin.write(Buffer.from(shot.result.data,'base64'))) await new Promise(r=>ff.stdin.once('drain',r));
   if(n%600===0) console.log(OUT,'frame',n,'/',N);
 }
 ff.stdin.end(); await new Promise(r=>ff.on('close',r)); ws.close();proc.kill();console.log('done',OUT);
})();
