import { useEffect, useState } from "react";
import {
  AbsoluteFill,
  Sequence,
  Audio,
  staticFile,
  delayRender,
  continueRender,
  cancelRender,
} from "remotion";
import { CenterSubtitle } from "./CenterSubtitle";
import { paginate } from "./pagination";
import { ChapterScene, allFx } from "./ChapterScene";
import { Notice } from "./Notice";
import { RecDot } from "./RecDot";
import { BrandMark } from "./BrandMark";
import { COLORS, fps } from "./theme";
import type { CognitionVideoProps } from "./types";
export function metadata({ props }: { props: CognitionVideoProps }) {
  const { scenes, durationInSeconds } = props;
  if (scenes[0]?.start !== 0) throw Error("第一幕必须从 0 秒开始");
  scenes.forEach(({ start, fx }, i) => {
    if (
      !(
        Math.round(start * fps) <
        Math.round((scenes[i + 1]?.start ?? durationInSeconds) * fps)
      )
    )
      throw Error("场景时间需递增且至少一帧");
    if (fx !== undefined && !(allFx as readonly number[]).includes(fx))
      throw Error("未知转场 " + fx);
  });
  return { durationInFrames: Math.round(durationInSeconds * fps) };
}
export function CognitionVideo({
  scenes,
  durationInSeconds,
  brand,
  notice,
  showRec,
  audioSrc,
}: CognitionVideoProps) {
  useSerif();
  return (
    <AbsoluteFill
      style={{ backgroundColor: COLORS.stageBg, overflow: "hidden" }}
    >
      {audioSrc && <Audio src={staticFile(audioSrc)} />}
      {scenes.map((scene, i) => {
        const nextStart = scenes[i + 1]?.start,
          from = Math.round(scene.start * fps);
        // Round shared boundaries once to avoid black frames between fractional timestamps.
        const length =
          Math.round((nextStart ?? durationInSeconds) * fps) - from;
        return (
          <Sequence key={i} from={from} durationInFrames={length}>
            <ChapterScene
              scene={scene}
              sceneIndex={i}
              sceneStart={scene.start}
              durationInFrames={length}
              nextStart={nextStart}
              duration={durationInSeconds}
            />
          </Sequence>
        );
      })}
      <CenterSubtitle pages={paginate({cues: scenes.flatMap((sc) => sc.cues ?? []).slice().sort((a,b) => a.start - b.start)} as never, undefined, durationInSeconds)} sceneStart={0} sceneKey="global" isOpening={false} />
      <Notice text={notice} />
      {showRec !== false && <RecDot />}
      <BrandMark brand={brand} />
    </AbsoluteFill>
  );
}

export function useSerif() {
  const [handle] = useState(() => delayRender("Noto Serif SC Black"));
  useEffect(() => {
    const face = new FontFace(
      "Noto Serif SC Black",
      `url("${staticFile("cognition/NotoSerifSC-Black.ttf")}")`,
      { weight: "900" },
    );
    let active = true;
    face
      .load()
      .then(() => {
        if (active) {
          document.fonts.add(face);
          continueRender(handle);
        }
      })
      .catch(cancelRender);
    return () => {
      active = false;
      document.fonts.delete(face);
    };
  }, [handle]);
}
