# 给 Codex 的规格：财富认知局 Remotion 组件库（逐条版）

> 写给源哥的 Codex。任务：把已验证的 HTML 模板动画 1:1 组件化成 Remotion 组件库，数据驱动，以后每条认知视频喂数据就出片。**不要重新设计，不要自由发挥，参数以本文为准；本文没写的，按「参考实现」原样抄。**

---

## 0. 背景与现状（先读完再动手）

### 0.1 这是什么
- 账号/品牌：抖音「财富认知局」，横屏认知清单视频（对标「财富认知差」格式，画面风格是自己的：暖棕旧欧洲办公室油画感图，人物静止）。
- 第一条《普通人最值得长期投入的十件事》已发布（HTML 模板版）。本组件库是为以后**每天一条、批量出片**建流水线。
- 源哥 2026-12-23 晚拍板：**以后每个视频开头都用毛玻璃+前景图对向滑入动画**；四种变体轮换（fx1/2/3/5），fx4 圆形扩散已明确去掉。

### 0.2 已验证的参考实现（参数来源，冲突时以此为准）
1. **HTML 模板（权威版）**：`~/workspace/cognition-v7/site/`（`index.html` + `player.js` + `episode.js` + `assets/01.jpg~12.jpg` + `fonts/NotoSerifSC-Black.ttf`）。
   - 已同步进 git 仓库 `~/workspace/yuange-video/Story12/`，本地 commit **`b9faf43`**（信息：「Story12毛玻璃对向滑入动画：底部清空只留@财富认知局居中，REC红点呼吸渐入渐出，fx1/2/3/5轮换（fx4圆形去掉），展开无闪白」）。
   - **push 失败**：本地无 GitHub 凭据（`could not read Username for 'https://github.com'`）。仓库远端 `https://github.com/WordKuo/yuange-video-20261221`。Codex 若有凭据，先把 `b9faf43` 推上去；没有就本地继续，不要卡在这一步。
   - 已验证小样：`~/workspace/hyperframes/cognition-v7-slide5b.mp4`（fx1 无闪白版，源哥认可）、`cognition-fx1.mp4 / fx2 / fx3 / fx5`（四种变体各 5 秒）。
2. **Remotion 小样（已验证可跑）**：`~/workspace/render-ep2/Yuange-Remotion/`
   - 组件：`src/compositions/CognitionGlass.tsx`（203 行，单文件硬编码版，只做了开场 5 秒 fx1）。
   - 已注册到 `src/Root.tsx`，Composition id = `CognitionGlass`，`tsc --noEmit` 通过。
   - 素材：`public/cognition/open.jpg`、`public/cognition/NotoSerifSC-Black.ttf`、`public/cognition/mix5.m4a`。
   - 成片小样：`~/workspace/hyperframes/cognition-remotion-sample5.mp4`（5.0s，1920×1080，效果与 HTML 版一致）。
   - 依赖版本（不要擅自升级大版本）：`remotion 4.0.551`、`@remotion/cli 4.0.551`、`react 19.3.1`、`typescript 5.9.3`。`package.json` scripts 已有 `studio / check(tsc --noEmit) / dark / paper / episode`。

### 0.3 本次交付物
在现有 Remotion 项目里新增组件库（不要新建项目、不要动已有 DemoDark/DemoPaper/horizontal 等旧 composition）：

```
src/cognition/
  types.ts            # 数据接口（第 3 节）
  theme.ts            # 颜色/字体/尺寸常量（第 2 节）
  GlassSlideIn.tsx    # 毛玻璃+前景图两层动画 fx1/2/3/5（第 4 节）
  CenterSubtitle.tsx  # 中间大字字幕（第 5 节）
  pagination.ts       # 字幕分页算法（第 5.4 节，纯函数+单测样例）
  RecDot.tsx          # REC 红点呼吸（第 6 节）
  BrandMark.tsx       # 底部 @财富认知局（第 7 节）
  Notice.tsx          # 顶部声明（第 8 节）
  ChapterScene.tsx    # 单场景组装（第 9 节）
  CognitionVideo.tsx  # 整片组装：scenes 数组 + 音频（第 10 节）
  example-props.json  # 第一条十件事的完整示例数据（第 10.3 节）
src/Root.tsx          # 注册 CognitionVideo（改这一处）
```

---

## 1. 全局规格（所有组件共同遵守）

