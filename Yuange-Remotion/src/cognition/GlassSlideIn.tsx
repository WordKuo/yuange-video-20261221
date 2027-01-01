import {
  Img,
  Loop,
  OffthreadVideo,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, black, ease, clamp, kenBurns } from "./theme";
import type { TransitionStyle } from "./customization";
import type { FxKind } from "./types";
export function Media({
  src,
  style,
  motionFrames,
}: {
  motionFrames?: number;
  src: string;
  style: React.CSSProperties;
}) {
  if (motionFrames) return <OffthreadVideo src={src} muted style={style} />;
  return /\.(mp4|webm|mov)$/i.test(src) ? (
    // 1.0 原速：0.88 会周期性重复帧、微动发卡；循环靠素材本身乒乓无缝
    <Loop durationInFrames={150}>
      <OffthreadVideo src={src} muted style={style} />
    </Loop>
  ) : (
    <Img src={src} style={style} />
  );
}
export function GlassSlideIn({
  image,
  fx,
  sceneIndex,
  sceneDuration,
  motionFrames,
  transition,
  continuousBackground,
}: {
  transition?: TransitionStyle;
  continuousBackground?: boolean;
  image: string;
  fx: FxKind;
  sceneIndex: number;
  sceneDuration: number;
  motionFrames?: number;
}) {
  const src = staticFile(image);
  return (
    <GlassLayers fx={fx} sceneIndex={sceneIndex} sceneDuration={sceneDuration} transition={transition} continuousBackground={continuousBackground}>
      {(style, layer) => (
        <Media
          motionFrames={motionFrames}
          src={
            layer === "back"
              ? src.replace(/-motion\.(mp4|webm|mov)$/i, ".webp")
              : src
          }
          style={style}
        />
      )}
    </GlassLayers>
  );
}

// Only geometry lives here. Each entry point owns its playback and audio.
export function GlassLayers({
  fx,
  sceneIndex,
  sceneDuration,
  children,
  transition,
  continuousBackground,
}: {
  transition?: TransitionStyle;
  continuousBackground?: boolean;
  fx: FxKind;
  sceneIndex: number;
  sceneDuration: number;
  children: (
    style: React.CSSProperties,
    layer: "back" | "front",
  ) => React.ReactNode;
}) {
  const seconds = useCurrentFrame() / useVideoConfig().fps;
  const speed = transition?.speed ?? 1;
  const u = seconds * speed;
  const kb = kenBurns(seconds, sceneIndex, sceneDuration);
  const ee = ease(u / 0.9),
    r = 1 - ee,
    // 展开必须在本幕结束前完成：短幕（如钩子2.74s）提前展开，避免切幕时一下跳满屏
    expandStart = Math.max(0.9, Math.min(2.4, sceneDuration * speed - 1.1)),
    x = clamp((u - expandStart) / 0.9);
  const ex = x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2,
    h = 1 - ex;
  const axis = fx === 3 ? "Y" : "X",
    dir = fx === 2 ? -1 : 1;
  const back = continuousBackground ? "scale(1.06)" : `translate${axis}(${-100 * r * dir}%) scale(1.06)`;
  const front =
    fx === 5
      ? `perspective(1400px) translateX(${70 * r}%) rotateY(${38 * r}deg) rotate(${-6 * r}deg) scale(${0.92 + 0.08 * ee})`
      : `translate${axis}(${130 * r * dir}%)`;
  const cover = {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block",
  } as const;
  return (
    <>
      {children(
        {
          ...cover,
          position: "absolute",
          transform: back,
          filter: `blur(${20 * h}px) grayscale(${0.6 * h}) brightness(${0.72 + 0.28 * ex})`,
        },
        "back",
      )}
      <div
        style={{
          position: "absolute",
          inset: `${9 * h}% ${13 * h}%`,
          overflow: "hidden",
          transform: front,
          border: "2px solid " + COLORS.fgBorder(0.38 * h),
          boxShadow: `0 18px ${70 * h + 10}px ${black(0.75 * h)}`,
        }}
      >
        {children(
          {
            ...cover,
            filter: "brightness(1)",
            transform: `scale(${kb})`,
          },
          "front",
        )}
      </div>
    </>
  );
}
