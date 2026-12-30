import { useEffect, useRef, useState } from "react";
import {
  cancelRender,
  continueRender,
  delayRender,
  staticFile,
} from "remotion";
import { framing, WIDTH, HEIGHT, type CoverSpec } from "./spec";

type Ctx = CanvasRenderingContext2D;
const family = "YuangeCoverSerif";
const white = "#fffef7",
  gold = "#ffca05",
  ivory = "#fff4d2";

// Map the visible ink (not the font's em box) to the reference artwork.
// Each slot reserves the right half for the face. Long lines reduce height
// once they reach the narrowest allowed type width.
function drawLine(
  ctx: Ctx,
  text: string,
  name: string,
  color: string,
  x: number,
  center: number,
  maxWidth: number,
  maxHeight: number,
  minHeight: number,
  preferredAspect: number,
  narrowest: number,
) {
  ctx.font = '900 256px "' + family + '"';
  ctx.textBaseline = "alphabetic";
  const m = ctx.measureText(text);
  const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
  const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const sy = Math.min(maxHeight / h, maxWidth / (w * narrowest));
  const sx = Math.min(preferredAspect * sy, maxWidth / w);
  if (!Number.isFinite(sx * sy) || w <= 0 || h * sy < minHeight)
    throw Error(name + " 排版过长或无法显示，请缩短这一行，原文字未改动");
  const top = center - (h * sy) / 2;
  ctx.save();
  ctx.translate(
    x + sx * m.actualBoundingBoxLeft,
    top + sy * m.actualBoundingBoxAscent,
  );
  ctx.scale(sx, sy);
  ctx.fillStyle = color;
  const large = maxHeight >= 100;
  ctx.strokeStyle = color;
  ctx.lineWidth = large ? 2 : 1;
  ctx.lineJoin = "round";
  for (const [blur, dy, alpha] of large
    ? [
        [25, 9, 0.99],
        [13, 7, 1],
        [5, 4, 0.98],
      ]
    : [
        [11, 5, 0.9],
        [4, 2, 0.94],
      ]) {
    ctx.shadowColor = "rgba(12,5,0," + alpha + ")";
    ctx.shadowBlur = blur;
    ctx.shadowOffsetY = dy;
    ctx.fillText(text, 0, 0);
  }
  ctx.shadowColor = "transparent";
  ctx.strokeText(text, 0, 0);
  ctx.restore();
  return Math.round(w * sx);
}

function paint(ctx: Ctx, img: HTMLImageElement, spec: CoverSpec) {
  const { left, top, width, height } = framing(
    img.naturalWidth,
    img.naturalHeight,
    spec.crop,
  );
  const warmth = spec.grade?.warmth ?? 0.32;
  const shade = spec.grade?.shade ?? 0.42;
  ctx.fillStyle = "#301909";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.save();
  ctx.imageSmoothingQuality = "high";
  ctx.filter =
    "sepia(" +
    0.48 * warmth +
    ") saturate(" +
    (1 + warmth * 0.54) +
    ") contrast(" +
    (1 + warmth * 0.16) +
    ") brightness(" +
    (1 + warmth * 0.09) +
    ")";
  ctx.drawImage(img, left, top, width, height);
  ctx.restore();
  ctx.globalCompositeOperation = "soft-light";
  ctx.fillStyle = "rgba(255,132,37," + 0.56 * warmth + ")";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.globalCompositeOperation = "source-over";
  const gradient = ctx.createLinearGradient(0, 0, WIDTH * 0.72, 0);
  for (const [p, a] of [
    [0, 1],
    [0.48, 0.78],
    [1, 0],
  ])
    gradient.addColorStop(p, "rgba(25,10,1," + shade * a + ")");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const headerWidth = drawLine(
    ctx,
    spec.header,
    "header",
    "#ffe17b",
    46,
    78,
    534,
    52,
    34,
    1.075,
    0.8,
  );
  ctx.save();
  ctx.fillStyle = "#ffdf71";
  ctx.shadowColor = "#251002";
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 3;
  ctx.fillRect(46, 121, headerWidth, 6);
  ctx.restore();

  drawLine(
    ctx,
    spec.title[0],
    "title[0]",
    white,
    44,
    333,
    520,
    148,
    91,
    0.95,
    0.67,
  );
  drawLine(
    ctx,
    spec.title[1],
    "title[1]",
    white,
    44,
    556,
    520,
    231,
    108,
    0.84,
    0.68,
  );
  drawLine(
    ctx,
    spec.title[2],
    "title[2]",
    gold,
    39,
    833,
    526,
    267,
    115,
    0.84,
    0.68,
  );
  spec.footer.forEach((s, i) =>
    drawLine(
      ctx,
      s,
      "footer[" + i + "]",
      ivory,
      45,
      1041 + 73 * i,
      555,
      53,
      34,
      1.035,
      0.8,
    ),
  );
}

export function Cover({ spec }: { spec: CoverSpec }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [handle] = useState(() => delayRender("封面图片与本地宋体"));
  useEffect(() => {
    let disposed = false;
    const font = new FontFace(
      family,
      'url("' + staticFile("cognition/NotoSerifSC-Black.ttf") + '")',
      { weight: "900" },
    );
    const img = new Image();
    img.src = staticFile(spec.image);
    const draw = async () => {
      await Promise.all([
        font.load().catch(() => {
          throw Error("NotoSerifSC-Black.ttf 加载失败");
        }),
        img.decode().catch(() => {
          throw Error("image 图片解码失败");
        }),
      ]);
      if (disposed) return;
      document.fonts.add(font);
      if (!document.fonts.check('900 256px "' + family + '"'))
        throw Error("本地宋体未就绪");
      const ctx = ref.current?.getContext("2d");
      if (!ctx) throw Error("无法创建封面画布");
      paint(ctx, img, spec);
      continueRender(handle);
    };
    draw().catch((e) => {
      if (!disposed) cancelRender(e);
    });
    return () => {
      disposed = true;
      document.fonts.delete(font);
    };
  }, [spec, handle]);
  return <canvas ref={ref} width={WIDTH} height={HEIGHT} />;
}
