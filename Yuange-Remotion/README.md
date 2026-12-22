# 源哥搞AI · 竖屏视频组件库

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