| 项 | 值 |
|---|---|
| 画布 | 1920×1080，16:9 |
| 帧率 | 30 fps（所有秒数换算帧数用 `Math.round(sec*30)`，动画内部可用浮点秒 `t=frame/fps`） |
| 背景底色 | `#0c0e11`（stage 背景；图没加载出来时露这个色） |
| 溢出 | 根容器 `overflow:hidden`，滑入中的图不许露出画布外 |
| 人物 | **静止**。图片不做推镜/缩放呼吸/位移（展开动画除外，见 4.x）；不做图生视频 |
| 闪白 | **禁止**。任何时刻不许有整屏闪白/过曝/brightness 增亮（源哥明确不要，HTML 版已去掉） |
| 底部 | **只有**居中 `@财富认知局`。无进度条、无章节标签、无品牌大字、无渐变黑条 |
| 音频 | 组件库只负责画面+挂音频轨；配音/BGM/音效混音在外部完成，整片传一条混好的音轨进来（见 10.2） |

### 1.1 字体
- 大字字幕字体：`Noto Serif SC Black`，文件 `public/cognition/NotoSerifSC-Black.ttf`，`@font-face` 声明 `font-weight:900`。
  - 必须用 Remotion 的 `delayRender/continueRender` 或 `FontFace.load()` 等字体加载完再渲染第一帧（HTML 版踩过字体没加载就渲染的坑）。推荐 `@remotion/fonts` 的 `loadFont` 或手动：
    ```ts
    const [handle] = useState(() => delayRender("load NotoSerifSC-Black"));
    useEffect(() => {
      const f = new FontFace("Noto Serif SC Black", `url(${staticFile("cognition/NotoSerifSC-Black.ttf")})`, {weight: "900"});
      f.load().then(() => { document.fonts.add(f); continueRender(handle); });
    }, [handle]);
    ```
  - fontFamily 栈：`"Noto Serif SC Black","Noto Serif SC","Songti SC",serif`，fontWeight 900。
- 顶部声明/底部水印字体：`"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif`（HTML 权威版；Remotion 小样里水印误用了衬线体，**以 HTML 版为准改过来**）。

### 1.2 颜色常量（写进 theme.ts，组件里不许出现裸色值）
```ts
export const COLORS = {
  stageBg: "#0c0e11",
  subtitleText: "#fffdf6",        // 字幕白字
  subtitleHot: "#ffda63",         // 重点词金色
  subtitleStroke: "rgba(60,30,0,0.45)", // 字幕描边
  recRed: "#ff3036",
  recText: "#fafafa",
  noticeText: "rgba(255,255,255,0.69)", // #ffffffaf
  noticeBg: "rgba(0,0,0,0.4)",          // #0006
  watermark: "rgba(255,255,255,0.95)",  // #fffffff2
  fgBorder: (a:number)=>`rgba(255,255,255,${a})`, // 前景图白边，a=0.38*(1-ex)
};
```

---

## 2. 数据接口（types.ts，数据驱动核心）

```ts
export type FxKind = 1 | 2 | 3 | 5;   // 注意：没有 4，fx4 圆形扩散已去掉，类型层面就不许出现

export interface Cue {
  start: number;          // 句首时间，秒，全片绝对时间（配音真实时间戳，不许均分估算）
  text: string;           // 整句文案，可带标点（分页时自动去标点）
  hot?: string[];         // 本句重点词（可选；不传则用 5.3 的默认词表匹配）
}

export interface SubtitlePage {   // 分页结果（也可由外部直接喂，见 5.4）
  start: number;          // 页首时间，秒，全片绝对时间
  end: number;
  text: string;           // 已去标点，4~10 字，一行
  anim: SubtitleAnim;
  hot?: string[];
}

export type SubtitleAnim = "smash" | "left" | "right" | "fade" | "gold" | "chars";

export interface Scene {
  image: string;          // public/ 下相对路径，如 "cognition/01.jpg"，组件内 staticFile(image)
  start: number;          // 场景开始，秒，全片绝对时间
  lead?: string;          // 如 "第一"（仅供关键词匹配/调试，不直接上屏）
  key?: string;           // 如 "现金"（本章重点词，自动加入 hot 匹配）
  fx?: FxKind;            // 本幕两层动画；不传则按幕序轮换 [1,2,3,5][sceneIndex % 4]
  cues: Cue[];            // 本幕配音句
  pages?: SubtitlePage[]; // 预分页（可选；传了就直接用，不传则 pagination.ts 现算）
}

export interface CognitionVideoProps {
  scenes: Scene[];
  durationInSeconds: number;   // 全片时长，秒
  audioSrc?: string;           // 混好的整片音轨，public/ 相对路径
  brand?: string;              // 默认 "财富认知局"，水印显示 "@"+brand
  notice?: string;             // 默认 "本内容为个人观点，仅供参考　｜　独立思考，理性判断"
  showRec?: boolean;           // 默认 true
}
```

