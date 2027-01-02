import {
  budget,
  effectFrames,
  isEffect,
  needsHot,
  wordGroups,
} from "../../src/cognition/subtitle-motion";
import { subtitleFit } from "../../src/cognition/subtitleFit";
import { BODY_SUBTITLE_CENTER_Y, HOOK_SUBTITLE_CENTER_Y, storyBodyDefaultY } from "../../src/cognition/theme";
import { resolveTextPosition, availableLineWidth, availableBodySize } from "../../src/cognition/text-layout";
import type { Story } from "../../src/cognition/story-types";
import { frame } from "./validate";

type Sync = {
  source?: string;
  rows?: { cue: number; speech: [number, number] }[];
};
type Sample = { from: number; pixels: Uint8Array; centerPixels?: Uint8Array; fullFrame?: boolean };
type Warning = {
  code: string;
  location: string;
  message: string;
  action: string;
  severity: "warning";
};
const round = (v: number) => Math.round(v * 1000) / 1000;
// Preview is downscaled from 1920×1080 to 480×270; follow the actual body anchor.
export const previewCrop = {
  width: 440,
  height: 96,
  x: 20,
  y: Math.round(BODY_SUBTITLE_CENTER_Y / 4 - 48),
};
export const centerPreviewCrop = {
  ...previewCrop,
  y: Math.round(HOOK_SUBTITLE_CENTER_Y / 4 - 48),
};
const stride = previewCrop.width * previewCrop.height;
export const fullPreview = { width: 480, height: 270 };
export function cropForAnchor(anchor: { x: number; y: number }) {
  const width = Math.min(440, Math.max(60, Math.round((availableLineWidth(anchor.x) + 80) / 4)));
  return { width, height: 96, x: Math.max(0, Math.min(fullPreview.width-width, Math.round(anchor.x/4-width/2))), y: Math.max(0, Math.min(fullPreview.height-96, Math.round(anchor.y/4-48))) };
}

// Bright strokes in a stable cue frame form a local contrast reference. This
// measures pixels, not recognition, comprehension or the first phoneme.
export function contrastFrame(
  gray: Uint8Array,
  first: number,
  end: number,
  crop?: { width: number; height: number; x: number; y: number },
): number | null {
  const frameStride = crop ? fullPreview.width * fullPreview.height : stride;
  if (first < 0 || end * frameStride > gray.length || end - first < 5) return null;
  const ref = (end - 2) * frameStride;
  const w = crop?.width ?? previewCrop.width, h = crop?.height ?? previewCrop.height;
  const mask: number[] = [];
  for (let i = 0; i < h; i++) for (let k = 0; k < w; k++) {
    const j = crop ? (crop.y + i) * fullPreview.width + crop.x + k : i * w + k;
    if (gray[ref + j] >= 165 && gray[ref + j] - gray[first * frameStride + j] >= 65)
      mask.push(j);
  }
  if (mask.length < 100 || mask.length > w * h * 0.38) return null;
  let sustained = false;
  for (let f = first + 1; f < end; f++) {
    let count = 0;
    for (const j of mask) {
      const base = gray[first * frameStride + j];
      if (gray[f * frameStride + j] - base >= (gray[ref + j] - base) * 0.6) count++;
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
    const anchor = resolveTextPosition("body", s.position, d.subtitleLayout, undefined, storyBodyDefaultY(d.version));
    const { text, marks } = subtitleFit({ ...s, anim }, "global", availableLineWidth(anchor.x), availableBodySize(anchor.y));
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
    const crop = sample?.fullFrame ? cropForAnchor(anchor) : undefined;
    // Retain the prior two-crop fixture API; arbitrary coordinates require the full frame.
    const pixels = sample?.fullFrame ? sample.pixels :
      anchor.x === 960 && anchor.y === HOOK_SUBTITLE_CENTER_Y ? sample?.centerPixels :
      anchor.x === 960 && anchor.y === BODY_SUBTITLE_CENTER_Y ? sample?.pixels : undefined;
    const frameStride = crop ? fullPreview.width * fullPreview.height : stride;
    if (
      !sample || !pixels ||
      start < sample.from ||
      end > sample.from + pixels.length / frameStride
    )
      return { ...result, measurement: "not-sampled" };
    const hit = contrastFrame(
      pixels,
      start - sample.from,
      end - sample.from,
      crop,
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
