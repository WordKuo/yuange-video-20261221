import { fit, Mark } from "../ui";
import { useColors } from "../theme";
export type SubtitleBarProps = {
  cues: import("../types").Cue[];
  timeMs: number;
};
export function SubtitleBar(p: SubtitleBarProps) {
  const c = useColors();
  const a = p.cues.find((t) => p.timeMs >= t.startMs && p.timeMs < t.endMs);
  return a ? (
    <div
      style={{
        position: "absolute",
        bottom: 180,
        left: 64,
        right: 64,
        textAlign: "center",
      }}
    >
      <span
        style={{
          display: "inline-block",
          background: c.strip,
          padding: "19px 23px",
          borderRadius: 12,
          fontSize: fit(a.text, 898, 52),
          fontWeight: 700,
          whiteSpace: "nowrap",
        }}
      >
        <Mark text={a.text} words={a.keywords} />
      </span>
    </div>
  ) : null;
}
