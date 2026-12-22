const fs=require('fs'),read=f=>fs.readFileSync(f,'utf8')
global.window={};require('./episode.js')
const cfg=window.story
for(const m of [...cfg.scenes.map(s=>[s,'image']),[cfg,'voice']]){
 const [obj,k]=m,f=obj[k];if(!f)continue
 const mime={png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp',mp3:'audio/mpeg',wav:'audio/wav',m4a:'audio/mp4'}[f.split('.').pop().toLowerCase()]
 if(!mime)throw Error(f);obj[k]='data:'+mime+';base64,'+fs.readFileSync(f).toString('base64')
}
fs.writeFileSync('Story12.html',read('index.html').replace('<script src="episode.js"></script>',()=>'<script>window.story='+JSON.stringify(cfg).replaceAll('<','\\u003c')+'</script>').replace('<script src="intro.js"></script>',()=>'<script>'+read('intro.js')+'</script>').replace('<script src="player.js"></script>',()=>'<script>'+read('player.js')+'</script>'))
