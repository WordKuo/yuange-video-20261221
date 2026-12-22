import { Audio, Sequence, useVideoConfig } from "remotion";
import * as C from "../components";
import type { Theme } from "../theme";
import type { Cue } from "../types";
import { asset } from "../ui";
const cards = {
  HookTitle: C.HookTitle,
  PeopleCard: C.PeopleCard,
  CompareCard: C.CompareCard,
  FlowCard: C.FlowCard,
  PhoneCard: C.PhoneCard,
  BillCard: C.BillCard,
  VerdictTitle: C.VerdictTitle,
  DataCard: C.DataCard,
  WaveformCard: C.WaveformCard,
  CommentCard: C.CommentCard,
  EvidenceCard: C.EvidenceCard,
  ChecklistCard: C.ChecklistCard,
};
type Registry = typeof cards;
export type Scene = { label: string; heading?: string } & {
  [K in keyof Registry]: { kind: K; props: React.ComponentProps<Registry[K]> };
}[keyof Registry];
export type DemoProps = {
  brand: string;
  theme: Theme;
  audio?: string;
  scenes: Scene[];
  cues: Cue[];
};
export function Demo({ brand, theme, audio, scenes, cues }: DemoProps) {
  const { fps } = useVideoConfig();
  return (
    <>
      {audio && <Audio src={asset(audio)} />}
      {scenes.map((s, i) => {
        const start = i === 0 ? 0 : Math.ceil((cues[i].startMs * fps) / 1000);
        const end = Math.ceil(
          ((cues[i + 1]?.startMs ?? cues[i].endMs) * fps) / 1000,
        );
        const Card = cards[s.kind] as React.ComponentType<typeof s.props>;
        return (
          <Sequence
            name={s.label}
            key={i}
            from={start}
            durationInFrames={end - start}
          >
            <C.Stage
              theme={theme}
              brand={brand}
              index={i + 1}
              total={scenes.length}
              label={s.label}
              heading={s.heading}
              cues={cues}
              offset={start}
            >
              <Card {...s.props} />
            </C.Stage>
          </Sequence>
        );
      })}
    </>
  );
}
