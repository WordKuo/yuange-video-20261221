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
    if (key === "overlays" && t.type === "dataSmash") {
      check(Number.isFinite(t.value) && t.value >= 0, tag + " 播放量无效");
      continue;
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
const find = (id) => d.chapters.find((c) => c.id === id);
for (const id of [
  "hook",
  "stats",
  "topic",
  "sound",
  "image",
  "publish",
  "summary",
])
  check(!!find(id), "缺少章节 " + id);
const metrics = d.overlays.filter((o) => o.type === "dataSmash");
check(
  metrics.length === 2 &&
    metrics.every(
      (o) =>
        o.startMs >= find("stats")?.startMs && o.endMs <= find("stats")?.endMs,
    ) &&
    metrics[0].endMs <= metrics[1].startMs,
  "第二章需要两段不重叠的播放量",
);
check(d.stats?.length === 2, "stats 需要两项");
d.stats?.forEach((row, i) => asset(row.src, "stats[" + i + "].src"));
const sound = find("sound");
check(
  d.sound?.tracks?.length === 2 &&
    d.sound.tracks.every(
      (t) =>
        Array.isArray(t.amplitudes) &&
        t.amplitudes.every((n) => Number.isFinite(n) && n >= 0 && n <= 1),
    ),
  "sound.tracks 需要两组 0–1 振幅",
);
check(
  d.sound?.switchAtMs > 0 && d.sound.switchAtMs < sound?.endMs - sound?.startMs,
  "切轨时间必须在配音章内",
);
asset(d.publish?.src, "publish.src");
check(d.publish?.steps?.length === 3, "发布自查需要三项");
check(
  d.bill?.rows?.length === 4 &&
    d.bill.rows.every((r) => Number.isFinite(r.amount) && r.amount >= 0) &&
    Number.isFinite(d.bill.paidAmount) &&
    d.bill.paidAmount >= 0,
  "检查账单金额",
);
check(d.items?.length === 4, "清单需要四项");
const summary = find("summary"),
  segments = summary?.segments;
check(
  segments?.length === 2 &&
    segments[0].type === "bill" &&
    segments[1].type === "checklist" &&
    segments[0].layout === "data" &&
    segments[1].layout === "list" &&
    segments[0].fromMs === 0 &&
    segments[0].toMs >= 3000 &&
    segments[0].toMs === segments[1].fromMs &&
    segments[1].toMs === summary.endMs - summary.startMs &&
    segments[1].toMs - segments[1].fromMs >= 4500,
  "检查末章账单和清单的类型、布局与边界",
);
if (d.compareFocus) {
  const { x, y, scale } = d.compareFocus;
  check(
    [x, y].every((n) => Number.isFinite(n) && n >= 0 && n <= 1) &&
      Number.isFinite(scale) &&
      scale >= 1 &&
      scale <= 2,
    "compareFocus 需要 0–1 坐标和 1–2 的缩放倍数",
  );
}
if (d.showExampleLabels != null)
  check(
    typeof d.showExampleLabels === "boolean",
    "showExampleLabels 应为布尔值",
  );
if (d.isExample === false) {
  for (const [id, ready] of [
    ["stats", d.stats?.every((x) => x.src)],
    ["image", d.beforeSrc && d.afterSrc],
    ["publish", d.publish?.src],
  ])
    check(find(id)?.screenSrc || ready, id + " 正式模式缺少素材");
  check(
    !d.cues.some((c) => /模拟|示例|示意/.test(c.text)),
    "正式模式仍有示例字幕，请改写",
  );
}
if (errors) process.exitCode = 1;
else console.log("配置、路径与时间范围检查通过。请另行核实媒体时长和口型。");
