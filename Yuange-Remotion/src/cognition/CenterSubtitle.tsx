import {Sequence} from "remotion";
import {BrushLettering} from "../components/brush-lettering";
import type { CSSProperties } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, black, serif, clamp, ease } from "./theme";
import type { SubtitlePage } from "./types";
import { subtitleFit } from "./subtitleFit";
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
  const { text, marks, colors, size } = subtitleFit(page, sceneKey);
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
        fontSize: size,
        whiteSpace: "pre",
        opacity,
        transform: `translate(${x}px,${y}px) scale(${scale})`,
      }}
    >
      {text === '我要翻身' ? (<Sequence from={Math.round((page.start - sceneStart) * fps)} layout="none"><div style={{position: 'absolute', inset: 0, transform: 'translateY(-300px) scale(0.8)'}}><div style={{position: 'absolute', inset: 0, transform: 'translate(10px,12px) scale(1.035)', opacity: 0.92}}><BrushLettering words="我要翻身" answer="" color="#c8102e" background="transparent" size={300} brush={0.075} rate={10} hold={10} boil={0} spacing={0.04} /></div><BrushLettering words="我要翻身" answer="" color="#f5b921" background="transparent" size={300} brush={0.04} rate={10} hold={10} boil={0} spacing={0.04} /></div></Sequence>) : Array.from(text, (c, j) => {
        const hot = marks.has(offset);
        const hotColor =
          colors.get(offset) === "red"
            ? COLORS.hotRed
            : colors.get(offset) === "cyan"
              ? COLORS.hotCyan
              : colors.get(offset) === "green"
                ? COLORS.hotGreen
                : COLORS.subtitleHot;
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
          style.textShadow = `0 0 ${16 * b}px ${hotColor}, ${shadow}`;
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
