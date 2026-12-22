import { Pop, Panel, Glyph, usePop, fit, asset } from "../ui";
import { useColors } from "../theme";
import { Img } from "remotion";
export type PhoneCardProps = { title: string; detail: string; image?: string };
export function PhoneCard(p: PhoneCardProps) {
  const c = useColors();
  const a = usePop();
  return (
    <Pop>
      <Panel
        style={{
          margin: "auto",
          width: 510,
          height: 820,
          border: "7px solid " + c.muted,
          borderRadius: 74,
          rotate: (a - 1) * 7 + "deg",
          position: "relative",
          textAlign: "center",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            margin: "0 auto",
            width: 151,
            height: 30,
            borderRadius: 50,
            background: c.ink,
          }}
        />
        {p.image ? (
          <Img
            src={asset(p.image)}
            style={{ width: "100%", height: 660, objectFit: "contain" }}
          />
        ) : (
          <>
            <Pop
              delay={12}
              style={{
                margin: "150px auto 50px",
                width: 202,
                height: 202,
                borderRadius: 130,
                background: c.accent,
                color: c.bg,
                display: "grid",
                placeItems: "center",
              }}
            >
              <Glyph size={160} kind={4} />
            </Pop>
            <Pop delay={18} style={{ fontSize: fit(p.title, 415, 66) }}>
              {p.title}
            </Pop>
            <Pop
              delay={24}
              style={{
                marginTop: 22,
                color: c.muted,
                fontSize: fit(p.detail, 420, 33),
              }}
            >
              {p.detail}
            </Pop>
          </>
        )}
        <div
          style={{
            position: "absolute",
            bottom: 19,
            left: 175,
            width: 160,
            height: 8,
            borderRadius: 10,
            background: c.ink,
          }}
        />
      </Panel>
    </Pop>
  );
}
