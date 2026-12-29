const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  { execFileSync: run } = require("node:child_process");
const { validate } = require("./validate.cjs");
const { prepare } = require("./story.cjs");
const example = require("../story.example.json");
validate(example);
for (const change of [
  (d) => (d.scenes[1].type = "image"),
  (d) => (d.scenes[1].loop = true),
  (d) => (d.scenes[1].playbackRate = 0.5),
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
