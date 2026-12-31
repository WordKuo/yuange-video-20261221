const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const { execFileSync } = require("node:child_process");
const { visibility, fullPreview } = require("./story-core.cjs").visibility;
const { sync } = require("./story-sync.cjs");
const { parseArgs } = require("node:util");
const { validate, frame } = require("./validate.cjs");
const { prepare, probe, checkAudio } = require("./story.cjs");
const { issue, compare, captions, restore } = require("./story-compare.cjs");
const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const save = (file, obj) =>
  fs.writeFileSync(file, JSON.stringify(obj, null, 2) + "\n", { flag: "wx" });
const publicDir = fs.realpathSync("public");
const fingerprint = crypto.createHash("sha256");
for (const file of [
  __filename,
  require.resolve("./story.cjs"),
  require.resolve("./validate.cjs"),
  require.resolve("./water-outro.cjs"),
  require.resolve("./story-compare.cjs"),
  require.resolve("./story-sync.cjs"),
  require.resolve("./story-quality.cjs"),
])
  fingerprint.update(fs.readFileSync(file));
fingerprint.update(require("./story-core.cjs").version);
const version = fingerprint.digest("hex");
const digest = (data) => crypto.createHash("sha256").update(data).digest("hex");
function assetKey(src, ...params) {
  const file = fs.realpathSync(path.join(publicDir, src));
  if (!file.startsWith(publicDir + path.sep)) throw Error(src + " 超出 public");
  fs.accessSync(file, fs.constants.R_OK);
  const stat = fs.statSync(file, { bigint: true });
  return digest(
    JSON.stringify([
      version,
      file,
      String(stat.ino),
      String(stat.size),
      String(stat.ctimeNs),
      ...params,
    ]),
  );
}
function media(d, tmp, previous) {
  const issues = [],
    plan = [];
  const audio = {
    src: d.audioSrc ?? null,
    status: "absent",
    seconds: null,
    wordSync: "unknown",
  };
  if (d.audioSrc) {
    try {
      audio.key = assetKey(d.audioSrc);
      audio.reused =
        previous?.audio?.key === audio.key &&
        Number.isFinite(previous.audio.seconds);
      const seconds = audio.reused
        ? previous.audio.seconds
        : probe(d.audioSrc).audioDuration;
      if (!Number.isFinite(seconds) || seconds <= 0)
        throw Error("缺少音轨或音轨时长不可读");
      audio.sha256 = audio.reused
        ? previous.audio.sha256
        : digest(fs.readFileSync(path.join(publicDir, d.audioSrc)));
      audio.seconds = seconds;
      audio.status =
        frame(seconds) < frame(d.durationInSeconds) ? "short" : "covered";
      if (audio.status === "short")
        issues.push(
          issue(
            "AUDIO_SHORT",
            "audioSrc",
            seconds + "s / " + d.durationInSeconds + "s",
            "确认是否为留白，核对音频覆盖",
            "warning",
          ),
        );
    } catch (e) {
      audio.status = "unknown";
      issues.push(
        issue("AUDIO_UNKNOWN", "audioSrc", e.message, "补齐可读音轨并重查"),
      );
    }
  }
  const cached = new Map(
    (previous?.plan ?? [])
      .filter((p) => p.status === "measured")
      .map((p) => [p.key, p]),
  );
  d.scenes.forEach((s, i) => {
    const length =
      frame(d.scenes[i + 1]?.start ?? d.durationInSeconds) - frame(s.start);
    const p = {
      src: s.src,
      start: s.start,
      type: s.type,
      frames: length,
      plannedSeconds: length / 30,
      playbackRate: s.type === "image" ? null : (s.playbackRate ?? 1),
      playSeconds: null,
      freezeSeconds: null,
      status: "unknown",
    };
    plan.push(p);
    const loc = "scenes[" + i + "]";
    try {
      p.key = assetKey(s.src, length, s.type, s.volume ?? 0, s.playbackRate ?? 1);
      let result = cached.get(p.key);
      p.reused = !!result;
      if (!result) {
        // A one-shot story shares the renderer's exact probing, frame rounding and tail extraction.
        const [shot] = prepare(
          {
            version: 1,
            durationInSeconds: length / 30,
            scenes: [{ ...s, start: 0 }],
            subtitles: [],
          },
          fs.mkdtempSync(path.join(tmp, "shot-")),
        ).scenes;
        const live = s.type === "image" ? 0 : (shot.hold ?? length);
        result = {
          playSeconds: live / 30,
          freezeSeconds: s.type === "image" ? 0 : (length - live) / 30,
        };
        cached.set(p.key, result);
      }
      p.playSeconds = result.playSeconds;
      p.freezeSeconds = result.freezeSeconds;
      p.status = "measured";
      if (p.freezeSeconds > (d.quality?.maxHoldSeconds??3)+1e-6)
        issues.push(
          issue(
            "LONG_HOLD",
            loc,
            p.freezeSeconds.toFixed(2) + "s 尾帧",
            "确认是否需要补镜或延长素材",
            d.quality ? "error" : "warning",
          ),
        );
    } catch (e) {
      issues.push(
        issue(
          "MEDIA_UNKNOWN",
          loc,
          s.src + " " + e.message,
          "补齐素材或修复预检错误后重查",
        ),
      );
    }
  });
  return { audio, plan, issues };
}
function decodePreview(file, from) {
  if (!file && from === undefined) return;
  if (
    !file ||
    !file.endsWith(".mp4") ||
    !from?.trim() ||
    !Number.isFinite(Number(from)) ||
    Number(from) < 0
  )
    throw Error("样片需 --preview 本地.mp4 和 --from 全片起点秒");
  const input = fs.realpathSync(file);
  if (!fs.statSync(input).isFile()) throw Error("样片需为本地文件");
  const args = ["-v", "error", "-protocol_whitelist", "file"];
  const info = JSON.parse(
    execFileSync("ffprobe", [
      ...args,
      "-select_streams",
      "v:0",
      "-show_streams",
      "-of",
      "json",
      input,
    ]),
  ).streams[0];
  if (
    !info ||
    info.avg_frame_rate !== "30/1" ||
    info.r_frame_rate !== "30/1" ||
    info.width * 9 !== info.height * 16 ||
    !(Number(info.duration) <= 30)
  )
    throw Error("请传入 story preview 的 16:9、30 fps、最多 30 秒的完整样片");
  const pixels = execFileSync(
    "ffmpeg",
    [
      ...args,
      "-i",
      input,
      "-an",
      "-vf",
      `scale=${fullPreview.width}:${fullPreview.height},format=gray`,
      "-frames:v",
      "900",
      "-f",
      "rawvideo",
      "-",
    ],
    { maxBuffer: 128 * 1024 * 1024 },
  );
  const size = frame(Number(info.duration)) * fullPreview.width * fullPreview.height;
  if (!size || pixels.length !== size)
    throw Error("样片解码帧数不符");
  return { from: frame(Number(from)), pixels, fullFrame: true };
}
function inspect(d, reference, cuts, tmp, previous, alignment, sample) {
  const result = {
    issues: [],
    plan: [],
    audio: { status: "unknown", wordSync: "unknown" },
    missing: [],
    textCompared: false,
  };
  try {
    d = validate(d);
  } catch (e) {
    result.issues.push(
      issue("INVALID", "story", e.message, "先修复 JSON 结构或时间"),
    );
    return result;
  }
  try {
    const files = ["NotoSerifSC-Black.ttf"];
    if (d.subtitles.some((x) => x.type === "brush"))
      files.push("brush/ZhiMangXing-Regular.ttf");
    files.forEach((x) =>
      fs.accessSync(path.join(publicDir, "cognition", x), fs.constants.R_OK),
    );
  } catch (e) {
    result.issues.push(
      issue("FONT", "public/cognition", e.message, "恢复字体"),
    );
  }
  if (reference !== undefined) {
    try {
      result.referenceKey = digest(
        JSON.stringify([
          version,
          reference,
          cuts,
          d.durationInSeconds,
          d.scenes.map((s) => [s.start, s.src, s.fx]),
          d.subtitles.map((s) => s.text),
        ]),
      );
      const comparison =
        previous?.referenceKey === result.referenceKey && previous.comparison
          ? previous.comparison
          : compare(d, reference, cuts);
      result.comparison = comparison;
      result.issues.push(...comparison.issues);
      result.missing = comparison.missing;
      result.textCompared = comparison.textCompared;
    } catch (e) {
      result.issues.push(
        issue("REFERENCE", "reference", e.message, "修复快照或删镜标记"),
      );
    }
  }
  result.captionKey = digest(JSON.stringify([version, d.subtitles]));
  result.captionIssues =
    previous?.captionKey === result.captionKey
      ? previous.captionIssues
      : captions(d.subtitles);
  result.issues.push(...result.captionIssues);
  const measured = media(d, tmp, previous);
  result.issues.push(...measured.issues);
  result.plan = measured.plan;
  result.audio = measured.audio;
  if (d.quality || d.audioMix?.background || [...d.subtitles,...(d.chapters??[])].some(x=>x.sfx?.length)) {
    try {
      result.quality=checkAudio(d);
      if (d.quality && alignment===undefined) alignment=read(path.join(publicDir,d.quality.alignmentSrc));
    } catch(e) {
      result.issues.push(issue("QUALITY_AUDIO","quality",e.message,"由配音/复核 Agent 修正真实证据及音效素材"));
    }
  }
  result.syncKey = digest(
    JSON.stringify([
      result.captionKey,
      alignment,
      d.durationInSeconds,
      d.audioSrc,
      measured.audio.sha256,
    ]),
  );
  result.sync =
    previous?.syncKey === result.syncKey && previous.sync?.status === "verified"
      ? previous.sync
      : sync(d, alignment, measured.audio);
  result.issues.push(...result.sync.issues);
  result.audio.wordSync = result.sync.status;
  result.visual = visibility(d, result.sync, sample);
  result.issues.push(...result.visual.issues);
  if (sample && !result.visual.rows.some((r) => r.measurement === "contrast"))
    result.issues.push(
      issue(
        "NO_VISUAL_SAMPLE",
        "preview",
        "没有可测的完整正文字幕",
        "检查样片起点和字幕覆盖",
        "warning",
      ),
    );
  return result;
}
function decide(r, repair, round, previousCount = Infinity, retime = false) {
  const errors = r.issues.filter((x) => x.severity === "error");
  if (!errors.length) return ["ready", "无阻断项，请复核告警"];
  if (
    errors.some(
      (x) =>
        !(repair && x.code === "MISSING_SCENE") &&
        !(
          retime &&
          r.textCompared &&
          ["CUE_DRIFT", "GLOBAL_OFFSET", "CUMULATIVE_DRIFT"].includes(x.code)
        ),
    )
  )
    return ["blocked", "按 issues 中的 action 处理阻断项"];
  if (errors.length >= previousCount)
    return ["blocked", "阻断项未减少，停止重复尝试"];
  if (round >= 3) return ["exhausted", "已达三轮上限"];
  return ["retry", "仅执行明确授权的分镜恢复或时间戳复位"];
}
function report(r, dir) {
  const prefix = path.join(dir, "round-" + r.round);
  save(prefix + ".json", r);
  const lines = [
    r.status + " " + r.reason + " " + prefix + ".json",
    "原稿正文比对 " +
      r.textCompared +
      "，音轨 " +
      r.audio.status +
      " " +
      (r.audio.seconds ?? "—") +
      "s，同步 " +
      (r.sync?.status ?? "unverified") +
      "，旁白结束 " +
      (r.sync?.narrationEnd ?? "—") +
      "s，尾部 " +
      (r.sync?.postNarrationSeconds ?? "—") +
      "s",
    ...(r.sync?.rows?.length
      ? [
          `起点偏移中位数 ${r.sync.median}s，末句与首句差 ${r.sync.drift ?? "—"}s`,
        ]
      : []),
    ...(r.visual?.rows ?? [])
      .filter((x) => x.measurement === "contrast")
      .map(
        (x) =>
          "subtitles[" +
          x.cue +
          "] 显字参考 " +
          x.contrastTime +
          "s，入场延迟 " +
          x.cueDelay +
          "s，距 " +
          r.visual.source +
          " 起点 " +
          (x.voiceDelta === null ? "未知" : x.voiceDelta + "s"),
      ),
    ...r.plan.map(
      (p, i) =>
        "scenes[" +
        i +
        "] " +
        p.src +
        " @" +
        p.start +
        "s 计划 " +
        p.plannedSeconds.toFixed(2) +
        "s " +
        (p.status === "unknown"
          ? "unknown"
          : p.type === "image"
            ? "静态图"
            : (p.playbackRate === 1 ? "原速 " : p.playbackRate.toFixed(3) + " 倍速 ") +
              p.playSeconds.toFixed(2) +
              "s 定格 " +
              p.freezeSeconds.toFixed(2) +
              "s") +
        (p.reused ? " (复用)" : ""),
    ),
    ...r.issues.map((x) =>
      [x.severity, x.code, x.location, x.message, x.action].join(" "),
    ),
  ];
  if (r.candidate) lines.push("候选 " + r.candidate);
  fs.writeFileSync(prefix + ".txt", lines.join("\n") + "\n", { flag: "wx" });
  console.log(lines.join("\n"));
}
function main() {
  const { values: o, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      alignment: { type: "string" },
      preview: { type: "string" },
      from: { type: "string" },
      retime: { type: "boolean" },
      reference: { type: "string" },
      cut: { type: "string", multiple: true },
      repair: { type: "boolean" },
      resume: { type: "string" },
    },
  });
  if (positionals.length !== 1)
    throw Error(
      "npm run story:qa -- story.json [--reference original.json] [--cut 261.55] [--repair] [--alignment words.json] [--retime] [--preview clip.mp4 --from 0] [--resume round-1.json]",
    );
  const [file] = positionals;
  fs.mkdirSync("out", { recursive: true });
  const dir = fs.mkdtempSync("out/qa-"),
    tmp = fs.mkdtempSync(path.join(publicDir, "story-"));
  try {
    let d, reference, previous, alignment, sample;
    const cuts = (o.cut ?? []).map(Number);
    try {
      d = read(file);
      if (o.preview && (o.repair || o.retime))
        throw Error("样片只用于检查，请在修复后重新渲染再测");
      sample = decodePreview(o.preview, o.from);
      if (o.reference) {
        reference = read(o.reference);
        if (reference?.outro !== undefined) {
          const story = validate(reference);
          reference = {
            durationInSeconds: story.durationInSeconds,
            scenes: story.scenes,
            text: story.subtitles.map((s) => s.text).join(""),
          };
        }
      }
      if (o.alignment) alignment = read(o.alignment);
      if (o.retime && (!o.reference || !o.alignment))
        throw Error("--retime 需原稿和真实对齐");
      if (o.cut?.some((x) => !x.trim())) throw Error("空删镜标记");
      if ((cuts.length || o.repair) && !o.reference)
        throw Error("删镜或修复需 --reference");
      if (o.resume) {
        previous = read(o.resume);
        if (
          !Array.isArray(previous?.plan) ||
          !Array.isArray(previous.captionIssues)
        )
          previous = undefined;
      }
    } catch (e) {
      report(
        {
          round: 1,
          file,
          status: "blocked",
          reason: "输入不可读",
          textCompared: false,
          issues: [issue("INPUT", "input", e.message, "检查参数、路径及 JSON")],
          plan: [],
          audio: { status: "unknown", wordSync: "unknown" },
        },
        dir,
      );
      return 1;
    }
    // Never base a proposed edit on cached reference, transcription or media results supplied by a caller.
    if (o.repair || o.retime) previous = undefined;
    let count = Infinity;
    for (let round = 1; round <= 3; round++) {
      const r = {
        round,
        file,
        reference: o.reference,
        requested: { repair: !!o.repair, retime: !!o.retime },
        cuts,
        alignment: o.alignment,
        ...inspect(d, reference, cuts, tmp, previous, alignment, sample),
      };
      if (round > 1)
        save(path.join(dir, "round-" + round + "-attempt.json"), d);
      [r.status, r.reason] = decide(r, o.repair, round, count, o.retime);
      if (r.status === "retry") {
        try {
          let next = d;
          if (r.missing.length) next = restore(next, r.missing);
          if (o.retime && r.sync?.status === "mismatch") {
            const subtitles = d.subtitles.map((s, i) => {
              const [start, end] = r.sync.rows[i].speech;
              return { ...s, start, end };
            });
            next = validate({ ...next, subtitles });
          }
          d = next;
        } catch (e) {
          r.status = "blocked";
          r.reason = e.message;
          r.issues.push(
            issue("UNSAFE_RESTORE", "reference", e.message, "人工补齐快照"),
          );
        }
      }
      if (round > 1 && r.status === "ready") {
        r.candidate = path.join(dir, "candidate.json");
        save(r.candidate, d);
      }

      report(r, dir);
      if (r.status !== "retry")
        return r.status === "ready" ? 0 : r.status === "exhausted" ? 2 : 1;
      count = r.issues.filter((x) => x.severity === "error").length;
      previous = r;
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
if (require.main === module)
  try {
    process.exitCode = main();
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
module.exports = { decide };
