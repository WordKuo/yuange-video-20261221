# 认知横屏视频 · JSON 交接指南 v1

交付一份 UTF-8 JSON 和它引用的本地素材。每集共用 JsonStory，画布 1920×1080，30 fps。复制 [可直接渲染的完整示例](story.example.json)，按下表换内容即可。示例为 5 秒无旁白片段，含 EP07 两张图、EP04 视频、跨幕小标题、青色关键词、毛笔字和留白。

## 第一次运行

在仓库根目录开始，准备 Node 22 或 24、npm、可执行的 ffmpeg 和 ffprobe，首次使用 Remotion 需要可用的 Chromium。保留仓库的 public/cognition/NotoSerifSC-Black.ttf 和 brush/ZhiMangXing-Regular.ttf。

```sh
cd Yuange-Remotion
npm ci
npm run story -- check story.example.json
npm run story -- render story.example.json out/story.mp4
```

如已有系统 Chromium，Linux 可在渲染前执行 `export STORY_BROWSER=/usr/bin/chromium`。换集时复制示例为 ep08.json，替换两条命令里的文件名和输出名。建议素材放 public/episodes/ep08/，依次命名 01-cover.jpg、02-motion.mp4、03-live.mp4、voice.wav。JSON 填 episodes/ep08/01-cover.jpg 等，大小写一致。这个本地素材目录默认被 Git 忽略，交接时另附授权素材。路径只准字母、数字、下划线、横线、点和正斜杠，段首不能是点，不加 public/、盘符、网址或查询参数。

[可执行校验器](tools/validate.cjs) 的 validate(data) 负责结构与时间，返回原对象或抛错。[命令入口](tools/story.cjs) 的 prepare 再读实际文件，按需生成尾帧并包装成 {story: …} 传入 [Story 类型及组件](src/cognition/JsonStory.tsx)。check 与 render 共用预检，失败返回非零退出码，先修提示中的数组下标或文件再重跑。不要自行填写 hold、tail、motionFrames 或绕开命令直接传原 JSON 给 Remotion。临时文件随命令退出清理。

## 时间和字段

全片用绝对秒数，可带小数。边界统一 Math.round(秒 × 30)，含起帧、不含结束帧。按实际配音时间戳切句，禁止平均分时间。每轨按起点升序，每段至少一帧，不越界、不同轨可以重叠。同轨允许首尾相接。字幕和章节可留空档、跨镜头，到 end 自动消失。未知字段、互斥字段、null 和类型错误会被拒绝。

|顶层字段|必填与类型|用途和默认值|
|---|---|---|
|version|必填数字|固定 1|
|durationInSeconds|必填数字|1/30 至 86400 秒，决定总帧数|
|scenes|必填非空数组|首幕 start 必须为 0，到下幕起点或片尾|
|subtitles|必填数组|正文和毛笔字共用，纯画面填 []|
|chapters|可选数组|默认 []，独立小标题|
|audioSrc|可选字符串|整片旁白 WAV/MP3/M4A，从零开始，默认无。自行对齐时长，超出片尾裁掉，短了留静音|
|brand|可选单行 1–12 字|默认 财富认知局，自动加 @|
|notice|可选单行 1–40 字|默认 本内容为个人观点，仅供参考　｜　独立思考，理性判断|
|showRec|可选布尔值|默认 true，左上角录制标识|

### 场景 scenes[]

每幕必填 start 数字、type 枚举、src 字符串。不填 end。预检要求横屏、无旋转、宽高至少 1920×1080、精确 16:9、方形像素（未声明按方形处理）。画面 cover 铺满，主体放在中央文字区之外。不要把小图改后缀冒充高清图。

|type|适用素材|规则|
|---|---|---|
|image|静态 JPG/JPEG/PNG，封面、插画、证据图|默认缓慢缩放。对比图、截图用 motion 为 off|
|micro|微动 MP4/MOV/WebM，如窗帘、流水、呼吸|从头原速播放，短幕裁掉多余部分，长幕冻结真实尾帧|
|video|普通实拍、动作镜头|容器和时长规则同 micro，镜头自带运动可用 off|

视频预检识别 H.264、HEVC、VP8、VP9、AV1，优先 MP4/H.264，实际解码还取决于环境。只选主画面，建议单视频流、单音轨、零起点。只允许视频传 volume 数字 0–1，默认 0 静音，正值要求音轨。若旁白已混环境声，保持默认以免叠音。源声随视频截止，冻结段静音，整片 audioSrc 继续播放。全局音轨若已混入环境声，需在交付前自行对齐。禁用循环和变速字段。工具读取解码帧时间戳，优先用视频流时长，缺失时用最后帧间隔估算结束点，按 30 fps 向上取整。需要补时才将最后一帧解码成 PNG。原片与 PNG 共用同一幕时钟，运镜不重启。

