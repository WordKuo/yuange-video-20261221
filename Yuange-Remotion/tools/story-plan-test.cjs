const fs = require("node:fs");
const assert = require("node:assert/strict");
const { execFileSync: run, spawnSync } = require("node:child_process");
const crypto = require("node:crypto");
const { paginate, schedule } = require("./story-plan.cjs");
const { validate } = require("./validate.cjs");
const { previewRange } = require("./story.cjs");
const { sync } = require("./story-sync.cjs");
const { compare } = require("./story-compare.cjs");
const ep = require("../src/cognition/ep08-story.json");
const original = require("../src/cognition/ep08-motion-props.json");
assert.equal(validate(ep).scenes[0].fx, 1);
assert.deepEqual(
  ep.subtitles.filter((x) => /10万|96000/.test(x.text)).map((x) => x.text),
  ["10万块", "也就96000", "连10万元的"],
);
const noIntro = structuredClone(ep);
delete noIntro.scenes[0].fx;
assert(compare(noIntro, original).issues.some((i) => i.code === "FX_DRIFT"));
assert(!compare(ep, original).issues.some((i) => i.code === "FX_DRIFT"));
for (const type of ["video", "micro"]) {
  for (const fx of [0, 1, 2, 3, 5])
    validate({ ...ep, scenes: [{ ...ep.scenes[0], type, fx }] });
  for (const fx of [4, 6, 7, 8])
    assert.throws(
      () => validate({ ...ep, scenes: [{ ...ep.scenes[0], type, fx }] }),
      /fx/,
    );
}
assert.throws(
  () => validate({ ...ep, scenes: [{ ...ep.scenes[0], motion: "off" }] }),
  /motion/,
);
assert.deepEqual(previewRange(311, 305.5, 10), { from: 9165, to: 9330 });
assert.throws(() => previewRange(311, 311, 1));
const terms = [
  "燃气",
  "外卖",
  "实实在在",
  "10万元",
  "96000",
  "3000-5000元",
  "财富认知局",
];
const raw =
  "水电燃气开销跑外卖谋生的人实实在在的存款10万元年收入96000每月3000-5000元这里是财富认知局";
const units = [...raw].map((text, i) => ({
  text,
  start: i / 5,
  end: (i + 1) / 5,
}));
const groups = paginate(units, ["财富认知局"], [], new Set());
assert.equal(groups.map((g) => g.subtitle.text).join(""), raw);
for (const word of terms)
  assert(
    groups.some((g) => g.subtitle.text.includes(word)),
    word,
  );
assert.throws(
  () => paginate(units, [], [], new Set([raw.indexOf("气")])),
  /安全断句/,
);
const mock = [0, 1, 2, 3, 4, 5].map((first) => ({
  first,
  subtitle: { start: first },
}));
assert.deepEqual(
  schedule([{}, {}], mock, 6, [30, 60]).map((s) => s.start),
  [0, 2],
);
assert.deepEqual(
  schedule([{}, { unit: 4 }], mock, 6, [30, 60]).map((s) => s.start),
  [0, 4],
);
assert.throws(() => schedule([{}, {}, {}], mock.slice(0, 2), 6, [30, 60, 60]));
// Golden outputs captured from the pre-TypeScript CLI at aa0c384.
const phrases = [
  "月薪",
  "8000元",
  "年薪",
  "96000元",
  "跑外",
  "卖",
  "实实在在",
  "节省开支",
].map((text, i) => ({ text, start: i, end: i + 0.8 }));
const pages = paginate(phrases, [], ["96000元"], new Set([2]));
assert.deepEqual(pages, [
  {
    first: 0,
    until: 2,
    subtitle: { type: "body", text: "月薪8000元", start: 0, end: 1.8, hot: [] },
  },
  {
    first: 2,
    until: 4,
    subtitle: {
      type: "body",
      text: "年薪96000元",
      start: 2,
      end: 3.8,
      hot: ["96000元"],
    },
  },
  {
    first: 4,
    until: 8,
    subtitle: {
      type: "body",
      text: "跑外卖实实在在节省开支",
      start: 4,
      end: 7.8,
      hot: [],
    },
  },
]);
assert.deepEqual(
  schedule(
    [
      { type: "image", src: "1.jpg" },
      { type: "micro", src: "2.mp4", unit: 2 },
    ],
    pages,
    8,
    [null, 150],
  ),
  [
    { type: "image", src: "1.jpg", start: 0 },
    { type: "micro", src: "2.mp4", start: 2 },
  ],
);
assert.throws(
  () => validate({ ...ep, scenes: [{ ...ep.scenes[0], motion: "auto" }] }),
  { message: "scenes[0].motion 需 auto/off/in/out/pan，非零 fx 自带运镜" },
);
assert.equal(validate(ep), ep);
assert.deepEqual(Object.keys(require("./validate.cjs")).sort(), [
  "asset",
  "fields",
  "frame",
  "validate",
]);
assert.deepEqual(Object.keys(require("./water-outro.cjs")).sort(), [
  "waterAnchor",
  "waterShot",
]);
// End-to-end fixture. Generated sine and unit times test binding only.
const id = "test-" + crypto.randomUUID();
const dir = "episodes/" + id;
const asset = "public/" + dir;
const cli = (...args) =>
  run(process.execPath, ["tools/story-plan.cjs", ...args], {
    encoding: "utf8",
  });
