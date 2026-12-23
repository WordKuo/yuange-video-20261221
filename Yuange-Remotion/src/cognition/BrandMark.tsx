import { useCurrentFrame, useVideoConfig } from "remotion";
import { sans, COLORS, black } from "./theme";

// 防录屏盗用水印：沿抛物线弧线在屏幕边缘移动，不横着直行、不固定位置。
// 四个锚点（底部左→底部右→顶部右→顶部左）之间走二次贝塞尔抛物线：
// 底边弧线向上隆起、顶边弧线向下垂、左右边弧线向外鼓，上下起伏。
// 避让区（1920×1080）：中间字幕区 y 280~800——底弧最高 y≈886（字幕下方），
// 顶弧最低 y≈227（字幕上方），左右弧贴边 x≈1760/197，不进字幕字形范围；
// 顶部声明 y 0~52、REC 左上 (43,76)：顶弧与左上锚点均在其下方/右侧，不重叠。
const TRAVEL = 30; // 每条弧线移动秒数（慢速，不晃眼），无停留、连续漂移，全周期120秒
const ANCHORS: [number, number][] = [
  [250, 972], // 底部左
  [1670, 972], // 底部右
  [1670, 175], // 顶部右
  [370, 175], // 顶部左（避 REC）
];
// 每条抛物线的控制点：决定弧线隆起方向与幅度
const CONTROLS: [number, number][] = [
  [960, 800], // 底左→底右：向上隆起，弧顶 y≈886
  [1850, 540], // 底右→顶右：向右鼓出，弧顶 x≈1760
  [1020, 280], // 顶右→顶左：向下垂，弧底 y≈227
  [80, 540], // 顶左→底左：向左鼓出，弧顶 x≈197
];
// 缓入缓出但不停顿：角点处速度不为零，保持连续漂移感
const ease = (x: number) => x - 0.06 * Math.sin(2 * Math.PI * x);
function parabola(
  from: [number, number],
  ctrl: [number, number],
  to: [number, number],
  p: number,
): [number, number] {
  const q = 1 - p;
  return [
    q * q * from[0] + 2 * q * p * ctrl[0] + p * p * to[0],
    q * q * from[1] + 2 * q * p * ctrl[1] + p * p * to[1],
  ];
}
export function BrandMark({ brand = "财富认知局" }: { brand?: string }) {
  const { fps, width, height } = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const cycle = TRAVEL * ANCHORS.length;
  const ct = t % cycle;
  const i = Math.floor(ct / TRAVEL);
  const p = ease((ct - i * TRAVEL) / TRAVEL);
  const [x, y] = parabola(
    ANCHORS[i],
    CONTROLS[i],
    ANCHORS[(i + 1) % ANCHORS.length],
    p,
  );
  return (
    <div
      style={{
        position: "absolute",
        left: (x / 1920) * width,
        top: (y / 1080) * height,
        transform: "translate(-50%,-50%)",
        whiteSpace: "nowrap",
        fontFamily: sans,
        fontWeight: 700,
        fontSize: 36,
        letterSpacing: 2,
        color: COLORS.watermark,
        // 白色带一点透明：看得清防盗用，又不像实白字抢眼
        opacity: 0.55,
        textShadow: `0 2px 8px ${black(0.8)},0 1px 3px ${black()}`,
      }}
    >
      @{brand}
    </div>
  );
}
