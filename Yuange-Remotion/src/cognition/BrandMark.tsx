import { sans, COLORS, black } from "./theme";
export function BrandMark({ brand = "财富认知局" }: { brand?: string }) {
  return (
    <div
      style={{
        position: "absolute",
        bottom: 36,
        left: 0,
        width: "100%",
        textAlign: "center",
        fontFamily: sans,
        fontWeight: 700,
        fontSize: 40,
        letterSpacing: 2,
        color: COLORS.watermark,
        textShadow: `0 2px 8px ${black(0.8)},0 1px 3px ${black()}`,
      }}
    >
      @{brand}
    </div>
  );
}
