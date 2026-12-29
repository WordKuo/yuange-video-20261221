const { clean, issue } = require("./story-compare.cjs");
const { frame } = require("./validate.cjs");
const tolerance = 0.2;
const round = (x) => Math.round(x * 1000) / 1000;
function sync(d, a, audio) {
  const problems = [];
  const fail = (code, why, action) => ({
    status: "unverified",
    issues: [issue(code, "alignment", why, action)],
  });
  if (!d.audioSrc && !a) return { status: "absent", issues: [] };
  if (!a)
    return fail(
      "SYNC_UNVERIFIED",
      "缺少旁白时间戳",
      "提供与 audioSrc 对应的真实转写及时间戳",
    );
  if (!audio.sha256 || a.audioSha256 !== audio.sha256 || !audio.seconds)
    return fail(
      "AUDIO_MISMATCH",
      "音频不可读或指纹不符",
      "核对最终混音和时间轴",
    );
  if (
    !["tts", "forced", "asr"].includes(a.source) ||
    !Array.isArray(a.units) ||
    !a.units.length
  )
    return fail(
      "ALIGNMENT_INVALID",
      "缺少可信来源或 units",
      "使用 TTS 或实际对齐结果",
    );
  // Recognition peaks are useful for drift diagnosis, never a license to retime.
  const review = a.source === "asr";
  if (review)
    problems.push(
      issue(
        "ASR_REVIEW",
        "alignment",
        "仅有机器识别时间，不能认定精确边界",
        "复听或补齐真实对齐后再校时",
      ),
    );
  const groups = new Map();
  let last = -1,
    end = 0;
  for (const [i, u] of a.units.entries()) {
    if (
      !u ||
      !Number.isFinite(u.start) ||
      !Number.isFinite(u.end) ||
      u.start < end ||
      u.end <= u.start ||
      u.end > audio.seconds + 1 / 30 ||
      typeof u.text !== "string" ||
      !clean(u.text) ||
      (u.cue !== null &&
        (!Number.isInteger(u.cue) ||
          u.cue < 0 ||
          u.cue < last ||
          u.cue >= d.subtitles.length))
    )
      return fail(
        "ALIGNMENT_INVALID",
        "units[" + i + "] 无效或乱序",
        "核对秒数、转写和 cue 下标",
      );
    end = u.end;
    if (u.cue === null) {
      problems.push(
        issue(
          "SPEECH_EXTRA",
          "units[" + i + "]",
          u.text + " @" + u.start + "–" + u.end,
          "原声有词而字幕缺失，请核稿",
        ),
      );
      continue;
    }
    last = u.cue;
    const g = groups.get(last) ?? { start: u.start, text: "" };
    g.end = u.end;
    g.text += u.text;
    groups.set(last, g);
  }
  const rows = [];
  d.subtitles.forEach((s, i) => {
    const loc = "subtitles[" + i + "]",
      g = groups.get(i);
    if (!g) {
      problems.push(
        issue(
          "SPEECH_MISSING",
          loc,
          s.text + " @" + s.start + "–" + s.end,
          "缺对应转写，复核漏词或多余字幕",
        ),
      );
      return;
    }
    const row = {
      cue: i,
      subtitle: [s.start, s.end],
      speech: [g.start, g.end],
      startDelta: round(s.start - g.start),
      endDelta: round(s.end - g.end),
    };
    rows.push(row);
    const times =
      "字幕 " +
      s.start +
      "–" +
      s.end +
      "s，语音 " +
      g.start +
      "–" +
      g.end +
      "s";
    if (clean(s.text) !== clean(g.text))
      problems.push(
        issue(
          "SPEECH_TEXT",
          loc,
          times + "，" + g.text + " → " + s.text,
          "复听漏词、错字或数字，不自动改稿",
        ),
      );
    if (Math.max(Math.abs(row.startDelta), Math.abs(row.endDelta)) > tolerance)
      problems.push(
        issue(
          "CUE_DRIFT",
          loc,
          times + "，起止偏移 " + row.startDelta + " / " + row.endDelta + "s",
          "核对这一句的起止时间",
        ),
      );
  });
  const deltas = rows.map((r) => r.startDelta);
  const sorted = deltas.slice().sort((a, b) => a - b),
    middle = Math.floor(sorted.length / 2);
  const median = rows.length
    ? round((sorted[middle] + sorted[sorted.length - 1 - middle]) / 2)
    : null;
  const drift = rows.length > 1 ? round(deltas.at(-1) - deltas[0]) : null;
  if (Math.abs(median) > tolerance)
    problems.push(
      issue(
        "GLOBAL_OFFSET",
        "subtitles",
        "起点偏移中位数 " + median + "s",
        "核对整轨起点",
      ),
    );
  if (Math.abs(drift) > tolerance)
    problems.push(
      issue(
        "CUMULATIVE_DRIFT",
        "subtitles",
        "末句与首句起点偏移差 " + drift + "s",
        "复核是否逐渐脱节，不调整语速",
      ),
    );
  if (frame(end) > frame(d.durationInSeconds))
    problems.push(
      issue(
        "SPEECH_TRUNCATED",
        "durationInSeconds",
        "语音结束于 " + end + "s",
        "核对片尾截断",
      ),
    );
  return {
    status: review ? "unverified" : problems.length ? "mismatch" : "verified",
    source: a.source,
    tolerance,
    rows,
    median,
    drift,
    ...(review
      ? { lastDetection: end }
      : {
          narrationEnd: end,
          postNarrationSeconds: round(d.durationInSeconds - end),
        }),
    issues: problems,
  };
}
module.exports = { sync };
