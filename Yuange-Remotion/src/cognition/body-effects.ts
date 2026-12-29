import type { CSSProperties } from "react";
import { budget, isEffect, needsHot, wordGroups } from "./subtitle-motion";
import type { SubtitlePage } from "./types";
import { clamp, ease } from "./theme";

type Motion = {
  line: CSSProperties;
  glyph?: (i: number, hot: boolean, color: string) => CSSProperties;
  rule?: CSSProperties;
};
export function bodyEffect(
  page: SubtitlePage,
  text: string,
  marks: ReadonlySet<number>,
  size: number,
  age: number,
  fps: number,
): Motion | undefined {
  const name = page.anim;
  if (!isEffect(name)) return;
  const duration = Math.round(page.end * fps) - Math.round(page.start * fps);
  const n = budget(name, duration, page.animFrames);
  const frame = Math.max(0, Math.round(age * fps));
  const soft = {
    line: { opacity: n === 0 ? 1 : ease(frame / Math.min(n, 4)) },
  };
  if (duration < 18 || frame >= n || (needsHot(name) && !marks.size))
    return soft;
  const p = clamp(frame / n),
    q = ease(p),
    r = 1 - q,
    chars = Array.from(text),
    count = chars.length;
  const staged = (i: number, total: number) =>
    ease((p - (0.58 * i) / Math.max(1, total - 1)) / 0.42);
  const line = soft.line;
  switch (name) {
    case "focus":
      return {
        line: {
          ...line,
          filter: "blur(" + 12 * r + "px)",
          transform: "scale(" + (1 - 0.08 * r) + ")",
        },
      };
    case "land":
      return {
        line: {
          ...line,
          transform:
            "translateY(" +
            (-48 * r + 9 * Math.sin(Math.PI * p) * Math.sin(Math.PI * 2 * p)) +
            "px)",
        },
      };
    case "wipe":
      return {
        line,
        glyph: (i) => ({
          clipPath:
            "inset(-25% " + 100 * (1 - clamp(p * count - i)) + "% -25% 0)",
        }),
      };
    case "words": {
      const groups = wordGroups(text, marks),
        total = groups[groups.length - 1] + 1;
      if (total === 1) return soft;
      return {
        line,
        glyph: (i) => {
          const a = staged(groups[i], total);
          return {
            opacity: a,
            transform: "translateY(" + 28 * (1 - a) + "px)",
          };
        },
      };
    }
    case "open":
      return { line: { ...line, clipPath: "inset(0 " + 50 * (1 - p) + "%)" } };
    case "gather":
      return {
        line,
        glyph: (i) => ({
          transform: "translateX(" + (i - (count - 1) / 2) * r * 7 + "px)",
        }),
      };
    case "flip":
      return {
        line: {
          ...line,
          transform: "perspective(1800px) rotateX(" + -61 * r + "deg)",
        },
      };
    case "alternate":
      return {
        line,
        glyph: (i) => ({
          transform: "translateY(" + (i % 2 ? 1 : -1) * 42 * r + "px)",
        }),
      };
    case "lead":
      return {
        line,
        glyph: (_, hot) =>
          hot
            ? {}
            : {
                opacity: ease((p - 0.25) / 0.75),
                transform: "translateY(" + 14 * r + "px)",
              },
      };
    case "underline": {
      const u = clamp(p / 0.5) - clamp((p - 0.72) / 0.28);
      return {
        line,
        glyph: (_, hot) =>
          hot
            ? {
                backgroundImage: "linear-gradient(currentColor,currentColor)",
                backgroundSize: 100 * u + "% 0.027em",
                backgroundPosition: "0 94%",
                backgroundRepeat: "no-repeat",
              }
            : {},
      };
    }
    case "glint": {
      const keys: number[] = [];
      let offset = 0;
      chars.forEach((c, i) => {
        if (marks.has(offset)) keys.push(i);
        offset += c.length;
      });
      return {
        line,
        glyph: (i, hot, color) => {
          if (!hot) return {};
          const a = Math.sin(
            Math.PI *
              clamp(
                (p - (0.5 * keys.indexOf(i)) / Math.max(1, keys.length - 1)) *
                  2,
              ),
          );
          return {
            textShadow:
              "0 0 " +
              32 * a +
              "px " +
              color +
              ",0 5px 18px rgba(0,0,0,.85),0 2px 4px rgba(0,0,0,.69)",
            transform: "translateY(" + -8 * a + "px)",
          };
        },
      };
    }
    case "rule":
      return {
        line,
        rule: {
          position: "absolute",
          top: "calc(50% + " + size * (marks.size ? 1.05 : 0.77) + "px)",
          left: "50%",
          width: Math.min(520, size * count * 0.65),
          height: 5,
          background:
            "linear-gradient(90deg,transparent,#ffda63 18%,#ffda63 82%,transparent)",
          transform: "translateX(-50%) scaleX(" + q + ")",
          opacity: Math.sin(p * Math.PI),
          pointerEvents: "none",
        },
      };
  }
}
