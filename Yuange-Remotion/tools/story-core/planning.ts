import { frame } from "./validate";
import type {
  Timed,
  Shot,
  ShotSpec,
  Story,
} from "../../src/cognition/story-types";
import type { HotMark } from "../../src/cognition/types";
type Group = {
  first: number;
  until: number;
  subtitle: Extract<Story["subtitles"][number], { type: "body" }>;
};
export function assert(ok: unknown, message: string): asserts ok {
  if (!ok) throw Error(message);
}
export const wordOf = (mark: HotMark) =>
  typeof mark === "string" ? mark : mark?.word;

// Only cut between real time units. Word segmentation is a preference, protected
// terms and numbers are hard constraints even if supplied one character at a time.
export function paginate(
  units: readonly Timed[],
  protect: readonly string[],
  hot: readonly HotMark[] | undefined,
  anchors: ReadonlySet<number>,
): Group[] {
  const text = units.map((u) => u.text).join("");
  const blocked = new Set<number>();
  function lock(i: number, len: number) {
    for (let j = 1; j < len; j++) blocked.add(i + j);
  }
  for (const word of [
    "外卖",
    "燃气",
    "实实在在",
    ...protect,
    ...(hot ?? []).map(wordOf),
  ]) {
    assert(typeof word === "string" && word.trim(), "保护词和高亮词不能为空");
    for (let i = text.indexOf(word); i !== -1; i = text.indexOf(word, i + 1))
      lock(i, word.length);
  }
  for (const m of text.matchAll(
    /[-+]?\d+(?:[-~至×÷=+*/]\d+)*(?:[十百千万亿]+)?(?:元|块|岁|年|月|天|小时|分钟|秒|%|％)?|[零〇一二两三四五六七八九十百千万亿]+(?:元|块|岁|年|月|天|秒)?/gu,
  ))
    lock(m.index, m[0].length);
  const words = new Set(
    Array.from(
      new Intl.Segmenter("zh", { granularity: "word" }).segment(text),
      (w) => w.index,
    ),
  );
  const offsets = [0];
  for (const u of units)
    offsets.push(offsets[offsets.length - 1] + u.text.length);
  const costs = Array<number>(units.length + 1).fill(Infinity),
    prev: number[] = [];
  costs[0] = 0;
  for (let i = 0; i < units.length; i++) {
    if (!Number.isFinite(costs[i])) continue;
    for (let j = i + 1; j <= units.length; j++) {
      if (j > i + 1 && anchors.has(j - 1)) break;
      const str = text.slice(offsets[i], offsets[j]),
        n = Array.from(str).length;
      if (n > 12) break;
      if (blocked.has(offsets[j])) continue;
      const end = units[j - 1].end,
        frames = frame(end) - frame(units[i].start);
      if (frames < 1) continue;
      const pause =
        j === units.length ||
        units[j].start - end >= 0.24 ||
        /[。！？，、；,.!?]$/u.test(str);
      const cost =
        costs[i] +
        (n - 8) ** 2 +
        Math.max(0, 15 - frames) * 3 +
        (pause ? 0 : 15) +
        (words.has(offsets[j]) ? 0 : 20);
      if (cost < costs[j]) {
        costs[j] = cost;
        prev[j] = i;
      }
    }
  }
  const groups: Group[] = [];
  for (let j = units.length; j > 0;) {
    const i = prev[j];
    assert(
      i !== undefined,
      "无法在 12 字内安全断句，检查保护词、分镜锚点或提供更细的真实语音时间戳",
    );
    const line = text.slice(offsets[i], offsets[j]);
    groups.push({
      first: i,
      until: j,
      subtitle: {
        type: "body",
        text: line,
        start: units[i].start,
        end: units[j - 1].end,
        ...(hot ? { hot: hot.filter((h) => line.includes(wordOf(h))) } : {}),
      },
    });
    j = i;
  }
  return groups.reverse();
}

// Allocate scenes within each pinned interval. Prefer real subtitle boundaries
// close to source durations. Never drop a shot to hide an overlong hold.
export function schedule(
  shots: readonly (ShotSpec & { unit?: number })[],
  groups: readonly Group[],
  end: number,
  capacities: readonly (number | null)[],
): Shot[] {
  const time = [0, ...groups.slice(1).map((g) => g.subtitle.start), end];
  const pins: [number, number][] = [[0, 0]];
  shots.forEach(({ unit }, i) => {
    if (unit === undefined) return;
    const pos = groups.findIndex((g) => g.first === unit);
    assert(
      pos >= 0 && (i === 0 ? pos === 0 : pos > pins[pins.length - 1][1]),
      "scenes[" + i + "].unit 未落在有效递增的语音边界",
    );
    if (i) pins.push([i, pos]);
  });
  pins.push([shots.length, groups.length]);
  const starts: number[] = [];
  for (let k = 1; k < pins.length; k++) {
    const [a, left] = pins[k - 1],
      [b, right] = pins[k];
    assert(
      right - left >= b - a,
      "可用字幕边界少于镜头数，请明确 unit 锚点或提供更细的语音单元",
    );
    let cursor = left;
    let weight = capacities
      .slice(a, b)
      .reduce<number>((sum, n) => sum + (n ?? 150), 0);
    for (let i = a; i < b; i++) {
      starts[i] = time[cursor];
      const own = capacities[i] ?? 150;
      const target =
        frame(time[cursor]) +
        ((frame(time[right]) - frame(time[cursor])) * own) / weight;
      weight -= own;
      if (i === b - 1) break;
      const max = right - (b - i - 1);
      let best = cursor + 1;
      while (
        best < max &&
        Math.abs(frame(time[best + 1]) - target) <
          Math.abs(frame(time[best]) - target)
      )
        best++;
      cursor = best;
    }
  }
  return shots.map(({ unit, ...s }, i) => ({ ...s, start: starts[i] }));
}
