const fs = require("node:fs"),
  path = require("node:path"),
  { execFileSync } = require("node:child_process");
const { validate, frame } = require("./validate.cjs");
const root = fs.realpathSync("public");
function probe(src) {
  const full = fs.realpathSync(path.join(root, src));
  if (!full.startsWith(root + path.sep)) throw Error(src + " 超出 public");
  const { streams } = JSON.parse(
    execFileSync("ffprobe", [
      "-v",
      "error",
      "-show_streams",
      "-of",
      "json",
      full,
    ]),
  );
  return {
    full,
    v: streams.find((s) => s.codec_type === "video"),
    audio: streams.some((s) => s.codec_type === "audio"),
    audioDuration: Number(streams.find((s) => s.codec_type === "audio")?.duration),
  };
}
function prepare(d, tmp) {
  validate(d);
  if (d.audioSrc && !probe(d.audioSrc).audio)
    throw Error(d.audioSrc + " 没有音轨");
  probeFont("NotoSerifSC-Black.ttf");
  if (d.subtitles.some((x) => x.type === "brush"))
    probeFont("brush/ZhiMangXing-Regular.ttf");
  const scenes = d.scenes.map((s, i) => {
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
      return s;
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
    const hold = Math.ceil(until * 30 - 1e-5);
    const length =
      frame(d.scenes[i + 1]?.start ?? d.durationInSeconds) - frame(s.start);
    if (hold >= length) return s;
    const file = path.join(tmp, i + ".png");
    execFileSync("ffmpeg", [
      "-v",
      "error",
      "-i",
      full,
      "-map",
      "0:v:0",
      "-vf",
      "select=eq(n\\," + (pts.length - 1) + ")",
      "-frames:v",
      "1",
      file,
    ]);
    if (!fs.existsSync(file)) fail("无法提取尾帧");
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
function main() {
  const [mode, file, out, ...args] = process.argv.slice(2);
  if (
    !["check", "render"].includes(mode) ||
    !file ||
    args.length ||
    (mode === "render" && !out?.endsWith(".mp4"))
  )
    throw Error(
      "npm run story -- check input.json 或 render input.json out/story.mp4",
    );
  const tmp = fs.mkdtempSync(path.join(root, "story-"));
  try {
    const story = prepare(JSON.parse(fs.readFileSync(file, "utf8")), tmp);
    console.log(
      "预检通过",
      story.scenes.map((s) => [s.src, s.hold ?? "无延帧"]),
    );
    if (mode === "render") {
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
          ...(process.env.STORY_BROWSER
            ? ["--browser-executable=" + process.env.STORY_BROWSER]
            : []),
        ],
        { stdio: "inherit" },
      );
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
module.exports = { prepare, probe };
