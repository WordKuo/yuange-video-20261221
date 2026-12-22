import { Pop, Panel, Glyph, usePop, fit } from "../ui";
import { useColors } from "../theme";
export type PeopleCardProps = { roles: string[]; merge?: boolean };
export function PeopleCard(p: PeopleCardProps) {
  const c = useColors();
  const t = usePop(96);
  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "1fr 1fr",
        gap: 28,
        opacity: p.merge ? 1 - t : 1,
      }}
    >
      {p.roles.map((x, i) => (
        <Pop
          key={i}
          delay={i * 9}
          style={{
            translate: p.merge ? (i % 2 ? -1 : 1) * t * 185 + "px 0" : "",
          }}
        >
          <Panel
            style={{
              height: 345,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                color: c.accent,
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              <Glyph kind={i} />
              <span style={{ font: "30px monospace", color: c.muted }}>
                0{i + 1}
              </span>
            </div>
            <div style={{ fontSize: fit(x, 346, 68) }}>{x}</div>
          </Panel>
        </Pop>
      ))}
    </div>
  );
}
