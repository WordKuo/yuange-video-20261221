const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  { execFileSync: run } = require("node:child_process");
const { validate } = require("./validate.cjs");
const { prepare } = require("./story.cjs");
const example = require("../story.example.json");
validate(example);
const waterExample = require("../story.water.example.json");
const resolved = validate({ ...waterExample, durationInSeconds: 12 });
assert.equal(resolved.durationInSeconds, 7.6);
assert.equal(resolved.scenes.at(-1).start, 2);
assert.equal(resolved.scenes.at(-1).volume, 0.25);
assert.equal(waterExample.scenes.length, 1);
assert.equal(validate(resolved), resolved);
const signed = require("../src/cognition/ep08-sync-candidate.json");
assert.deepEqual(
  validate({ ...signed, scenes: signed.scenes.slice(0, -1), outro: "water" }),
  { ...signed, scenes: [...signed.scenes.slice(0, -1), { ...signed.scenes.at(-1), playbackRate: 5 / (304.4 - 298.8) }] },
);
assert.throws(() => validate({ ...signed, outro: "water" }), /已包含流水/);
for (const [key, pattern] of [
  ["另一句", /找不到/],
  ["呀好了这里是财富认知局", /下标 1/],
]) {
  const d = structuredClone(waterExample);
  d.subtitles[1].text = key;
  assert.throws(() => validate(d), pattern);
}
const repeated = structuredClone(waterExample);
repeated.subtitles[0].text = "好了，这里是财富认知局";
assert.throws(() => validate(repeated), /重复/);
assert.throws(() => validate({ ...waterExample, outro: "other" }), /outro/);
assert.throws(
  () =>
    validate({
      ...waterExample,
      scenes: [...waterExample.scenes, { ...waterExample.scenes[0], start: 2 }],
    }),
  /已有镜头/,
);
for (const change of [
  (d) => (d.scenes[1].type = "image"),
  (d) => (d.scenes[1].loop = true),
  (d) => (d.scenes[0].src = "../bad.jpg"),
  (d) => (d.scenes[2].fx = 3),
  (d) => (d.scenes[1].start = 0.001),
  (d) => (d.subtitles[1].hot = []),
  (d) => (d.subtitles[1].start = 1),
  (d) => (d.subtitles[0].hot[0].color = "#no"),
  (d) => (d.subtitles[0].hot = ["不存在"]),
  (d) => (d.chapters[0].type = "body"),
  (d) => (d.subtitles[1].type = "chapter"),
  (d) => (d.subtitles[0].text = "换\n行"),
  (d) => (d.subtitles[0].end = 0.001),
]) {
  const d = structuredClone(example);
  change(d);
  assert.throws(() => validate(d));
}
const temp = fs.mkdtempSync(path.resolve("public", "fixture-"));
try {
  const src = path.basename(temp) + "/short-motion.mp4";
  run("ffmpeg", [
    "-v",
    "error",
    "-f",
    "lavfi",
    "-i",
    "testsrc2=size=1920x1080:rate=15:duration=1",
    "-f",
    "lavfi",
    "-i",
    "sine=frequency=800:duration=1",
    "-c:v",
    "libx264",
    "-preset",
    "ultrafast",
    "-c:a",
    "aac",
    "public/" + src,
  ]);
  run("ffmpeg", [
    "-v",
    "error",
    "-f",
    "lavfi",
    "-i",
    "sine=frequency=300:duration=2",
    temp + "/voice.wav",
  ]);
  const d = {
    version: 1,
    durationInSeconds: 2,
    audioSrc: path.basename(temp) + "/voice.wav",
    scenes: [{ start: 0, src, type: "video", volume: 0.5, motion: "in" }],
    subtitles: [
      {
        type: "body",
        text: "现金",
        start: 1,
        end: 2,
        hot: [{ word: "现金", color: "#00ffff" }],
      },
    ],
    chapters: [{ type: "chapter", text: "延帧测试", start: 0, end: 2 }],
  };
  const shot = prepare(d, temp).scenes[0];
  assert.equal(shot.hold, 30);
  const slow = { ...d, scenes: [{ ...d.scenes[0], playbackRate: 0.5 }] };
  assert.equal(prepare(slow, temp).scenes[0].hold, undefined);
  assert.equal(prepare(resolved, temp).scenes.at(-1).hold, undefined);
  const hash = (file, args) =>
    run("ffmpeg", [
      "-v",
      "error",
      "-i",
      file,
      "-an",
      ...args,
      "-frames:v",
      "1",
      "-pix_fmt",
      "rgb24",
      "-f",
      "md5",
      "-",
    ]).toString();
  assert.equal(
    hash("public/" + shot.tail, []),
    hash("public/" + src, ["-vf", "select=eq(n\\,14)"]),
  );
  assert.throws(() => prepare(exampleWithSmallImage(), temp), /1920/);
  if (process.argv.includes("--render")) {
    if (process.argv.includes("--glass")) {
      delete d.scenes[0].motion;
      d.scenes[0].fx = 1;
    }
    const json = temp + "/test.json";
    fs.writeFileSync(json, JSON.stringify(d));
    run(
      process.execPath,
      ["tools/story.cjs", "render", json, "out/story-test.mp4"],
      { stdio: "inherit" },
    );
    require("./story-output-test.cjs");
  }
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
function exampleWithSmallImage() {
  const d = structuredClone(example);
  d.scenes[0].src = "cognition/01.jpg";
  return d;
}
console.log("story tests passed");

const speechCut = validate({ ...signed, scenes: signed.scenes.slice(0, -1), outro: 'water', speechEnd: 304 });
assert.equal(speechCut.durationInSeconds, 304);
assert.equal(speechCut.subtitles.at(-1).end, 304);
assert.equal(speechCut.scenes.at(-1).playbackRate, 5 / (304.4 - 298.8));
