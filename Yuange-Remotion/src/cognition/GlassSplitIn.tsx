import { Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, black, ease, clamp, kenBurns } from "./theme";
import type { TransitionStyle } from "./customization";
import type { FxKind } from "./types";

// fx6 分裂合并 / fx7 四象限拼图 / fx8 百叶窗
// 与 GlassSlideIn 同节奏：0~0.9s 入场拼合，落定停留，2.4~3.3s 前景窗平滑展开全屏，无闪白、人不动。
// 毛玻璃背景同步淡入（不滑），拼合完成前前景窗无边框阴影，拼合后边框随展开衰减。
export function GlassSplitIn({
  image,
  fx,
  sceneIndex,
  sceneDuration,
  transition,
  continuousBackground,
}: {
  transition?: TransitionStyle;
  continuousBackground?: boolean;
  image: string;
  fx: Extract<FxKind, 6 | 7 | 8>;
  sceneIndex: number;
  sceneDuration: number;
}) {
  const seconds = useCurrentFrame() / useVideoConfig().fps;
  const u = seconds * (transition?.speed ?? 1);
  const kb = kenBurns(seconds, sceneIndex, sceneDuration);
  const x = clamp((u - 2.4) / 0.9);
  const ex = x < 0.5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2,
    h = 1 - ex;
  const src = staticFile(image);
  // 单块入场进度：delay 错峰，0.8s easeOutCubic
  const piece = (delay: number) => ease((u - delay) / 0.8);

  type Piece = {
    left: string;
    top: string;
    width: string;
    height: string;
    imgW: string;
    imgH: string;
    imgLeft: string;
    imgTop: string;
    transform: string;
    origin?: string;
  };
  let pieces: Piece[] = [];

  if (fx === 6) {
    // 左右两半从两侧滑入拼合
    const r = 1 - piece(0);
    pieces = [0, 1].map((i) => ({
      left: `${i * 50}%`,
      top: "0%",
      width: "50%",
      height: "100%",
      imgW: "200%",
      imgH: "100%",
      imgLeft: `${-i * 100}%`,
      imgTop: "0%",
      transform: `translateX(${(i === 0 ? -130 : 130) * r}%)`,
    }));
  } else if (fx === 7) {
    // 四象限从四角飞入拼合，左上→右上→左下→右下错峰 0.08s
    pieces = [0, 1, 2, 3].map((i) => {
      const cx = i % 2,
        cy = Math.floor(i / 2);
      const r = 1 - piece(i * 0.08);
      return {
        left: `${cx * 50}%`,
        top: `${cy * 50}%`,
        width: "50%",
        height: "50%",
        imgW: "200%",
        imgH: "200%",
        imgLeft: `${-cx * 100}%`,
        imgTop: `${-cy * 100}%`,
        transform: `translate(${(cx === 0 ? -130 : 130) * r}%, ${(cy === 0 ? -130 : 130) * r}%)`,
      };
    });
  } else {
    // fx8 百叶窗：6 条横条自上而下逐条 rotateX 翻入，错峰 0.09s
    const rows = 6;
    pieces = Array.from({ length: rows }, (_, i) => {
      const r = 1 - piece(i * 0.09);
      return {
        left: "0%",
        top: `${(i * 100) / rows}%`,
        width: "100%",
        height: `${100 / rows}%`,
        imgW: "100%",
        imgH: `${rows * 100}%`,
        imgLeft: "0%",
        imgTop: `${-i * 100}%`,
        transform: `rotateX(${-90 * r}deg)`,
        origin: "50% 0%",
      };
    });
  }

  const joined = piece(fx === 6 ? 0 : fx === 7 ? 0.24 : 0.45);
  return (
    <>
      <Img
        src={src}
        style={{
          width: "100%",
          height: "100%",
          objectFit: "cover",
          display: "block",
          position: "absolute",
          opacity: continuousBackground ? 1 : ease(u / 0.9),
          transform: "scale(1.06)",
          filter: `blur(${20 * h}px) grayscale(${0.6 * h}) brightness(${0.72 + 0.28 * ex})`,
        }}
      />
      <div
        style={{
          position: "absolute",
          inset: `${9 * h}% ${13 * h}%`,
          overflow: "hidden",
          border: "2px solid " + COLORS.fgBorder(0.38 * h * joined),
          boxShadow: `0 18px ${70 * h + 10}px ${black(0.75 * h * joined)}`,
        }}
      >
        {/* Ken Burns：整幅拼图一起缩放保拼缝，外层 overflow hidden 裁切不露边 */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            overflow: "hidden",
            perspective: 1400,
            transform: `scale(${kb})`,
          }}
        >
          {pieces.map((p, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: p.left,
              top: p.top,
              width: p.width,
              height: p.height,
              overflow: "hidden",
              transform: p.transform,
              transformOrigin: p.origin,
              backfaceVisibility: "hidden",
            }}
          >
            <Img
              src={src}
              style={{
                position: "absolute",
                left: p.imgLeft,
                top: p.imgTop,
                width: p.imgW,
                height: p.imgH,
                maxWidth: "none",
                objectFit: "cover",
                display: "block",
              }}
            />
          </div>
          ))}
        </div>
      </div>
    </>
  );
}
