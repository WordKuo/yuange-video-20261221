import { Pop, Panel, Count, fit } from "../ui";
import { useColors } from "../theme";
export type DataCardProps = {
  items: import("../types").Metric[];
  source: string;
};
export function DataCard(p: DataCardProps) {
  const c = useColors();
  return (
    <Panel>
      <div style={{ display: "flex", gap: 20 }}>
        {p.items.map((x, i) => (
          <Pop key={i} delay={8 * i} style={{ flex: 1 }}>
            <div
              style={{
                fontSize: fit(
                  x.value.toFixed(x.digits) + (x.unit || ""),
                  775 / p.items.length,
                  92,
                ),
                color: c.accent,
              }}
            >
              <Count {...x} delay={8 * i} />
              {x.unit}
            </div>
            <div style={{ fontSize: 36 }}>{x.label}</div>
          </Pop>
        ))}
      </div>
      <div style={{ marginTop: 44, fontSize: 26, color: c.muted }}>
        {p.source}
      </div>
    </Panel>
  );
}
