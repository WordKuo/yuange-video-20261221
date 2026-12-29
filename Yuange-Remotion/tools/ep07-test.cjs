const assert = require("node:assert/strict");
const { execFileSync: run } = require("node:child_process");
const fs = require("node:fs");
const { check } = require("./ep07.cjs");
const props = require("../src/cognition/ep07-motion-props.json");
check(props);
const fake = () => ({ width: 1920, height: 1080, duration: 5 });
const inspect = (file, stream) =>
  stream === "a:0" ? { duration: 66 } : fake();
for (const mutate of [
  (p) => (p.scenes[10].image = "old.mp4"),
  (p) => (p.scenes[11].motionFrames = 149),
  (p) => (p.durationInSeconds = 66),
]) {
  const copy = structuredClone(props);
  mutate(copy);
  assert.throws(() => check(copy, inspect), assert.AssertionError);
}
assert.throws(
  () =>
    check(props, (file, s) =>
      file.endsWith("/01.mp4") ? { ...fake(), width: 960 } : inspect(file, s),
    ),
  /1080p/,
);
if (process.argv.includes("--render")) {
  // Put a test cue inside the hold without editing production subtitles.
  const sample = structuredClone(props);
  sample.scenes[1].cues = [
    { start: 10, text: "测试", hot: [{ word: "测试", color: "#57C7FF" }] },
  ];
  const dir = fs.mkdtempSync(".frames-ep07-");
  fs.writeFileSync(dir + "/props.json", JSON.stringify(sample));
  const render = (name, range, file) =>
    run(
      "remotion",
      [
        "render",
        "CognitionVideo",
        dir + "/" + name,
        "--sequence",
        "--image-format=png",
        "--concurrency=2",
        "--frames=" + range,
        "--props=" + file,
      ],
      { stdio: "inherit" },
    );
  render("hold", "298-312", dir + "/props.json");
  render("tail", "1948-1949", "src/cognition/ep07-motion-props.json");
  const pixels = (n, crop = "1920:1080:0:0") =>
    run(
      "ffmpeg",
      [
        "-v",
        "error",
        "-i",
        dir + (n > 1900 ? "/tail" : "/hold") + "/element-" + n + ".png",
        "-vf",
        "crop=" + crop,
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-",
      ],
      { maxBuffer: 8000000 },
    );
  const background = (n) => pixels(n, "480:240:1200:140");
  assert(!background(298).equals(background(299)));
  assert(background(299).equals(background(300)));
  assert(background(299).equals(background(312)));
  assert(!background(1948).equals(background(1949)));
  const blue = Buffer.from([87, 199, 255]);
  assert(!pixels(299).includes(blue) && pixels(312).includes(blue));
  fs.rmSync(dir, { recursive: true });
}
console.log("EP07 checks passed");
