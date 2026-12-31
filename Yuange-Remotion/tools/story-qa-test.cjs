const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  { spawnSync, execFileSync } = require("node:child_process");
const { decide } = require("./story-qa.cjs");
const { compare, captions } = require("./story-compare.cjs");
const { sync } = require("./story-sync.cjs");
const { validate } = require("./validate.cjs");
const codes = (r) => r.issues.map((x) => x.code);
const has = (r, code) =>
  assert(codes(r).includes(code), code + " missing from " + codes(r));
const temp = fs.mkdtempSync(path.resolve("public", "fixture-"));
const dir = path.basename(temp);
const save = (name, data) => {
  const f = path.join(temp, name + ".json");
  fs.writeFileSync(f, JSON.stringify(data));
  return f;
};
const read = (f) => JSON.parse(fs.readFileSync(f));
const run = (d, args = [], status = 0) => {
  const file = save("input", d);
  const result = spawnSync(
    process.execPath,
    ["tools/story-qa.cjs", file, ...args],
    { encoding: "utf8" },
  );
  assert.equal(result.status, status, result.stderr + result.stdout);
  assert.deepEqual(read(file), d);
  const reports = [
    ...result.stdout.matchAll(/out[/\\]qa-[\w-]+[/\\]round-\d.json/g),
  ];
  const report = reports.at(-1)[0];
  assert(fs.existsSync(report.replace(".json", ".txt")));
  return { ...read(report), report };
};
try {
  const water = require("../story.water.example.json");
  const preset = run(water, ["--reference", "story.water.example.json"]);
  assert.equal(preset.textCompared, true);
  assert.equal(preset.plan.length, 2);
  assert.equal(preset.plan[1].start, 2);
  assert.equal(preset.plan[1].playSeconds, 5.6);
  assert.equal(preset.plan[1].freezeSeconds, 0);
  const explicit = validate(water);
  delete explicit.scenes[1].playbackRate;
  const original = run(explicit, ["--resume", preset.report]);
  assert.equal(original.plan[1].reused, false);
  assert.equal(original.plan[1].playSeconds, 5);
  assert.equal(original.plan[1].freezeSeconds, 0.6);
  const image = "cognition/ep07-freeze/01.jpg";
  const colors = [
    "#42D6CE",
    "#FFD23F",
    "#FF6B6B",
    "#7CFC98",
    "#C792EA",
    "#FF9F43",
    "#4DA3FF",
    "#FF7EB6",
  ];
  const base = {
    version: 1,
    durationInSeconds: 8,
    chapters: [],
    scenes: [{ type: "image", start: 0, src: image }],
    subtitles: [
      {
        type: "body",
        text: "一二三四五六七八",
        start: 0,
        end: 1,
        hot: [..."一二三四五六七八"].map((word, i) => ({
          word,
          color: colors[i],
        })),
      },
      { type: "body", text: "门槛10万", start: 2, end: 3, anim: "gold" },
    ],
  };
  const r = run(base);
  assert.equal(r.status, "ready");
  // Known 8-frame visual lag on a synthetic 30 fps clip. It has no speech.
  const clip = temp + "/contrast.mp4";
  execFileSync("ffmpeg", [
    "-v", "error", "-f", "lavfi", "-i",
    "color=black:s=480x270:r=30:d=1",
    "-vf", "drawbox=x=200:y=183:w=80:h=24:color=white:t=fill:enable='gte(n,8)'",
    "-c:v", "libx264", "-preset", "ultrafast", clip,
  ]);
  const visual = run(base, ["--preview", clip, "--from", "2"]);
  has(visual, "VISUAL_LAG");
  assert.equal(visual.visual.rows[0].measurement, "not-sampled");
  assert.equal(visual.visual.rows[1].cueDelay, 0.267);
  assert.equal(visual.visual.rows[1].voiceDelta, null);
  has(run(base, ["--preview", clip], 1), "INPUT");
  // Center hooks use the original center crop, not the lower caption crop.
  const centered = { ...base, subtitles: base.subtitles.map((s, i) => i === 1 ? { ...s, position: "center" } : s) };
  const centerClip = temp + "/contrast-center.mp4";
  execFileSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "color=black:s=480x270:r=30:d=1", "-vf", "drawbox=x=200:y=110:w=80:h=24:color=white:t=fill:enable='gte(n,8)'", "-c:v", "libx264", "-preset", "ultrafast", centerClip]);
  assert.equal(run(centered, ["--preview", centerClip, "--from", "2"]).visual.rows[1].cueDelay, 0.267);
  assert.equal(run(centered, ["--preview", clip, "--from", "2"]).visual.rows[1].measurement, "unknown");
  const custom = { ...base, subtitleLayout: { body: { x: 720, y: 360 } } };
  const customClip = temp + "/contrast-custom.mp4";
  execFileSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "color=black:s=480x270:r=30:d=1", "-vf", "drawbox=x=160:y=78:w=36:h=24:color=white:t=fill:enable='gte(n,8)'", "-c:v", "libx264", "-preset", "ultrafast", customClip]);
  assert.equal(run(custom, ["--preview", customClip, "--from", "2"]).visual.rows[1].cueDelay, 0.267);
  const missing = run(
    { ...base, scenes: [{ ...base.scenes[0], src: dir + "/none.jpg" }] },
    [],
    1,
  );
  has(missing, "MEDIA_UNKNOWN");
  assert.equal(missing.plan[0].freezeSeconds, null);
  const sample = structuredClone(base);
  sample.chapters = [{ type: "chapter", start: 0, end: 3, text: "第一章" }];
  sample.scenes.push({
    type: "image",
    start: 3,
    src: "cognition/ep07-freeze/02.jpg",
    motion: "off",
  });
  const insert = {
    type: "image",
    start: 1.5,
    src: "cognition/ep07-freeze/03.jpg",
  };
  const ref = {
    durationInSeconds: 3,
    scenes: [base.scenes[0], insert],
    text: "一二三四五六七八， 门槛10万",
  };
  const args = ["--reference", save("ref", ref)];
  const blocked = run(sample, args, 1);
  has(blocked, "MISSING_SCENE");
  has(blocked, "FORMAT");
  assert(!blocked.candidate);
  const cut = run(sample, [
    ...args,
    "--cut",
    "1.5",
    "--resume",
    blocked.report,
  ]);
  has(cut, "INTENTIONAL_CUT");
  assert(cut.plan.every((p) => p.reused));
  const fixed = run(sample, [...args, "--repair", "--resume", blocked.report]);
  assert.equal(fixed.round, 2);
  assert.equal(fixed.plan.at(-1).reused, true);
  assert.deepEqual(read(fixed.candidate), {
    ...sample,
    scenes: [sample.scenes[0], insert, sample.scenes[1]],
  });
  assert.equal(decide(blocked, true, 2, 1)[0], "blocked");
  assert.equal(decide(blocked, true, 3, 2)[0], "exhausted");
  const noType = structuredClone(ref);
  delete noType.scenes[1].type;
  has(
    run(sample, ["--reference", save("no-type", noType), "--repair"], 1),
    "UNSAFE_RESTORE",
  );
  has(
    compare(base, {
      ...ref,
      scenes: [{ ...base.scenes[0], src: "other.jpg" }],
    }),
    "PATH",
  );
  has(
    compare(sample, {
      scenes: [base.scenes[0], { ...sample.scenes[1], start: 4 }],
    }),
    "START",
  );
  has(
    compare(sample, {
      scenes: sample.scenes.map((s, i) => ({
        ...s,
        src: sample.scenes[1 - i].src,
      })),
    }),
    "ORDER",
  );
  has(
    compare(base, { scenes: base.scenes, text: "一二三四五六七八门坎10万" }),
    "TEXT_DRIFT",
  );
  const examples = ["跑外", "卖", "燃", "气", "实实在", "在", "800", "0元"].map(
    (text, i) => ({ text, start: i, end: i + 0.3 }),
  );
  assert.equal(
    captions(examples).filter((x) => x.code === "SPLIT_WORD").length,
    3,
  );
  assert(captions(examples).some((x) => x.code === "SPLIT_NUMBER"));
  assert(captions(examples).every((x) => x.severity === "warning"));
  assert.deepEqual(captions(base.subtitles), []);
  // EP08 layout regression. This generated 5s clip is a mechanism test only.
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-f",
    "lavfi",
    "-i",
    "color=c=blue:s=1920x1080:r=2:d=5",
    "-c:v",
    "libx264",
    "-preset",
    "ultrafast",
    temp + "/clip.mp4",
  ]);
  const times = [
    0, 15.65, 21.19, 37.86, 56.21, 80, 99.27, 123.59, 153.97, 175.24, 195.12,
    215.55, 231.67, 243.27, 261.55, 280.62, 299.57,
  ];
  const legacy = {
    durationInSeconds: 306,
    scenes: times.map((start, i) => ({
      start,
      image: i === 13 ? dir + "/clip.mp4" : dir + "/" + i + ".jpg",
      cues: i ? [] : [{ text: "8000×12=96000，10万门槛" }],
    })),
  };
  const ep = {
    version: 1,
    durationInSeconds: 311,
    scenes: legacy.scenes.slice(0, 14).map((s) => ({
      start: s.start,
      src: s.image,
      type: s.start === 243.27 ? "micro" : "image",
    })),
    subtitles: [
      { type: "body", start: 0, end: 1, text: "8000×12" },
      { type: "body", start: 1, end: 2, text: "=96000" },
      { type: "body", start: 2, end: 4, text: "九万六门槛" },
    ],
  };
  ep.scenes.push({ type: "micro", start: 306, src: dir + "/tail.mp4" });
  const diff = compare(ep, legacy);
  assert.deepEqual(
    diff.missing.map((x) => x.start),
    times.slice(14),
  );
  has(diff, "NUMBER_DRIFT");
  assert.equal(diff.issues.filter((x) => x.code === "NUMBER_DRIFT").length, 1);
  const shot = run({
    ...ep,
    scenes: [base.scenes[0], ep.scenes[13], { ...base.scenes[0], start: 306 }],
  });
  has(shot, "LONG_HOLD");
  assert.equal(shot.plan[1].playSeconds, 5);
  assert.equal(shot.plan[1].freezeSeconds.toFixed(2), "57.73");
  assert.equal(shot.plan[1].plannedSeconds.toFixed(2), "62.73");
  // Synthetic timing data is scoped to this test audio.
  execFileSync("ffmpeg", [
    "-v",
    "error",
    "-f",
    "lavfi",
    "-i",
    "sine=frequency=330:duration=8",
    temp + "/mix.wav",
  ]);
  const voiced = { ...sample, audioSrc: dir + "/mix.wav" };
  const unverified = run(voiced, [], 1);
  has(unverified, "SYNC_UNVERIFIED");
  const audio = unverified.audio;
  const a = {
    source: "tts",
    audioSha256: audio.sha256,
    units: [
      { cue: 0, start: 0, end: 0.5, text: "一二三四" },
      { cue: 0, start: 0.5, end: 1, text: "五六七八" },
      { cue: 1, start: 2, end: 3, text: "门槛10万" },
    ],
  };
  const aligned = [
    "--alignment",
    save("alignment", a),
    "--resume",
    unverified.report,
  ];
  const ok = run(voiced, aligned);
  assert.equal(ok.sync.status, "verified");
  assert.equal(ok.sync.postNarrationSeconds, 5);
  const delayed = {
    ...voiced,
    subtitles: voiced.subtitles.map((x) => ({
      ...x,
      start: x.start + 0.4,
      end: x.end + 0.4,
    })),
  };
  const drift = run(delayed, aligned, 1);
  has(drift, "GLOBAL_OFFSET");
  has(drift, "CUE_DRIFT");
  const trusted = save("trusted", { scenes: sample.scenes, text: ref.text });
  const reset = run(delayed, [...aligned, "--reference", trusted, "--retime"]);
  assert.deepEqual(read(reset.candidate), voiced);
  const progressive = structuredClone(delayed);
  progressive.subtitles[0] = voiced.subtitles[0];
  has(sync(progressive, a, audio), "CUMULATIVE_DRIFT");
  has(sync(voiced, { ...a, audioSha256: "wrong" }, audio), "AUDIO_MISMATCH");
  has(
    sync(voiced, { ...a, units: a.units.slice(0, 2) }, audio),
    "SPEECH_MISSING",
  );
  const wrong = structuredClone(a);
  wrong.units[2].text = "门槛96000";
  const mismatch = run(
    delayed,
    ["--alignment", save("wrong", wrong), "--reference", trusted, "--retime"],
    1,
  );
  has(mismatch, "SPEECH_TEXT");
  assert(!mismatch.candidate);
  has(run({ ...voiced, durationInSeconds: 9 }, aligned), "AUDIO_SHORT");
  console.log(
    "QA workflow passed including EP08 synthetic hold and alignment regressions",
  );
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
