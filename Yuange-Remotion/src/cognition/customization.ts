// Optional configuration shared by the validator and renderer. No property
// overrides the existing look unless explicitly supplied.
export const soundKinds = ["impact","whoosh","brush","tick","cash","reveal","warning","ding","click","follow"] as const;
export type SoundEffect = { id: string; description?: string; src?: string; offset?: number; volume?: number; duration?: number };
export type TextStyle = { font?: "serif" | "sans"; size?: number; color?: string; highlightColor?: string; strokeColor?: string; strokeWidth?: number; shadowOpacity?: number; weight?: number; letterSpacing?: number };
export type CameraStyle = { zoom?: number; cycleSeconds?: number; panX?: number; panY?: number; focusX?: number; focusY?: number };
export type SceneStyle = { shadeOpacity?: number; continuousBackground?: boolean };
export type TransitionStyle = { speed?: number };
export type AudioMix = { voice?: number; scene?: number; sfx?: number; background?: { src: string; volume?: number } };
export type BrandingStyle = { showBrand?: boolean; showNotice?: boolean; watermarkOpacity?: number; watermarkSize?: number; watermarkTravel?: number };
export type Overlay = { start: number; end: number; type: "text" | "badge" | "number" | "bar"; text: string; x?: number; y?: number; color?: string; background?: string; size?: number; value?: number };
export type QualitySpec = { alignmentSrc: string; independentAlignmentSrc: string; maxHoldSeconds?: number; reviewedBoundaries?: { cue: number; kind: "split"|"highlight"; word?: string; reason: string }[] };
export type EffectCue = { start: number; end: number; sfx?: SoundEffect[] };
export function soundEvents(d: { subtitles: EffectCue[]; chapters?: EffectCue[]; durationInSeconds: number }) {
  return [ ...(d.subtitles ?? []), ...(d.chapters ?? []) ].flatMap((cue, i) =>
    (cue.sfx ?? []).map((effect, j) => ({
      ...effect, key: i + ":" + j, startFrame: Math.round((cue.start + (effect.offset ?? 0))*30),
      durationFrames: Math.max(1, Math.min(Math.round((effect.duration ?? 8)*30), Math.round(d.durationInSeconds*30)-Math.round((cue.start+(effect.offset??0))*30))),
      volume: effect.volume ?? .18,
    })));
}
