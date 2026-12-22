import { Pop, Panel, Count, asset } from "../ui";
import { useColors } from "../theme";
import { Img } from "remotion";
export type EvidenceCardProps = {
  metric: import("../types").Metric;
  source: string;
  image?: string;
};
export function EvidenceCard(p: EvidenceCardProps) {
  const c = useColors();
  return (
    <Pop>
      <Panel>
        <div style={{ fontSize: 126, color: c.accent }}>
          <Count {...p.metric} />
          {p.metric.unit}
        </div>
        <div style={{ fontSize: 46 }}>{p.metric.label}</div>
        {p.image && (
          <Img
            src={asset(p.image)}
            style={{
              maxHeight: 370,
              width: "100%",
              objectFit: "contain",
              border: "1px solid " + c.edge,
              borderRadius: 18,
            }}
          />
        )}
        <div style={{ marginTop: 35, color: c.muted, fontSize: 30 }}>
          {p.source}
        </div>
      </Panel>
    </Pop>
  );
}
