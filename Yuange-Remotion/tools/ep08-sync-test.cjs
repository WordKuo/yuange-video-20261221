// Offline audit of one EP08 candidate. No edits to the story or renderer.
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { frame, validate } = require("./validate.cjs");
const { sync } = require("./story-sync.cjs");
if (process.argv[2] === "--refturn")
  console.log("先复查历史混音。下列历史统计不代表新版音频对齐。");
const liveFile = require.resolve("../src/cognition/ep08-story.json");
const candidate = require("../src/cognition/ep08-sync-candidate.json");
const evidence = require("../../work/ep08/sync-evidence.json");
const { rows, frameRate: fps, lastCue } = evidence;
const digest = (file) =>
  createHash("sha256").update(fs.readFileSync(file)).digest("hex");
// The published story gained a different opening mix after the ASR audit.
// Restore only that reference in memory and verify every byte of the historical input.
const liveStory = require(liveFile);
validate(liveStory);
const baseline = fs
  .readFileSync(liveFile, "utf8")
  .replace(
    JSON.stringify(liveStory.audioSrc),
    JSON.stringify(evidence.audioFile),
  );
assert.equal(
  createHash("sha256").update(baseline).digest("hex"),
  evidence.baselineSha256,
);
const original = JSON.parse(baseline);
const audio = path.join(__dirname, "../public", original.audioSrc);
const audioHash = digest(audio);
assert.equal(audioHash, evidence.audioSha256);

assert.equal(evidence.audioFile, original.audioSrc);
assert.equal(fps, 30);
assert.equal(evidence.ctcStepSeconds, 0.06);
assert.equal(rows.length, 220);
assert.equal(original.subtitles.length, rows.length);
validate(original);
validate(candidate);

// Literal readings in this episode only. A differing number must remain a mismatch.
const readings = {
  "3000-5000": "三千至五千",
  15000: "一万五千",
  96000: "九六零零零",
  8000: "八千",
  7000: "七千",
  5000: "五千",
  1000: "一千",
  "10万": "十万",
  "30岁": "三十岁",
  "50元": "五十元",
  "2万": "两万",
  "3万": "三万",
  "5万": "五万",
  "4千": "四千",
};
const numbers = new RegExp(
  Object.keys(readings)
    .sort((a, b) => b.length - a.length)
    .join("|"),
  "g",
);
const compact = (text) => text.replace(/\s/g, "");
const spoken = (text) =>
  compact(text).replace(numbers, (token) => readings[token]);
const round = (n) => Math.round(n * 1000) / 1000;
const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  return round((sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2);
};
const expected = structuredClone(original);
for (const [i, r] of rows.entries()) {
  const source = original.subtitles[i],
    sub = candidate.subtitles[i];
  const { a, b, local } = r;
  assert.equal(r.cue, i);
  assert.equal(r.text, source.text);
  assert.deepEqual(r.old, [source.start, source.end]);
  assert.deepEqual(r.new, [sub.start, sub.end]);
  assert.equal(source.type, "body");
  assert.ok(["gold", "fade"].includes(source.anim ?? "fade"));
  const onset = median([a[0], b[0], ...local.map(([t]) => t)]);
  assert.equal(onset, r.onset);
  const review = [];
  if ([a, b].some((s) => s[2] !== spoken(r.text))) review.push("text");
  if (round(Math.abs(a[0] - b[0])) > 0.06) review.push("spread");
  if ([a, b].some((s) => round(Math.abs(s[1] - sub.end)) > 0.2))
    review.push("end");
  assert.deepEqual(r.review, review, "review flags at " + i);
  if (
    review.includes("spread") ||
    [a, b].some((s) => s[2].slice(0, 2) !== spoken(r.text).slice(0, 2))
  ) {
    assert.equal(local.length, 2);
    assert.ok(local.every(([time]) => round(Math.abs(time - onset)) <= 0.04));
  }
  const target = Math.max(0, frame(onset) - 1);
  const start =
    !i || Math.abs(frame(source.start) - target) <= 2
      ? source.start
      : round(target / fps);
  expected.subtitles[i].start = start;
  if (i) expected.subtitles[i - 1].end = start;
  assert.ok(sub.end >= Math.max(a[1], b[1]), "cut off last detection at " + i);
  assert.ok(frame(sub.end) - frame(sub.start) >= 12);
  const offset = (t) => Math.round(((frame(t) + 1) / fps - onset) * 1000);
  assert.equal(r.beforeMs, offset(source.start));
  assert.equal(r.afterMs, offset(sub.start));
}
assert.equal(
  lastCue.endFrameExclusive,
  Math.ceil(lastCue.quietWindowStart * fps),
);
expected.subtitles.at(-1).end = lastCue.endFrameExclusive / fps;
// The "好" onset coincides with the first non-transparent title frame.
const signoff = expected.subtitles.at(-4);
assert.equal(signoff.text, "好了 这里是财富认知局");
assert.equal((frame(signoff.start) + 1) / fps, rows.at(-4).onset);
assert.equal(expected.subtitles.at(-1).text, "我们下期见");
expected.durationInSeconds = expected.subtitles.at(-1).end;
expected.scenes[expected.scenes.length - 1] = {
  start: rows.at(-4).onset,
  type: "micro",
  src: "cognition/ep08-motion/closing-water.mp4",
  volume: 0.25,
};
assert.deepEqual(
  candidate,
  expected,
  "only reviewed timings and the sign-off may change",
);
assert.deepEqual(
  [2, 10, 11].map((i) => candidate.subtitles[i].text),
  ["10万块", "也就96000", "连10万元的"],
);
assert.equal(candidate.scenes[0].fx, 1);
const water = candidate.scenes.at(-1);
const waterFrames = frame(candidate.durationInSeconds) - frame(water.start);
assert.equal(waterFrames, 168);
const { measure, probe } = require("./story.cjs");
const liveFrames = measure(water, candidate.scenes.length - 1).frames;
assert.equal(frame(probe(water.src).audioDuration), liveFrames);
assert.equal(waterFrames - liveFrames, 18);
assert.ok(
  frame(candidate.durationInSeconds) < frame(305),
  "old standalone water must not play",
);
// Check the recorded excerpt measurements against this exact candidate.
const sampleDiffs = [];
for (const clip of evidence.samples) {
  const [from, to] = clip.range;
  assert.equal(clip.frames, frame(to) - frame(from));
  if (clip.sample === "closing") assert.equal(to, candidate.durationInSeconds);
  for (const [i, localFrame, visible, peak, delta] of clip.checks) {
    const first = frame(candidate.subtitles[i].start);
    assert.equal(first - frame(from), localFrame);
    assert.equal(round((first + 1) / fps), visible);
    assert.ok(
      clip.tokens.some(
        ([time, word]) => time === peak && word === spoken(rows[i].text)[0],
      ),
    );
    assert.equal(Math.round(((first + 1) / fps - peak) * 1000), delta);
    sampleDiffs.push(Math.abs(delta));
  }
}
assert.equal(sampleDiffs.length, 16);
assert.equal(Math.max(...sampleDiffs), 87);
sampleDiffs.sort((a, b) => a - b);
assert.equal((sampleDiffs[7] + sampleDiffs[8]) / 2, 27);
for (const k of ["a", "b"])
  assert.equal(
    round(rows.at(-1)[k][1] - evidence.ctcStepSeconds),
    lastCue.lastTokenPeak,
  );