try {
  cli("init", id);
  const plan = JSON.parse(fs.readFileSync(dir + "/plan.json"));
  assert.equal(plan.scenes[0].fx, 1);
  assert.equal(plan.outro, "water");
  assert.deepEqual(plan.sceneStyle, {shadeOpacity: 0.65, continuousBackground: true});
  assert.match(plan.quality.alignmentSrc,/alignment-primary.json$/);
  assert.match(plan.quality.independentAlignmentSrc,/alignment-independent.json$/);
  assert.deepEqual(plan.hot,[]);
  delete plan.quality; // This fixture tests the original v1 build and QA.
  delete plan.outro; // Legacy standalone tail remains available.
  run("ffmpeg", [
    "-v",
    "error",
    "-f",
    "lavfi",
    "-i",
    "sine=frequency=300:duration=8",
    asset + "/voice.wav",
  ]);
  run("ffmpeg", [
    "-v",
    "error",
    "-f",
    "lavfi",
    "-i",
    "color=size=1920x1080:duration=1:rate=2",
    "-c:v",
    "libx264",
    "-preset",
    "ultrafast",
    asset + "/01.mp4",
  ]);
  const sha = crypto
    .createHash("sha256")
    .update(fs.readFileSync(asset + "/voice.wav"))
    .digest("hex");
  const speech = {
    source: "tts",
    audioSha256: sha,
    units: [
      { text: "月薪8000元", start: 0.2, end: 1.4 },
      { text: "年薪96000元", start: 1.6, end: 3.5 },
      { text: "低于10万门槛", start: 4, end: 5.9 },
    ],
  };
  plan.text = "月薪8000元，年薪96000元，低于10万门槛";
  plan.hot = [{ word: "10万", color: "#42D6CE" }];
  plan.scenes.push({
    type: "image",
    src: "cognition/ep07-freeze/01.jpg",
    unit: 2,
  });
  plan.tail = { type: "micro", src: dir + "/01.mp4", start: 6 };
  const write = (p, a) =>
    fs.writeFileSync(dir + "/" + p + ".json", JSON.stringify(a));
  write("speech", speech);
  write("plan", plan);
  const out = cli("build", id).match(/out\/test-[\w-]+\/build-[\w-]+/)[0];
  const read = (name) =>
    JSON.parse(fs.readFileSync(out + "/" + name + ".json"));
  const story = read("story"),
    alignment = read("alignment");
  assert.equal(story.scenes[0].fx, 1);
  assert.deepEqual(story.sceneStyle, plan.sceneStyle);
  assert.equal(story.scenes[1].start, 4);
  assert.deepEqual(story.scenes[2], plan.tail);
  assert.deepEqual(
    story.subtitles.map((s) => [s.start, s.end]),
    speech.units.map((s) => [s.start, s.end]),
  );
  assert.deepEqual(story.subtitles.at(-1).hot, plan.hot);
  assert.equal(read("timeline")[0].freezeSeconds, 3);
  const audio = { seconds: 8, sha256: sha };
  assert.equal(sync(story, alignment, audio).status, "verified");
  assert.equal(
    sync(story, { ...alignment, source: "asr" }, audio).status,
    "unverified",
  );
  const qa = run(
    process.execPath,
    [
      "tools/story-qa.cjs",
      out + "/story.json",
      "--reference",
      out + "/reference.json",
      "--alignment",
      out + "/alignment.json",
    ],
    { encoding: "utf8" },
  );
  assert.match(qa, /ready /);
  const fail = (re) => {
    const res = spawnSync(
      process.execPath,
      ["tools/story-plan.cjs", "build", id],
      { encoding: "utf8" },
    );
    assert.equal(res.status, 1);
    assert.match(res.stderr, re);
  };
  const withWater = { ...plan, outro: "water" };
  write("plan", withWater);
  fail(/互斥/);
  delete withWater.tail;
  write("plan", withWater);
  fail(/找不到/);
  const ending = [
    { text: "好了，", start: 6, end: 6.2 },
    { text: "这里是财富认知局", start: 6.2, end: 7.2 },
    { text: "我们下期见", start: 7.2, end: 7.9 },
  ];
  withWater.text += ending.map((s) => s.text).join("");
  write("plan", withWater);
  write("speech", { ...speech, units: [...speech.units, ...ending] });
  const build = cli("build", id).match(/out\/test-[\w-]+\/build-[\w-]+/)[0];
  const get = (name) =>
    JSON.parse(fs.readFileSync(build + "/" + name + ".json"));
  const water = get("story");
  assert.equal(water.durationInSeconds, 7.9);
  assert.equal(water.scenes.length, 3);
  assert.equal(water.scenes.at(-1).start, 6);
  assert.equal(water.scenes.at(-1).volume, 0.25);
  assert.equal(water.scenes.at(-1).playbackRate, 1);
  assert.match(water.scenes.at(-1).src, /closing-water.mp4$/);
  assert.deepEqual(water.scenes, get("reference").scenes);
  assert.equal(get("timeline").at(-1).frames, 57);
  assert.equal(get("timeline").at(-1).freezeSeconds, 0);
  assert.ok(
    water.subtitles.find((s) => s.start === 6 && s.text.startsWith("好了")),
  );
  assert.match(
    run(
      process.execPath,
      [
        "tools/story-qa.cjs",
        build + "/story.json",
        "--reference",
        build + "/reference.json",
        "--alignment",
        build + "/alignment.json",
      ],
      { encoding: "utf8" },
    ),
    /ready /,
  );
  write("speech", speech);
  write("plan", { ...plan, text: plan.text.replace("10万", "96000") });
  fail(/NUMBER_DRIFT/);
  write("plan", plan);
  write("speech", { ...speech, audioSha256: "wrong" });
  fail(/SHA256/);
  assert.deepEqual(read("story"), story);
  console.log(
    "Story planning, intro, number protection, speech binding and QA passed",
  );
} finally {
  for (const p of [dir, asset, "out/" + id])
    fs.rmSync(p, { recursive: true, force: true });
}