可选 motion 适用于所有无转场场景。auto 默认按幕序奇数先推近、偶数先拉远，1 至 1.08 倍，每 15 秒折返。in 或 out 在整幕走完一次 1 到 1.08 倍或反向。pan 固定 1.04 倍，水平从 −16 到 +16 px。off 固定 1 倍。

可选数字 fx 只给 image，默认 0 全屏。非零时不要写 motion，沿用玻璃组件自带缩放与展开。1 从右滑入、2 从左滑入、3 从下滑入、5 透视旋入，适合换章。6 左右拼合、7 四角拼图、8 六条百叶翻入，适合开场。没有 4。入场约 0.9 秒，前景通常在 2.4–3.3 秒铺满，短幕会提前展开，建议留满 3.5 秒。快速切句时保留 0。

## 对白、金句和章节怎么选

三种事件都必须有 type、start、end、text。text 非空单行，按 Unicode 码点计数，标点也计入上限。不自动折行，过长就按意群拆成多个有独立时间的事件。下面时长是编辑建议，校验只要求至少一帧。

|位置和角色|何时用|样式和组合|
|---|---|---|
|subtitles 中 body|口播、解释、举例、引语、数字、风险、提问、行动提示。建议 4–10 字、1.2–3 秒，上限 12 字|居中单行，可加 anim 和 hot，不能传 brush|
|subtitles 中 brush|开场题眼、情绪转折、结尾金句。建议 2–4 字、1–2 秒，上限 6 字|取代当句正文，可加 brush 对象，禁止 hot 和 anim。连续叙述或金额细节用正文|
|chapters 中 chapter|章节序号、话题导航、跨句分组。建议 3–10 字、3–8 秒，上限 14 字|顶部居中 y=62 px，思源宋体系列 Noto Serif SC Black 900、52 px 金字、半透明黑底，直接切换，保留标点。只接受四个必填字段，可和正文或毛笔字同时出现|

从底到顶依次为画面及暗角、章节、正文或毛笔、顶部声明渐变、REC、移动水印。声明高 52 px、26 px 无衬线白字，渐变覆盖顶部 230 px。REC 在 (43,76)，红点呼吸。水印 36 px 白色无衬线，沿边缘每 120 秒一圈。给画面自身的文字留出这些区域。无需章节就省略 chapters，无需字幕就留出时间空档。

### 正文动画和高亮

复用 CenterSubtitle 和 subtitleFit。正文中心 y=540，区间 280–800 px，两边各留 120 px，Noto Serif SC Black 900，米白 #fffdf6、2 px 深色描边和阴影，字距 2 px。去标点后按 ≤5、6–7、8–9、≥10 字选 166、147、128、112 px，再按含高亮宽度自动缩小。正文和毛笔字去掉这些标点后显示，不能只写标点。

```text
，。！？、；：,.!?;:"'“”‘’《》【】（）()…—·
```

|anim 枚举|适用场景与节奏|
|---|---|
|fade 默认|平叙、解释，0.42 秒上浮淡入|
|smash|短钩子、反问、警告，0.34 秒冲击回弹。长句入场可能贴边|
|left / right|对照观点、问答两侧，分别从左或右滑入 0.38 秒|
|gold|数据、收益、关键词，0.34 秒入场，重点字闪动 0.5 秒，颜色仍由 hot 决定|
|chars|递进、悬念，每字错开 0.06 秒，单字 0.26 秒，至少预留 0.26 + 0.06 × (字数 − 1) 秒再加阅读时间|

hot 是可选数组。省略时按旧全局规则匹配 global 和下列词，传 [] 完全关闭，传非空数组完全替换。匹配去标点后的连续字符串，大小写敏感，所有出现都放大到 1.42 倍，有重叠时后项覆盖重叠处颜色。显式词未命中会报错。字符串等同于只写 word 的对象。对象 word 必填，color 可省，默认 gold。gold 收益 #ffda63、red 警告 #ff7a66、cyan 时间机会 #7fd8d4、green 行动 #9ad98f，也可直接给 #RGB 或 #RRGGBB。

> 翻身 现金 十件事 投资 底气 干净 一小时 认知差 眼界 资产 负债 睡眠 复盘 复利 注意力 坚持 努力 维护 清晨 财商 心态 形象 环境 身体