const pcm = execFileSync(
  "ffmpeg",
  ["-v", "error", "-i", audio, "-ar", "16000", "-ac", "1", "-f", "s16le", "-"],
  { maxBuffer: 16 * 1024 * 1024 },
);
const sample = (sec) => Math.round(sec * 16000) * 2;
const silence = pcm.subarray(
  sample(lastCue.quietWindowStart),
  sample(lastCue.quietWindowEnd),
);
assert.equal(silence.length, 19200);
assert.ok(silence.every((byte) => byte === 0));
assert.ok(pcm.subarray(sample(306), sample(311)).some((byte) => byte !== 0));
let exportDir;
if (process.argv[2] === "--export") {
  fs.mkdirSync("out", { recursive: true });
  exportDir = fs.mkdtempSync(path.join("out", "ep08-audit-"));
}
for (const [j, key] of ["a", "b"].entries()) {
  const data = {
    source: "asr",
    audioSha256: evidence.audioSha256,
    model: evidence.models[j],
    step: evidence.ctcStepSeconds,
    units: rows.map((r) => {
      const [start, end, heard] = r[key];
      return {
        cue: r.cue,
        text: spoken(r.text) === heard ? compact(r.text) : heard,
        start,
        end,
        heard,
      };
    }),
  };
  const results = [original, candidate].map((d) =>
    sync(d, data, { sha256: audioHash, seconds: pcm.length / 32000 }),
  );
  for (const r of results) {
    assert.equal(r.status, "unverified");
    assert.equal(r.rows.length, rows.length);
    assert.ok(r.issues.some((x) => x.code === "ASR_REVIEW"));
  }
  const counts = results.map(
    (r) => r.issues.filter((x) => x.code === "CUE_DRIFT").length,
  );
  assert.deepEqual(counts, j ? [202, 32] : [200, 19]);
  assert.ok(results[1].rows.every((r) => Math.abs(r.startDelta) <= 0.2));
  assert.equal(results[1].drift, 0.013);
  console.log(data.model, "CUE_DRIFT", counts.join(" -> "), "unverified");
  if (exportDir)
    fs.writeFileSync(
      path.join(exportDir, key + ".json"),
      JSON.stringify(data, null, 2) + "\n",
      { flag: "wx" },
    );
}
if (exportDir) console.log(exportDir);
console.log(
  rows.length,
  "cues,",
  rows.filter((r) => r.review.length).length,
  "flagged, water covers the last four cues",
);

// Keep the historical audit above tied to its own mix. Never re-label its
// recognition results with the new SHA. Export only the reviewed timings.
if (process.argv[2] === "--refturn") {
  const input = path.join(__dirname, "../public", liveStory.audioSrc);
  const sha256 = digest(input);
  assert.equal(
    sha256,
    "8071dc4efdde893d1fc60800708abbbb917b7c9d7c0e5b6aba2c47b4e30fe237",
    "EP08 mix changed. Review the actual audio before reusing this candidate.",
  );
  const story = validate({ ...candidate, audioSrc: liveStory.audioSrc });
  const bytes = JSON.stringify(story, null, 2) + "\n";
  assert.equal(
    createHash("sha256").update(bytes).digest("hex"),
    "ecd6dff9469dd4f9743b4ca7d5ca446262c64de2769b04caa0c9753c143b6d81",
    "EP08 candidate no longer matches the reviewed configuration",
  );
  const audio = { sha256, seconds: probe(liveStory.audioSrc).audioDuration };
  assert.equal(sync(story, null, audio).status, "unverified");
  assert.equal(
    sync(story, { audioSha256: evidence.audioSha256 }, audio).issues[0].code,
    "AUDIO_MISMATCH",
  );
  fs.mkdirSync("out", { recursive: true });
  const dir = fs.mkdtempSync(path.join("out", "ep08-refturn-"));
  const file = path.join(dir, "refturn-candidate.json");
  fs.writeFileSync(file, bytes, { flag: "wx" });
  console.log("新版混音候选，仍需独立时间戳验收", file);
}