约束：
- `scenes` 按 `start` 升序；第一幕 `start` 必须为 0。
- `cues[].start` 是**真实配音时间戳**（逐句合成量出来的），组件不许自己均分。
- props 必须能从 JSON 文件喂（`--props=example-props.json`），所以接口里不许有函数/Date 等不可序列化类型。

---

## 3. GlassSlideIn —— 毛玻璃 + 前景图两层动画（核心组件）

源哥原话：「毛玻璃图片从左往右进来，上面图片从右往左进来，就这个效果」，「以后每个视频开头都用」。每幕切换都用两层动画，四种变体轮换。

### 3.1 接口
```tsx
<GlassSlideIn image="cognition/01.jpg" fx={1} />
```
- 内部用 `useCurrentFrame()/useVideoConfig()`，以**本幕局部时间** `u = frame/fps` 计算（父组件用 `<Sequence>` 切幕，局部帧从 0 起）。
- 只渲染两层图，不渲染文字/水印/REC（那些在 ChapterScene 叠加）。

### 3.2 两层结构（照 HTML 版 #back/#front + Remotion 小样）
- **毛玻璃背景层**：同图，`objectFit:cover` 铺满 1920×1080，`transform: scale(1.06)`（放大 6% 防止 blur 露边），滤镜随展开进度 `ex` 衰减：
- `filter: blur(${20*(1-ex)}px) grayscale(${0.6*(1-ex)}) brightness(${0.72+0.28*ex})`
- 即落定小窗阶段：blur 20px、去色 60%、亮度 0.72；展开完成：blur 0、去色 0、亮度 1（与前景图重合，无缝）。
- **前景图小窗层**：同图 cover，inset 定位随 `ex` 收缩到 0：
- `top/bottom: ${9*(1-ex)}%`，`left/right: ${13*(1-ex)}%`（落定时小窗占画面宽 74%、高 82%）
- `border: 2px solid rgba(255,255,255,${0.38*(1-ex)})`
- `boxShadow: 0 18px ${70*(1-ex)+10}px rgba(0,0,0,${0.75*(1-ex)})`
- `overflow:hidden`；前景图本身 `filter:brightness(1)` 恒定，**不许增亮**。

### 3.3 时间曲线（四种 fx 共用，逐帧公式照抄 HTML 版）
```
enter = clamp01(u / 0.9) // 入场 0.9s
ee = 1 - (1-enter)^3 // easeOutCubic
expand= clamp01((u - 2.4) / 0.9) // 停留到 2.4s，2.4~3.3s 展开
ex = expand<0.5? 2*expand^2: 1 - (-2*expand+2)^2/2 // easeInOutQuad
```
- 0.0~0.9s：两层对向滑入落定。
- 0.9~2.4s：小窗静止停留（人不动，图不动）。
- 2.4~3.3s：前景 inset→0 展开全屏，毛玻璃滤镜同步衰减到无。
- 3.3s 后：全屏静止图，直到本幕结束。幕长不足 3.3s 时曲线自然截断，不许报错、不许加速补完。

> spring 说明：入场滑入可用 Remotion `spring({frame, fps, config:{damping:200, stiffness:120, mass:1}, durationInFrames:27})` 近似 easeOutCubic，但**验收以帧对齐 HTML 版为准**（见第 12 节）；对不齐就用上面的 interpolate 公式，不要为了用 spring 改手感。展开段禁止 spring 回弹（会露毛玻璃边），必须用 easeInOutQuad 公式。

