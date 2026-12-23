import { useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, black } from "./theme";
export function RecDot() {
  const t = useCurrentFrame() / useVideoConfig().fps;
  return (
    <div
      style={{
        position: "absolute",
        left: 43,
        top: 76,
        display: "flex",
        alignItems: "center",
        gap: 13,
        filter: `drop-shadow(0 2px 3px ${black(0.6)})`,
      }}
    >
      <div
        style={{
          width: 19,
          height: 19,
          borderRadius: "50%",
          background: COLORS.recRed,
          opacity: 0.15 + 0.85 * (0.5 - 0.5 * Math.cos(Math.PI * t)),
        }}
      />
      <svg width="102" height="38" viewBox="0 0 102 38" fill={COLORS.recText}>
        <path
          fillRule="evenodd"
          d="M0 0H29V22H23L31 38H20L13 23H9V38H0ZM9 7V16H20V7Z"
        />
        <path d="M37 0H64V7H46V15H61V22H46V31H64V38H37ZM72 0H101V7H81V31H101V38H72Z" />
      </svg>
    </div>
  );
}
