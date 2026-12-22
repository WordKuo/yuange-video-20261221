import { Pop, fit } from "../ui";
import { useColors } from "../theme";
export type VerdictTitleProps = {
  title: string;
  preview: string;
  cta?: string;
};
export function VerdictTitle(p: VerdictTitleProps) {
  const c = useColors();
  return (
    <>
      <Pop
        style={{
          fontSize: fit(p.title, 920, 144),
          fontWeight: 900,
          lineHeight: 1.2,
        }}
      >
        {p.title}
      </Pop>
      <Pop
        delay={10}
        style={{
          marginTop: 35,
          fontSize: fit(p.preview, 915, 62),
          color: c.muted,
        }}
      >
        {p.preview}
      </Pop>
      {p.cta && (
        <Pop
          delay={27}
          style={{
            display: "inline-block",
            borderRadius: 24,
            marginTop: 110,
            padding: "27px 46px",
            background: c.accent,
            color: c.bg,
            fontSize: fit(p.cta, 800, 62),
          }}
        >
          {p.cta} ↗
        </Pop>
      )}
    </>
  );
}
