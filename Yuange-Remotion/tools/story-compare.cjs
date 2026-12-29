const { frame, validate } = require("./validate.cjs");
const clean = (s) =>
  s.normalize("NFC").replace(/[\s\p{P}]/gu, (c, i, t) => {
    if (/[-%％]/.test(c)) return c;
    if (/[.．]/.test(c) && /\d/.test(t[i - 1]) && /\d/.test(t[i + 1])) return c;
    return "";
  });
// Decimal points and signs carry meaning. Other punctuation and whitespace do not.
const numbers =
  /[0-9０-９零〇一二两三四五六七八九十百千万亿]+(?:[.．][0-9０-９]+)?/gu;
function issue(code, location, message, action, severity = "error") {
  return { code, location, message, action, severity };
}
function captions(subs) {
  const issues = [];
  subs.forEach((s, i) => {
    const loc = "subtitles[" + i + "]";
    if (frame(s.end) - frame(s.start) < 12)
      issues.push(
        issue("SHORT", loc, s.text, "不足 0.4 秒，试听可读性", "warning"),
      );
    if (!i) return;
    const left = subs[i - 1].text.trim(),
      right = s.text.trim();
    const split = /\d$/u.test(left) && /^[\d万千百亿]/u.test(right);
    const boundary = left + "|" + right;
    if (split || /跑外\|卖|燃\|气|实实在\|在/u.test(boundary))
      issues.push(
        issue(
          split ? "SPLIT_NUMBER" : "SPLIT_WORD",
          loc,
          boundary,
          "结合录音复核断句，勿自动改时间",
          "warning",
        ),
      );
  });
  return issues;
}
function compareText(expected, subs) {
  const raw = subs.map((s) => s.text).join(""),
    a = clean(expected),
    b = clean(raw);
  if (a === b)
    return expected === raw
      ? []
      : [issue("FORMAT", "subtitles", "仅标点或空白不同", "无需改字", "info")];
  const issues = [];
  const indexAt = (offset) => {
    let count = 0;
    const i = subs.findIndex((s) => (count += clean(s.text).length) > offset);
    return "subtitles[" + (i < 0 ? Math.max(0, subs.length - 1) : i) + "]";
  };
  const left = [...a.matchAll(numbers)],
    right = [...b.matchAll(numbers)];
  const context = (txt, i) => txt.slice(Math.max(0, i - 6), i + 13);
  if (left.length === right.length) {
    left.forEach((x, i) => {
      const y = right[i];
      if (x[0] !== y[0])
        issues.push(
          issue(
            "NUMBER_DRIFT",
            indexAt(y.index),
            context(a, x.index) + " → " + context(b, y.index),
            "核对原稿数字及单位，不自动替换",
          ),
        );
    });
  } else
    issues.push(
      issue(
        "NUMBER_DRIFT",
        "subtitles",
        "数字片段数 " + left.length + " → " + right.length,
        "核对数字增删或中文数字写法",
      ),
    );
  if (a.replace(numbers, "#") !== b.replace(numbers, "#") || !issues.length) {
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    issues.push(
      issue(
        "TEXT_DRIFT",
        indexAt(i),
        context(a, i) + " → " + context(b, i),
        "从首个差异起人工核稿",
      ),
    );
  }
  return issues;
}
function compare(d, m, cuts = []) {
  const issues = [],
    missing = [];
  if (!Array.isArray(m?.scenes) || !m.scenes.length)
    throw Error("快照 scenes 不能为空");
  const original = m.scenes.map((s, i) => {
    const src = s.src ?? s.image;
    if (
      typeof src !== "string" ||
      !src ||
      !Number.isFinite(s.start) ||
      s.start < 0 ||
      (!i ? s.start !== 0 : frame(s.start) <= frame(m.scenes[i - 1].start))
    )
      throw Error("快照 scenes[" + i + "] 路径或时间无效");
    if (s.src !== undefined && s.image !== undefined && s.src !== s.image)
      throw Error("快照路径冲突");
    return {
      src,
      start: s.start,
      type: s.type,
      ...("fx" in s ? { fx: s.fx } : {}),
    };
  });
  const end = m.durationInSeconds;
  if (
    end !== undefined &&
    (!Number.isFinite(end) || end <= original.at(-1).start)
  )
    throw Error("快照总时长无效");
  if (end > d.durationInSeconds)
    issues.push(
      issue("TRUNCATED", "durationInSeconds", "短于快照", "核对片尾"),
    );
  if (cuts.some((t) => !original.some((s) => s.start === t)))
    throw Error("cut 必须是原始 start");
  const actual = d.scenes.filter((s) => end === undefined || s.start < end);
  original.forEach((s, i) => {
    const loc = "reference.scenes[" + i + "]";
    const same = actual.find((x) => x.start === s.start);
    if (cuts.includes(s.start)) {
      if (same) throw Error(loc + " 标为删减但入点仍存在");
      issues.push(
        issue(
          "INTENTIONAL_CUT",
          loc,
          s.src + " @" + s.start,
          "已确认删镜，正文仍独立比对",
          "info",
        ),
      );
      return;
    }
    if (same?.src === s.src) {
      if (s.fx !== undefined && (same.fx ?? 0) !== s.fx) {
        issues.push(
          issue(
            "FX_DRIFT",
            loc + ".fx",
            s.src + " 转场 " + s.fx + " → " + (same.fx ?? 0),
            "核对原转场，首镜滑入须保留 fx: 1",
          ),
        );
      }
      return;
    }
    const moved = actual.find((x) => x.src === s.src);
    if (same || moved) {
      const code = same && moved ? "ORDER" : same ? "PATH" : "START";
      issues.push(
        issue(
          code,
          loc,
          s.src +
            " @" +
            s.start +
            " → " +
            (same?.src ?? moved.src) +
            " @" +
            (same?.start ?? moved.start),
          "核对路径、镜头顺序和入点",
        ),
      );
    } else {
      missing.push(s);
      issues.push(
        issue(
          "MISSING_SCENE",
          loc,
          s.src + " @" + s.start,
          "确认是否有意删镜，或提供含 type 的可信快照恢复",
        ),
      );
    }
  });
  actual.forEach((x, i) => {
    if (!original.some((s) => s.start === x.start))
      issues.push(
        issue(
          "EXTRA_SCENE",
          "scenes[" + i + "]",
          x.src + " @" + x.start,
          "核对新增镜头及快照总时长",
        ),
      );
  });
  let text = m.text;
  if (text === undefined && m.scenes.some((s) => s.cues !== undefined)) {
    text = m.scenes
      .flatMap((s) => {
        if (
          !Array.isArray(s.cues) ||
          s.cues.some((c) => typeof c?.text !== "string")
        )
          throw Error("快照 cues 不完整");
        return s.cues.map((c) => c.text);
      })
      .join("");
  }
  if (text !== undefined) {
    if (typeof text !== "string") throw Error("快照 text 需字符串");
    issues.push(...compareText(text, d.subtitles));
  }
  return { issues, missing, textCompared: text !== undefined };
}
function restore(d, missing) {
  if (
    !missing.length ||
    missing.some((s) => !["micro", "image", "video"].includes(s.type))
  )
    throw Error("恢复需快照明确提供每个缺失镜头的 type、src 和 start");
  return validate({
    ...d,
    scenes: [...d.scenes, ...missing].sort((a, b) => a.start - b.start),
  });
}
module.exports = { issue, compare, captions, restore, clean, compareText };
