import { Pop, Panel, fit } from "../ui";
import { useColors } from "../theme";
import { useCurrentFrame } from "remotion";
export type FlowCardProps = {
  steps: { title: string; note: string }[];
  interval?: number;
};
export function FlowCard(p: FlowCardProps) {
  const c = useColors();
  const frame = useCurrentFrame(),
    k = p.interval ?? 22;
  return (
    <>
      {p.steps.map((x, i) => {
        const active =
          Math.min(p.steps.length - 1, Math.floor(frame / k)) === i;
        return (
          <Pop key={i} delay={i * k} style={{ marginBottom: 19 }}>
            <Panel
              style={{
                display: "flex",
                gap: 36,
                alignItems: "center",
                padding: "30px 38px",
                color: active ? c.ink : c.muted,
                borderColor: active ? c.accent : c.edge,
              }}
            >
              <b
                style={{
                  font: "bold 40px/82px monospace",
                  width: 82,
                  borderRadius: 60,
                  textAlign: "center",
                  color: active ? c.bg : c.muted,
                  background: active ? c.accent : c.edge,
                }}
              >
                {i + 1}
              </b>
              <div>
                <div style={{ fontSize: 48 }}>{x.title}</div>
                <div
                  style={{
                    fontSize: fit(x.note, 675, 32),
                    fontWeight: 500,
                    marginTop: 6,
                  }}
                >
                  {x.note}
                </div>
              </div>
            </Panel>
          </Pop>
        );
      })}
    </>
  );
}
