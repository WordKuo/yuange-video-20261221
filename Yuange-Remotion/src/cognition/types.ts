import type { TextStyle, CameraStyle, TransitionStyle } from "./customization";
export type HotColor = "gold" | "red" | "cyan" | "green" | `#${string}`;
export type HotMark = string | { word: string; color?: HotColor };
export type FxKind = 0 | 1 | 2 | 3 | 5 | 6 | 7 | 8; // 0=静态全屏（无转场动画，仅Ken Burns慢缩放） // 注意：没有 4，fx4 圆形扩散已去掉；6分裂合并 7四象限拼图 8百叶窗（开头特效，显式指定）

export interface BrushStyle {
  size?: number;
  y?: number;
  red?: string | false;
  gold?: [string,string,string,string,string];
  angle?: number;
  weight?: number;
  strokeHeight?: number;
  enter?: number;
}

export interface Cue {
  start: number; // 句首时间，秒，全片绝对时间（配音真实时间戳，不许均分估算）
  text: string; // 整句文案，可带标点（分页时自动去标点）
  brush?: BrushStyle;
  hot?: HotMark[]; // 本句重点词，可带语义色（可选；不传则用 5.3 的默认词表匹配）
}

// Coordinates are visual centers on the fixed 1920×1080 composition.
export type TextAnchor = { x?: number; y?: number };
export type SubtitlePosition = "center" | "lower" | "upper" | TextAnchor;
export type SubtitleLayout = Partial<Record<"body" | "hook" | "brush" | "chapter", TextAnchor>>;

export interface SubtitlePage {
  // 分页结果（也可由外部直接喂，见 5.4）
  start: number; // 页首时间，秒，全片绝对时间
  end: number;
  text: string; // 已去标点，4~10 字，一行
  anim: SubtitleAnim;
  position?: SubtitlePosition;
  style?: TextStyle;
  animFrames?: number;
  brush?: BrushStyle;
  hot?: HotMark[];
}

import type { SubtitleAnim } from "./subtitle-motion";
export type { SubtitleAnim } from "./subtitle-motion";

export interface Scene {
  image: string;
  camera?: CameraStyle;
  transition?: TransitionStyle;
  motionFrames?: number; // Source duration on the composition clock
  start: number; // 场景开始，秒，全片绝对时间
  lead?: string; // 如 "第一"（仅供关键词匹配/调试，不直接上屏）
  key?: string; // 如 "现金"（本章重点词，自动加入 hot 匹配）
  fx?: FxKind; // 本幕两层动画；不传则按幕序轮换 [1,2,3,5][sceneIndex % 4]
  cues: Cue[]; // 本幕配音句
  pageTable?: [string, SubtitleAnim][];
  pages?: SubtitlePage[]; // 预分页（可选；传了就直接用，不传则 pagination.ts 现算）
}

export type CognitionVideoProps = {
  scenes: Scene[];
  durationInSeconds: number; // 全片时长，秒
  audioSrc?: string; // 混好的整片音轨，public/ 相对路径
  brand?: string; // 默认 "财富认知局"，水印显示 "@"+brand
  notice?: string; // 默认 "本内容为个人观点，仅供参考　｜　独立思考，理性判断"
  showRec?: boolean; // 默认 true
};
