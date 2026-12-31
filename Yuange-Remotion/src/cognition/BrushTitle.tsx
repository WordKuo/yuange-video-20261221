import { useLayoutEffect, useRef } from "react";
import {
  cancelRender,
  continueRender,
  delayRender,
  staticFile,
} from "remotion";
import type { BrushStyle } from "./types";
import { ease } from "./theme";
import { availableLineWidth, type Anchor } from "./text-layout";

const family = "CognitionBrush";
let ready: Promise<void> | undefined;
function fontReady() {
  return (ready ??= new FontFace(
    family,
    `url("${staticFile("cognition/brush/ZhiMangXing-Regular.ttf")}")`,
  )
    .load()
    .then((face) => {
      document.fonts.add(face);
    }));
}

// Fixed brush grain across frames, including parallel renders.
function paint(canvas: HTMLCanvasElement, text: string, style: BrushStyle) {
  const ctx = canvas.getContext("2d")!;
  const chars = Array.from(text);
  const size = Math.min(style.size ?? 352, 1570 / Math.max(1, chars.length));
  const width = Math.min(1830, size * (chars.length + 0.85));
  let seed = 43;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  ctx.clearRect(0, 0, 1920, 660);
  ctx.save();
  ctx.translate(960, 330);
  ctx.rotate(((style.angle ?? -1.6) * Math.PI) / 180);
  if (style.red !== false) {
    const h = size * (style.strokeHeight ?? 0.52);
    const half = width / 2;
    // Clumps of bristles separate at different points on the two edges.
    for (let i = 0; i < 510; i++) {
      const k = rand() - 0.5,
        y = size * 0.335 + h * k;
      const l =
        -half +
        size *
          (0.19 +
            0.32 * k +
            0.058 * Math.sin(31 * k) +
            0.039 * Math.cos(83 * k) +
            0.23 * rand());
      const r =
        half -
        size *
          (0.1 + 0.54 * Math.abs(k) + 0.044 * Math.cos(51 * k) + 0.23 * rand());
      ctx.fillStyle = style.red || "#97000b";
      ctx.globalAlpha = 0.42 + rand() * 0.54;
      const thick = (0.001 + 0.014 * rand()) * size;
      ctx.beginPath();
      ctx.moveTo(l, y + size * (0.04 - 0.09 * k));
      ctx.quadraticCurveTo(
        -half * 0.45,
        y - size * 0.068,
        r,
        y + size * (0.05 + 0.13 * k),
      );
      ctx.quadraticCurveTo(
        half * 0.26,
        y + thick,
        -half * 0.44,
        y + thick * 0.62,
      );
      ctx.lineTo(l + rand() * 60, y + size * (0.04 - 0.09 * k) + thick * 0.42);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
  const layer = document.createElement("canvas");
  layer.width = 1920;
  layer.height = 660;
  const g = layer.getContext("2d")!;
  g.translate(960, 330);
  g.font = 1.15 * size + "px " + family;
  g.textAlign = "center";
  g.lineJoin = "round";
  g.lineWidth = size * (style.weight ?? 0.024);
  const gold = g.createLinearGradient(0, -size * 0.46, 0, size * 0.5);
  const palette = style.gold ?? [
    "#fff3ad",
    "#ad7d33",
    "#e2b758",
    "#ffdf89",
    "#d5a846",
  ];
  palette.forEach((c, i) => gold.addColorStop(i / (palette.length - 1), c));
  g.fillStyle = g.strokeStyle = gold;
  chars.forEach((ch, i) => {
    g.save();
    const m = g.measureText(ch);
    const baseline =
      (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
    g.translate(
      (i - (chars.length - 1) / 2) * size +
        (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2,
      [-0.02, 0.015, -0.018, 0.005][i % 4] * size,
    );
    g.rotate([-0.045, 0.019, -0.028, 0.04][i % 4]);
    g.transform(1, 0, -0.04, 1.01, 0, 0);
    g.strokeText(ch, 0, baseline);
    g.fillText(ch, 0, baseline);
    g.restore();
  });
  // Displace the glyph mask as well as the inner foil, so edges stay ragged at 1080p.
  const src = g.getImageData(0, 0, 1920, 660).data;
  const foil = g.createImageData(1920, 660),
    dst = foil.data;
  for (let y = 5; y < 655; y++) {
    const streak = (rand() - 0.5) * 1.8;
    for (let x = 6; x < 1914; x++) {
      const p = 4 * (1920 * y + x);
      if (
        !src[p + 3] &&
        !src[p + 3 + 8] &&
        !src[p + 3 - 8] &&
        !src[p + 3 + 7680] &&
        !src[p + 3 - 7680]
      )
        continue;
      const dx = Math.round(
        streak + 3 * (rand() - 0.5) + 1.4 * Math.sin(x * 0.12 + y * 0.23),
      );
      const dy = Math.round(
        2.4 * (rand() - 0.5) + Math.sin(x * 0.17 - y * 0.08),
      );
      const q = p + 4 * (dx + 1920 * dy);
      if (!src[q + 3]) continue;
      const rim = !src[q - 7680 + 3] || !src[q - 4 + 3];
      const shine = rim
        ? 94
        : (rand() - 0.5) * 68 +
          5 * Math.sin(y * 0.35 + x * 0.08) +
          5 * Math.cos(x * 0.07 - y * 0.23);
      for (let c = 0; c < 3; c++) dst[p + c] = src[q + c] + shine;
      dst[p + 3] = src[q + 3];
    }
  }
  g.putImageData(foil, 0, 0);
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 160; i++) {
    const x = rand() * width - width / 2,
      y = (rand() - 0.5) * size;
    g.save();
    g.translate(x, y);
    g.rotate(-0.28 - rand() * 0.65);
    for (let j = 0; j < 6; j++) {
      g.globalAlpha = 0.2 + 0.7 * rand();
      g.fillRect(rand() * 16, rand() * 9, rand() * size * 0.12, rand() * 1.7);
    }
    g.restore();
  }
  ctx.save();
  ctx.shadowColor = "#050301";
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 10;
  ctx.shadowBlur = 3;
  ctx.drawImage(layer, 0, 0);
  ctx.restore();
}

export function BrushTitle({
  text,
  style,
  age,
  anchor = { x: 960, y: style.y ?? 540 },
}: {
  text: string;
  style: BrushStyle;
  age: number;
  anchor?: Anchor;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const adjustedSize = anchor.x === 960 && anchor.y >= 500 && anchor.y <= 600 ? style.size : Math.min(style.size ?? 352, availableLineWidth(anchor.x) / (Array.from(text).length + 0.85), (Math.min(anchor.y, 1080-anchor.y)-32) / 0.72);
  useLayoutEffect(() => {
    const handle = delayRender("Load calligraphy");
    let live = true;
    fontReady()
      .then(() => {
        if (!live) return;
        paint(ref.current!, text, adjustedSize === style.size ? style : { ...style, size: adjustedSize });
        live = false;
        continueRender(handle);
      })
      .catch(cancelRender);
    return () => {
      if (!live) return;
      live = false;
      continueRender(handle);
    };
  }, [text, style, adjustedSize]);
  const progress = style.enter === 0 ? 1 : ease(age / (style.enter ?? 0.14));
  return (
    <>
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "radial-gradient(ellipse 51% 27% at " + anchor.x + "px " +
            anchor.y +
            "px,rgba(0,0,0,.66),transparent)",
          opacity: progress,
        }}
      />
      <canvas
        ref={ref}
        aria-label={text}
        width={1920}
        height={660}
        style={{
          position: "absolute",
          top: anchor.y - 330,
          left: anchor.x - 960,
          mixBlendMode: "screen",
          clipPath: `inset(0 ${(1 - progress) * 100}% 0 0)`,
          transform: `scale(${1 + 0.055 * (1 - progress)})`,
        }}
      />
    </>
  );
}
