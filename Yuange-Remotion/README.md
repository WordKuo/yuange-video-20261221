# 源哥搞AI · 竖屏视频组件库

横屏认知类新集请看 [JSON 制作与交接指南](STORY.md) 和 [完整示例](story.example.json)。

1080 × 1920 / 30 fps。Node 22 或更新版本。首次安装需要访问 npm，Remotion 首次导出可能安装浏览器。画面不依赖在线素材服务。Noto Sans SC 由 Fontsource 依赖本地提供，许可见依赖的 LICENSE。

## 预览和导出
在本目录打开终端执行
```sh
npm install
npx remotion studio
```
另开终端执行
```sh
npm run check
npx remotion render DemoDark out/demo.mp4
npx remotion render DemoPaper out/paper.mp4
```
若 npm 缓存不可写，可用 npm install --cache ./.cache。旧 macOS 如无法启动默认浏览器，在渲染命令后追加 --browser-executable="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"。

## 如何换稿
1. 复制 example.json 为 episode.json。修改 brand、scenes 和 cues。每个 scene 对应一条 cue，按时间顺序排列。换主题时也要修改 JSON 里的 theme，否则输入值会覆盖合成默认值。
2. 将配音放进 public/，把 audio 改成相对于 public 的路径，例如 voice.wav。留空即静音。pulse.wav 为本地合成的演示提示音，无真人配音。时间线由最后一条字幕的 endMs 决定，超出部分音频会被截断。
3. 每条 cue 由 startMs、endMs、text、keywords 组成，毫秒计时，结束点不显示。字幕不能重叠，间隔时保留上一画面、隐藏字幕。请给首帧和尾帧留出所需时长。长字幕自动缩字，建议每句不超过 22 个汉字。长主标题请手动断成两行，每行至多 7 个汉字。
4. 执行 npx remotion render DemoDark out/episode.mp4 --props=episode.json 。直接改代码的入口在 src/examples.ts。DemoDark 和 DemoPaper 各 7 个场景，Gallery 展示其余 5 种。全部图标为原创内联 SVG，可在 src/ui.tsx 修改。

## 组件参数
以下片段均在 Stage 中使用。数字延迟和 interval 的单位是帧，默认 30 帧为一秒。类型导出为组件名加 Props，完整示例数据见 src/examples.ts。

|组件|参数|最小用法（JSX）|
|---|---|---|
|Stage|theme、brand、index 从 1 起、total、label、heading 可选、cues、offset 为全局起始帧、children|<Stage theme="dark" brand="源哥搞AI" index={1} total={1} label="开场" cues={[]} offset={0}>内容</Stage>|
|SubtitleBar|cues、timeMs 当前毫秒|<SubtitleBar cues={[]} timeMs={0}/>|
|ChapterTag|index、label|<ChapterTag index={1} label="选题"/>|
|HookTitle|lines、keywords、sub、wave 可选|<HookTitle lines={['停，别划']} keywords={['停']} sub="听一下"/>|
|EvidenceCard|metric、source、image 可选|<EvidenceCard metric={{label:'样本',value:30}} source="实测"/>|
|WaveformCard|label、amplitudes 可选，0 到 1 的采样数组，省略则模拟|<WaveformCard label="示意"/>|
|PeopleCard|roles 2 到 4 个、merge 可选|<PeopleCard roles={['编导','配音']}/>|
|FlowCard|steps 3 到 5 步、interval 可选|<FlowCard steps={['写','录','剪'].map(title=>({title,note:'演示'}))}/>|
|DataCard|items 2 到 3 个，单位 unit、精度 digits 可选，source 含日期|<DataCard items={[{label:'前',value:3},{label:'后',value:5}]} source="实测 12月"/>|
|CompareCard|sides、winner 取 0 或 1、join|<CompareCard sides={[{title:'前',value:'4',note:'人'},{title:'后',value:'1',note:'人'}]} winner={1} join="→"/>|
|BillCard|rows、totalLabel、currency，自动求和|<BillCard rows={[{label:'服务费',amount:0}]} totalLabel="合计" currency="¥"/>|
|PhoneCard|title、detail、image 可选，提供本地图片时替换成功页|<PhoneCard title="成功" detail="完成"/>|
|ChecklistCard|items 3 到 6 项、interval 可选|<ChecklistCard items={['写','录','剪']}/>|
|CommentCard|items 1 到 3 条|<CommentCard items={[{name:'小林',text:'你好'}]}/>|
|VerdictTitle|title、preview、cta 省略则隐藏|<VerdictTitle title="明天继续" preview="下一步"/>|

