// Frame counts at 30 fps. Existing effects keep their original renderer and timing.
export const classic = [
  "fade",
  "smash",
  "left",
  "right",
  "gold",
  "chars",
] as const;
export const effectFrames = {
  focus: 13,
  land: 15,
  wipe: 14,
  words: 16,
  open: 12,
  gather: 14,
  flip: 13,
  alternate: 12,
  lead: 14,
  underline: 20,
  glint: 22,
  rule: 20,
} as const;
export type Effect = keyof typeof effectFrames;
export type SubtitleAnim = (typeof classic)[number] | Effect;
export const isEffect = (value: unknown): value is Effect =>
  typeof value === "string" && Object.hasOwn(effectFrames, value);
export const isAnim = (value: unknown): value is SubtitleAnim =>
  isEffect(value) || classic.some((name) => name === value);
export const needsHot = (name: Effect) =>
  name === "lead" || name === "underline" || name === "glint";
export function budget(
  name: Effect,
  duration: number,
  frames = Number(effectFrames[name]),
) {
  // Never spend the majority of a short cue revealing it.
  return duration < 18
    ? Math.min(3, Math.floor(duration / 4))
    : Math.min(frames, Math.floor(duration * 0.4));
}

// UTF-16 offsets match subtitleFit. Keep hot runs and monetary figures together.
export function wordGroups(text: string, marks: ReadonlySet<number>) {
  const starts = new Set(
    Array.from(
      new Intl.Segmenter("zh", { granularity: "word" }).segment(text),
      (s) => s.index,
    ),
  );
  for (const m of text.matchAll(
    /\d+(?:[-~至×÷=+*/]\d+)*(?:[十百千万亿]+)?(?:元|块|岁|年|月|天|小时|分钟|秒|%|％)?/gu,
  ))
    for (let i = 1; i < m[0].length; i++) starts.delete(m.index + i);
  let offset = 0,
    group = -1;
  return Array.from(text, (c) => {
    if (
      starts.has(offset) &&
      !(marks.has(offset) && marks.has(offset - 1)) &&
      c.trim()
    )
      group++;
    offset += c.length;
    return Math.max(0, group);
  });
}
