import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  Sequence,
  staticFile,
  useCurrentFrame,
} from "remotion";
import type {
  BrushStyle,
  HotMark,
  FxKind,
  SubtitleAnim,
  SubtitlePage,
} from "./types";
import { useSerif } from "./CognitionVideo";
import { CenterSubtitle } from "./CenterSubtitle";
import { GlassLayers } from "./GlassSlideIn";
import { ChapterScene } from "./ChapterScene";
import { BrandMark } from "./BrandMark";
import { Notice } from "./Notice";
import { RecDot } from "./RecDot";
import { filmShade, serif, COLORS, fps } from "./theme";

type Timed = { start: number; end: number; text: string };
type Motion = "auto" | "in" | "out" | "off" | "pan";
type VideoShot = { type: "micro" | "video"; volume?: number };
type Shot = { start: number; src: string } & (
  | (({ type: "image" } | VideoShot) & { fx?: 0; motion?: Motion })
  | { type: "image"; fx: Exclude<FxKind, 0>; motion?: never }
  | (VideoShot & { fx: 1 | 2 | 3 | 5; motion?: never })
);
// The CLI resolves input presets before the composition receives the Story.
export type StoryInput = Story & {outro?: "water"};
export type Story = {
  version: 1;
  durationInSeconds: number;
  audioSrc?: string;
  brand?: string;
  notice?: string;
  showRec?: boolean;
  scenes: Shot[];
  chapters?: (Timed & { type: "chapter" })[];
  subtitles: (Timed &
    (
      | { type: "body"; anim?: SubtitleAnim; hot?: HotMark[] }
      | { type: "brush"; brush?: BrushStyle }
    ))[];
};

type ReadyShot = Shot & { hold?: number; tail?: string };
const at = (s: number) => Math.round(s * fps);
export function ShotLayer({
  shot: s,
  index,
  length,
}: {
  shot: ReadyShot;
  index: number;
  length: number;
}) {
  const f = useCurrentFrame();
  if (s.type === "image" && s.fx)
    return (
      <ChapterScene
        scene={{ image: s.src, start: s.start, fx: s.fx, cues: [] }}
        sceneIndex={index}
        durationInFrames={length}
      />
    );
  const p = f / Math.max(1, length - 1);
  const m = s.motion ?? "auto";
  const cycle = (f / fps / 15) % 2;
  const progress = 1 - Math.abs(1 - cycle);
  const scale =
    m === "off"
      ? 1
      : m === "pan"
        ? 1.04
        : m === "in"
          ? 1 + 0.08 * p
          : m === "out"
            ? 1.08 - 0.08 * p
            : 1 + 0.08 * (index % 2 ? 1 - progress : progress);
  const style = {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    transform:
      "translateX(" +
      (m === "pan" ? 32 * p - 16 : 0) +
      "px) scale(" +
      scale +
      ")",
  } as const;
  const live = s.hold ?? length;
  const renderLayer = (css: React.CSSProperties, layer: "front" | "back") => {
    if (s.type === "image") return <Img src={staticFile(s.src)} style={css} />;
    // Only one audible layer. The local shot clock keeps running across the tail.
    const volume = layer === "front" ? (s.volume ?? 0) : 0;
    if (f >= live)
      return s.tail ? <Img src={staticFile(s.tail)} style={css} /> : null;
    return (
      <Sequence durationInFrames={live}>
        <OffthreadVideo
          src={staticFile(s.src)}
          muted={!volume}
          volume={volume}
          playbackRate={1}
          style={css}
        />
      </Sequence>
    );
  };
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {s.fx ? (
        <GlassLayers fx={s.fx} sceneIndex={index} sceneDuration={length / fps}>
          {renderLayer}
        </GlassLayers>
      ) : (
        renderLayer(style, "front")
      )}
      <AbsoluteFill style={{ background: filmShade }} />
    </AbsoluteFill>
  );
}
export function JsonStory({ story: d }: { story: Story }) {
  useSerif();
  const frame = useCurrentFrame();
  const active = (x: Timed) => at(x.start) <= frame && frame < at(x.end);
  const chapter = d.chapters?.find(active);
  const sub = d.subtitles.find(active);
  const page: SubtitlePage | undefined = sub && {
    text: sub.text,
    start: at(sub.start) / fps,
    end: sub.end,
    anim: sub.type === "body" ? (sub.anim ?? "fade") : "fade",
    ...(sub.type === "brush" ? { brush: sub.brush ?? {} } : { hot: sub.hot }),
  };
  return (
    <AbsoluteFill style={{ background: COLORS.stageBg, overflow: "hidden" }}>
      {d.audioSrc && <Audio src={staticFile(d.audioSrc)} />}
      {d.scenes.map((s, i) => {
        const from = at(s.start),
          length = at(d.scenes[i + 1]?.start ?? d.durationInSeconds) - from;
        return (
          <Sequence key={i} from={from} durationInFrames={length}>
            <ShotLayer shot={s} index={i} length={length} />
          </Sequence>
        );
      })}
      {chapter && (
        <div
          style={{
            position: "absolute",
            top: 62,
            lineHeight: "60px",
            left: "50%",
            transform: "translateX(-50%)",
            fontFamily: serif,
            fontWeight: 900,
            fontSize: 52,
            color: COLORS.subtitleHot,
            background: "#0009",
            padding: "6px 26px",
            whiteSpace: "nowrap",
          }}
        >
          {chapter.text}
        </div>
      )}
      {page && (
        <CenterSubtitle pages={[page]} sceneKey="global" isOpening={false} />
      )}
      <Notice text={d.notice} />
      {d.showRec !== false && <RecDot />}
      <BrandMark brand={d.brand} />
    </AbsoluteFill>
  );
}
