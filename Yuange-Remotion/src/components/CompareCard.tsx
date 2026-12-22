import { Pop, Panel, fit } from "../ui";
import { useColors } from "../theme";
export type CompareCardProps = {
  sides: [
    { title: string; value: string; note: string },
    { title: string; value: string; note: string },
  ];
  winner: 0 | 1;
  join: string;
};
export function CompareCard(p: CompareCardProps) {
  const c = useColors();
  return (
    <div style={{ position: "relative", display: "flex", gap: 42 }}>
      {p.sides.map((x, i) => (
        <Pop key={i} delay={i * 14} style={{ flex: 1 }}>
          <Panel
            style={{
              textAlign: "center",
              borderColor: i === p.winner ? c.accent : c.edge,
              borderWidth: 3,
              padding: "70px 12px",
            }}
          >
            <div style={{ color: c.muted, fontSize: 36 }}>{x.title}</div>
            <div
              style={{
                margin: "65px 0",
                fontSize: fit(x.value, 368, 110),
                color: i === p.winner ? c.accent : c.ink,
              }}
            >
              {x.value}
            </div>
            <div style={{ fontSize: fit(x.note, 366, 36) }}>{x.note}</div>
          </Panel>
        </Pop>
      ))}
      <Pop
        delay={8}
        style={{
          position: "absolute",
          top: "42%",
          left: "44%",
          width: "12%",
          textAlign: "center",
          background: c.bg,
          fontSize: 46,
        }}
      >
        {p.join}
      </Pop>
    </div>
  );
}
