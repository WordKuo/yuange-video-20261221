import type { CSSProperties } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, black, serif, clamp, ease } from "./theme";
import type { SubtitlePage } from "./types";
const defaults =
  "翻身 现金 十件事 投资 底气 干净 一小时 认知差 眼界 资产 负债 睡眠 复盘 复利 注意力 坚持 努力 维护 清晨 财商 心态 形象 环境 身体".split(
    " ",
  );
const shadow = "0 5px 18px " + black(0.85);
export function CenterSubtitle({
  pages,
  sceneKey = "",
  isOpening,
  sceneStart = 0,
}: {
  pages: SubtitlePage[];
  sceneKey?: string;
  isOpening: boolean;
  sceneStart?: number;
}) {
  // Sequence supplies a local frame. Restore its rounded global frame before comparing cue times.
  const { fps } = useVideoConfig(),
    t = (useCurrentFrame() + Math.round(sceneStart * fps)) / fps;
  const page = pages
    .slice()
    .reverse()
    .find((p) => p.start <= t);
  if (!page) return null;
  const text = page.text.replace(
    /[，。！？、；：,.!?;:"'“”‘’《》【】（）()…—·]/g,
    "",
  );
  const marks = new Set<number>();
  for (const word of page.hot ?? [sceneKey, ...defaults]) {
    if (!word) continue;
    for (let i = text.indexOf(word); i >= 0; i = text.indexOf(word, i + 1))
      for (let j = i; j < i + word.length; j++) marks.add(j);
  }
  const age = t - page.start,
    anim = page.anim,
    L = Array.from(text).length;
  let opacity = 1,
    x = 0,
    y = 0,
    scale = 1;
  if (isOpening) {
    const r = 1 - ease(age / 0.34);
    scale = 1 + (page.start < 1 ? 0.25 : 0.12) * r;
    x = Math.sin(age * 95) * r * 8;
    y = Math.cos(age * 83) * r * 6;
  } else if (anim === "smash") {
    const r = 1 - clamp(age / 0.34);
    scale = 1 + 0.6 * (2.2 * r ** 3 - 1.2 * r ** 2);
    opacity = clamp(age / 0.07);
    x = Math.sin(age * 95) * r * 7;
    y = Math.cos(age * 83) * r * 5;
  } else if (anim === "left" || anim === "right") {
    opacity = ease(age / 0.38);
    x = (anim === "left" ? -460 : 460) * (1 - opacity);
  } else if (anim === "fade") {
    opacity = ease(age / 0.42);
    y = 34 * (1 - opacity);
  } else if (anim === "gold") {
    opacity = ease(age / 0.34);
    y = 18 * (1 - opacity);
    scale = 0.96 + 0.04 * opacity;
  }
  let offset = 0;
  return (
    <div
      style={{
        position: "absolute",
        top: 280,
        left: 0,
        width: "100%",
        height: 520,
        display: "flex",
        alignItems: "center",
        alignContent: "center",
        justifyContent: "center",
        flexWrap: "nowrap",
        textAlign: "center",
        fontFamily: serif,
        fontWeight: 900,
        letterSpacing: 2,
        lineHeight: 1.3,
        padding: "0 120px",
        boxSizing: "border-box",
        textShadow: shadow + ",0 2px 4px " + black(0.69),
        WebkitTextStroke: "2px " + COLORS.subtitleStroke,
        color: COLORS.subtitleText,
        fontSize: L <= 5 ? 166 : L <= 7 ? 147 : L <= 9 ? 128 : 112,
        opacity,
        transform: `translate(${x}px,${y}px) scale(${scale})`,
      }}
    >
      {Array.from(text, (c, j) => {
        const hot = marks.has(offset);
        offset += c.length;
        const style: CSSProperties = hot
          ? { color: COLORS.subtitleHot, fontSize: "1.42em", margin: "0 .07em" }
          : {};
        if (isOpening) {
          const q = clamp((age - j * 0.055) / 0.27);
          style.opacity = q;
          style.transform = `translateY(${-14 * (1 - q)}px) scale(${1 + 0.42 * (1 - q) ** 3})`;
        } else if (anim === "chars") {
          const q = ease((age - j * 0.06) / 0.26);
          style.opacity = q;
          style.transform = `translateY(${26 * (1 - q)}px)`;
        } else if (anim === "gold" && hot) {
          const b = Math.sin(clamp(age / 0.5) * Math.PI);
          style.transform = `translateY(${-8 * b}px) scale(${1 + 0.07 * b})`;
          style.textShadow = `0 0 ${16 * b}px ${COLORS.subtitleHot}, ${shadow}`;
        }
        return (
          <span key={j} style={style}>
            {c}
          </span>
        );
      })}
    </div>
  );
}
