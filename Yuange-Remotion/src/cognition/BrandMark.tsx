import { useCurrentFrame, useVideoConfig } from "remotion";
import { sans, COLORS, black } from "./theme";

// 防录屏盗用水印：沿屏幕边缘缓慢漂移，四角轮换停留，不固定在底部。
// 避让区（1920×1080 设计坐标）：
// - 中间字幕区 y 280~800、字形居中：水印只走顶部 y≈175 / 底部 y≈972 两条横道，
//   竖向移动时贴左右边缘（x≈160 / x≈1760），不进字幕字形范围；
// - 顶部声明文字 y 0~52：顶部横道在其下方；
// - REC 在左上 (43,76)~(220,114)：左上停留点右移到 x≈370、y≈175，与 REC 不重叠。
const DWELL = 4; // 每个角停留秒数
const TRAVEL = 8; // 角到角移动秒数（慢速漂移，不晃眼）
// 停留点（中心坐标，1920×1080）：底部左 → 底部右 → 顶部右 → 顶部左（避 REC）
const ANCHORS: [number, number][] = [
  [250, 972],
  [1670, 972],
  [1670, 175],
  [370, 175],
];
// 每条移动腿的途经点：竖向腿贴边绕开字幕区，横向腿直行
const VIAS: ([number, number] | null)[] = [
  null, // 底左→底右：沿底部横道
  [1760, 540], // 底右→顶右：贴右边缘上行
  null, // 顶右→顶左：沿顶部横道（声明下方、字幕上方）
  [160, 540], // 顶左→底左：贴左边缘下行
];
const smooth = (x: number) => x * x * (3 - 2 * x); // smoothstep，起止速度为 0
function pointOnLeg(
  from: [number, number],
  via: [number, number] | null,
  to: [number, number],
  p: number,
): [number, number] {
  const pts = via ? [from, via, to] : [from, to];
  const segs = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
  let d = p * segs.reduce((a, b) => a + b, 0);
  for (let i = 0; i < segs.length; i++) {
    if (d <= segs[i] || i === segs.length - 1) {
      const r = segs[i] ? Math.min(1, d / segs[i]) : 1;
      return [
        pts[i][0] + (pts[i + 1][0] - pts[i][0]) * r,
        pts[i][1] + (pts[i + 1][1] - pts[i][1]) * r,
      ];
    }
    d -= segs[i];
  }
  return to;
}
export function BrandMark({ brand = "财富认知局" }: { brand?: string }) {
  const { fps, width, height } = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const leg = DWELL + TRAVEL;
  const cycle = leg * ANCHORS.length;
  const ct = t % cycle;
  const i = Math.floor(ct / leg);
  const lt = ct - i * leg;
  const from = ANCHORS[i];
  const to = ANCHORS[(i + 1) % ANCHORS.length];
  const [x, y] =
    lt < DWELL
      ? from
      : pointOnLeg(from, VIAS[i], to, smooth((lt - DWELL) / TRAVEL));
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
        opacity: 0.8,
        textShadow: `0 2px 8px ${black(0.8)},0 1px 3px ${black()}`,
      }}
    >
      @{brand}
    </div>
  );
}
