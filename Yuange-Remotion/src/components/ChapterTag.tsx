import { useColors } from "../theme";
export type ChapterTagProps = { index: number; label: string };
export function ChapterTag(p: ChapterTagProps) {
  const c = useColors();
  return (
    <div style={{ fontSize: 30, color: c.muted, letterSpacing: 2 }}>
      <b style={{ color: c.accent, fontFamily: "monospace" }}>
        {String(p.index).padStart(2, "0")}
      </b>
      　/　{p.label}
    </div>
  );
}
