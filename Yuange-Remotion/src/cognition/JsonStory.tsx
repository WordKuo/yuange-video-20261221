import {
  AbsoluteFill,
  Audio,
  Img,
  OffthreadVideo,
  Sequence,
  staticFile,
  useCurrentFrame,
} from "remotion";
import type { SubtitlePage } from "./types";
import type { SceneStyle } from "./customization";
import type { Timed, Story, ReadyShot } from "./story-types";
export type { Story, StoryInput } from "./story-types";
import { useSerif } from "./CognitionVideo";
import { CenterSubtitle } from "./CenterSubtitle";
import { GlassLayers } from "./GlassSlideIn";
import { ChapterScene } from "./ChapterScene";
import { BrandMark } from "./BrandMark";
import { Notice } from "./Notice";
import { RecDot } from "./RecDot";
import { SoundEffects } from "./SoundEffects";
import { StoryOverlays } from "./StoryOverlays";
import { filmShade, serif, sans, COLORS, fps, storyBodyDefaultY, NEW_STORY_SHADE_OPACITY } from "./theme";
import { resolveTextPosition, availableLineWidth } from "./text-layout";

const at = (s: number) => Math.round(s * fps);
export function ShotLayer({
  shot: s,
  index,
  length,
  sceneGain = 1,
  sceneStyle,
}: {
  sceneGain?: number;
  sceneStyle?: SceneStyle;
  shot: ReadyShot;
  index: number;
  length: number;
}) {
  const f = useCurrentFrame();
  if (s.type === "image" && s.fx)
    return (
      <ChapterScene
        scene={{ image: s.src, start: s.start, fx: s.fx, transition: s.transition, cues: [] }}
        sceneIndex={index}
        durationInFrames={length}
        sceneStyle={sceneStyle}
      />
    );
  const p = f / Math.max(1, length - 1);
  const m = s.motion ?? "auto";
  const camera = s.camera;
  const zoom = camera?.zoom === undefined ? .08 : camera.zoom - 1;
  const cycle = (f / fps / (camera?.cycleSeconds ?? 15)) % 2;
  const progress = 1 - Math.abs(1 - cycle);
  const scale =
    m === "off"
      ? 1
      : m === "pan"
        ? (camera?.zoom ?? 1.04)
        : m === "in"
          ? 1 + zoom * p
          : m === "out"
            ? 1 + zoom - zoom * p
            : 1 + zoom * (index % 2 ? 1 - progress : progress);
  const focusX = camera?.focusX ?? 50, focusY = camera?.focusY ?? 50;
  const pan = (v: number, focus: number, pixels: number) => v * (2 * progress - 1) * (scale - 1) * pixels * Math.min(focus, 100-focus) / 100;
  const style = {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    ...(camera ? {transformOrigin: focusX + "% " + focusY + "%"} : {}),
    transform: camera ? `translate(${pan(camera.panX ?? 0, focusX, 1920)}px,${pan(camera.panY ?? 0, focusY, 1080)}px) scale(${scale})` :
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
    const volume = layer === "front" ? (s.volume ?? 0) * sceneGain : 0;
    if (f >= live)
      return s.tail ? <Img src={staticFile(s.tail)} style={css} /> : null;
    return (
      <Sequence durationInFrames={live}>
        <OffthreadVideo
          src={staticFile(s.src)}
          muted={!volume}
          volume={volume}
          playbackRate={s.playbackRate ?? 1}
          style={css}
        />
      </Sequence>
    );
  };
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {s.fx ? (
        <GlassLayers fx={s.fx} sceneIndex={index} sceneDuration={length / fps} transition={s.transition} continuousBackground={sceneStyle?.continuousBackground}>
          {renderLayer}
        </GlassLayers>
      ) : (
        renderLayer(style, "front")
      )}
      {(sceneStyle?.shadeOpacity ?? 1) > 0 && <AbsoluteFill style={{ background: filmShade, opacity: sceneStyle?.shadeOpacity }} />}
    </AbsoluteFill>
  );
}
export function JsonStory({ story: d }: { story: Story }) {
  useSerif();
  const frame = useCurrentFrame();
  const active = (x: Timed) => at(x.start) <= frame && frame < at(x.end);
  const chapter = d.chapters?.find(active);
  const sceneStyle = d.version === 2 ? {shadeOpacity: NEW_STORY_SHADE_OPACITY, ...d.sceneStyle} : d.sceneStyle;
  const chapterAnchor = resolveTextPosition("chapter", chapter?.position, d.subtitleLayout);
  const sub = d.subtitles.find(active);
  const chStyle = chapter ? {...d.subtitleStyle?.chapter,...chapter.style} : {};
  const chapterSize = Math.min(chStyle.size??52, Math.max(1,Math.floor((availableLineWidth(chapterAnchor.x)-52)/Math.max(1,Array.from(chapter?.text??"").length))));
  const chapterLine = chStyle.size === undefined ? 60 : Math.max(60, Math.ceil(chapterSize*1.2));
  const page: SubtitlePage | undefined = sub && {
    text: sub.text,
    start: at(sub.start) / fps,
    end: sub.end,
    anim: sub.type === "body" ? (sub.anim ?? "fade") : "fade",
    ...(sub.type === "body" && sub.animFrames !== undefined
      ? { animFrames: sub.animFrames }
      : {}),
    position: sub.position,
    ...(sub.type === "body" && (d.subtitleStyle || sub.style) ? {style: {...d.subtitleStyle?.body,...(sub.position === "center" ? d.subtitleStyle?.hook : {}),...sub.style}} : {}),
    ...(sub.type === "brush" ? { brush: sub.brush ?? {} } : { hot: sub.hot }),
  };
  return (
    <AbsoluteFill style={{ background: COLORS.stageBg, overflow: "hidden" }}>
      {d.audioSrc && <Audio src={staticFile(d.audioSrc)} {...(d.audioMix?.voice !== undefined ? {volume:d.audioMix.voice} : {})} />}
      {d.audioMix?.background && <Audio src={staticFile(d.audioMix.background.src)} volume={d.audioMix.background.volume??.12} />}
      <SoundEffects story={d} />
      {d.scenes.map((s, i) => {
        const from = at(s.start),
          length = at(d.scenes[i + 1]?.start ?? d.durationInSeconds) - from;
        return (
          <Sequence key={i} from={from} durationInFrames={length}>
            <ShotLayer shot={s} index={i} length={length} sceneGain={d.audioMix?.scene} sceneStyle={sceneStyle} />
          </Sequence>
        );
      })}
      {chapter && (
        <div
          style={{
            position: "absolute",
            top: chapterAnchor.y - chapterLine/2 - 6,
            lineHeight: chapterLine + "px",
            left: chapterAnchor.x,
            transform: "translateX(-50%)",
            fontFamily: chStyle.font === "sans" ? '"Noto Sans SC Variable",'+sans : serif,
            fontWeight: chStyle.weight??900,
            fontSize: chapterSize,
            color: chStyle.color??COLORS.subtitleHot,
            ...(chStyle.letterSpacing!==undefined?{letterSpacing:chStyle.letterSpacing}:{}),
            ...(chStyle.shadowOpacity!==undefined?{textShadow:`0 3px 10px rgba(0,0,0,${chStyle.shadowOpacity})`}:{}),
            ...(chStyle.strokeWidth!==undefined||chStyle.strokeColor!==undefined?{WebkitTextStroke:`${chStyle.strokeWidth??0}px ${chStyle.strokeColor??"#000"}`}:{}),
            background: "#0009",
            padding: "6px 26px",
            whiteSpace: "nowrap",
          }}
        >
          {chapter.text}
        </div>
      )}
      {d.overlays?.length ? <StoryOverlays items={d.overlays}/> : null}
      {page && (
        <CenterSubtitle pages={[page]} sceneKey="global" isOpening={false} layout={d.subtitleLayout} defaultBodyY={storyBodyDefaultY(d.version)} />
      )}
      {d.branding?.showNotice !== false && <Notice text={d.notice} />}
      {d.showRec !== false && <RecDot />}
      {d.branding?.showBrand !== false && <BrandMark brand={d.brand} opacity={d.branding?.watermarkOpacity} size={d.branding?.watermarkSize} travel={d.branding?.watermarkTravel} />}
    </AbsoluteFill>
  );
}