### 3.4 四种 fx 的 transform（逐条照抄，ee 为入场缓出值）
| fx | 名称 | 毛玻璃层 transform | 前景层 transform |
|---|---|---|---|
| 1 | 基准对向滑入 | `translateX(${-100*(1-ee)}%) scale(1.06)` | `translateX(${130*(1-ee)}%)` |
| 2 | 反向对向滑入 | `translateX(${100*(1-ee)}%) scale(1.06)` | `translateX(${-130*(1-ee)}%)` |
| 3 | 上下对向 | `translateY(${-100*(1-ee)}%) scale(1.06)` | `translateY(${130*(1-ee)}%)` |
| 5 | 卡片翻正 | `translateX(${-100*(1-ee)}%) scale(1.06)` | `perspective(1400px) translateX(${70*(1-ee)}%) rotateY(${38*(1-ee)}deg) rotate(${-6*(1-ee)}deg) scale(${0.92+0.08*ee})` |

注意：
- 前景滑入距离是 130%（不是 100%），因为小窗 inset 13%，要完全滑出画布外。
- fx5 的 perspective 写在 transform 字符串里（HTML 版就是这么写的），不要改成父容器 perspective。
- **fx4 圆形扩散不要写**：不许出现 clipPath circle / radial 扩散代码，`FxKind` 类型里没有 4。

### 3.5 轮换规则
- `scene.fx` 没传时：`fx = [1,2,3,5][sceneIndex % 4]`。即开场 fx1、第一章 fx2、第二章 fx3、第三章 fx5、第四章 fx1……
- 开场第一幕固定 fx1（源哥认可的基准版），除非数据显式指定。

---

## 4. CenterSubtitle —— 中间大字字幕

源哥定版：字幕放中间大字、不要固定标题、重点词放大。底部小字幕已取消，**不许**再出现底部字幕条。

### 4.1 容器与排版（照 HTML 版 title 样式）
```css
position:absolute; top:280px; left:0; width:100%; height:520px;
display:flex; align-items:center; align-content:center; justify-content:center;
flex-wrap:nowrap; text-align:center;
font-family:"Noto Serif SC Black","Noto Serif SC","Songti SC",serif;
font-weight:900; letter-spacing:2px; line-height:1.3;
padding:0 120px; box-sizing:border-box;
text-shadow:0 5px 18px rgba(0,0,0,0.85), 0 2px 4px rgba(0,0,0,0.69);
-webkit-text-stroke:2px rgba(60,30,0,0.45);
color:#fffdf6;
```
- 一页一行，居中。`flex-wrap:nowrap`，不许换行；字号按字数自动档位（下条）保证不溢出。

### 4.2 字号档位（按本页去标点后字数 L）
| L | fontSize |
|---|---|
| ≤5 | 166px |
| 6~7 | 147px |
| 8~9 | 128px |
| ≥10 | 112px |

### 4.3 重点词（金色放大）
- 命中重点词的每个字：`color:#ffda63; fontSize:1.42em; margin:0 0.07em`。逐字渲染（每个字一个 `<span>`，动画需要逐字控制）。
- 匹配顺序：`cue.hot` / `page.hot` 显式词优先；没传则用默认词表 + 本幕 `scene.key`：
```
[scene.key, "翻身","现金","十件事","投资","底气","干净","一小时","认知差","眼界",
"资产","负债","睡眠","复盘","复利","注意力","坚持","努力","维护","清晨","财商",
"心态","形象","环境","身体"]
```
（HTML 版词表里「现金」出现两次，去重即可，行为不变。）
- 匹配算法照 HTML 版：对每个词在文本里找**所有**出现位置，标记字符区间，区间内字符即 hot。重叠命中不重复放大（布尔标记）。

### 4.4 分页算法 pagination.ts（纯函数，必须可单测）
输入：一个 Scene 的 `cues` + 下一幕 start + 全片 duration。输出 `SubtitlePage[]`。规则照 HTML 版 `PAGE_TIMES`：
1. 每句先去标点：删除 `，。！？、；：,.!?;:`（显示层再删一遍扩展集 `""''《》（）()…—·`，双保险）。
2. 分页文本由外部预置的「页表」提供（每幕一个数组，元素 `[文本, anim]`，4~10 字语义完整、无标点）。**页表是内容数据，不是组件逻辑**：组件库提供算法，页表随每条视频数据走（放进 Scene.pages 或单独 JSON）。第一条的完整页表见附录 A，写进 example 数据时原样使用。
3. 时间分配：按句消费页表（页字数累计 ≥ 本句去标点字数为止）；句内各页时长按权重分：
- `speakEnd` = 下一句 start − 0.1；本幕最后一句 = 下一幕 start + 0.35；全片最后一句 = duration − 2.03。
- 权重 = 页字数 +（页尾正好落在原句标点处且不是句尾? 1.1: 0）。
- 页时长 = `max(0.12, (speakEnd-cueStart) * 权重/总权重)`，页 start 顺序累加。
4. 特例：全片第一页 start 强制 `0.21`（配合开场大字音效砸点；配音首句 0.45s 起）。
5. 渲染时当前页 = `start <= t` 的最后一页；页间不留空（上一页显示到下一页 start）。

