// Validate the episode before sending it to the renderer. No video is generated.
const fs = require("node:fs");
const assert = require("node:assert/strict");
const read = (name) => JSON.parse(fs.readFileSync(name, "utf8"));
const data = read(process.argv[2] || "example.json");
if (process.argv[3]) data.cues = read(process.argv[3]);
if (process.argv[4]) data.audio = process.argv[4];
if (process.argv[5]) data.theme = process.argv[5];
assert(["dark", "paper"].includes(data.theme), "theme 只能是 dark 或 paper");
assert(
  data.scenes.length && data.cues.length === data.scenes.length,
  "字幕和分镜数量不一致",
);
const checkAsset = (name) => {
  if (name)
    assert(
      !name.includes("..") && fs.existsSync("public/" + name),
      "请检查 public/" + name,
    );
};
checkAsset(data.audio);
let last = 0;
data.scenes.forEach(({ kind, props, label }, i) => {
  const cue = data.cues[i],
    where = "第" + (i + 1) + "段";
  assert(
    label &&
      props &&
      [
        "HookTitle",
        "EvidenceCard",
        "WaveformCard",
        "PeopleCard",
        "FlowCard",
        "DataCard",
        "CompareCard",
        "BillCard",
        "PhoneCard",
        "ChecklistCard",
        "CommentCard",
        "VerdictTitle",
      ].includes(kind),
    where + "组件设置无效",
  );
  checkAsset(props.image);
  assert(
    typeof cue.text === "string" &&
      cue.text.trim() &&
      Array.isArray(cue.keywords) &&
      cue.keywords.every((w) => typeof w === "string"),
    where + "字幕格式有误",
  );
  assert(
    Number.isFinite(cue.startMs) &&
      Number.isFinite(cue.endMs) &&
      cue.startMs >= last &&
      Math.ceil(cue.endMs * 0.03) > Math.ceil(cue.startMs * 0.03),
    where + "时间戳重叠或不足一帧",
  );
  last = cue.endMs;
  if (cue.text.length > 25) console.warn(where + "字幕较长，建议分句");
});
if (process.argv[3])
  fs.writeFileSync("episode.generated.json", JSON.stringify(data, null, 2));
console.log(
  data.theme,
  data.scenes.length + " scenes",
  Math.ceil(last * 0.03) + " frames",
);
