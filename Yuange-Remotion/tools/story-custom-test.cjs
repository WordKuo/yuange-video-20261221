const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path");
const {execFileSync:run,spawnSync}=require("node:child_process");
const {createHash}=require("node:crypto");
const {validate}=require("./validate.cjs");
const {prepare}=require("./story.cjs");
const {checkSemantics,checkRenderedPeak}=require("./story-quality.cjs");
const {soundEvents}=require("./story-core.cjs").customization;
assert.deepEqual(validate(require("../story.example.json")),require("../story.example.json"));
assert.deepEqual(validate(require("../story.custom.example.json")).version,2);
const dir=fs.mkdtempSync("public/custom-test-"), folder=path.basename(dir);
const file=n=>path.join(dir,n), src=n=>folder+"/"+n;
const clone=x=>structuredClone(x);
const cmd=(args)=>run("ffmpeg",["-v","error","-y",...args]);
try {
  cmd(["-f","lavfi","-i","color=c=0x514035:s=1920x1080","-frames:v","1","-threads","1",file("bg.png")]);
  cmd(["-f","lavfi","-i","sine=f=200:d=3","-af","volume=0.3",file("voice.wav")]);
  cmd(["-f","lavfi","-i","sine=f=1700:d=0.2","-af","volume=0.4",file("click.wav")]);
  const hash=createHash("sha256").update(fs.readFileSync(file("voice.wav"))).digest("hex");
  const units=[{cue:0,text:"点赞加关注",start:.5,end:1.8}];
  const evidence=(engine,runId,extra={})=>({source:"forced",provenance:{engine,runId},audioSha256:hash,units,...extra});
  const write=(n,o)=>fs.writeFileSync(file(n),JSON.stringify(o));
  write("a.json",evidence("TEST_ONLY_A","fixture-a"));
  write("b.json",evidence("TEST_ONLY_B","fixture-b"));
  const data={
    version:2,durationInSeconds:3,audioSrc:src("voice.wav"),
    quality:{alignmentSrc:src("a.json"),independentAlignmentSrc:src("b.json")},
    audioMix:{voice:.8,sfx:.8,scene:1}, branding:{watermarkOpacity:.4},
    subtitleStyle:{body:{font:"serif",size:95,color:"#ffffff"}},
    scenes:[{type:"image",start:0,src:src("bg.png"),camera:{zoom:1.12,focusX:60,panX:.5}}],
    subtitles:[{start:.5,end:1.8,type:"body",text:"点赞加关注",hot:[],sfx:[{id:"follow",src:src("click.wav"),offset:.5,volume:.2}]}],
    overlays:[{type:"badge",text:"关注",start:1,end:1.6,x:1450,y:350}]
  };
  assert.equal(prepare(data,dir).subtitles[0].sfx[0].src,src("click.wav"));
  const visual = {...data, sceneStyle:{shadeOpacity:0, continuousBackground:true}};
  assert.deepEqual(validate(visual).sceneStyle, visual.sceneStyle);
  assert.throws(()=>validate({...visual,sceneStyle:{shadeOpacity:1.1}}),/shadeOpacity/);
  assert.throws(()=>validate({...visual,sceneStyle:{continuousBackground:1}}),/continuousBackground/);
  assert.deepEqual(soundEvents(data).map(x=>[x.startFrame,x.durationFrames,x.volume]),[[30,60,.2]]);
  const double=clone(data); double.subtitles[0].sfx.push({id:"custom",description:"自定义提示",src:src("click.wav"),offset:.8,duration:.2});
  assert.deepEqual(soundEvents(double).map(x=>[x.startFrame,x.durationFrames]),[[30,60],[39,6]]);
  const chapter=clone(data);chapter.chapters=[{type:"chapter",text:"标题",start:0,end:.5,sfx:[{id:"whoosh",offset:.1,src:src("click.wav"),duration:.2}]}];
  assert.deepEqual(soundEvents(chapter).map(x=>x.startFrame),[30,3]);
  checkSemantics({...data,subtitles:[{type:"body",text:"冷漠无情",hot:["冷漠无情"],start:0,end:1}]});
  assert.throws(()=>checkSemantics({...data,subtitles:[{type:"body",text:"冷漠无情",hot:["漠无情"],start:0,end:1}]}),/完整词/);
  assert(checkRenderedPeak(file("voice.wav"))<-.1);
  const bad=(change,regex)=>{const x=clone(data);change(x);assert.throws(()=>prepare(x,dir),regex);};
  bad(x=>delete x.quality,/quality/);
  bad(x=>delete x.subtitles[0].sfx[0].src,/回填/);
  bad(x=>x.subtitles[0].sfx[0].src="../bad.wav",/public/);
  bad(x=>x.subtitles[0].sfx[0].offset=2,/offset/);
  bad(x=>x.subtitles[0].sfx[0].volume=1,/volume/);
  bad(x=>x.subtitles[0].sfx[0].id="custom_event",/description/);
  bad(x=>x.subtitles[0].sfx[0].src=src("bg.png"),/格式/);
  bad(x=>x.subtitles[0].sfx[0].duration=4,/duration/);
  bad(x=>x.scenes[0].fx=1,/camera/);
  bad(x=>x.scenes[0].transition={speed:1.5},/transition/);
  bad(x=>x.quality.independentAlignmentSrc=x.quality.alignmentSrc,/独立/);
  bad(x=>delete x.subtitles[0].hot,/hot/);
  bad(x=>x.subtitles[0].sfx[0].src=src("missing.wav"),/ENOENT/);
  write("b.json",evidence("TEST_ONLY_A","fixture-c"));
  assert.throws(()=>prepare(data,dir),/不同/);
  write("b.json",evidence("TEST_ONLY_B","fixture-b",{audioSha256:"wrong"}));
  assert.throws(()=>prepare(data,dir),/AUDIO_MISMATCH/);
  write("b.json",evidence("TEST_ONLY_B","fixture-b",{units:[{...units[0],start:.9}]}));
  assert.throws(()=>prepare(data,dir),/CUE_DRIFT/);
  write("b.json",evidence("TEST_ONLY_B","fixture-b"));
  const long=clone(data);
  cmd(["-loop","1","-i",file("bg.png"),"-t","0.2","-c:v","libx264","-pix_fmt","yuv420p","-threads","1",file("short.mp4")]);
  long.scenes=[{start:0,type:"micro",src:src("short.mp4")}];long.durationInSeconds=5;
  assert.throws(()=>prepare(long,dir),/长时间冻结/);
  write("render.json",data);
  const runQA=(name)=>spawnSync(process.execPath,["tools/story-qa.cjs",file(name)],{encoding:"utf8"});
  const goodQA=runQA("render.json");
  assert.equal(goodQA.status,0,goodQA.stdout+goodQA.stderr);
  assert.match(goodQA.stdout,/ready /);
  const unresolved=clone(data);delete unresolved.subtitles[0].sfx[0].src;
  write("unresolved.json",unresolved);
  const badQA=runQA("unresolved.json");
  assert.notEqual(badQA.status,0);
  assert.match(badQA.stdout,/QUALITY_AUDIO/);
  if(process.env.STORY_CUSTOM_KEEP){
    console.log("FIXTURE",file("render.json"));
  }
  console.log("custom configuration: validation, independent alignment, assets, freeze gates passed (synthetic test evidence only)");
} finally {if(!process.env.STORY_CUSTOM_KEEP) fs.rmSync(dir,{recursive:true,force:true});}
