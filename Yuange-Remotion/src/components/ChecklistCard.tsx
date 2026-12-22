import { Pop, Panel, Glyph, fit } from "../ui";
import { useColors } from "../theme";
import { useCurrentFrame } from "remotion";
export type ChecklistCardProps = { items: string[]; interval?: number };
export function ChecklistCard(p: ChecklistCardProps) {
  const c = useColors();
  const t = useCurrentFrame();
  return (
    <Panel>
      {p.items.map((x, i) => {
        let delay = (i + 1) * (p.interval ?? 14);
        return (
          <div
            key={i}
            style={{
              display: "flex",
              gap: 23,
              fontSize: fit(x, 728, 48),
              alignItems: "center",
              margin: "32px 0",
              color: t >= delay ? c.muted : c.ink,
            }}
          >
            <div
              style={{
                width: 63,
                height: 63,
                border: "2px solid " + c.edge,
                color: c.accent,
                borderRadius: 12,
              }}
            >
              <Pop delay={delay}>
                <Glyph kind={4} size={58} />
              </Pop>
            </div>
            {x}
          </div>
        );
      })}
    </Panel>
  );
}
