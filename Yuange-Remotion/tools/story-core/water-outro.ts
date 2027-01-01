import type { Shot } from "../../src/cognition/story-types";
// Shared, already muxed 5 s clip. Keep its published path for EP08 compatibility.
const src = "cognition/ep08-motion/closing-water.mp4";
const phrase = "这里是财富认知局"; // ep11 dubbing sign-off has no leading 好了
export function waterAnchor(
  items: readonly { text: string }[],
  shots: readonly { src: string }[],
): number {
  if (shots.some((s) => s.src === src))
    throw Error("outro 已包含流水，请删除手写的流水镜头");
  const parts = items.map((item) =>
    item.text.normalize("NFC").replace(/[\s\p{P}]/gu, ""),
  );
  const text = parts.join("");
  const at = text.indexOf(phrase);
  if (at < 0)
    throw Error("outro 找不到“好了，这里是财富认知局”，请核对口播或移除 outro");
  if (at !== text.lastIndexOf(phrase))
    throw Error("outro 收尾口播重复，请保留唯一的收尾定位或手写分镜");
  let offset = 0;
  for (const [i, part] of parts.entries()) {
    if ((offset === at || (offset + 2 === at && part.startsWith("好了"))) && part.length) return i;
    offset += part.length;
    if (offset > at)
      throw Error("outro 请从“好了”开始独立的字幕或真实语音单元，下标 " + i);
  }
  throw Error("outro 缺少收尾单元");
}
// closing-water.mp4 is exactly 5s/150 frames; slow it to fill the outro
// interval instead of letting the player loop it back to the start.
const waterDuration = 5;
export function waterShot(start: number, end: number): Shot {
  const span = Math.max(end - start, 0.001);
  const playbackRate = Math.min(1, waterDuration / span);
  return { start, type: "micro", src, volume: 0.25, playbackRate };
}
