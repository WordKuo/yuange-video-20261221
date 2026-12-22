import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Palette, themes, type Theme } from "../theme";
import { Pop, fit } from "../ui";
import { ChapterTag } from "./ChapterTag";
import { SubtitleBar } from "./SubtitleBar";
import type { Cue } from "../types";
export type StageProps = {
  theme: Theme;
  brand: string;
  index: number;
  total: number;
  label: string;
  heading?: string;
  cues: Cue[];
  offset: number;
  children: React.ReactNode;
};
export function Stage(p: StageProps) {
  const c = themes[p.theme],
    frame = useCurrentFrame(),
    { fps } = useVideoConfig();
  return (
    <Palette.Provider value={c}>
      <AbsoluteFill
        style={{
          backgroundColor: c.bg,
          backgroundImage: ["0deg", "90deg"]
            .map(
              (a) =>
                "linear-gradient(" + a + "," + c.grid + " 1px,transparent 1px)",
            )
            .join(","),
          backgroundSize: "48px 48px",
          fontFamily: '"Noto Sans SC Variable","PingFang SC",sans-serif',
          fontWeight: 800,
          color: c.ink,
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 80,
            right: 80,
            top: 117,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <ChapterTag index={p.index} label={p.label} />
          <span style={{ fontSize: 30, color: c.muted }}>{p.brand}</span>
        </div>
        <div
          style={{
            position: "absolute",
            top: 201,
            left: 80,
            right: 80,
            display: "flex",
            gap: 11,
          }}
        >
          {Array.from({ length: p.total }, (_, i) => (
            <div
              key={i}
              style={{
                flex: 1,
                height: 5,
                background: i < p.index ? c.accent : c.edge,
              }}
            />
          ))}
        </div>
        <div
          style={{
            position: "absolute",
            left: 80,
            right: 80,
            top: 264,
            bottom: 370,
            display: "flex",
            justifyContent: "center",
            flexDirection: "column",
          }}
        >
          <div>
            {p.heading && (
              <Pop
                style={{
                  fontSize: fit(p.heading, 920, 90),
                  letterSpacing: -3,
                  marginBottom: 62,
                }}
              >
                {p.heading}
              </Pop>
            )}
            {p.children}
          </div>
        </div>
        <SubtitleBar cues={p.cues} timeMs={((frame + p.offset) * 1000) / fps} />
      </AbsoluteFill>
    </Palette.Provider>
  );
}
