import type { Scene, SubtitlePage, SubtitleAnim } from "./types";
export function paginate(
  scene: Scene,
  nextStart: number | undefined,
  duration: number,
): SubtitlePage[] {
  if (scene.pages) return scene.pages;
  const table = scene.pageTable,
    out: SubtitlePage[] = [];
  let index = 0;
  scene.cues.forEach(({ start, text, hot, brush }, i) => {
    const pauses = new Set<number>();
    let count = 0;
    for (const c of text)
      if (/[，。！？、；：,.!?;:]/.test(c)) pauses.add(count);
      else count++;
    const next = scene.cues[i + 1]?.start;
    const end =
      next != null
        ? next - 0.1
        : nextStart != null
          ? nextStart + 0.35
          : duration - 2.03;
    let pos = 0,
      total = 0,
      time = start;
    const group: { text: string; anim: SubtitleAnim; weight: number }[] = [];
    // No table means one author-supplied line per cue. Never guess semantic breaks.
    const rows = table ?? [
      [text.replace(/[，。！？、；：,.!?;:]/g, ""), "fade"] as const,
    ];
    if (!table) index = 0;
    while (index < rows.length && pos < count) {
      const [line, anim] = rows[index++],
        n = Array.from(line).length;
      pos += n;
      const weight = n + (pos < count && pauses.has(pos) ? 1.1 : 0);
      group.push({ text: line, anim, weight });
      total += weight;
    }
    for (const row of group) {
      const stop =
        time + Math.max(0.12, ((end - start) * row.weight) / (total || 1));
      out.push({ start: time, end: stop, text: row.text, anim: row.anim, hot, brush });
      time = stop;
    }
  });
  if (scene.start === 0 && out.length) out[0].start = 0.21;
  return out;
}
