import type { CSSProperties } from "react";
export const ease = (t: number, start: number, duration = 500) => {
  const x = Math.min(1, Math.max(0, (t - start) / duration));
  return x * x * (3 - 2 * x);
};
export const windowAt = (t: number, a: number, b: number, r = 500) =>
  ease(t, a, r) - ease(t, b, r);
export const slide = (
  t: number,
  delay: number,
  x: number,
  y = 0,
): CSSProperties => {
  const k = ease(t, delay, 420);
  return {
    opacity: k,
    transform: "translate(" + (1 - k) * x + "px," + (1 - k) * y + "px)",
  };
};
type Stop = [number, number, number];
export function Pointer({
  t,
  stops,
  clicks,
}: {
  t: number;
  stops: Stop[];
  clicks: number[];
}) {
  let [, x, y] = stops[0];
  for (const [at, a, b] of stops.slice(1)) {
    const k = ease(t, at - 850, 850);
    x += (a - x) * k;
    y += (b - y) * k;
  }
  const age = Math.min(...clicks.map((at) => (t >= at ? t - at : Infinity)));
  const r = ease(age, 0, 590),
    dip = windowAt(age, 0, 115, 110);
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        opacity: ease(t, 480, 350),
        pointerEvents: "none",
      }}
    >
      {r < 1 && (
        <div
          style={{
            position: "absolute",
            width: 130,
            height: 130,
            left: -65,
            top: -65,
            border: "5px solid #ffcf35",
            borderRadius: "50%",
            opacity: 1 - r,
            transform: "scale(" + (0.15 + r) + ")",
          }}
        />
      )}
      <svg
        width="69"
        height="80"
        viewBox="0 0 80 94"
        style={{
          transformOrigin: "0 0",
          transform: "scale(" + (1 - 0.22 * dip) + ")",
          filter: "drop-shadow(1px 4px 5px #0007)",
        }}
      >
        <path
          d="M4 4L68 46 40 51 24 78Z"
          fill="white"
          stroke="#101317"
          strokeWidth="5"
        />
      </svg>
    </div>
  );
}
