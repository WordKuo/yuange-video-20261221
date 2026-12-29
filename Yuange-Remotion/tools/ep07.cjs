const { execFileSync: run } = require("node:child_process");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const props = "src/cognition/ep07-motion-props.json";

function sync() {
  const git = (...args) => run("git", args, { encoding: "utf8" }).trim();
  assert.equal(git("branch", "--show-current"), "main", "Switch to main first");
  assert.equal(git("rev-parse", "--abbrev-ref", "@{u}"), "origin/main");
  assert.equal(
    git("status", "--porcelain"),
    "",
    "Commit or stash local changes first",
  );
  git("pull", "--ff-only", "--no-rebase", "--no-autostash", "origin", "main");
  assert.equal(
    git("rev-parse", "HEAD"),
    git("rev-parse", "FETCH_HEAD"),
    "Local commits are unpublished",
  );
  console.log("EP07", git("rev-parse", "HEAD"));
}

function probe(file, stream) {
  const result = run("ffprobe", [
    "-v",
    "error",
    "-select_streams",
    stream,
    "-show_entries",
    "stream=width,height,duration",
    "-of",
    "json",
    "public/" + file,
  ]);
  const [info] = JSON.parse(result).streams;
  assert(info, file);
  return info;
}

function check({ scenes, durationInSeconds, audioSrc }, inspect = probe) {
  assert.equal(scenes.length, 13);
  assert.equal(audioSrc, "cognition/ep07-audio-water-tail.mp3");
  assert(+inspect(audioSrc, "a:0").duration >= durationInSeconds, audioSrc);
  scenes.forEach(({ image, motionFrames, start, freezeImage }, i) => {
    const id = String(i + 1).padStart(2, "0");
    const group = i < 10 ? "original" : "regenerated";
    assert.equal(
      image,
      i === 12
        ? "cognition/ep06/14-motion-5s.mp4"
        : "cognition/ep07-motion-" + group + "/" + id + ".mp4",
    );
    assert.equal(freezeImage, undefined);
    const { width, height, duration } = inspect(image, "v:0");
    assert(width >= 1920 && height >= 1080, image + " below 1080p");
    assert.equal(motionFrames, Math.ceil(duration * 30), image);
    const length =
      Math.round((scenes[i + 1]?.start ?? durationInSeconds) * 30) -
      Math.round(start * 30);
    assert(length > 0 && motionFrames > 0, image);
    // Water and narration share a mix. Never silently freeze under running water.
    if (i === 12)
      assert(
        length <= motionFrames,
        "Water footage shorter than mixed audio tail",
      );
    console.log(
      id,
      image,
      width,
      height,
      "hold frames",
      Math.max(0, length - motionFrames),
    );
  });
}

if (require.main === module) {
  fs.accessSync("public/cognition/NotoSerifSC-Black.ttf", fs.constants.R_OK);
  check(JSON.parse(fs.readFileSync(props)));
  if (process.argv[2] !== "--check") {
    const args = process.argv.slice(2);
    assert(
      args.every((arg) => /^--(frames=\d+-\d+|concurrency=\d+)$/.test(arg)),
    );
    const target = args.some((a) => a.startsWith("--frames="))
      ? "sample"
      : "motion";
    run(
      "remotion",
      [
        "render",
        "CognitionVideo",
        "out/ep07-" + target + ".mp4",
        "--props=" + props,
        ...args,
      ],
      { stdio: "inherit" },
    );
  }
}
module.exports = { check, sync };
