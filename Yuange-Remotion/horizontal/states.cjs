// Render the actual chapter components in memory without encoding video.
const ts = require("typescript"),
  React = require("react"),
  { renderToStaticMarkup } = require("react-dom/server"),
  assert = require("node:assert/strict");
require.extensions[".tsx"] = (mod, file) =>
  mod._compile(
    ts.transpileModule(require("fs").readFileSync(file, "utf8"), {
      compilerOptions: {
        jsx: ts.JsxEmit.ReactJSX,
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
    file,
  );
const { ChapterBody } = require("../src/horizontal/Chapters.tsx");
const d = require("./episode.example.json");
function body(f) {
  const ms = (f * 1000) / 30,
    c = d.chapters.find((x) => ms >= x.startMs && ms < x.endMs);
  return renderToStaticMarkup(
    React.createElement(ChapterBody, { d, id: c.id, t: ms - c.startMs, ms }),
  );
}
for (const [f, n] of [
  [239, null],
  [240, 693],
  [359, 693],
  [360, 3],
  [479, 3],
  [480, null],
]) {
  const s = body(f);
  for (const v of [693, 3])
    assert.equal(s.includes(">" + v + "</div>"), v === n, "frame " + f);
}
assert.match(body(1739), /待对比/);
assert.match(body(1740), /已对比/);
assert.match(body(2990), /检查 AI 生成声明/);
assert.match(body(3389), /12,000/);
assert.match(body(3390), /四步清单/);
assert.match(body(3599), /核对人物画面细节/);
d.sound.tracks[0].amplitudes = [];
assert.match(body(1500), /暂无波形/);
d.bill.rows.forEach((r) => (r.amount = 0));
assert.doesNotMatch(body(3350), /rotate\(-2deg\)/);
console.log(
  "状态测试通过：播放量六个边界帧、切轨、发布、末章切换、空波形、全零账单",
);