## 扩展
从 src/components 导入组件。新场景注册到 src/compositions/Demo.tsx 的 cards，Scene 类型会自动推导。主题在 src/theme.ts。只参考 FredTalk 按表达目的组织组件和单独审片的方式，未打包其媒体或源码。演示中的金额、扫码结果均为示例，组件不会执行真实发布。使用 Remotion 时应遵守其适用许可。

## 横屏界面 · 七章审样

运行 `npm run studio`，选择 EpisodeHorizontal。七章依次查看第 90、411、750、1900、2190、2990、3480 帧。第 300、1520、3350 帧分别为第一条播放量、A 轨、模拟账单。示例数据位于 horizontal/episode.example.json，章节与字幕使用全片毫秒，起点包含、终点不含。示例头像、榜单与模糊效果均用于排版测试。

圆形窗使用 overlays 中的 hostCircle，默认 bottomLeft。src 可覆盖全局 hostSrc，两者均缺失则隐藏。文件路径相对于 public/。建议每次展示 3–6 秒。

[给 Muse 的换脸、录屏、字幕与配音接入说明](../MUSE_INSTRUCTIONS.md)

[本地静帧画廊](previews/index.html) 可在解压后双击打开。运行 node horizontal/check.cjs 检查示例，node horizontal/states.cjs 检查组件边界。所有时间均为示例。

| 章节 | 焦点时刻（全片秒，含首尾） | 超过 6 秒的待复核区间 |
|---|---|---|
| 开场 | 0 / 6 | 无 |
| 数据 | 6 / 8 / 12 / 16 / 22 | 无 |
| 选题 | 22 / 24.4 / 27.9 / 33.1 / 38.2 / 42.5 / 46 | 内置雷达通过，换录屏后再查 |
| 配音 | 46 / 58 / 70 | 两段各 12 秒，待真实音频 |
| 对比 | 70 / 73.7 / 77.9 / 79.4 / 82.2 / 86.8 / 89.4 / 92.5 / 94 | 检查换图后的中心对齐 |
| 发布 | 94 / 98.5 / 103 / 108 | 无 |
| 总结 | 108 / 110.8 / 113 / 114 / 114.5 / 120 | 无 |

工程交付为界面，静帧不代表已完成全片节奏或音画同步。

## 财富认知局 · CognitionVideo

在 Yuange-Remotion 目录安装锁定依赖后执行以下命令。先看 5 秒小样，再渲全片。

```bash
npm ci
npm run check
npm run cognition:test
npm run studio
npm run cognition:sample
npm run cognition:contact
npm run cognition
```

脚本对应的直接命令如下。

```bash
npx remotion studio
npx remotion render CognitionVideo out/sample5.mp4 --props=src/cognition/example-props.json --frames=0-149
ffmpeg -y -i out/sample5.mp4 -vf "fps=2,scale=480:270,tile=5x2" -frames:v 1 out/contact.jpg
npx remotion render CognitionVideo out/cognition.mp4 --props=src/cognition/example-props.json
```

示例取自 Story12/episode.js 和规格附录 A，12 幕共 208.318 秒，30 fps 下为 6250 帧。仓库只提供 Story12 现有照片，原版油画和混音需由制作端提供。默认示例静音。字幕字体为 Google Fonts 的 Noto Serif SC 固定 900 字重，许可见 public/cognition/OFL.txt。Linux 渲染环境请安装 Noto Sans CJK SC 用于声明和署名。

### Muse 接入

1. 复制 src/cognition/example-props.json 到 out/episode.json。把正式图放入 public/cognition/01.jpg 至 12.jpg，或修改各幕 image。将整片混音放在 public/episodes/mix.m4a，在 JSON 顶层加 `"audioSrc":"episodes/mix.m4a"`。片头音效、旁白和 BGM 在外部混好。路径均相对于 public。
2. 按 src/cognition/types.ts 填入从零递增的场景时间和真实配音绝对秒数。每幕可提供直接定时的 pages，或提供 cues 与人工分好的 pageTable。缺少页表时每句作为一页。指定 hot 数组可覆盖默认词表。fx 留空按 1、2、3、5 轮换。
3. 先运行 `npx remotion render CognitionVideo out/sample5.mp4 --props=out/episode.json --frames=0-149`。确认后去掉帧范围并改输出名。示例第一章反向滑入可用 `--frames=582-731` 检查。

