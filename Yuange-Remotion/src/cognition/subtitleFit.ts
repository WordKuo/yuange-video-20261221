import type { HotColor, SubtitlePage } from "./types";
const defaults =
  "翻身 现金 十件事 投资 底气 干净 一小时 认知差 眼界 资产 负债 睡眠 复盘 复利 注意力 坚持 努力 维护 清晨 财商 心态 形象 环境 身体".split(
    " ",
  );

export function subtitleFit(page: SubtitlePage, sceneKey = "", maxWidth = 1680, maxSize = Infinity, requestedSize?: number, tracking = 2) {
  const text = page.text.replace(
    /[，。！？、；：,.!?;:"'“”‘’《》【】（）()…—·]/g,
    "",
  );
  const marks = new Set<number>();
  const colors = new Map<number, HotColor>();
  for (const mark of page.hot ?? [sceneKey, ...defaults]) {
    const word = typeof mark === "string" ? mark : mark.word;
    const color = typeof mark === "string" ? "gold" : (mark.color ?? "gold");
    if (!word) continue;
    for (let i = text.indexOf(word); i >= 0; i = text.indexOf(word, i + 1))
      for (let j = i; j < i + word.length; j++) {
        marks.add(j);
        colors.set(j, color);
      }
  }

  const L = Array.from(text).length;
  const base = L <= 5 ? 166 : L <= 7 ? 147 : L <= 9 ? 128 : 112;
  let offset = 0,
    units = 0;
  for (const char of text) {
    units +=
      (marks.has(offset) ? 1.42 * 1.14 : 1) * (/[MW@]/.test(char) ? 1.3 : 1);
    offset += char.length;
  }
  // Reserve 120px on each side and account for highlighted margins and tracking.
  const size = Math.min(requestedSize ?? base, maxSize, Math.max(1, Math.floor((maxWidth - tracking * L) / Math.max(1, units))));
  return { text, marks, colors, size, base };
}
