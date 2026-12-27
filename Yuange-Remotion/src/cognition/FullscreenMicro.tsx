import {Img, interpolate, staticFile, useCurrentFrame, useVideoConfig} from "remotion";
export const FullscreenMicro = ({image, seed = 0, frames = 150}: {image: string; seed?: number; frames?: number}) => {
  const frame = useCurrentFrame(); const durationInFrames = frames;
  const p = interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [0, 1], {extrapolateLeft: "clamp", extrapolateRight: "clamp"});
  const dir = seed % 2 === 0 ? 1 : -1;
  const scale = 1.03 + 0.06 * p; const x = dir * (-14 + 28 * p); const y = -8 + 16 * p;
  const opacity = interpolate(frame, [0, 12], [0, 1], {extrapolateLeft: "clamp", extrapolateRight: "clamp"});
  return <Img src={staticFile(image)} style={{position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", display: "block", opacity, transform: `translate(${x}px, ${y}px) scale(${scale})`}} />;
};
