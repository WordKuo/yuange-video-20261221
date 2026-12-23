const fs = require("node:fs"),
  path = require("node:path");
const { spawnSync } = require("node:child_process");
const { paginate } = require("../out/tests/pagination");
const { subtitleFit } = require("../out/tests/subtitleFit");
const fps = 30;
function run(bin, args, live = false) {
  const r = spawnSync(bin, args, {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    stdio: live ? "inherit" : "pipe",
  });
  if (r.error) throw r.error;
  if (r.status !== 0)
    throw Error(
      bin +
        " 失败 " +
        (r.stderr || r.signal || r.status).toString().slice(-900),
    );
  return r.stdout;
}
function probe(file) {
  return JSON.parse(
    run(process.env.FFPROBE || "ffprobe", [
      "-v",
      "error",
      "-show_streams",
      "-show_format",
      "-of",
      "json",
      file,
    ]),
  );
}
function asset(name) {
  const root = fs.realpathSync("public");
  if (typeof name !== "string" || !name || path.isAbsolute(name))
    throw Error("无效素材路径 " + name);
  const file = fs.realpathSync(path.join(root, name));
  if (!file.startsWith(root + path.sep) || !fs.statSync(file).isFile())
    throw Error("素材必须在 public 内 " + name);
  return file;
}
function preflight(data, report, requireAudio) {
  const { durationInSeconds: duration, scenes, audioSrc } = data;
  const check = (ok, msg) => {
    if (!ok) throw Error(msg);
  };
  check(
    Number.isFinite(duration) &&
      duration > 0 &&
      Array.isArray(scenes) &&
      scenes[0]?.start === 0,
    "检查总时长和首幕起点",
  );
  const font = fs.readFileSync(asset("cognition/NotoSerifSC-Black.ttf"));
  check(font.length > 1024 && font.readUInt32BE() === 65536, "字幕字体无效");
  report.frames = Math.round(duration * fps);
  report.pages = 0;
  const decoded = new Set();
  for (const [i, s] of scenes.entries()) {
    const next = scenes[i + 1]?.start,
      end = next ?? duration,
      label = "第" + (i + 1) + "幕 ";
    check(
      Number.isFinite(s.start) &&
        Math.round(s.start * fps) < Math.round(end * fps),
      label + "时间不递增",
    );
    check(
      s.fx === undefined || [1, 2, 3, 5, 6, 7, 8].includes(s.fx),
      label + "转场无效",
    );
    const file = asset(s.image);
    if (!decoded.has(file)) {
      run(process.env.FFMPEG || "ffmpeg", [
        "-v",
        "error",
        "-xerror",
        "-i",
        file,
        "-map",
        "0:v:0",
        "-frames:v",
        "1",
        "-f",
        "null",
        "-",
      ]);
      decoded.add(file);
    }
    check(Array.isArray(s.cues), label + "缺少 cues");
    const timeline = (items) =>
      items.forEach((p, j) => {
        check(
          Number.isFinite(p.start) &&
            p.start >= s.start &&
            p.start < end &&
            (!j || p.start > items[j - 1].start),
          label + "时间越界或乱序 " + p.start,
        );
        check(
          typeof p.text === "string" &&
            p.text.trim() &&
            (p.hot === undefined ||
              (Array.isArray(p.hot) &&
                p.hot.every((w) => typeof w === "string" || (w && typeof w.word === "string" && ["gold","red","cyan","green",undefined].includes(w.color))))),
          label + "字幕或关键词无效",
        );
      });
    timeline(s.cues);
    if (!s.pages && s.pageTable) {
      const clean = (t) => t.replace(/[，。！？、；：,.!?;:]/g, "");
      check(
        s.cues.map((c) => clean(c.text)).join("") ===
          s.pageTable.map((row) => row[0]).join(""),
        label + "页表与配音文案不符",
      );
    }
    const pages = paginate(s, next, duration);
    timeline(pages);
    check(!s.cues.length || pages.length, label + "缺失字幕");
    if (!s.pages && s.pageTable)
      check(pages.length === s.pageTable.length, label + "页表未完全使用");
    for (const [j, p] of pages.entries()) {
      check(
        Number.isFinite(p.end) &&
          p.end > p.start &&
          ["smash", "left", "right", "fade", "gold", "chars"].includes(p.anim),
        label + "页尾或动画无效",
      );
      const { text, size, base } = subtitleFit(p, s.key);
      check(text && size >= 64, label + "字幕过长或为空，请重新分页 " + text);
      if (size < base)
        report.warnings.push(label + text + " 自动缩至 " + size + "px");
      const visible = (pages[j + 1]?.start ?? end) - p.start;
      if (visible < 0.12)
        report.warnings.push(label + text + " 显示不足 0.12 秒");
    }
    report.pages += pages.length;
  }
  if (!audioSrc) {
    check(!requireAudio, "缺少整片 audioSrc，静音整片需显式指定 --silent");
    report.warnings.push("未配置混音，静音渲染");
  } else {
    const info = probe(asset(audioSrc)),
      audio = info.streams.find((s) => s.codec_type === "audio");
    check(audio, "没有音频流");
    report.audioSeconds = Number(audio.duration ?? info.format.duration);
    check(
      Math.abs(report.audioSeconds - duration) <= 0.5,
      "混音与全片时长相差超过 0.5 秒",
    );
  }
}
function analyze(ys, starts) {
  const issues = [];
  let dark = 0;
  for (let i = 0; i < ys.length; i++) {
    const y = ys[i];
    if (!Number.isFinite(y)) throw Error("亮度数据无效");
    dark = y <= 20 ? dark + 1 : 0;
    // The first few frames of each opposing slide intentionally expose the dark stage.
    if (dark === 6 || (dark === 1 && !starts.includes(i)))
      issues.push({ frame: i, type: "black" });
    if (
      y >= 230 ||
      (i > 0 && i + 1 < ys.length && y - Math.max(ys[i - 1], ys[i + 1]) > 40)
    )
      issues.push({ frame: i, type: "flash" });
  }
  return {
    frames: ys.length,
    min: ys.reduce((a, b) => Math.min(a, b)),
    max: ys.reduce((a, b) => Math.max(a, b)),
    issues,
  };
}
function inspect(file, data, n) {
  const streams = probe(file).streams,
    v = streams.find((x) => x.codec_type === "video");
  if (v?.width !== 1920 || v.height !== 1080 || v.r_frame_rate !== "30/1")
    throw Error("画幅或帧率不符");
  if (data.audioSrc && !streams.some((x) => x.codec_type === "audio"))
    throw Error("成片缺失音轨");
  const output = run(process.env.FFMPEG || "ffmpeg", [
    "-v",
    "error",
    "-i",
    file,
    "-vf",
    "scale=320:180,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=-",
    "-an",
    "-f",
    "null",
    "-",
  ]);
  const ys = Array.from(output.matchAll(/YAVG=([\d.]+)/g), (m) => Number(m[1]));
  if (ys.length !== n) throw Error("帧数异常 " + ys.length + "/" + n);
  return analyze(
    ys,
    data.scenes.map((s) => Math.round(s.start * fps)),
  );
}
module.exports = { analyze, inspect, preflight };
if (require.main === module) {
  const args = process.argv.slice(2),
    files = args.filter((x) => !x.startsWith("--"));
  for (const flag of args.filter((x) => x.startsWith("--")))
    if (!["--full", "--silent", "--check"].includes(flag))
      throw Error("未知参数 " + flag);
  if (!files.length) files.push("src/cognition/example-props.json");
  const batch = path.resolve(
    "out",
    "qa",
    new Date().toISOString().replace(/[:.]/g, "-") + "-" + process.pid,
  );
  console.log(batch);
  for (const [index, input] of files.entries()) {
    const dir = path.join(batch, index + "-" + path.basename(input, ".json"));
    fs.mkdirSync(dir, { recursive: true });
    const report = { input, warnings: [], status: "failed" };
    try {
      const data = JSON.parse(fs.readFileSync(input, "utf8"));
      const full = args.includes("--full");
      preflight(data, report, full && !args.includes("--silent"));
      const props = path.join(dir, "props.json");
      fs.writeFileSync(props, JSON.stringify(data, null, 2));
      if (!args.includes("--check")) {
        for (const kind of full ? ["sample", "full"] : ["sample"]) {
          const n =
            kind === "sample" ? Math.min(150, report.frames) : report.frames;
          const file = path.join(dir, kind + ".mp4");
          run(
            path.resolve("node_modules/.bin/remotion"),
            [
              "render",
              "CognitionVideo",
              file,
              "--props=" + props,
              "--frames=0-" + (n - 1),
              "--concurrency=" + (process.env.QA_CONCURRENCY || 2),
              ...(process.env.QA_BINARIES
                ? [
                    "--binaries-directory=" +
                      path.resolve(process.env.QA_BINARIES),
                  ]
                : []),
            ],
            true,
          );
          report[kind] = inspect(file, data, n);
          if (kind === "sample")
            run(process.env.FFMPEG || "ffmpeg", [
              "-v",
              "error",
              "-i",
              file,
              "-vf",
              "select=not(mod(n\\," +
                Math.ceil(n / 10) +
                ")),scale=480:270,tile=5x2",
              "-frames:v",
              "1",
              path.join(dir, "contact.jpg"),
            ]);
          if (report[kind].issues.length)
            throw Error(kind + " 检测到可疑黑帧或闪白，详见报告");
          if (n === report.frames && full && kind === "sample") {
            fs.copyFileSync(file, path.join(dir, "full.mp4"));
            report.full = report.sample;
            break;
          }
        }
      }
      report.status = "passed";
    } catch (e) {
      report.error = e.message;
      process.exitCode = 1;
    }
    fs.writeFileSync(
      path.join(dir, "report.json"),
      JSON.stringify(report, null, 2),
    );
    console.log(input, report.status, report.error || "", report.warnings);
  }
}