### 批量预检和渲染

需要 Node、FFmpeg 和 ffprobe。建议每个 JSON 对应一条视频，沿用上面的完整 props 结构。以下命令在 Yuange-Remotion 目录执行。

```bash
# 只检查数据和素材
npm run cognition:qa -- --check out/episode.json
# 无参数时跑内置示例。传多个文件时按顺序逐条渲染前五秒
npm run cognition:qa -- out/episode.json out/next.json
# 样片自动质检通过后接着渲染并检查全片
npm run cognition:qa -- --full out/episode.json out/next.json
```

- 每次在 out/qa 新建独立批次，每条保存 report.json，预检通过后保存 props.json。渲染模式另有 sample.mp4 和 contact.jpg，全片模式另有 full.mp4。一条失败仍继续下一条，任一失败最终退出码非零。静音样片允许没有 audioSrc，全片缺音轨需显式加 --silent。
- 检查图片解码、字体文件头、场景及字幕时间、页表文案和音轨长度。音轨时长容差 0.5 秒。没有语音识别，仍需试听逐句同步。预分页 pages 优先，直接由制作端提供时以页面时间为准。
- 字幕按中文全角字宽、间距和重点词放大比例估算，超出 1680px 会缩小，低于 64px 时预检提示重新分页。此项不检测动画过程中每个像素的边界。
- 每帧缩至 320×180 检查平均亮度。每幕起始允许连续最多 5 帧暗场，其余时间亮度不超过 20、连续 6 帧暗场、亮度达到 230 或单帧高出两侧 40 以上均标记复核。报告帧号从零开始。极暗或极亮的素材可能触发误报。
- 可用 FFMPEG 和 FFPROBE 指定检测用程序路径，QA_BINARIES 指向 Remotion 编码工具目录。默认并发 2 帧，可用 QA_CONCURRENCY 调整。现有 cognition 和 cognition:sample 命令仍可独立使用。

### 可配置毛笔字

在一条 cue 或预分页 pages 的一页上加 brush 即可。用 pageTable 时同步修改对应文字。普通字幕省略 brush。整句分成多页时，每页沿用该句配置。

```json
{
  "start": 9.411,
  "text": "我要翻身",
  "brush": {
    "size": 352, "y": 525, "enter": 0.14,
    "red": "#bd0512", "strokeHeight": 0.48, "angle": -1.6,
    "weight": 0.022,
    "gold": ["#fff3ad", "#ba8129", "#ffdc70", "#f6c74c", "#ffe99c"]
  }
}
```

size 是最大字号，y 为画面中心纵坐标（像素），enter 是扫入秒数，red 设为 false 可关闭红刷。angle 为红刷旋转度数，strokeHeight 和 weight 分别控制红刷高度与字形加粗量，按字号比例计算。采用本地 Zhi Mang Xing 行草字体（OFL），以固定种子绘制笔触，使用 screen 混合。仅视觉效果，不增加音轨。

要复现「财路大开」预览，可在项目目录运行以下命令。它只替换第一幕中的对应文案、重点词和页表，保留原配置。

```bash
node -e 'const fs=require("fs"),d=require("./src/cognition/ep05-v7-props.json");d.scenes[0]=JSON.parse(JSON.stringify(d.scenes[0]).replaceAll("我要翻身","财路大开"));fs.mkdirSync("out",{recursive:true});fs.writeFileSync("out/cailu.json",JSON.stringify(d))'
npx remotion still CognitionVideo out/cailu.png --props=out/cailu.json --frame=291
```

### EP07 正片
在 Yuange-Remotion 下安装依赖（npm ci），确保 FFmpeg 和 ffprobe 在 PATH。
运行 `npm run cognition:ep07` 输出 out/ep07-motion.mp4。
样片用 `npm run cognition:ep07 -- --frames=298-312 --concurrency=2`。
入口只接受干净且跟踪 origin/main 的 main，先快进同步，再核对素材和时长。
直接调用 Remotion 会跳过这些保护。motionFrames 是按合成帧率 30 fps 计的源时长。
末幕使用含旁白的水流混音，若画面不足则停止，不裁剪混音。

`npm run ep07:check` 仅检查素材。`npm run ep07:test -- --render` 使用真实视频、
临时测试字幕及原版尾幕检查定格、字幕颜色和水流运动，不修改生产 props。
