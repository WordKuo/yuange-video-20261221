import { Pop, Panel } from "../ui";
import { useColors } from "../theme";
export type CommentCardProps = { items: { name: string; text: string }[] };
export function CommentCard(p: CommentCardProps) {
  const c = useColors();
  return (
    <>
      {p.items.map((x, i) => (
        <Pop delay={i * 18} key={i} style={{ margin: "30px 0" }}>
          <Panel style={{ display: "flex", gap: 28 }}>
            <b
              style={{
                background: c.accent,
                color: c.bg,
                width: 80,
                height: 80,
                borderRadius: 60,
                fontSize: 40,
                textAlign: "center",
                lineHeight: "80px",
              }}
            >
              {x.name[0]}
            </b>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 28, color: c.muted }}>{x.name}</div>
              <div style={{ fontSize: 40 }}>{x.text}</div>
            </div>
          </Panel>
        </Pop>
      ))}
    </>
  );
}
