const fs = require("node:fs"),
  path = require("node:path");
const file = process.argv[2] || path.join(__dirname, "episode.example.json");
const d = JSON.parse(fs.readFileSync(file, "utf8"));
const root = fs.realpathSync(path.resolve(__dirname, "../public"));
let errors = 0;
function check(ok, msg) {
  if (!ok) {
    console.error(msg);
    errors++;
  }
}
function asset(src, key, audio = false) {
  if (!src) return;
  if (
    typeof src !== "string" ||
    path.isAbsolute(src) ||
    src.includes("..") ||
    src.includes(":")
  )
    return check(false, key + " 需要 public 下的相对路径");
  const p = path.resolve(root, src);
  check(
    fs.existsSync(p) &&
      fs.statSync(p).isFile() &&
      fs.realpathSync(p).startsWith(root + path.sep),
    key + " 文件不存在或超出 public 目录 " + src,
  );
  check(
    (audio ? /\.(wav|mp3)$/i : /\.(png|jpe?g|webp|svg|mp4|webm|mov)$/i).test(
      src,
    ),
    key + " 格式不支持",
  );
}
for (const k of ["hostSrc", "beforeSrc", "afterSrc", "audio"])
  asset(d[k], k, k === "audio");
check(!!d.beforeSrc === !!d.afterSrc, "beforeSrc 和 afterSrc 必须成对提供");
check(d.chapters?.length === 7, "需要七章");
const duration = d.chapters.at(-1)?.endMs;
check(duration === 120000, "当前预览为 120000 毫秒");
for (const key of ["chapters", "cues", "overlays"]) {
  let end = 0;
  for (const [i, t] of d[key].entries()) {
    const tag = key + "[" + i + "]";
    check(
      Number.isFinite(t.startMs) &&
        Number.isFinite(t.endMs) &&
        t.startMs >= end &&
        t.startMs < t.endMs &&
        t.endMs <= duration,
      tag + " 时间越界或重叠",
    );
    if (key === "chapters") {
      check(t.startMs === end, tag + " 章节间存在空档");
      asset(t.screenSrc, tag + ".screenSrc");
    }
    if (key === "overlays") {
      asset(t.src, tag + ".src");
      check(
        t.type === "hostCircle" &&
          ["bottomLeft", "bottomRight", undefined].includes(t.position),
        tag + " 请检查人物窗设置",
      );
      check(
        t.endMs - t.startMs >= 3000 && t.endMs - t.startMs <= 6000,
        tag + " 出镜时长应为 3–6 秒",
      );
    }
    if (key === "cues") {
      check(
        typeof t.text === "string" &&
          t.text.length > 0 &&
          Array.isArray(t.keywords) &&
          t.keywords.every((w) => w && t.text.includes(w)),
        tag + " 请检查字幕及关键词",
      );
      if (t.text?.length > 22) console.warn(tag + " 建议拆句");
    }
    end = t.endMs;
  }
}
check(d.headline?.length === 2, "headline 需要两行");
check(
  d.rows?.length >= 1 &&
    d.rows.length <= 4 &&
    d.rows.every(
      (r) =>
        r.title &&
        Number.isFinite(r.score) &&
        Array.isArray(r.trend) &&
        r.trend.every((n) => Number.isFinite(n) && n >= 0 && n <= 100),
    ),
  "榜单需要 1–4 行，trend 应为 0–100 的数值数组",
);
if (errors) process.exitCode = 1;
else console.log("配置、路径与时间范围检查通过。请另行核实媒体时长和口型。");