> 为什么这么绕：字幕必须跟真实配音逐句对齐、分页要语义完整，这两件事机器算不准，所以页表人工预置、时间按真实时间戳分配。不要「优化」成自动切分。

### 4.5 入场动画（6 种，age = t − page.start，逐条照抄 HTML 版）
公共：`ease(x)=1-(1-clamp01(x))^3`（easeOutCubic）。
| anim | 容器 transform/opacity | 逐字 |
|---|---|---|
| `smash`（章节标题如「第一现金」） | q=clamp01(age/0.34)；back=1+2.2(q−1)³+1.2(q−1)²；scale=1+0.6(1−back)；opacity=clamp01(age/0.07)；age<0.42 时震屏 tx=sin(age·95)(1−q)·7, ty=cos(age·83)(1−q)·5 | 无 |
| `left` | q=ease(age/0.38)；tx=−460(1−q)；opacity=q | 无 |
| `right` | q=ease(age/0.38)；tx=+460(1−q)；opacity=q | 无 |
| `fade` | q=ease(age/0.42)；ty=34(1−q)；opacity=q | 无 |
| `gold` | q=ease(age/0.34)；ty=18(1−q)；scale=0.96+0.04q；opacity=q | hot 字：q2=clamp01(age/0.5)，b=sin(q2·π)，translateY(−8b px) scale(1+0.07b)，textShadow `0 0 ${16b}px #ffda63, 0 5px 18px rgba(0,0,0,0.85)` |
| `chars` | opacity=1，无容器位移 | 第 j 字：q=ease((age−j·0.06)/0.26)，opacity=q，translateY(26(1−q) px) |

**开场第一幕（sceneIndex=0）特殊规则**（覆盖上表，照 HTML 版 i===0 分支）：
- 容器：amp = page.start<1? 0.25: 0.12；q2=ease(age/0.34)；scale=1+amp(1−q2)；age<0.4 时震屏 tx=sin(age·95)(1−q2)·8, ty=cos(age·83)(1−q2)·6；opacity 恒 1（有文本时）。
- 逐字：q=clamp01((age−j·0.055)/0.27)；opacity=q；translateY(−14(1−q) px) scale(1+0.42(1−q)³)。

### 4.6 接口
```tsx
<CenterSubtitle pages={pages} sceneKey={scene.key} isOpening={sceneIndex===0} />
```
- pages 的 start/end 用**全片绝对秒**；组件内部用 Sequence 的局部时间换算（父组件传入 `sceneStart` 偏移，或组件用 `useCurrentFrame` 局部帧 + sceneStart 还原绝对时间，二选一，写清楚注释）。

---

## 5. RecDot —— REC 红点呼吸

源哥定版：「红点一秒一次渐入渐出」，不许硬闪。
- 位置：`left:43px; top:76px`，flex 横排，`alignItems:center; gap:13px`，`filter:drop-shadow(0 2px 3px rgba(0,0,0,0.6))`。
- 红点：19×19px 圆，`background:#ff3036`。
- 呼吸公式（t 为全片绝对秒，跨幕连续，不许每幕重置相位）：
  ```
  opacity = 0.15 + 0.85 * (0.5 - 0.5*cos(π*t))
  ```
  周期 2 秒：1 秒渐入、1 秒渐出，最暗保留 15% 不全灭。t=0 时最暗，t=1 最亮，t=2 最暗。
- 「REC」字形：用 HTML 版的 SVG path（102×38，fill `#fafafa`），原样抄，不要用文字字体排 REC：
  ```svg
  <svg width="102" height="38" viewBox="0 0 102 38" fill="#fafafa">
    <path fillRule="evenodd" d="M0 0H29V22H23L31 38H20L13 23H9V38H0ZM9 7V16H20V7Z"/>
    <path d="M37 0H64V7H46V15H61V22H46V31H64V38H37ZM72 0H101V7H81V31H101V38H72Z"/>
  </svg>
  ```
- 接口：`<RecDot />`，内部自己算绝对时间（放在整片层渲染，不要放进每幕 Sequence 里，否则相位重置）。

