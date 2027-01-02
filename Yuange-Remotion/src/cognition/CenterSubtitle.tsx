import { bodyEffect } from "./body-effects";
import { BrushTitle } from "./BrushTitle";
import type { CSSProperties } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import {
  COLORS, black, serif, sans, clamp, ease,
} from "./theme";
import type { SubtitlePage, SubtitleLayout } from "./types";
import { resolveTextPosition, availableLineWidth, availableBodySize } from "./text-layout";
import { subtitleFit } from "./subtitleFit";
const shadow = "0 5px 18px " + black(0.85);
export function CenterSubtitle({
  pages,
  sceneKey = "",
  isOpening,
  sceneStart = 0,
  layout,
  defaultBodyY,
}: {
  pages: SubtitlePage[];
  sceneKey?: string;
  isOpening: boolean;
  sceneStart?: number;
  layout?: SubtitleLayout;
  defaultBodyY?: number;
}) {
  // Sequence supplies a local frame. Restore its rounded global frame before comparing cue times.
  const { fps } = useVideoConfig(),
    t = (useCurrentFrame() + Math.round(sceneStart * fps)) / fps;
  const page = pages
    .slice()
    .reverse()
    .find((p) => p.start <= t);
  if (!page) return null;
  const anchor = resolveTextPosition(page.brush ? "brush" : "body",
    page.position ?? (!page.brush && isOpening ? "center" : undefined),
    layout, page.brush?.y, defaultBodyY);
  const { text, marks, colors, size } = subtitleFit(page, sceneKey,
    availableLineWidth(anchor.x), availableBodySize(anchor.y), page.style?.size, page.style?.letterSpacing);
  if (page.brush) return <BrushTitle text={text} style={page.brush} age={t-page.start} anchor={anchor} />;
  const custom = page.style;
  const shade = custom?.shadowOpacity === undefined ? shadow : "0 5px 18px " + black(custom.shadowOpacity);
  const age = t - page.start,
    anim = page.anim;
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
  const motion = isOpening
    ? undefined
    : bodyEffect(page, text, marks, size, age, fps);
  let offset = 0;
  return (
    <div
      style={{
        position: "absolute",
        top: anchor.y - 260,
        left: anchor.x - 960,
        width: "100%",
        height: 520,
        display: "flex",
        alignItems: "center",
        alignContent: "center",
        justifyContent: "center",
        flexWrap: "nowrap",
        textAlign: "center",
        fontFamily: custom?.font === "sans" ? '"Noto Sans SC Variable",'+sans : serif,
        fontWeight: custom?.weight ?? 900,
        letterSpacing: custom?.letterSpacing ?? 2,
        lineHeight: 1.3,
        padding: "0 120px",
        boxSizing: "border-box",
        textShadow: shade + ",0 2px 4px " + black(custom?.shadowOpacity === undefined ? 0.69 : custom.shadowOpacity * .81),
        WebkitTextStroke: (custom?.strokeWidth ?? 2) + "px " + (custom?.strokeColor ?? COLORS.subtitleStroke),
        color: custom?.color ?? COLORS.subtitleText,
        fontSize: size,
        whiteSpace: "pre",
        opacity,
        transform: `translate(${x}px,${y}px) scale(${scale})`,
        ...motion?.line,
      }}
    >
      {Array.from(text, (c, j) => {
        const hot = marks.has(offset);
        const hotColor =
          colors.get(offset)?.startsWith("#")
          ? colors.get(offset)
          : colors.get(offset) === "red"
            ? COLORS.hotRed
            : colors.get(offset) === "cyan"
              ? COLORS.hotCyan
              : colors.get(offset) === "green"
                ? COLORS.hotGreen
                : (custom?.highlightColor ?? COLORS.subtitleHot);
        offset += c.length;
        const style: CSSProperties = hot
          ? { color: hotColor, fontSize: "1.42em", margin: "0 .07em" }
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
          style.textShadow = `0 0 ${16 * b}px ${hotColor}, ${shade}`;
        }
        if (motion?.glyph)
          Object.assign(style, motion.glyph(j, hot, hotColor ?? COLORS.subtitleHot));
        return (
          <span key={j} style={style}>
            {c}
          </span>
        );
      })}
      {motion?.rule && <span aria-hidden style={motion.rule} />}
    </div>
  );
}