### 毛笔字 brush 对象

省略对象也会触发 BrushTitle。使用本地 ZhiMangXing 行草、固定笔触颗粒、红色底刷、五色金渐变、局部暗底，从左到右揭开并回落。仅题眼使用，生僻字先看样片。

|可选字段|默认与范围|
|---|---|
|size|352 px，100–360，实际不超过 1570 除以显示字数|
|y|中心 540 px，500–600|
|angle|−1.6 度，−4 至 4|
|weight|描边相对字号 0.024，0–0.06|
|strokeHeight|底刷相对字号 0.52，0.1–1|
|enter|揭开 0.14 秒，0–1，0 直接出现|
|red|#97000b，hex 或 false 关闭底刷|
|gold|顺序固定五个 hex，默认 #fff3ad、#ad7d33、#e2b758、#ffdf89、#d5a846|

## 可复制的局部示例

```json
{"type":"body","start":0,"end":2,"text":"现金不是负债","anim":"gold","hot":["现金",{"word":"负债","color":"red"}]}
```
```json
{"type":"brush","start":2,"end":3.5,"text":"留余地","brush":{"red":false,"enter":0.2}}
```
```json
{"type":"chapter","start":0,"end":3.5,"text":"第一章 现金流"}
```
```json
{"type":"video","start":0,"src":"episodes/ep08/03-live.mp4","volume":0.15,"motion":"off"}
```

|错误片段|修复方法|
|---|---|
|`{"type":"brush","hot":["钱"]}`|删 hot，想逐词着色改 body|
|`{"type":"chapter"}` 放进 subtitles|移到 chapters，补齐起止与文字|
|`{"type":"image","fx":7,"motion":"off"}`|要静止则删 fx，要拼图则删 motion|
|`{"type":"micro","loop":true}`|删 loop，超长自动保留尾帧|
|`{"word":"现金","color":"#zzzzzz"}`|改为 #ffda63 或 gold|

## 兼容、排错与复核

- 旧集继续用 CognitionVideo 和原 npm 脚本。EP02 用 1/2/3/5，EP04 用 1/0，EP05 v7 和 EP07 motion 已有毛笔与手工 hot，EP06 full 有显式 hot。旧入口将 scenes[].cues 按全局 start 排序，默认 fade，brush 存在即替换正文，显示至下一句。旧 lead/key 不生成独立标题。旧配置若使用 brush.red 为 true，迁移时省略 red 使用默认红底，v1 只接受 hex 或 false。迁移时 image 路径改 src，显式标媒体 type，将 cues 拆到 subtitles，按配音补 end，章节另写。旧版未填 fx 有轮换，部分旧视频有循环或整层冻结逻辑，迁移不会自动复刻这些行为。
- EpisodeHorizontal 的七章、人物、对比与 dataSmash 使用 horizontal/episode.example.json。竖屏 DemoDark、DemoPaper、Gallery 使用 Stage、ChapterTag、HookTitle、VerdictTitle、SubtitleBar 及账单、评论、清单、比较、数据、证据、流程、人物、手机、波形卡。它们有自己的布局与时间协议，不是 v1 事件枚举。
- 字不亮时检查 hot 是否为空、词是否跨句或被标点分开。小标题不跟镜头消失是因为独立计时，修改自身 end。首帧淡入可能透明，检查入场完成后的画面。素材缺失先检查相对路径及大小写。分辨率不足或竖图请换合格横图。长视频预检需解码统计，需预留时间与临时磁盘。
- 回归运行 `npm run check`、`npm run cognition:test`、`npm run ep07:test`、`npm run story:test`。加 `npm run story:test -- --render` 会用合成图案和测试音生成 out/story-test.mp4，第一秒运动，第二秒背景保留尾帧继续推近、出现青字，源测试音停止，全片测试音继续。

## 交给另一个 AI

> 阅读 Yuange-Remotion/STORY.md 和 story.example.json。根据我提供的真实时间戳、授权素材清单及旁白生成一份 version 1 JSON，只输出 JSON。缺时长、文件名或时间戳先向我索取，不编造。按绝对秒给 scenes 写 start、type、src，静态图保持默认轻推拉，需静止才写 off。微动 micro、实拍 video 原速，禁止循环变速。subtitles 逐句写 type、start、end、text，平叙 body，金句用 brush 替换当句，热词只标正文，保留给定 hex。章节另放 chapters 用 chapter，允许跨幕。按意群拆短句，同轨不重叠。遵守字段白名单。若能运行项目，执行 npm run story -- check 文件名，修正所有报错再交付。
