import { Pop, Panel, Count } from "../ui";
import { useColors } from "../theme";
export type BillCardProps = {
  rows: { label: string; amount: number }[];
  totalLabel: string;
  currency: string;
};
export function BillCard(p: BillCardProps) {
  const c = useColors();
  return (
    <Pop>
      <Panel style={{ padding: 55 }}>
        {p.rows.map((x, i) => (
          <Pop
            key={i}
            delay={i * 9}
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 41,
              marginBottom: 39,
            }}
          >
            <span>{x.label}</span>
            <span style={{ fontFamily: "monospace" }}>
              {p.currency}
              {x.amount.toFixed(2)}
            </span>
          </Pop>
        ))}
        <Pop
          delay={p.rows.length * 9}
          style={{
            borderTop: "3px dashed " + c.muted,
            paddingTop: 35,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: 46,
          }}
        >
          {p.totalLabel}
          <span style={{ color: c.accent, fontSize: 116 }}>
            {p.currency}
            <Count
              value={p.rows.reduce((a, x) => a + x.amount, 0)}
              digits={p.rows.some((x) => !Number.isInteger(x.amount)) ? 2 : 0}
              delay={p.rows.length * 9}
            />
          </span>
        </Pop>
      </Panel>
    </Pop>
  );
}