## 6. BrandMark —— 底部 @财富认知局

源哥定版：底部清空，只留这一个，居中（左下版试过，改居中了）。
- 位置：`position:absolute; bottom:36px; left:0; width:100%; textAlign:center`。
- 文案：`@` + brand，默认 `@财富认知局`。
- 样式（HTML 权威版）：`font:700 40px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif; letter-spacing:2px; color:rgba(255,255,255,0.95); textShadow:0 2px 8px rgba(0,0,0,0.8), 0 1px 3px #000`。
- 无背景、无底栏、无渐变。整片层渲染，全程常驻，不做入场动画。
- 接口：`<BrandMark brand="财富认知局" />`。

## 7. Notice —— 顶部声明

- 文案默认：`本内容为个人观点，仅供参考　｜　独立思考，理性判断`（注意中间是全角空格+全角竖线，原样抄）。
- 样式：`position:absolute; top:0; width:100%; textAlign:center; fontSize:26px; letterSpacing:4px; lineHeight:52px; background:rgba(0,0,0,0.4); color:rgba(255,255,255,0.69); fontFamily:PingFang 栈; textShadow:0 2px 6px #000`。
- 顶部还有一层 header 渐变（HTML 版）：`height:230px; background:linear-gradient(rgba(3,4,9,0.68), transparent)`，Notice 组件一并渲染这层渐变（在声明条之下、画面之上）。
- 整片层渲染，全程常驻。接口：`<Notice text={...} />`。

## 8. ChapterScene —— 单场景组装

```tsx
<ChapterScene scene={scene} sceneIndex={i} sceneStart={scene.start} durationInFrames={...} />
```
- 内部结构（z 序从下到上）：`GlassSlideIn` → `CenterSubtitle`。
- RecDot / BrandMark / Notice **不在** ChapterScene 里（整片层常驻，避免相位/位置跳变）。
- 本幕 pages：`scene.pages` 有则直接用；没有则调 `pagination.ts` 现算（需要下一幕 start 与全片 duration，由 CognitionVideo 传入）。
- 本幕 fx：`scene.fx ?? [1,2,3,5][sceneIndex % 4]`。

## 9. CognitionVideo —— 整片组装 + 注册

### 9.1 组装
```tsx
export const CognitionVideo: React.FC<CognitionVideoProps> = (props) => (
  <AbsoluteFill style={{backgroundColor:"#0c0e11", overflow:"hidden"}}>
    {/* 字体加载 delayRender（1.1 节） */}
    {props.audioSrc && <Audio src={staticFile(props.audioSrc)} />}
    {props.scenes.map((scene, i) => (
      <Sequence key={i} from={Math.round(scene.start*30)}
                durationInFrames={Math.round(((props.scenes[i+1]?.start ?? props.durationInSeconds) - scene.start)*30)}>
        <ChapterScene ... />
      </Sequence>
    ))}
    <Notice text={props.notice} />
    {props.showRec !== false && <RecDot />}
    <BrandMark brand={props.brand} />
  </AbsoluteFill>
);
```
- 幕与幕之间硬切（Sequence 拼接），转场动画在每幕开头的 GlassSlideIn 里完成，不做幕间交叉淡化。
- 最后一幕 duration 到 `durationInSeconds` 为止。

### 9.2 音频约定
- `audioSrc` 是外部混好的整片音轨（配音+BGM+开头音效，响度 −14 LUFS）。组件不做混音、不做音量动画。
- 音效只在开头砸一次（外部混音已处理），组件层不要加任何音效逻辑。

### 9.3 Root 注册
```tsx
<Composition
  id="CognitionVideo"
  component={CognitionVideo}
  width={1920} height={1080} fps={30}
  durationInFrames={Math.round(exampleProps.durationInSeconds*30)}
  defaultProps={exampleProps}
  calculateMetadata={({props}) => ({durationInFrames: Math.round(props.durationInSeconds*30)})}
/>
```
- 保留已有 `CognitionGlass` composition 不动（对照用）。
- `example-props.json`：用第一条十件事的真实数据（scenes 时间戳照 `~/workspace/cognition-v7/site/episode.js`，duration 208.318，12 幕：开场+十章+结尾，图片 `cognition/01.jpg~12.jpg`，页表照附录 A）。图片文件从 `cognition-v7/site/assets/` 拷到 `public/cognition/`。

