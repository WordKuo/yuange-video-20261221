import type { Scene, DemoProps } from "./compositions/Demo";
const scenes: Scene[] = [
  {
    label: "声音实验",
    kind: "HookTitle",
    props: {
      lines: ["停，别划。", "这是 AI 克隆声"],
      keywords: ["AI"],
      sub: "你听到的声音，来自我的声音样本。",
      wave: { label: "AI 克隆声　/　声波示意" },
    },
  },
  {
    label: "团队分工",
    heading: "以前，要四个人",
    kind: "PeopleCard",
    props: { roles: ["编导", "配音", "剪辑", "运营"] },
  },
  {
    label: "工作方式",
    heading: "一个人，也能组队",
    kind: "CompareCard",
    props: {
      sides: [
        { title: "以前", value: "4 人", note: "分工协作" },
        { title: "现在", value: "我 + AI", note: "独立完成" },
      ],
      join: "→",
      winner: 1,
    },
  },
  {
    label: "制作流程",
    heading: "四步做完一条视频",
    kind: "FlowCard",
    props: {
      steps: [
        { title: "选题", note: "AI 从候选话题里挑一个" },
        { title: "配音", note: "用我的声音读出文案" },
        { title: "画面", note: "跟着配音生成分镜" },
        { title: "发布", note: "AI 上传成片" },
      ],
    },
  },
  {
    label: "扫码确认",
    heading: "我只扫了个码",
    kind: "PhoneCard",
    props: { title: "扫码成功", detail: "已确认本次发布" },
  },
  {
    label: "成本清单",
    heading: "这条视频花了多少？",
    kind: "BillCard",
    props: {
      currency: "¥",
      rows: ["选题", "声音克隆", "动画渲染", "上传"].map((label) => ({
        label,
        amount: 0,
      })),
      totalLabel: "合计",
    },
  },
  {
    label: "下集预告",
    kind: "VerdictTitle",
    props: {
      title: "选题，交给 AI",
      preview: "明天拆第一步，看看它怎么选",
      cta: "扣 1，我挨个回",
    },
  },
];
const lines = [
  ["停，别划。你听到的声音，是 AI 克隆我的。", "AI 克隆"],
  ["以前一条视频，要四个人干：编导、配音、剪辑、运营。", "四个人"],
  ["现在我加一个 AI，就是一个团队。", "一个团队"],
  ["选题 AI 挑，配音 AI 克隆，画面 AI 生成，发布 AI 上传。", "AI"],
  ["我只扫了个码。", "扫了个码"],
  ["而且，一分钱没花。", "一分钱没花"],
  ["明天拆第一步：怎么让 AI 找选题。扣 1，我挨个回。", "扣 1"],
];
export const defaults: DemoProps = {
  brand: "源哥搞AI",
  theme: "dark",
  audio: "pulse.wav",
  scenes,
  cues: lines.map(([text, k], i) => ({
    text,
    keywords: [k],
    startMs: i * 4000,
    endMs: (i + 1) * 4000,
  })),
};
const extra: Scene[] = [
  {
    label: "数据证据",
    kind: "EvidenceCard",
    props: {
      metric: { value: 28, unit: "秒", label: "本片总时长" },
      source: "演示时间线 / 2026.12",
    },
  },
  { label: "声音", kind: "WaveformCard", props: { label: "配音波形示意" } },
  {
    label: "数据",
    kind: "DataCard",
    props: {
      items: [
        { label: "场景", value: 7 },
        { label: "主题", value: 2 },
        { label: "帧率", value: 30 },
      ],
      source: "示例工程 / 2026.12",
    },
  },
  {
    label: "清单",
    kind: "ChecklistCard",
    props: { items: ["整理素材", "对齐配音", "渲染成片"] },
  },
  {
    label: "评论",
    kind: "CommentCard",
    props: {
      items: [
        { name: "小林", text: "怎么让 AI 帮我选题？" },
        { name: "源哥", text: "下一期就讲这个。" },
      ],
    },
  },
];
export const gallery: DemoProps = {
  ...defaults,
  audio: "",
  scenes: extra,
  cues: extra.map((x, i) => ({
    text: x.label,
    keywords: [],
    startMs: i * 4000,
    endMs: (i + 1) * 4000,
  })),
};
