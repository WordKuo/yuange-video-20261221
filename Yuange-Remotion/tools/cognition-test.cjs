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
