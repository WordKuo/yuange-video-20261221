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
export const filmShade =
  "linear-gradient(#05080922,#08050470 48%,#04070a33 62%,#05090ed9)";
