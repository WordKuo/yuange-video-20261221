import {
  budget,
  effectFrames,
  isEffect,
  needsHot,
  wordGroups,
} from "../../src/cognition/subtitle-motion";
import { subtitleFit } from "../../src/cognition/subtitleFit";
import type { Story } from "../../src/cognition/story-types";
import { frame } from "./validate";

type Sync = {
  source?: string;
  rows?: { cue: number; speech: [number, number] }[];
};
type Sample = { from: number; pixels: Uint8Array };
type Warning = {
  code: string;
  location: string;
  message: string;
  action: string;
  severity: "warning";
};
const round = (v: number) => Math.round(v * 1000) / 1000;
const stride = 440 * 96;

// Bright strokes in a stable cue frame form a local contrast reference. This
// measures pixels, not recognition, comprehension or the first phoneme.
export function contrastFrame(
  gray: Uint8Array,
  first: number,
  end: number,
): number | null {
  if (first < 0 || end * stride > gray.length || end - first < 5) return null;
  const ref = (end - 2) * stride;
  const mask: number[] = [];
  for (let j = 0; j < stride; j++) {
    if (gray[ref + j] >= 165 && gray[ref + j] - gray[first * stride + j] >= 65)
      mask.push(j);
  }
  if (mask.length < 100 || mask.length > stride * 0.38) return null;
  let sustained = false;
  for (let f = first + 1; f < end; f++) {
    let count = 0;
    for (const j of mask) {
      const base = gray[first * stride + j];
      if (gray[f * stride + j] - base >= (gray[ref + j] - base) * 0.6) count++;
    }
    const hit = count >= mask.length * 0.65;
    if (hit && sustained) return f - 1;
    sustained = hit;
  }
  return null;
}
export function visibility(d: Story, sync: Sync, sample?: Sample) {
  const issues: Warning[] = [];
  const speech = new Map(sync.rows?.map((r) => [r.cue, r.speech[0]]));
  const rows = d.subtitles.map((s, cue) => {
    const start = frame(s.start),
      end = frame(s.end),
      duration = end - start;
    const voice = speech.get(cue);
    const warn = (code: string, message: string, action: string) =>
      issues.push({
        code,
        location: "subtitles[" + cue + "]",
        message,
        action,
        severity: "warning",
      });
    if (s.type !== "body")
      return { cue, anim: "brush", measurement: "unsupported" };
    const anim = s.anim ?? "fade";
    const { text, marks } = subtitleFit({ ...s, anim }, "global");
    let estimate: number;
    if (isEffect(anim)) {
      const requested = s.animFrames ?? effectFrames[anim];
      const n = budget(anim, duration, requested);
      const fallback =
        duration < 18 ||
        (needsHot(anim) && !marks.size) ||
        (anim === "words" && wordGroups(text, marks).at(-1) === 0);
      estimate = fallback ? Math.min(n, 4) : n;
      if (fallback || n < requested)
        warn(
          fallback ? "ANIM_FALLBACK" : "ANIM_LIMIT",
          anim + " 请求 " + requested + " 帧，实际预算 " + estimate + " 帧",
          fallback
            ? "复核短句、单组分词或高亮命中"
            : "已限制动效时长，试听节奏",
        );
    } else {
      const seconds =
        anim === "chars"
          ? 0.06 * (Array.from(text).length - 1) + 0.26
          : anim === "fade"
            ? 0.42
            : anim === "left" || anim === "right"
              ? 0.38
              : 0.34;
      estimate = Math.ceil(seconds * 30 - 1e-6);
      if (estimate > duration * 0.5)
        warn(
          "SLOW_ENTRANCE",
          anim + " 预计入场 " + estimate + " 帧，字幕共 " + duration + " 帧",
          "复核入场是否过慢，勿自动平移时间",
        );
    }
    const result = {
      cue,
      anim,
      entryBudgetFrames: estimate,
      voiceStart: voice ?? null,
    };
    if (
      !sample ||
      start < sample.from ||
      end > sample.from + sample.pixels.length / stride
    )
      return { ...result, measurement: "not-sampled" };
    const hit = contrastFrame(
      sample.pixels,
      start - sample.from,
      end - sample.from,
    );
    if (hit === null) {
      warn(
        "VISUAL_UNKNOWN",
        "缺少连续高对比文字帧",
        "检查背景切换、低对比度、短句或字幕被截断",
      );
      return { ...result, measurement: "unknown" };
    }
    const t = (sample.from + hit) / 30;
    const delay = round(t - start / 30);
    const delta = voice === undefined ? null : round(t - voice);
    if (delay > 0.2 || (delta !== null && Math.abs(delta) > 0.2))
      warn(
        "VISUAL_LAG",
        "画面显字参考点 " +
          round(t) +
          "s，距字幕起点 " +
          delay +
          "s" +
          (delta === null
            ? "，缺语音依据"
            : "，距 " + sync.source + " 参考点 " + delta + "s"),
        "先复听口播，再查看入场，画面对比度不能证明同步",
      );
    return {
      ...result,
      measurement: "contrast",
      contrastTime: round(t),
      cueDelay: delay,
      voiceDelta: delta,
    };
  });
  return {
    source: sync.source ?? "unverified",
    sampleStart: sample ? sample.from / 30 : null,
    rows,
    issues,
  };
}
