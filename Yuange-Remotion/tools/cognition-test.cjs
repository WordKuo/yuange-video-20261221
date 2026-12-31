const assert = require("node:assert/strict");
const { paginate } = require("../out/tests/pagination");
const {
  scenes,
  durationInSeconds,
} = require("../src/cognition/example-props.json");
for (const [i, scene] of scenes.entries()) {
  const pages = paginate(scene, scenes[i + 1]?.start, durationInSeconds);
  assert.deepEqual(
    pages.map((p) => [p.text, p.anim]),
    scene.pageTable,
  );
  assert.equal(
    pages.map((p) => p.text).join(""),
    scene.cues
      .map((c) => c.text)
      .join("")
      .replace(/[，。！？、；：,.!?;:]/g, ""),
  );
  assert.equal(pages[0].start, i ? scene.cues[0].start : 0.21);
  assert.ok(
    pages.every(
      (p, j) => p.end > p.start && (!j || p.start > pages[j - 1].start),
    ),
  );
}
const scene = {
  start: 2,
  cues: [{ start: 2, text: "甲，乙", hot: ["甲"] }],
  pageTable: [
    ["甲", "left"],
    ["乙", "right"],
  ],
};
const pages = paginate(scene, 4.75, 10);
assert.equal(pages[0].end, 4.1);
assert.deepEqual(pages[0].hot, ["甲"]);
assert.equal(paginate(scene, undefined, 10).at(-1).end, 10 - 2.03);
assert.equal(paginate({ ...scene, pages }, undefined, 10), pages);
assert.equal(paginate(scene, 1.7, 10)[0].end, 2.12);
console.log("12 scenes and pagination checks passed");
const { analyze, preflight } = require("./cognition-qa.cjs");
const { subtitleFit } = require("../out/tests/subtitleFit");
assert.equal(subtitleFit({ text: "只有想翻身的人" }).size, 147);
assert.ok(
  subtitleFit({ text: "财富认知局".repeat(3), hot: ["财富认知局"] }).size < 112,
);
assert.deepEqual(analyze([16, 16, 45, 65, 16, 50, 132, 45], [0]).issues, [
  { frame: 4, type: "black" },
  { frame: 6, type: "flash" },
]);
assert.equal(analyze(Array(6).fill(16), [0]).issues.length, 1);
const validate = (s) =>
  preflight({ durationInSeconds: 20, scenes: [s] }, { warnings: [] }, false);
assert.throws(() => validate({ ...scenes[0], fx: 4 }), /转场/);
assert.throws(
  () => validate({ ...scenes[0], image: "../package.json" }),
  /public/,
);
assert.throws(
  () => validate({ ...scenes[0], cues: [...scenes[0].cues].reverse() }),
  /时间越界/,
);
console.log("QA checks passed");