### 9.4 渲染命令（写进 README 和 package.json scripts）
```bash
# 预览
npx remotion studio
# 类型检查
npm run check                      # tsc --noEmit，必须零错误
# 渲染整片（数据驱动）
npx remotion render CognitionVideo out/cognition.mp4 --props=src/cognition/example-props.json
# 只渲前 5 秒验收动画
npx remotion render CognitionVideo out/sample5.mp4 --props=src/cognition/example-props.json --frames=0-149
# 抽帧验收（渲完后）
ffmpeg -y -i out/sample5.mp4 -vf "fps=2,scale=480:270,tile=5x2" -frames:v 1 out/contact.jpg
```
- 编码：默认 h264 即可；成片要求 1920×1080、30fps。不要加 `--scale` 缩放。

---

## 10. 禁区（源哥明确否掉的，写进代码就是返工）

1. **无闪白**：不许整屏闪白/过曝/brightness>1 的帧。验收要逐帧查平均亮度无峰值。
2. **人不动**：图片不推镜、不呼吸缩放、不位移漂移（GlassSlideIn 入场/展开除外）。
3. **底部无进度条**：无进度条、无章节标签、无品牌大字、无渐变黑条，底部只有居中 `@财富认知局`。
4. **fx4 圆形不要**：不许写圆形扩散/clipPath circle，类型里不许有 4。
5. **不要底部小字幕**、不要固定章节标题常驻、不要黄红两行标题式排版（试过，源哥否了）。
6. **不要改参数手感**：0.9s 入场、2.4s 展开、130% 滑入、inset 9%/13%、blur 20px 等都是源哥看过小样认可的，改之前先问。
7. **不要动旧 composition**（DemoDark/DemoPaper/horizontal/CognitionGlass）和已有依赖版本。
8. **不要把文案/时间戳写死在组件里**：全部走 props/JSON。组件里出现「现金」「翻身」等具体文案即不合格（默认关键词表 4.3 节除外）。

## 11. 验收标准（Codex 自检完再交付，逐条打勾）

- [ ] `npm run check`（tsc --noEmit）零错误。
- [ ] `npx remotion render CognitionVideo out/sample5.mp4 --frames=0-149` 成功，5.0s、1920×1080、30fps、带声音。
- [ ] 抽帧拼图核对开场：0s 毛玻璃在左/前景在右滑入中 → 0.5s 两层落定小窗 → 2.5s 展开中 → 3.0s 起全屏；与 `cognition-v7-slide5b.mp4` 同时间点帧对照，位置/大小一致（±2% 容差）。
- [ ] 逐帧亮度检测无闪白峰值帧（参考命令：`ffmpeg -i out/sample5.mp4 -vf signalstats -f null -` 看 YAVG 无突跳）。
- [ ] 字幕：第一页 0.21s 出现「只有想翻身的人」，「翻身」金色 1.42em 放大；字体是 Noto Serif SC Black（不是默认衬线回退）。
- [ ] REC 红点：抽 0/0.5/1/1.5/2s 帧，红点明暗渐变（暗→亮→暗），REC 字形清晰。
- [ ] 底部只有居中 `@财富认知局`，无任何底栏/进度条；顶部声明条原样。
- [ ] fx 轮换：渲第一章开头 5 秒（`--frames` 对应帧段）确认是 fx2 反向滑入；代码里 grep 不到 `clipPath`/`circle`/`fx===4`。
- [ ] 换一份假数据 props（改 brand、删一幕、换图）能正常渲染，证明数据驱动不是写死。
- [ ] 整片渲染（example 数据）时长 208.3s±0.5s，音画同步，最后一页字幕正常收尾。

交付时附：改动文件清单、sample5.mp4 路径、抽帧拼图路径、tsc 结果。不要直接渲染全片交付源哥，先小样确认（源哥规矩：小样点头再全片）。

---

## 附录 A：第一条《十件事》字幕页表（example 数据原样使用）

格式 `[文本, anim]`，anim 取值 smash/left/right/fade/gold/chars。

