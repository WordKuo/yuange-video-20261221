import { JsonStory, type Story } from "./cognition/JsonStory";
import story from "../story.example.json";
import { CognitionVideo, metadata } from "./cognition/CognitionVideo";
import example from "./cognition/example-props.json";
import type { CognitionVideoProps } from "./cognition/types";
import { Preview } from "./horizontal/Preview";
import horizontal from "../horizontal/episode.example.json";
import { Composition } from "remotion";
import { Demo, type DemoProps } from "./compositions/Demo";
import { defaults, gallery } from "./examples";
export function Root() {
  return (
    <>
      <Composition
        id="JsonStory"
        component={JsonStory}
        width={1920}
        height={1080}
        fps={30}
        durationInFrames={150}
        defaultProps={{ story: story as Story }}
        calculateMetadata={({ props }) => ({
          durationInFrames: Math.round(props.story.durationInSeconds * 30),
        })}
      />
      <Composition
        id="CognitionVideo"
        component={CognitionVideo}
        width={1920}
        height={1080}
        fps={30}
        durationInFrames={Math.round(example.durationInSeconds * 30)}
        defaultProps={example as CognitionVideoProps}
        calculateMetadata={metadata}
      />
      <Composition
        id="EpisodeHorizontal"
        component={Preview}
        defaultProps={horizontal}
        width={1920}
        height={1080}
        fps={30}
        durationInFrames={3600}
      />
      {Object.entries<DemoProps>({
        DemoDark: defaults,
        DemoPaper: { ...defaults, theme: "paper" },
        Gallery: gallery,
      }).map(([id, data]) => (
        <Composition
          key={id}
          id={id}
          component={Demo}
          defaultProps={data}
          width={1080}
          height={1920}
          fps={30}
          durationInFrames={data.cues.length * 120}
          calculateMetadata={({ props }) => {
            if (
              !props.cues.length ||
              props.cues.length !== props.scenes.length ||
              props.cues.some(
                (a, i) =>
                  a.startMs < 0 ||
                  a.endMs <= a.startMs ||
                  (i > 0 && a.startMs < props.cues[i - 1].endMs),
              )
            )
              throw Error("分镜与字幕必须一一对应，时间戳需递增且不重叠");
            return {
              durationInFrames: Math.ceil(
                props.cues[props.cues.length - 1].endMs * 0.03,
              ),
            };
          }}
        />
      ))}
    </>
  );
}
