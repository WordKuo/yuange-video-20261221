import React from "react";
import { spring, useCurrentFrame, useVideoConfig, staticFile } from "remotion";
import { useColors } from "./theme";
export const asset = (path: string) =>
  path.startsWith("data:") ? path : staticFile(path);
export const fit = (s: string, w: number, max: number) =>
  Math.min(
    max,
    Math.floor(
      w /
        Math.max(
          1,
          Array.from(s).reduce(
            (a, c) => a + (/[\x00-\x7F]/.test(c) ? 0.69 : 1.02),
            0,
          ),
        ),
    ),
  );
export function usePop(delay = 0) {
  const frame = useCurrentFrame(),
    { fps } = useVideoConfig();
  return spring({
    fps,
    frame: frame - delay,
    config: {
      damping: 19,
      stiffness: 140,
      mass: 0.85,
      overshootClamping: true,
    },
  });
}
export function Pop({
  children,
  delay,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  style?: React.CSSProperties;
}) {
  const v = usePop(delay);
  return (
    <div
      style={{
        ...style,
        opacity: v,
        transform:
          "translateY(" + (1 - v) * 42 + "px) scale(" + (0.93 + 0.07 * v) + ")",
      }}
    >
      {children}
    </div>
  );
}
export function Mark({ text, words = [] }: { text: string; words?: string[] }) {
  const c = useColors();
  let parts: React.ReactNode[] = [];
  for (let i = 0; i < text.length;) {
    let w = words.find((w) => w && text.startsWith(w, i));
    if (w) {
      parts.push(
        <span key={i} style={{ color: c.accent }}>
          {w}
        </span>,
      );
      i += w.length;
    } else parts.push(text[i++]);
  }
  return <>{parts}</>;
}
export function Panel({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: React.CSSProperties;
}) {
  const c = useColors();
  return (
    <div
      style={{
        background: c.card,
        border: "1px solid " + c.edge,
        borderRadius: 28,
        padding: 40,
        ...style,
      }}
    >
      {children}
    </div>
  );
}
export function Count({
  value,
  digits = 0,
  delay = 0,
}: {
  value: number;
  digits?: number;
  delay?: number;
}) {
  const v = usePop(delay);
  return (
    <span
      style={{ fontFamily: "monospace", fontVariantNumeric: "tabular-nums" }}
    >
      {(v * value).toFixed(digits)}
    </span>
  );
}
export function Glyph({ kind, size = 90 }: { kind: number; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="4"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {
        [
          <path d="M12 9H40L52 21V55H12Z M39 9V22H52 M21 33H42 M21 43H34" />,
          <path d="M24 15a8 8 0 0 1 16 0v16a8 8 0 0 1-16 0Z M15 28v3a17 17 0 0 0 34 0v-3 M32 48V57 M24 57H40" />,
          <path d="M20 24L53 48 M20 40L53 16 M22 19a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M22 45a8 8 0 1 1-16 0 8 8 0 1 1 16 0" />,
          <path d="M9 53H55 M15 44V33 M31 44V24 M47 44V12 M9 23L25 11L32 14" />,
          <path d="M12 34L26 48L54 17" />,
        ][kind % 5]
      }
    </svg>
  );
}