### 开场（12 页）
```json
[["只有想翻身的人", "gold"], ["才会刷到这条", "fade"], ["先别划走", "right"], ["这十件事", "gold"], ["件件决定你十年后", "chars"], ["过什么日子", "fade"], ["不是天赋不是本金", "right"], ["也不是运气", "left"], ["是你每天", "chars"], ["把时间花在了哪里", "fade"], ["听完你自己数一数", "right"], ["你做到了几件", "left"]]
```
### 第一现金（9 页）
```json
[["第一现金", "smash"], ["先给自己留一笔现金", "gold"], ["工资一到先存五百", "right"], ["剩下的再花", "left"], ["这笔钱买的不是", "chars"], ["利息是底气", "gold"], ["遇到事的时候", "right"], ["你不用低头", "left"], ["手里有粮心里才不慌", "chars"]]
```
### 第二形象（10 页）
```json
[["第二形象", "smash"], ["把自己收拾干净", "gold"], ["不用贵干净合身", "gold"], ["没异味就够了", "chars"], ["别人认识你", "fade"], ["第一眼看的就是这个", "right"], ["形象顺了", "gold"], ["很多门会自己开", "chars"], ["你对自己的态度", "fade"], ["别人都看得见", "right"]]
```
### 第三环境（8 页）
```json
[["第三环境", "smash"], ["把身边清理一遍", "chars"], ["房间乱心就乱", "fade"], ["退掉只会消耗你的群", "right"], ["推掉没意义的饭局", "left"], ["你身边是什么人", "chars"], ["你慢慢就会变成什么人", "fade"], ["环境对了努力才不白费", "gold"]]
```
### 第四身体（8 页）
```json
[["第四身体", "smash"], ["身体要定期维护", "gold"], ["一周动三次", "fade"], ["每次一小时", "right"], ["跑步也行拉伸也行", "left"], ["出一身汗", "chars"], ["脑子里的缓存就清了", "fade"], ["身体垮了什么都得停", "gold"]]
```
### 第五清晨（10 页）
```json
[["第五清晨", "smash"], ["每天早起一小时", "chars"], ["不刷手机", "fade"], ["读书写字学点东西", "right"], ["一年下来", "left"], ["就是三百多个小时", "chars"], ["很多人就是输在", "fade"], ["这一个小时上", "right"], ["清晨赢了", "gold"], ["一天就赢了一半", "chars"]]
```
### 第六认知（11 页）
```json
[["第六认知", "smash"], ["每年认真读十几本书", "right"], ["不读爽文", "left"], ["读能改变你", "chars"], ["想法框架的", "fade"], ["认知差说到底", "gold"], ["是信息差加判断差", "left"], ["框架变了看同一件事", "chars"], ["结论就变了", "fade"], ["脑子升级了", "right"], ["赚钱的方式才会升级", "left"]]
```
### 第七见识（11 页）
```json
[["第七见识", "smash"], ["每年去一个", "fade"], ["没去过的地方", "right"], ["不用远待两天", "left"], ["看看别人怎么生活", "chars"], ["见过不同的活法", "fade"], ["你才知道自己", "right"], ["还有别的选法", "left"], ["眼界就是这么撑大的", "gold"], ["人赚不到自己", "fade"], ["没见过的钱", "right"]]
```
### 第八财商（10 页）
```json
[["第八财商", "smash"], ["把基本的财商补上", "gold"], ["分清什么是资产", "gold"], ["什么是负债", "gold"], ["资产是往口袋里放钱的", "gold"], ["负债是往外掏钱的", "gold"], ["别只靠卖时间换钱", "fade"], ["要让钱也干点活", "right"], ["不懂钱的规律", "left"], ["钱就留不住", "chars"]]
```
### 第九睡眠（9 页）
```json
[["第九睡眠", "smash"], ["睡够七到八小时", "right"], ["熬夜硬撑", "left"], ["撑出来的是低效率", "chars"], ["睡好了第二天", "fade"], ["脑子才转得动", "right"], ["睡眠不是浪费时间", "gold"], ["是给大脑充电", "chars"], ["休息好了才有力气翻身", "gold"]]
```
### 第十心态（11 页）
```json
[["第十心态", "smash"], ["遇到事先复盘别先抱怨", "gold"], ["慢一点没关系", "chars"], ["方向对就行", "fade"], ["能接受现在的自己", "right"], ["才有力气变成", "left"], ["更好的自己", "chars"], ["心态稳了路才走得远", "gold"], ["这十件事", "gold"], ["拼的从来不是", "left"], ["爆发是复利", "gold"]]
```
### 结尾（6 页）
```json
[["不用十件一起上", "fade"], ["今天先选一件坚持下去", "gold"], ["我自己先从存钱", "left"], ["和早睡开始", "chars"], ["你打算先从哪一件开始", "fade"], ["评论里聊聊", "right"]]
```