// Render logic and Story QA must agree on the entry budget without changing hot styles.
{
  const { bodyEffect } = require("../out/tests/body-effects");
  const {
    classic,
    effectFrames,
    budget,
    wordGroups,
  } = require("../out/tests/subtitle-motion");
  const { subtitleFit } = require("../out/tests/subtitleFit");
  const { visibility, previewCrop, centerPreviewCrop } = require("./story-core.cjs").visibility;
  assert.deepEqual(previewCrop, { width: 440, height: 96, x: 20, y: 160 });
  assert.deepEqual(centerPreviewCrop, { width: 440, height: 96, x: 20, y: 87 });
  const { validate } = require("./validate.cjs");
  const demo = validate(require("../story.effects.example.json"));
  const pages = demo.subtitles;
  assert.deepEqual(
    pages.map((p) => p.anim),
    Object.keys(effectFrames),
  );
  assert.deepEqual(visibility(demo, {}).issues, []);
  const first = pages[0];
  const variant = (overrides) => ({
    ...demo,
    subtitles: [{ ...first, ...overrides }],
  });
  for (const patch of [
    { anim: "unknown" },
    { position: "top" },
    { position: { x: 10, y: 500 } },
    { position: { y: 1000 } },
    { position: {} },
    { position: { x: 960, z: 10 } },
    { position: null },
    { anim: "toString" },
    { anim: "fade" },
    { type: "brush" },
    ...[0, 5, 6.1, 25, "12", null].map((animFrames) => ({ animFrames })),
  ])
    assert.throws(() => validate(variant(patch)), /subtitles/);
  const styles = new Set();
  function draw(page, f) {
    const { text, marks, size } = subtitleFit(page, "global");
    const effect = bodyEffect(page, text, marks, size, f / 30, 30);
    if (!effect) return;
    const glyphs = Array.from(text, (_, i) =>
      effect.glyph?.(i, marks.has(i), "#ffda63"),
    );
    for (const css of glyphs) {
      assert.equal(css?.color, undefined);
      assert.equal(css?.fontSize, undefined);
    }
    return JSON.stringify([effect.line, effect.rule, glyphs]);
  }
  for (const anim of classic)
    assert.equal(draw({ ...first, anim }, 2), undefined);
  for (const page of pages) {
    assert.equal(budget(page.anim, 18, 24), 7);
    assert.equal(budget(page.anim, 17, 24), 3);
    const state = draw(page, 5);
    assert.equal(draw(page, 5), state);
    styles.add(state);
    const done = draw(page, page.animFrames);
    assert.equal(draw(page, 53), done);
    assert.equal(draw({ ...page, start: 0, end: 1 / 30 }, 0), done);
    assert.equal(draw({ ...page, start: 0, end: 0.5 }, 3), done);
    assert.equal(
      visibility(variant({ anim: page.anim, end: 0.5 }), {}).issues[0].code,
      "ANIM_FALLBACK",
    );
  }
  assert.equal(styles.size, pages.length);
  for (const anim of ["lead", "underline", "glint", "words"]) {
    const patch = { anim, hot: [], text: "10万" };
    assert.equal(
      visibility(variant(patch), {}).issues[0].code,
      "ANIM_FALLBACK",
    );
    assert.equal(
      draw({ ...first, ...patch }, 4),
      draw({ ...first, ...patch }, 40),
    );
  }
  assert.deepEqual(wordGroups("8000×12=96000元", new Set()), Array(14).fill(0));
  assert.deepEqual(
    wordGroups("财富认知局", new Set([0, 1, 2, 3, 4])),
    Array(5).fill(0),
  );
  assert.equal(
    visibility(variant({ end: 0.8, animFrames: 24 }), {}).issues[0].code,
    "ANIM_LIMIT",
  );
  // A simulated 30 fps contrast onset is independent of both speech and cue time.
  const stride = 440 * 96,
    pixels = Buffer.alloc(stride * 30);
  for (let f = 8; f < 30; f++) pixels.fill(200, f * stride, f * stride + 800);
  const d = variant({
    anim: "chars",
    animFrames: undefined,
    end: 1,
    text: "一二三四五六七八九十",
  });
  const centered = variant({ anim: "chars", animFrames: undefined, end: 1, position: "center", text: "一二三四五六七八九十" });
  delete centered.subtitles[0].animFrames;
  assert.equal(validate(centered).subtitles[0].position, "center");
  const custom = variant({ anim: "chars", animFrames: undefined, end: 1, position: { x: 700, y: 700 }, text: "自定义位置" });
  delete custom.subtitles[0].animFrames;
  assert.deepEqual(validate(custom).subtitles[0].position, { x: 700, y: 700 });
  const brush = { type: "brush", start: 0, end: 1, text: "测试", position: { x: 800, y: 500 } };
  assert.deepEqual(validate({ ...custom, subtitles: [brush] }).subtitles[0], brush);
  const chapter = { type: "chapter", start: 0, end: 1, text: "小标题", position: { x: 800, y: 180 } };
  assert.deepEqual(validate({ ...custom, chapters: [chapter] }).chapters[0], chapter);
  assert.deepEqual(validate({ ...custom, subtitleLayout: { body: { y: 780 }, chapter: { x: 800, y: 180 } } }).subtitleLayout, { body: { y: 780 }, chapter: { x: 800, y: 180 } });
  assert.throws(() => validate({ ...custom, subtitleLayout: { unknown: { y: 500 } } }), /subtitleLayout/);
  assert.equal(visibility(centered, {}, { from: 0, pixels }).rows[0].measurement, "not-sampled");
  assert.equal(visibility(centered, {}, { from: 0, pixels: Buffer.alloc(pixels.length), centerPixels: pixels }).rows[0].cueDelay, 0.267);
  const unknown = visibility(d, {}, { from: 0, pixels });
  assert.equal(unknown.rows[0].voiceDelta, null);
  assert.deepEqual(
    unknown.issues.map((i) => i.code),
    ["SLOW_ENTRANCE", "VISUAL_LAG"],
  );
  const measured = visibility(
    d,
    { source: "asr", rows: [{ cue: 0, speech: [0.4, 1] }] },
    { from: 0, pixels },
  );
  assert.equal(measured.source, "asr");
  assert.equal(measured.rows[0].cueDelay, 0.267);
  assert.equal(measured.rows[0].voiceDelta, -0.133);
  assert.equal(
    visibility(d, {}, { from: 1, pixels }).rows[0].measurement,
    "not-sampled",
  );
  assert.equal(
    visibility(d, {}, { from: 0, pixels: pixels.fill(0) }).rows[0].measurement,
    "unknown",
  );
  console.log(
    "12 effects, classic passthrough, short/fast cues and contrast timing passed",
  );
}
