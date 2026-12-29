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

function assert(ok, message) {
  if (!ok) throw Error(message);
}
const wordOf = (mark) => (typeof mark === "string" ? mark : mark?.word);

// Only cut between real time units. Word segmentation is a preference, protected
// terms and numbers are hard constraints even if supplied one character at a time.
function paginate(units, protect, hot, anchors) {
  const text = units.map((u) => u.text).join("");
  const blocked = new Set();
  function lock(i, len) {
    for (let j = 1; j < len; j++) blocked.add(i + j);
  }
  for (const word of [
    "外卖",
    "燃气",
    "实实在在",
    ...protect,
    ...(hot ?? []).map(wordOf),
  ]) {
    assert(typeof word === "string" && word.trim(), "保护词和高亮词不能为空");
    for (let i = text.indexOf(word); i !== -1; i = text.indexOf(word, i + 1))
      lock(i, word.length);
  }
  for (const m of text.matchAll(
    /[-+]?\d+(?:[-~至×÷=+*/]\d+)*(?:[十百千万亿]+)?(?:元|块|岁|年|月|天|小时|分钟|秒|%|％)?|[零〇一二两三四五六七八九十百千万亿]+(?:元|块|岁|年|月|天|秒)?/gu,
  ))
    lock(m.index, m[0].length);
  const words = new Set(
    Array.from(
      new Intl.Segmenter("zh", { granularity: "word" }).segment(text),
      (w) => w.index,
    ),
  );
  const offsets = [0];
  for (const u of units) offsets.push(offsets.at(-1) + u.text.length);
  const costs = Array(units.length + 1).fill(Infinity),
    prev = [];
  costs[0] = 0;
  for (let i = 0; i < units.length; i++) {
    if (!Number.isFinite(costs[i])) continue;
    for (let j = i + 1; j <= units.length; j++) {
      if (j > i + 1 && anchors.has(j - 1)) break;
      const str = text.slice(offsets[i], offsets[j]),
        n = Array.from(str).length;
      if (n > 12) break;
      if (blocked.has(offsets[j])) continue;
      const end = units[j - 1].end,
        frames = frame(end) - frame(units[i].start);
      if (frames < 1) continue;
      const pause =
        j === units.length ||
        units[j].start - end >= 0.24 ||
        /[。！？，、；,.!?]$/u.test(str);
      const cost =
        costs[i] +
        (n - 8) ** 2 +
        Math.max(0, 15 - frames) * 3 +
        (pause ? 0 : 15) +
        (words.has(offsets[j]) ? 0 : 20);
      if (cost < costs[j]) {
        costs[j] = cost;
        prev[j] = i;
      }
    }
  }
  const groups = [];
  for (let j = units.length; j > 0;) {
    const i = prev[j];
    assert(
      i !== undefined,
      "无法在 12 字内安全断句，检查保护词、分镜锚点或提供更细的真实语音时间戳",
    );
    const line = text.slice(offsets[i], offsets[j]);
    groups.push({
      first: i,
      until: j,
      subtitle: {
        type: "body",
        text: line,
        start: units[i].start,
        end: units[j - 1].end,
        ...(hot ? { hot: hot.filter((h) => line.includes(wordOf(h))) } : {}),
      },
    });
    j = i;
  }
  return groups.reverse();
}

// Allocate scenes within each pinned interval. Prefer real subtitle boundaries
// close to source durations. Never drop a shot to hide an overlong hold.
function schedule(shots, groups, end, capacities) {
  const time = [0, ...groups.slice(1).map((g) => g.subtitle.start), end];
  const pins = [[0, 0]];
  shots.forEach(({ unit }, i) => {
    if (unit === undefined) return;
    const pos = groups.findIndex((g) => g.first === unit);
    assert(
      pos >= 0 && (i === 0 ? pos === 0 : pos > pins.at(-1)[1]),
      "scenes[" + i + "].unit 未落在有效递增的语音边界",
    );
    if (i) pins.push([i, pos]);
  });
  pins.push([shots.length, groups.length]);
  const starts = [];
  for (let k = 1; k < pins.length; k++) {
    const [a, left] = pins[k - 1],
      [b, right] = pins[k];
    assert(
      right - left >= b - a,
      "可用字幕边界少于镜头数，请明确 unit 锚点或提供更细的语音单元",
    );
    let cursor = left;
    let weight = capacities.slice(a, b).reduce((sum, n) => sum + (n ?? 150), 0);
    for (let i = a; i < b; i++) {
      starts[i] = time[cursor];
      const own = capacities[i] ?? 150;
      const target =
        frame(time[cursor]) +
        ((frame(time[right]) - frame(time[cursor])) * own) / weight;
      weight -= own;
      if (i === b - 1) break;
      const max = right - (b - i - 1);
      let best = cursor + 1;
      while (
        best < max &&
        Math.abs(frame(time[best + 1]) - target) <
          Math.abs(frame(time[best]) - target)
      )
        best++;
      cursor = best;
    }
  }
  return shots.map(({ unit, ...s }, i) => ({ ...s, start: starts[i] }));
}
function compile(plan, speech) {
  fields(
    plan,
    "plan",
    "text audioSrc durationInSeconds scenes tail outro chapters brand notice showRec protect hot",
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
    fields(s, "scene", "src type fx motion volume unit");
  const shots = bodyShots.slice();
  if (outro) {
    const unit = waterAnchor(units, bodyShots);
    assert(
      unit > 0 && bodyShots.every((s) => s.unit === undefined || s.unit < unit),
      "outro 前需保留正文，正文镜头不能进入收尾区间",
    );
    // Pin the shot before pagination so “好” always starts its own subtitle.
    shots.push({ ...waterShot(units[unit].start), unit });
  }
  const anchors = new Set(
    shots.map((s) => s.unit).filter((i) => i !== undefined),
  );
  const groups = paginate(units, protect, hot, anchors);
  const subtitles = groups.map((g) => g.subtitle);
  for (const h of hot ?? [])
    assert(
      subtitles.some((s) => s.hot.includes(h)),
      "未命中高亮 " + wordOf(h),
    );
  const alignment = {
    source: speech.source,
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
    version: 1,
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
