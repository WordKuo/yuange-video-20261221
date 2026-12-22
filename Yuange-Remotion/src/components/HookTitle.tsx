import { WaveformCard } from "./WaveformCard";
import { Pop, fit, Mark } from "../ui";
import { useColors } from "../theme";
export type HookTitleProps = {
  lines: string[];
  keywords: string[];
  sub: string;
  wave?: import("./WaveformCard").WaveformCardProps;
};
export function HookTitle(p: HookTitleProps) {
  const c = useColors();
  return (
    <>
      <Pop
        style={{
          fontSize: 135,
          lineHeight: 1.18,
          fontWeight: 900,
          letterSpacing: -5,
        }}
      >
        {p.lines.map((x, i) => (
          <div key={i} style={{ fontSize: Math.max(120, fit(x, 900, 140)) }}>
            <Mark text={x} words={p.keywords} />
          </div>
        ))}
      </Pop>
      <Pop
        delay={6}
        style={{ fontSize: 42, color: c.muted, margin: "42px 0 85px" }}
      >
        {p.sub}
      </Pop>
      {p.wave && <WaveformCard {...p.wave} />}
    </>
  );
}
