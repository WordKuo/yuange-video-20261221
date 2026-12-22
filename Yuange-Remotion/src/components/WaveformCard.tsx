import { Pop, Panel, usePop } from "../ui";
import { useColors } from "../theme";
import { useCurrentFrame } from "remotion";
export type WaveformCardProps = { label: string; amplitudes?: number[] };
export function WaveformCard(p: WaveformCardProps) {
  const c = useColors();
  const frame = useCurrentFrame(),
    s = usePop(4),
    arr = p.amplitudes;
  return (
    <Pop>
      <Panel style={{ textAlign: "center" }}>
        <div
          style={{
            height: 220,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 7,
          }}
        >
          {Array.from({ length: 51 }, (_, i) => {
            let amp = arr?.length
              ? arr[(i + Math.floor(frame / 2)) % arr.length]
              : Math.abs(
                  Math.cos(i * 2.9 + frame * 0.08) *
                    Math.sin(i * 0.74 - frame * 0.035),
                );
            return (
              <div
                key={i}
                style={{
                  width: 9,
                  borderRadius: 9,
                  height:
                    10 +
                    195 *
                      s *
                      Math.min(1, Math.abs(amp)) *
                      Math.sin((Math.PI * i) / 50),
                  background: c.accent,
                }}
              />
            );
          })}
        </div>
        <div style={{ color: c.muted, fontSize: 32, marginTop: 15 }}>
          {p.label}
        </div>
      </Panel>
    </Pop>
  );
}
