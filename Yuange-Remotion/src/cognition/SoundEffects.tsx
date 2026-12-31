import { Audio, Sequence, staticFile } from "remotion";
import { soundEvents } from "./customization";
import type { Story } from "./story-types";
export function SoundEffects({ story }: {story: Story}) {
  return <>{soundEvents(story).map(e => {
    // Planning JSON may contain unresolved semantic requests. Rendering
    // is blocked by preflight, not silently substituted with random audio.
    if (!e.src) throw Error("未解析音效 " + e.id);
    return <Sequence key={e.key} from={e.startFrame} durationInFrames={e.durationFrames} layout="none">
      <Audio src={staticFile(e.src)} volume={e.volume * (story.audioMix?.sfx ?? 1)} />
    </Sequence>;
  })}</>;
}
