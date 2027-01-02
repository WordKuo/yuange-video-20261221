// Compile a new episode from the approved script and measured speech boundaries.
// Existing v1 stories never pass through this compiler.
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { validate, frame, asset, fields } = require("./validate.cjs");
const { clean, compareText } = require("./story-compare.cjs");
const { sync } = require("./story-sync.cjs");
const { waterAnchor, waterShot } = require("./water-outro.cjs");
const { probe, measure } = require("./story.cjs");

const { assert, wordOf, paginate, schedule } =
  require("./story-core.cjs").planning;

function compile(plan, speech) {
  fields(
    plan,
    "plan",
    "text audioSrc durationInSeconds scenes tail outro chapters brand notice showRec protect hot subtitleLayout subtitleStyle sceneStyle audioMix branding overlays quality",
  );
  const {
    text,
    audioSrc,
    scenes: bodyShots,
    tail,
    outro,
    protect = [],
    hot,
    durationInSeconds,
    ...style
  } = plan;
  asset(audioSrc, "audioSrc", /\.(wav|mp3|m4a)$/i);
  const track = probe(audioSrc);
  assert(
    Number.isFinite(track.audioDuration) && track.audioDuration > 0,
    "缺少实际音频时长",
  );
  const audio = {
    seconds: track.audioDuration,
    sha256: createHash("sha256")
      .update(fs.readFileSync(track.full))
      .digest("hex"),
  };
  assert(audio.sha256 === speech?.audioSha256, "时间戳必须对应最终音频 SHA256");
  if ("outro" in plan) {
    assert(outro === "water", "outro 仅支持 water");
    assert(!("tail" in plan), "outro 与独立 tail 互斥");
    if ("durationInSeconds" in plan)
      assert(
        Number.isFinite(durationInSeconds) &&
          durationInSeconds > 0 &&
          durationInSeconds <= 86400,
        "durationInSeconds 无效",
      );
  }
  const units = speech.units;
  assert(
    ["tts", "forced"].includes(speech.source) &&
      Array.isArray(units) &&
      units.length,
    "需真实 TTS 或对齐时间戳",
  );
  assert(
    typeof text === "string" &&
      clean(text) &&
      Array.isArray(protect) &&
      (!("hot" in plan) || Array.isArray(hot)),
    "检查 text、protect、hot",
  );
  const duration = outro
    ? units.at(-1)?.end
    : (durationInSeconds ?? frame(audio.seconds) / 30);
  const end = tail?.start ?? duration;
  const limit = outro
    ? Math.min(durationInSeconds ?? Infinity, audio.seconds + 1 / 30)
    : end;
  units.forEach((u, i) => {
    assert(
      typeof u?.text === "string" &&
        clean(u.text) &&
        Number.isFinite(u.start) &&
        Number.isFinite(u.end) &&
        u.start >= (units[i - 1]?.end ?? 0) &&
        u.end > u.start &&
        u.end <= limit &&
        u.cue === undefined,
      "speech.units[" +
        i +
        "] 需按时间排列的原始单元，不可与片尾重叠或预填 cue",
    );
  });
  const drift = compareText(text, units).find((x) => x.severity === "error");
  if (drift)
    throw Error(drift.code + " " + drift.message + "，请核对原稿和转写");
  assert(
    !/\d[.．:：]\d/.test(text + "\n" + units.map((u) => u.text).join("")),
    "旧版会隐藏小数点或时间冒号，请人工确认数字显示",
  );
  assert(Array.isArray(bodyShots) && bodyShots.length, "至少需要一幕");
  for (const s of bodyShots)
    fields(s, "scene", "src type fx motion volume unit camera transition");
  const shots = bodyShots.slice();
  if (outro) {
    const unit = waterAnchor(units, bodyShots);
    assert(
      unit > 0 && bodyShots.every((s) => s.unit === undefined || s.unit < unit),
      "outro 前需保留正文，正文镜头不能进入收尾区间",
    );
    // Pin the shot before pagination so “好” always starts its own subtitle.
    shots.push({ ...waterShot(units[unit].start, duration), unit });
  }
  const anchors = new Set(
    shots.map((s) => s.unit).filter((i) => i !== undefined),
  );
  const groups = paginate(units, protect, hot ?? (plan.quality ? [] : undefined), anchors);
  const subtitles = groups.map((g) => g.subtitle);
  for (const h of hot ?? [])
    assert(
      subtitles.some((s) => s.hot.includes(h)),
      "未命中高亮 " + wordOf(h),
    );
  const alignment = {
    source: speech.source,
    ...(speech.provenance ? {provenance:speech.provenance}:{}),
    audioSha256: audio.sha256,
    units: groups.flatMap(({ first, until }, cue) =>
      units
        .slice(first, until)
        .map(({ text, start, end }) => ({ text, start, end, cue })),
    ),
  };
  const media = tail ? [...shots, tail] : shots;
  const capacities = media.map(({ unit, ...s }, i) => {
    validate({
      version: 1,
      durationInSeconds: 1,
      scenes: [{ ...s, start: 0 }],
      subtitles: [],
    });
    return measure(s, i).frames;
  });
  const scenes = schedule(shots, groups, end, capacities);
  if (tail) scenes.push(tail);
  const story = validate({
    version: plan.quality ? 2 : 1,
    durationInSeconds: duration,
    audioSrc,
    ...style,
    scenes,
    subtitles,
  });
  const check = sync(story, alignment, audio);
  assert(
    check.status === "verified",
    check.issues[0]?.message ?? "时间轴未验证",
  );
  const timeline = scenes.map((s, i) => {
    const frames = frame(scenes[i + 1]?.start ?? duration) - frame(s.start);
    const source = capacities[i];
    const hold = source === null ? 0 : Math.max(0, frames - source);
    return {
      src: s.src,
      start: s.start,
      frames,
      sourceFrames: source,
      freezeSeconds: hold / 30,
      warnings: [
        ...(hold > 90 ? ["LONG_HOLD"] : []),
        ...(s.fx && frames < 99 ? ["SHORT_FX"] : []),
      ],
    };
  });
  return {
    story,
    alignment,
    reference: { text, durationInSeconds: duration, scenes },
    timeline,
  };
}
function main() {
  const [mode, id, ...args] = process.argv.slice(2);
  assert(
    !args.length &&
      ["init", "build"].includes(mode) &&
      /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(id ?? ""),
    "npm run story:plan -- init 或 build ep09",
  );
  const dir = path.join("episodes", id);
  const write = (file, obj) =>
    fs.writeFileSync(file, JSON.stringify(obj, null, 2) + "\n", { flag: "wx" });
  if (mode === "init") {
    fs.mkdirSync(path.join("public", dir), { recursive: true });
    fs.mkdirSync(dir, { recursive: true });
    write(path.join(dir, "plan.json"), {
      text: "",
      outro: "water",
      audioSrc: dir + "/voice.wav",
      quality: {alignmentSrc: dir + "/alignment-primary.json", independentAlignmentSrc: dir + "/alignment-independent.json"},
      hot: [],
      sceneStyle: {shadeOpacity: 0.65, continuousBackground: true},
      scenes: [{ type: "micro", src: dir + "/01.mp4", fx: 1 }],
      chapters: [],
    });
    console.log(
      dir +
        "/plan.json，请准备同目录 speech.json 及 public/" +
        dir +
        " 内的素材",
    );
    return;
  }
  const read = (name) =>
    JSON.parse(fs.readFileSync(path.join(dir, name + ".json"), "utf8"));
  const data = compile(read("plan"), read("speech"));
  fs.mkdirSync(path.join("out", id), { recursive: true });
  const out = fs.mkdtempSync(path.join("out", id, "build-"));
  for (const [name, value] of Object.entries(data))
    write(path.join(out, name + ".json"), value);
  console.log(data.timeline);
  console.log(
    "npm run story:qa -- " +
      out +
      "/story.json --reference " +
      out +
      "/reference.json --alignment " +
      out +
      "/alignment.json",
  );
}
if (require.main === module)
  try {
    main();
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
module.exports = { compile, paginate, schedule };
