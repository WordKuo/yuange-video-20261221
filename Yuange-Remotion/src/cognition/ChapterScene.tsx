import { useMemo } from "react";
import { GlassSlideIn } from "./GlassSlideIn";
import { GlassSplitIn } from "./GlassSplitIn";
import { CenterSubtitle } from "./CenterSubtitle";
import { paginate } from "./pagination";
import type { Scene } from "./types";
import { fps, filmShade } from "./theme";
export const rotation = [1, 2, 3, 5] as const; // 默认轮换不变；fx6/7/8 开头特效需在 scene.fx 显式指定
export const allFx = [1, 2, 3, 5, 6, 7, 8] as const;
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
  const pages = useMemo(
    () => paginate(scene, nextStart, duration),
    [scene, nextStart, duration],
  );
  return (
    <>
      {(() => {
        const fx = scene.fx ?? rotation[sceneIndex % rotation.length];
        const kb = { sceneIndex, sceneDuration: durationInFrames / fps };
        return fx >= 6 ? (
          <GlassSplitIn image={scene.image} fx={fx as 6 | 7 | 8} {...kb} />
        ) : (
          <GlassSlideIn image={scene.image} fx={fx} {...kb} />
        );
      })()}
      <div style={{ position: "absolute", inset: 0, background: filmShade }} />
      <CenterSubtitle
        pages={pages}
        sceneKey={scene.key}
        sceneStart={sceneStart}
        isOpening={sceneIndex === 0}
      />
    </>
  );
}
