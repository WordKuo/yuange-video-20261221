import { Img, Html5Video, Sequence, staticFile } from "remotion";
import type { CSSProperties } from "react";
export function Media({
  path,
  style,
  fromMs = 0,
}: {
  path: string;
  style: CSSProperties;
  fromMs?: number;
}) {
  const src = path.startsWith("data:image/") ? path : staticFile(path);
  if (!/\.(mp4|webm|mov)$/i.test(path)) return <Img src={src} style={style} />;
  return (
    <Sequence layout="none" from={Math.ceil((fromMs * 30) / 1000)}>
      <Html5Video muted src={src} style={style} />
    </Sequence>
  );
}
export function Highlight({
  text,
  keywords = [],
}: {
  text: string;
  keywords?: string[];
}) {
  const words = keywords.filter(Boolean).sort((a, b) => b.length - a.length);
  const nodes = [];
  for (let i = 0; i < text.length;) {
    const word = words.find((w) => text.startsWith(w, i));
    if (word) {
      nodes.push(
        <span key={i} style={{ color: "#fff", fontWeight: 900, fontSize: 62 }}>
          {word}
        </span>,
      );
      i += word.length;
    } else nodes.push(text[i++]);
  }
  return <>{nodes}</>;
}
