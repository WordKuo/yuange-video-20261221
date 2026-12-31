const fs = require("node:fs");
const { createHash } = require("node:crypto");
const { execFileSync } = require("node:child_process");
const { sync } = require("./story-sync.cjs");
const { clean } = require("./story-compare.cjs");
const sha256 = (path) => createHash("sha256").update(fs.readFileSync(path)).digest("hex");
function assert(ok, message) { if (!ok) throw Error("QUALITY: "+message); }
function readEvidence(file, role) {
  const data = JSON.parse(fs.readFileSync(file,"utf8"));
  const p = data?.provenance;
  assert(p && typeof p.engine==="string" && p.engine.trim() && typeof p.runId==="string" && p.runId.trim(),role+" 缺少真实测量工具 engine/runId");
  assert(role==="independent" ? data.source==="forced" : ["tts","forced"].includes(data.source),role+" 必须使用真实 TTS 或强制对齐；未复核 ASR 不足以通过");
  return data;
}
function checkSemantics(story) {
  const lines=story.subtitles.map(s=>clean(s.text));
  const joined=lines.join("");
  const bounds=new Set([0,joined.length,...Array.from(new Intl.Segmenter("zh",{granularity:"word"}).segment(joined),x=>x.index)]);
  const reviews=story.quality?.reviewedBoundaries??[];
  const ok=(cue,kind,word)=>reviews.some(x=>x.cue===cue&&x.kind===kind&&x.word===word&&x.reason.trim().length>=4);
  let start=0;
  for(let i=0;i<lines.length;i++){
    const s=story.subtitles[i], line=lines[i], end=start+line.length;
    assert(bounds.has(end)||ok(i,"split",undefined),"subtitles["+i+"] 疑似断在词中间；修正或逐条记录人工复核理由");
    if(s.type==="body"){
      assert(Array.isArray(s.hot)&&s.hot.length<=2,"subtitles["+i+"] 请显式设置0–2个完整语义高亮词（没有则 hot: []）");
      for(const mark of s.hot){
        const word=clean(typeof mark==="string"?mark:mark.word);
        let whole=false;
        for(let at=line.indexOf(word);word&&at>=0;at=line.indexOf(word,at+1)){
          if(bounds.has(start+at)&&bounds.has(start+at+word.length)) whole=true;
        }
        assert(whole||ok(i,"highlight",word),"subtitles["+i+"] 高亮疑似不是完整词："+word+"；修正或逐条复核");
      }
    }
    start=end;
  }
}
function verifyQuality(story, audio, primaryFile, independentFile) {
  checkSemantics(story);
  assert(Number.isFinite(audio.audioDuration)&&audio.audioDuration>0,"旁白时长不可读");
  assert(primaryFile!==independentFile && sha256(primaryFile)!==sha256(independentFile),"两份时间证据不得是同一文件或复制件");
  const a=readEvidence(primaryFile,"primary"), b=readEvidence(independentFile,"independent");
  assert(a.provenance.engine.trim().toLowerCase()!==b.provenance.engine.trim().toLowerCase() &&
    a.provenance.runId!==b.provenance.runId,"第二次对齐必须由不同的测量工具与运行产生");
  const evidence={sha256:sha256(audio.full),seconds:audio.audioDuration};
  const reports=[sync(story,a,evidence),sync(story,b,evidence)];
  for(const [i,r] of reports.entries()) assert(r.status==="verified",
    (i===0?"主对齐":"独立复核")+"未通过："+(r.issues[0]?.code??r.status)+" "+(r.issues[0]?.message??""));
  for(const [i,x] of reports[0].rows.entries()) {
    const y=reports[1].rows[i];
    assert(y && x.cue===y.cue && Math.max(...x.speech.map((n,j)=>Math.abs(n-y.speech[j])))<=.200001,
      "两份证据相差超过0.2秒：subtitles["+x.cue+"]");
  }
  return {status:"verified",audioSha256:evidence.sha256,cues:reports[0].rows.length,engines:[a.provenance.engine,b.provenance.engine]};
}
// Decode the actual output, not nominal track gains; mark near-full-scale
// samples for review. A peak check cannot prove perceptual speech clarity.
function checkRenderedPeak(file) {
  const result= require("node:child_process").spawnSync("ffmpeg",["-hide_banner","-nostats","-i",file,"-vn","-af","volumedetect","-f","null","-"],{encoding:"utf8",maxBuffer:4*1024*1024});
  if (result.error || result.status!==0) throw Error("QUALITY: 成片音频峰值无法测量");
  const hit=result.stderr.match(/max_volume:\s*(-?[\d.]+) dB/);
  if (!hit) throw Error("QUALITY: 成片音轨峰值缺失");
  const peak=Number(hit[1]);
  assert(peak < -.1,"成片音频接近满幅("+peak+"dBFS)，请降低音效/背景/人声增益并重渲染；当前视频未验收");
  return peak;
}
module.exports={verifyQuality,checkRenderedPeak,checkSemantics};
