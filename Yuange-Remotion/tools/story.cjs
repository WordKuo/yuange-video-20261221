const fs = require("node:fs"),
  path = require("node:path"),
  { execFileSync } = require("node:child_process");
const { validate, frame } = require("./validate.cjs");
const { verifyQuality, checkRenderedPeak } = require("./story-quality.cjs");
const root = fs.realpathSync("public");
function assetPath(src) {
  const full = fs.realpathSync(path.join(root, src));
  if (!full.startsWith(root + path.sep)) throw Error(src + " 超出 public");
  return full;
}
function probe(src) {
  const full=assetPath(src);
  const { streams, format } = JSON.parse(
    execFileSync("ffprobe", [
      "-v",
      "error",
      "-show_streams",
      "-show_format",
      "-of",
      "json",
      full,
    ]),
  );
  return {
    full,
    v: streams.find((s) => s.codec_type === "video"),
    audio: streams.some((s) => s.codec_type === "audio"),
    audioDuration: Number(
      streams.find((s) => s.codec_type === "audio")?.duration ?? format?.duration,
    ),
  };
}
function measure(s, i) {
  const { full, v, audio } = probe(s.src);
  const fail = (msg) => {
    throw Error("scenes[" + i + "] " + s.src + " " + msg);
  };
  if (
    !v ||
    v.width < 1920 ||
    v.height < 1080 ||
    v.width * 9 !== v.height * 16 ||
    v.side_data_list?.some((x) => x.rotation) ||
    !["1:1", undefined, "N/A"].includes(v.sample_aspect_ratio)
  )
    fail(
      "需横屏 16:9 方形像素，至少 1920×1080，实测 " +
        v?.width +
        "×" +
        v?.height,
    );
  if (s.type === "image") {
    if (!["mjpeg", "png"].includes(v.codec_name)) fail("需 JPEG/PNG 静态图");
    return { full, frames: null };
  }
  if (!["h264", "hevc", "vp8", "vp9", "av1"].includes(v.codec_name))
    fail("不支持的编码 " + v.codec_name);
  if (s.volume && !audio) fail("指定了音量但无音轨");
  const pts = execFileSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-select_streams",
      "v:0",
      "-show_frames",
      "-show_entries",
      "frame=best_effort_timestamp_time",
      "-of",
      "csv=p=0",
      full,
    ],
    { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  )
    .split("\n")
    .filter((x) => /^-?\d+\./.test(x))
    .map(parseFloat);
  if (!pts.length) fail("无可解码视频帧");
  // Include the display interval of the last frame before stopping source audio.
  const last = pts.at(-1) - pts[0];
  const duration = Number(v.duration);
  const until =
    Number.isFinite(duration) && duration > last
      ? duration
      : last + (pts.length > 1 ? pts.at(-1) - pts.at(-2) : 1 / 30);
  const hold = Math.ceil((until * 30) / (s.playbackRate ?? 1) - 1e-5);
  return { full, frames: hold, lastIndex: pts.length - 1 };
}
function checkAudio(d) {
  const voice = d.audioSrc ? probe(d.audioSrc) : null;
  if (voice && !voice.audio) throw Error(d.audioSrc + " 没有音轨");
  let quality;
  if (d.quality) {
    quality=verifyQuality(d,voice,assetPath(d.quality.alignmentSrc),assetPath(d.quality.independentAlignmentSrc));
  }
  if (d.audioMix?.background && !probe(d.audioMix.background.src).audio) throw Error("audioMix.background 无声轨");
  for (const key of ["subtitles","chapters"]) {
    for (const [i,cue] of (d[key]??[]).entries()) for (const [j,sfx] of (cue.sfx??[]).entries()) {
      const where=key+"["+i+"].sfx["+j+"]";
      if(!sfx.src) throw Error(where+" 未回填音效 src（请配音 Agent 补齐）");
      const a=probe(sfx.src);
      if(!a.audio||!Number.isFinite(a.audioDuration)||a.audioDuration<=0) throw Error(where+" 无可读音轨");
      const length=sfx.duration??a.audioDuration;
      if(length>8||length>a.audioDuration+1/30 || frame(cue.start+(sfx.offset??0)+length)>frame(d.durationInSeconds))
        throw Error(where+" 音效长度超限/超出素材或片尾，请明确裁剪 duration");
    }
  }
  return quality;
}
function prepare(d, tmp, range) {
  d = validate(d);
  const quality=checkAudio(d);
  if(quality) console.log("QUALITY 对齐证据通过",quality.cues,quality.engines);
  probeFont("NotoSerifSC-Black.ttf");
  if (d.subtitles.some((x) => x.type === "brush"))
    probeFont("brush/ZhiMangXing-Regular.ttf");
  const scenes = d.scenes.map((s, i) => {
    const from = frame(s.start);
    const to = frame(d.scenes[i + 1]?.start ?? d.durationInSeconds);
    if (range && !d.quality && (from >= range.to || to <= range.from)) return s;
    const { full, frames: hold, lastIndex } = measure(s, i);
    if (d.quality && hold!==null && Math.max(0,to-from-hold)/30 > (d.quality.maxHoldSeconds??3)+1e-6)
      throw Error("QUALITY scenes["+i+"] 长时间冻结 "+Math.max(0,to-from-hold)/30+" 秒，请补镜或显式设允许时长");
    if (range && (from>=range.to||to<=range.from)) return s;
    if (hold === null || hold >= Math.min(to, range?.to ?? to) - from) return s;
    const file = path.join(tmp, i + ".png");
    execFileSync("ffmpeg", [
      "-v",
      "error",
      "-i",
      full,
      "-map",
      "0:v:0",
      "-vf",
      "select=eq(n\\," + lastIndex + ")",
      "-frames:v",
      "1",
      file,
    ]);
    if (!fs.existsSync(file))
      throw Error("scenes[" + i + "] " + s.src + " 无法提取尾帧");
    return {
      ...s,
      hold,
      tail: path.relative(root, file).split(path.sep).join("/"),
    };
  });
  return { ...d, scenes };
}
function probeFont(name) {
  fs.accessSync(path.join(root, "cognition", name));
}
function previewRange(duration, start = 0, seconds = 4) {
  const from = frame(start),
    to = Math.min(frame(duration), from + frame(seconds));
  if (
    !Number.isFinite(from) ||
    !Number.isFinite(to) ||
    start < 0 ||
    seconds > 30 ||
    to <= from
  )
    throw Error("预览范围需在片内，至少一帧，最多30秒");
  return { from, to };
}
function main() {
  const [mode, file, out, ...args] = process.argv.slice(2);
  const preview = mode === "preview";
  if (
    !["check", "render", "preview"].includes(mode) ||
    !file ||
    args.length > (preview ? 2 : 0) ||
    (mode !== "check" && !out?.endsWith(".mp4"))
  )
    throw Error(
      "npm run story -- check input.json 或 render input.json out/story.mp4 或 preview input.json out/preview.mp4 [起点秒] [时长秒]",
    );
  const tmp = fs.mkdtempSync(path.join(root, "story-"));
  try {
    const input = validate(JSON.parse(fs.readFileSync(file, "utf8")));
    const range = preview
      ? previewRange(input.durationInSeconds, ...args.map(Number))
      : undefined;
    if (
      preview &&
      (fs.existsSync(out) || fs.existsSync(out.slice(0, -4) + ".jpg"))
    )
      throw Error("预览文件已存在，请使用新文件名");
    const story = prepare(input, tmp, range);
    console.log(
      "预检通过",
      story.scenes.flatMap((s, i) =>
        range &&
        (frame(s.start) >= range.to ||
          frame(story.scenes[i + 1]?.start ?? story.durationInSeconds) <=
            range.from)
          ? []
          : [[s.src, s.hold ?? "无延帧"]],
      ),
    );
    if (mode !== "check") {
      const props = path.join(tmp, "props.json");
      fs.writeFileSync(props, JSON.stringify({ story }));
      execFileSync(
        process.execPath,
        [
          path.resolve("node_modules/@remotion/cli/remotion-cli.js"),
          "render",
          "JsonStory",
          path.resolve(out),
          "--props=" + props,
          "--concurrency=2",
          ...(range
            ? ["--scale=0.25", "--frames=" + range.from + "-" + (range.to - 1)]
            : []),
          ...(process.env.STORY_BROWSER
            ? ["--browser-executable=" + process.env.STORY_BROWSER]
            : []),
        ],
        { stdio: "inherit" },
      );
      if (!preview && story.quality) console.log("QUALITY decoded mix peak",checkRenderedPeak(path.resolve(out)),"dBFS");
      if (range) {
        const sheet = out.slice(0, -4) + ".jpg";
        const stride = Math.max(1, Math.ceil((range.to - range.from) / 12));
        execFileSync("ffmpeg", [
          "-v",
          "error",
          "-n",
          "-i",
          path.resolve(out),
          "-vf",
          "select='not(mod(n," + stride + "))',scale=320:180,tile=4x3",
          "-frames:v",
          "1",
          "-q:v",
          "2",
          path.resolve(sheet),
        ]);
        console.log(
          "预览抽帧",
          sheet,
          "从帧",
          range.from,
          "每",
          stride,
          "帧取一张",
        );
      }
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
if (require.main === module)
  try {
    main();
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
module.exports = { prepare, probe, measure, previewRange, checkAudio };
