import type { BrushStyle, HotMark, FxKind, SubtitlePosition, SubtitleLayout } from "./types";
import type { classic, Effect } from "./subtitle-motion";

export type Timed = { start: number; end: number; text: string };
type Motion = "auto" | "in" | "out" | "off" | "pan";
type VideoShot = { type: "micro" | "video"; volume?: number; playbackRate?: number };
export type ShotSpec = { src: string } & (
  | (({ type: "image" } | VideoShot) & { fx?: 0; motion?: Motion })
  | { type: "image"; fx: Exclude<FxKind, 0>; motion?: never }
  | (VideoShot & { fx: 1 | 2 | 3 | 5; motion?: never })
);
export type Shot = ShotSpec & { start: number };
// The CLI resolves input presets before the composition receives the Story.
export type StoryInput = Story & { outro?: "water"; speechEnd?: number };
export type Story = {
  version: 1;
  durationInSeconds: number;
  audioSrc?: string;
  brand?: string;
  notice?: string;
  showRec?: boolean;
  subtitleLayout?: SubtitleLayout;
  scenes: Shot[];
  chapters?: (Timed & { type: "chapter"; position?: SubtitlePosition })[];
  subtitles: (Timed &
    (
      | ({ type: "body"; hot?: HotMark[]; position?: SubtitlePosition } & (
          | { anim?: (typeof classic)[number]; animFrames?: never }
          | { anim: Effect; animFrames?: number }
        ))
      | { type: "brush"; brush?: BrushStyle; position?: SubtitlePosition }
    ))[];
};

export type ReadyShot = Shot & { hold?: number; tail?: string };
