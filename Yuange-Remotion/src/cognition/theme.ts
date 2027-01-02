export const COLORS = {
  stageBg: "#0c0e11",
  subtitleText: "#fffdf6", // 字幕白字
  subtitleHot: "#ffda63", // 重点词金色（钱/收益）
  hotRed: "#ff7a66", // 警告/错误
  hotCyan: "#7fd8d4", // 时间/机会
  hotGreen: "#9ad98f", // 行动/坚持
  subtitleStroke: "rgba(60,30,0,0.45)", // 字幕描边
  recRed: "#ff3036",
  recText: "#fafafa",
  noticeText: "rgba(255,255,255,0.69)", // #ffffffaf
  noticeBg: "rgba(0,0,0,0.4)", // #0006
  watermark: "rgba(255,255,255,0.95)", // #fffffff2
  fgBorder: (a: number) => `rgba(255,255,255,${a})`, // 前景图白边，a=0.38*(1-ex)
};
export const sans =
  '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
export const serif = '"Noto Serif SC Black","Noto Serif SC","Songti SC",serif';
export const black = (a = 1) => `rgba(0,0,0,${a})`;
export const header = "linear-gradient(rgba(3,4,9,.68),transparent)";
export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const ease = (x: number) => 1 - (1 - clamp(x)) ** 3;
export const fps = 30;
// 1920×1080 body captions are centered at 76.9% of the frame.
export const BODY_SUBTITLE_CENTER_Y = 830;
export const HOOK_SUBTITLE_CENTER_Y = 540;
// New version-2 stories use centered narration and a lighter original film gradient.
export const storyBodyDefaultY = (version: 1 | 2) => version === 2 ? HOOK_SUBTITLE_CENTER_Y : BODY_SUBTITLE_CENTER_Y;
export const NEW_STORY_SHADE_OPACITY = 0.65;
// Ken Burns 缓慢缩放：展开动画（2.4~3.3s）结束后开始，整章剩余时长内匀速；
// 奇数章（sceneIndex 偶数）1.0→1.08 放大，偶数章 1.08→1.0 缩小。
// 展开前停在起始值不跳变；scale 恒 ≥1，配合 overflow hidden 裁切不露边。
export const kenBurns = (
  u: number,
  sceneIndex: number,
  sceneDuration: number,
) => {
  const phase = u / 15 + (sceneIndex % 2);
  return 1.04 - 0.04 * Math.cos(Math.PI * phase);
};
export const filmShade =
  "linear-gradient(#05080922,#08050470 48%,#04070a33 62%,#05090ed9)";
