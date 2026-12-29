import { useMemo } from "react";
import { Img, Loop, OffthreadVideo, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { GlassSlideIn } from "./GlassSlideIn";
import { GlassSplitIn } from "./GlassSplitIn";
import { CenterSubtitle } from "./CenterSubtitle";
import { paginate } from "./pagination";
import type { Scene } from "./types";
import { fps, filmShade } from "./theme";
export const rotation = [1, 2, 3, 5] as const; // 默认轮换不变；fx6/7/8 开头特效需在 scene.fx 显式指定
export const allFx = [0, 1, 2, 3, 5, 6, 7, 8] as const;
// fx0 静态全屏：素材铺满、无滑入动画，仅保留 Ken Burns 缓慢放大/缩小。
// 速率与 ep02 一致（15 秒走完 1.0↔1.08），长章内来回折返，避免整章摊薄到看不见；
// 奇数章（sceneIndex 偶数）先放大、偶数章先缩小，scale 恒 ≥1 不露边。
function StaticFull({
  image,
  sceneIndex,
}: {
  image: string;
  sceneIndex: number;
  sceneDuration: number;
}) {
  const u = useCurrentFrame() / useVideoConfig().fps;
  const travel = (u * 0.08) / 15;
  const cycle = travel % 0.16;
  const offset = cycle <= 0.08 ? cycle : 0.16 - cycle;
  const kb = sceneIndex % 2 === 0 ? 1 + offset : 1.08 - offset;
  const style = {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    display: "block",
    transform: `scale(${kb})`,
  } as const;
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      {/\.(mp4|webm|mov)$/i.test(image) ? (
        // 后面章节微动：全屏原速播放（素材已乒乓无缝循环），无滑入
        <Loop durationInFrames={150}><OffthreadVideo src={staticFile(image)} muted style={style} /></Loop>
      ) : (
        <Img src={staticFile(image)} style={style} />
      )}
    </div>
  );
}
export function ChapterScene({
  scene,
  sceneIndex,
  sceneStart,
  durationInFrames,
  nextStart,
  duration = sceneStart + durationInFrames / fps,
}: {
  scene: Scene;
  sceneIndex: number;
  sceneStart: number;
  durationInFrames: number;
  nextStart?: number;
  duration?: number;
}) {
  const frame = useCurrentFrame();
  const frozen = !!scene.freezeImage && frame >= durationInFrames - (scene.freezeLastSeconds ?? 1) * fps;
  const fu = Math.max(0, durationInFrames / fps - (scene.freezeLastSeconds ?? 1)); const ftravel = (fu * 0.08) / 15; const fcycle = ftravel % 0.16; const foffset = fcycle <= 0.08 ? fcycle : 0.16 - fcycle; const freezeKb = sceneIndex % 2 === 0 ? 1 + foffset : 1.08 - foffset;
  const pages = useMemo(
    () => paginate(scene, nextStart, duration),
    [scene, nextStart, duration],
  );
  return (
    <>
      {(() => {
        const fx = scene.fx ?? rotation[sceneIndex % rotation.length];
        const kb = { sceneIndex, sceneDuration: durationInFrames / fps };
        return fx === 0 ? (
          <StaticFull image={scene.image} {...kb} />
        ) : fx >= 6 ? (
          <GlassSplitIn image={scene.image} fx={fx as 6 | 7 | 8} {...kb} />
        ) : (
          <GlassSlideIn image={scene.image} fx={fx} {...kb} />
        );
      })()}
      {frozen && scene.freezeImage ? (<Img src={staticFile(scene.freezeImage)} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", transform: `scale(${freezeKb})` }} />) : null}
      <div style={{ position: "absolute", inset: 0, background: filmShade }} />
      
    </>
  );
}
