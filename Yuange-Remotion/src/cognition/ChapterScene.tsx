import { useMemo } from "react";
import { GlassSlideIn } from "./GlassSlideIn";
import { CenterSubtitle } from "./CenterSubtitle";
import { paginate } from "./pagination";
import type { Scene } from "./types";
import { fps, filmShade } from "./theme";
export const rotation = [1, 2, 3, 5] as const;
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
      <GlassSlideIn
        image={scene.image}
        fx={scene.fx ?? rotation[sceneIndex % rotation.length]}
      />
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
