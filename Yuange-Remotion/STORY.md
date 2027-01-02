# 认知横屏视频 · JSON 交接指南 v2（兼容 v1）

交付一份 UTF-8 JSON 和它引用的本地素材。每集共用 JsonStory，画布 1920×1080，30 fps。新一期必须按[新版第10节](#10-新版可配置模板-v2新项目必须遵守旧版保留)及 [完整 v2 结构示例](story.custom.example.json)制作。首次试跑可用[旧版可直接渲染的示例](story.example.json)。该 v1 示例为 5 秒无旁白片段，含 EP07 两张图、EP04 视频、跨幕小标题、青色关键词、毛笔字和留白。

维护工具时请阅读 [TypeScript 迁移与兼容说明](TYPESCRIPT.md)。

## 第一次运行

在仓库根目录开始，准备 Node 22 或 24、npm、可执行的 ffmpeg 和 ffprobe，首次使用 Remotion 需要可用的 Chromium。保留仓库的 public/cognition/NotoSerifSC-Black.ttf 和 brush/ZhiMangXing-Regular.ttf。

```sh
cd Yuange-Remotion
npm ci
npm run story -- check story.example.json
npm run story -- render story.example.json out/story.mp4
```

如已有系统 Chromium，Linux 可在渲染前执行 `export STORY_BROWSER=/usr/bin/chromium`。首次练习使用 v1 示例；正式换集请从 v2 结构示例开始，补齐真实音频、两份对齐证据及实际素材，再替换命令中的配置和输出路径。建议素材放 public/episodes/ep08/，依次命名 01-cover.jpg、02-motion.mp4、03-live.mp4、voice.wav。JSON 填 episodes/ep08/01-cover.jpg 等，大小写一致。这个本地素材目录默认被 Git 忽略，交接时另附授权素材。路径只准字母、数字、下划线、横线、点和正斜杠，段首不能是点，不加 public/、盘符、网址或查询参数。

[可执行校验器](tools/story-core/validate.ts) 的 validate(data) 负责结构与时间，未使用模板时返回原对象，使用模板时返回展开后的对象，失败抛错。[命令入口](tools/story.cjs) 的 prepare 再读实际文件，按需生成尾帧并包装成 {story: …} 传入 [Story 类型及组件](src/cognition/JsonStory.tsx)。check 与 render 共用预检，失败返回非零退出码，先修提示中的数组下标或文件再重跑。不要自行填写 hold、tail、motionFrames 或绕开命令直接传原 JSON 给 Remotion。临时文件随命令退出清理。

## 首镜和低成本验收

EP08 原版首镜设置了 `fx: 1`。第一份 Story 在转换时丢了这个字段，当时校验器也只接收图片转场。迁移时保留旧场景明确设置的 fx。下面是已恢复的首镜。

```json
{"start":0,"type":"micro","src":"cognition/ep08-motion/01.mp4","fx":1}
```

- fx 控制画面入场，anim 控制字幕入场，motion 控制无转场镜头的运镜。三者不能互相替代。省略 fx 继续使用全屏，已有无转场镜头不受影响。
- 首镜前景从右侧进入，背景从左侧进入，约 0.9 秒停稳，通常在 2.4–3.3 秒展开。视频前后层共用原速和同一尾帧，只有前景可播放源声。不要给非零 fx 另加 motion。
- 质检时传原始快照。快照明确设置了 fx 时，遗漏或变更会报 FX_DRIFT。原本显式 0 和新配置省略 fx 视为一致。

```sh
npm run story -- preview src/cognition/ep08-story.json out/intro.mp4 0 6
npm run story -- preview src/cognition/ep08-sync-candidate.json out/closing.mp4 298 6.4
```

preview 后依次为配置、输出、起点秒和时长秒，默认从 0 秒取 4 秒，最多 30 秒。输出 480×270、30 fps 的 MP4 和同名 JPG 抽帧表（最多 12 张，先左后右）。已有输出请换文件名。使用正式入口的全片时钟和动画，v1 仅选区内镜头需要解码；带 quality 的 v2 先检验全片素材和对齐，再渲染选区。片段通过不代表整集通过，正式出片前仍要运行完整 QA。

## 固定流水片尾

新建财富认知局节目时，`npm run story:plan -- init ep09` 会在 plan.json 自动写入 `"outro": "water"`。保留原稿里“好了，这里是财富认知局”这句和后面的告别语。只列正文镜头，程序会把流水画面和水声加到最后几句，最后一句结束时停片。旧集没有此字段，渲染方式不变。其他节目或不需要流水的集数可删除这个字段。

直接交付 v1/v2 JSON 时也能使用同一字段。参见[可运行的 7.6 秒示例](story.water.example.json)，示例仅有水声，无旁白，2 秒处切入流水。以下命令在 Yuange-Remotion 目录执行。

```sh
npm run story -- check story.water.example.json
npm run story -- preview story.water.example.json out/water.mp4 0 7.6
```

|输入|定位规则|结束规则|
|---|---|---|
|plan.json 和 speech.json|按实际 TTS 或强制对齐结果，取“好”所在语音单元的 start。自动断句时保证“好”在新字幕开头，正文镜头只排到这里|最后一个语音单元的 end|
|直接编写的 Story|把“好了”放在一条 body 字幕开头。按字幕首次显现帧切入，即 `(Math.round(start * 30) + 1) / 30`。这是基于字幕的定位，不能证明口播同步|默认最后一条字幕的 end。有实测尾音时可指定顶层 speechEnd，单位秒，大于末条 start 且不超过末条 end。该值只截短最后一条字幕和片长，不改变已按原 end 计算的流水速率|

- 匹配完整的“好了这里是财富认知局”，忽略标点和空白，允许跨语音单元或多条字幕。必须唯一，且“好”不能夹在上一条中间。匹配失败会报错，先核对时间戳和断句，保留原文。只有“好了”两个字不会触发。
- `outro` 目前只接受 `"water"`。勿同时写 plan 的独立 `tail`、手动添加流水镜头、在收尾区间安排其他分镜，或在旁白中提前混入同一水声。输出片长以表中终点为准，较长的音轨或 durationInSeconds 会裁到该处，durationInSeconds 不得短于最后一个 end。直接写 Story 时，请用 QA 检查音轨覆盖。最后一个 end 应覆盖完整尾音，章节也需在此之前结束。
- [共享素材](public/cognition/ep08-motion/closing-water.mp4) 沿用 EP08 已发布路径，清理旧集时请保留。只在 [water-outro.ts](tools/story-core/water-outro.ts) 中维护固定素材和 25% 音量。模板按最后一句结束时间自动计算流水的 playbackRate，5 秒内原速裁切，超过 5 秒按 5 / 收尾秒数放慢画面和水声，最长 50 秒。旧集显式写的镜头未填速率仍按原速处理，超长保留真实尾帧。字幕和旁白不变。不会补播独立的 5 秒流水。
- build 输出的 story.json 已包含实际流水镜头，交给 QA 和渲染即可，不要再加 `outro`。直接编写的 Story 由 check、preview、render 和 QA 共用校验器展开，原文件不覆盖。
- EP08 校时版的“好了”从 298.767 秒开始淡入，流水和水声从 298.8 秒开始，304.4 秒结束。新集按自己的旁白定位，不要复制这些秒数。

## 新集从旁白生成时间轴

已完成的 v1 JSON 可以直接沿用。新集可先用以下命令创建目录，再将旁白工具的真实输出接入。没有联网合成或收费调用。

```sh
npm run story:plan -- init ep09
# 准备好下方两个文件以及素材后执行
npm run story:plan -- build ep09
```

|位置|内容|
|---|---|
|episodes/ep09/plan.json|确认过的原稿和镜头顺序。init 默认首镜 fx 为 1、固定流水片尾及 v2 quality，重复初始化不会覆盖文件|
|episodes/ep09/speech.json|最终音轨对应的真实字、词或短语时间戳。build 自动生成字幕下标，无需填 cue|
|public/episodes/ep09/|媒体文件，JSON 路径仍从 public 内开始|
|out/ep09/build-随机串/|每次新建。story.json 可预览，alignment.json 供 QA，reference.json 固化原稿与本次镜头计划，timeline.json 列出实际可播帧数及定格风险|

项目输入、素材和输出默认不提交。交接时一并移交。已有批准的分镜仍应使用独立原始快照做 QA，自动生成的 reference.json 只能核对生成后发生的更改。

plan.json 固定流水片尾示例

```json
{
  "text": "月薪8000元，年薪96000元，低于10万门槛。好了，这里是财富认知局，我们下期见。",
  "audioSrc": "episodes/ep09/voice.wav",
  "quality": {"alignmentSrc":"episodes/ep09/alignment-primary.json","independentAlignmentSrc":"episodes/ep09/alignment-independent.json"},
  "durationInSeconds": 11,
  "protect": ["月薪", "年薪"],
  "hot": [{"word":"10万","color":"#FFD23F"}],
  "scenes": [
    {"type":"micro","src":"episodes/ep09/01.mp4","fx":1},
    {"type":"image","src":"episodes/ep09/02.jpg","unit":2}
  ],
  "outro": "water",
  "chapters": []
}
```

speech.json 示例。以下时间只说明格式，不能直接用于其他配音。

```json
{
  "source":"tts",
  "audioSha256":"替换为最终旁白的 SHA256",
  "provenance":{"engine":"实际使用的 TTS 或强制对齐工具","runId":"实际运行 ID"},
  "units":[
    {"start":0.2,"end":1.4,"text":"月薪8000元"},
    {"start":1.6,"end":3.5,"text":"年薪96000元"},
    {"start":4,"end":5.9,"text":"低于10万门槛"},
    {"start":6,"end":8,"text":"好了，这里是财富认知局"},
    {"start":8,"end":9.2,"text":"我们下期见"}
  ]
}
```

- 必填 text、audioSrc、scenes 和独立 speech.json。使用 tts 或 forced，绝对秒数须包含混音偏移。可用 `sha256sum public/episodes/ep09/voice.wav` 获取音轨指纹。不得复制字幕导出的 SRT 充当实际配音时间。音频指纹或原稿不匹配即停止，不能为了让它通过而把 10 万改成 96000。
- 自动正文只在真实单元之间断开，结合中文分词、标点、停顿和长度选择边界。数字、常用量词、外卖、燃气、实实在在、protect 列表和 hot 词受保护。不要在数字内加空白。超过 12 字且无法安全拆分时补更细时间戳。小数或数字间的冒号在旧版会被隐藏，自动生成会要求人工确认。需要毛笔字或特殊动画时编辑本次生成的 story.json，沿用下文规则和原文。
- scenes 只填 type、src 和可选 fx、motion、volume、unit，不填 start。unit 为首个语音单元的零基下标，用来钉住转折点，首幕从 0 秒开始。没指定的切点按同一锚点区间内的实测视频帧数和图片权重（每张 150 帧）分配，取相邻字幕边界，不重排、不删镜、不改变语速。边界不足时指定更多有效 unit 或补细时间戳。
- 上例在 6 秒切入流水，9.2 秒结束。没有 outro 时，durationInSeconds 默认取音轨时长按帧取整。旧式独立片尾如 `"tail": {"start":9.2,"type":"video","src":"episodes/ep09/water.mp4"}` 需要移除 outro，必须给 start，不能与旁白重叠。chapters、brand、notice、showRec 可沿用。超过 3 秒的定格提示 LONG_HOLD，非零 fx 短于 3.3 秒提示 SHORT_FX。检查 build 打印的 QA 命令和预览，人工确认后再渲染。

回归命令为 `npm run story:plan:test` 和 `npm run story:test -- --render --glass`。后者使用合成短片核对源声没有叠加，并检查延帧期间的字幕与音轨。

## 时间和字段

全片用绝对秒数，可带小数。边界统一 Math.round(秒 × 30)，含起帧、不含结束帧。按实际配音时间戳切句，禁止平均分时间。每轨按起点升序，每段至少一帧，不越界、不同轨可以重叠。同轨允许首尾相接。字幕和章节可留空档、跨镜头，到 end 自动消失。未知字段、互斥字段、null 和类型错误会被拒绝。

|顶层字段|必填与类型|用途和默认值|
|---|---|---|
|version|必填数字|新集 2；旧集兼容 1|
|quality|v2 必填对象|双对齐证据、断句审核与冻结门禁；见第10节|
|outro|可选字符串|仅支持 `water`，按上文固定流水片尾规则跟随收尾口播，省略则不追加|
|durationInSeconds|必填数字|1/30 至 86400 秒，决定总帧数|
|scenes|必填非空数组|首幕 start 必须为 0，到下幕起点或片尾|
|subtitles|必填数组|正文和毛笔字共用，纯画面填 []|
|chapters|可选数组|默认 []，独立小标题|
|audioSrc|v2 必填，v1 可选字符串|最终旁白 WAV/MP3/M4A，从零开始，默认无。自行对齐时长，超出片尾裁掉，短了留静音|
|brand|可选单行 1–12 字|默认 财富认知局，自动加 @|
|notice|可选单行 1–40 字|默认 本内容为个人观点，仅供参考　｜　独立思考，理性判断|
|showRec|可选布尔值|默认 true，左上角录制标识|
|sceneStyle|可选对象|新集建议 `{"shadeOpacity":0.65,"continuousBackground":true}`，恢复更透明的原渐变蒙层；v2 缺省强度 0.65，v1 缺省 1|
|subtitleLayout|可选对象|本集全局字幕位置，支持 body/hook/brush/chapter 四种角色的 x/y 坐标|

### 场景 scenes[]

每幕必填 start 数字、type 枚举、src 字符串。不填 end。预检要求横屏、无旋转、宽高至少 1920×1080、精确 16:9、方形像素（未声明按方形处理）。画面 cover 铺满，主体放在中央文字区之外。不要把小图改后缀冒充高清图。

|type|适用素材|规则|
|---|---|---|
|image|静态 JPG/JPEG/PNG，封面、插画、证据图|默认缓慢缩放。对比图、截图用 motion 为 off|
|micro|微动 MP4/MOV/WebM，如窗帘、流水、呼吸|从头原速播放，短幕裁掉多余部分，长幕冻结真实尾帧|
|video|普通实拍、动作镜头|容器和时长规则同 micro，镜头自带运动可用 off|

视频预检识别 H.264、HEVC、VP8、VP9、AV1，优先 MP4/H.264，实际解码还取决于环境。只选主画面，建议单视频流、单音轨、零起点。只允许视频传 volume 数字 0–1，默认 0 静音，正值要求音轨。若旁白已混环境声，保持默认以免叠音。源声随视频截止，冻结段静音，整片 audioSrc 继续播放。全局音轨若已混入环境声，需在交付前自行对齐。禁止循环。Story 的 micro / video 可带 playbackRate 数字 0.1–1，省略为 1。制作时普通分镜保持原速，流水模板由程序填写此字段。工具读取解码帧时间戳，优先用视频流时长，缺失时用最后帧间隔估算结束点，时长除以播放速率后按 30 fps 向上取整。需要补时才将最后一帧解码成 PNG。原片与 PNG 共用同一幕时钟，运镜不重启。

可选 motion 适用于所有无转场场景。auto 默认按幕序奇数先推近、偶数先拉远，1 至 1.08 倍，每 15 秒折返。in 或 out 在整幕走完一次 1 到 1.08 倍或反向。pan 固定 1.04 倍，水平从 −16 到 +16 px。off 固定 1 倍。

可选数字 fx 默认 0 全屏。image、micro、video 均可用 0、1、2、3、5。非零时不要写 motion，沿用玻璃组件自带缩放与展开。1 从右滑入、2 从左滑入、3 从下滑入、5 透视旋入，适合换章。仅 image 另支持 6 左右拼合、7 四角拼图、8 六条百叶翻入，适合开场。没有 4。入场约 0.9 秒，前景通常在 2.4–3.3 秒铺满，短幕会提前展开，建议留满 3.5 秒。快速切句时保留 0。

## 对白、金句和章节怎么选

三种事件都必须有 type、start、end、text。text 非空单行，按 Unicode 码点计数，标点也计入上限。不自动折行，过长就按意群拆成多个有独立时间的事件。下面时长是编辑建议，校验只要求至少一帧。

|位置和角色|何时用|样式和组合|
|---|---|---|
|subtitles 中 body|口播、解释、举例、引语、数字、风险、提问、行动提示。建议 4–10 字、1.2–3 秒，上限 12 字|新集 v2 默认画面中央单行（中心 y=540 px），开头钩子也居中；v1 缺省正文 y=830 px；开场钩子用 `position: "center"` 指定，可加 anim 和 hot，不传 brush|
|subtitles 中 brush|开场题眼、情绪转折、结尾金句。建议 2–4 字、1–2 秒，上限 6 字|取代当句正文，可加 brush 对象，禁止 hot 和 anim。连续叙述或金额细节用正文|
|chapters 中 chapter|章节序号、话题导航、跨句分组。建议 3–10 字、3–8 秒，上限 14 字|顶部居中 y=62 px，思源宋体系列 Noto Serif SC Black 900、52 px 金字、半透明黑底，直接切换，保留标点。四个必填字段，可加 position 调位置；可和正文或毛笔字同时出现|

从底到顶依次为画面及暗角、章节、正文或毛笔、顶部声明渐变、REC、移动水印。声明高 52 px、26 px 无衬线白字，渐变覆盖顶部 230 px。REC 在 (43,76)，红点呼吸。水印 36 px 白色无衬线，沿边缘每 120 秒一圈。给画面自身的文字留出这些区域。无需章节就省略 chapters，无需字幕就留出时间空档。

### 正文动画和高亮

位置统一由 JSON 管理，坐标使用 1920×1080 画布的文字中心点，x 从左向右，y 从上向下。支持全局默认和逐条覆盖。正文、毛笔字、章节都可以用 `position`，不需要改组件代码。

```json
{
  "subtitleLayout": {
    "body": {"x": 960, "y": 540},
    "hook": {"x": 960, "y": 540},
    "brush": {"x": 960, "y": 540},
    "chapter": {"x": 960, "y": 98}
  }
}
```

|逐条 position|含义|
|---|---|
|省略|使用本集角色默认值，未配置全局时 v2 正文 y=540，v1 正文 y=830，其余角色沿用上面的坐标|
|`"center"`|居中（正文钩子使用 subtitleLayout.hook，其他角色固定 960,540）|
|`"lower"`|靠下（正文使用 subtitleLayout.body（未指定时 960,830），其他角色固定 960,830；全局 body 居中时，要强制靠下可写 `{"x":960,"y":830}`）|
|`"upper"`|靠上（正文/毛笔字 960,240；章节 960,98）|
|`{"x": 720, "y": 760}`|指定单条字幕中心；可只填 x 或 y，省略的轴继承角色默认|

全局的 body、hook、brush、chapter 可分别省略，也可只写 x 或 y。x 安全范围 240–1680；正文/毛笔/钩子 y 160–880；章节 y 98–980。位置越靠边，文字可用宽度越窄，组件自动收小防止超边，默认坐标仍保留原字号。注意抽查自定义位置是否挡人物、水印或章节，程序不会自动改动你的文案、时间、颜色或动效。旧版毛笔的 `brush.y` 保持兼容，优先于全局 brush.y，单条 position 再覆盖。开场钩子仍逐条明确写 `position: "center"`（可使用 hook 样式），正文也默认居中，不必切换 lower。新集采用更透明的原渐变：顶层 `sceneStyle: {"shadeOpacity":0.65,"continuousBackground":true}`。shadeOpacity 为原暗角层整体强度 0–1（0 完全取消，1 原强度；v2 缺省 0.65，原底部最大约 85% × 0.65 = 55%，v1 缺省 1）；continuousBackground 为 true 时，玻璃/拼合转场从首帧铺满背景，避免露出黑底。字体、描边、文字阴影和顶部声明不变；旧版 v1 缺省保持不变，已有 JSON 显式配置优先；按需将旧的 shadeOpacity:0 改为 0.65、正文 y:830 改为 540。显字检测按各条正文真实坐标取样，不固定在上下两处。plan.json 同样支持全局 subtitleLayout；逐条位置在生成后的 Story 中设置。

复用 CenterSubtitle 和 subtitleFit。正文默认中心 y=830（画面高度约 77%），保持单行，两边各留 120 px；毛笔字默认中心仍为 y=540，章节位置不变。移动水印底弧中央下移到约 y=1011，默认避让正文，QA 按每句的实际位置选择显字检测区域。字体保持 Noto Serif SC Black 900，米白 #fffdf6、2 px 深色描边和阴影，字距 2 px。去标点后按 ≤5、6–7、8–9、≥10 字选 166、147、128、112 px，再按含高亮宽度自动缩小。正文和毛笔字去掉这些标点后显示，不能只写标点。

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

#### 可选正文动效和演示时间表

只在 `type: "body"` 的单条字幕中设置 `anim`。不写仍用 fade，原六种时长固定。下表 12 种支持 `animFrames`，单位为 30 fps 下的整数帧，范围 6–24。给原六种、毛笔字或章节加此字段会报错。示例 [story.effects.example.json](story.effects.example.json) 每段 1.8 秒，用顶部章节标识效果名，静音演示不用于验收口播。

|演示起点（秒）|anim|默认帧 / 示例帧|适用语义与建议时长|
|---:|---|---:|---|
|0|focus|13 / 14|从虚到实，轻推近。平叙开题，1.2 秒以上|
|1.8|land|15 / 15|从上方落下后轻回弹。落定一个判断，1.3 秒以上|
|3.6|wipe|14 / 16|从左到右依次擦出。展开清单，1.4 秒以上，句末数字急读时避开|
|5.4|words|16 / 19|按词组分批上浮。递进列举，1.6 秒以上，快语速慎用|
|7.2|open|12 / 15|从中间向两侧揭开。短问句、悬念，1.3 秒以上|
|9|gather|14 / 16|拉开的字距逐渐收拢。多项汇总，1.3 秒以上|
|10.8|flip|13 / 15|整行轻翻回正。观点反转，1.3 秒以上|
|12.6|alternate|12 / 14|相邻字上下交错归位。对比短句，1.2 秒以上，避免长串数字|
|14.4|lead|14 / 17|先显热词再补全句。先给结论，1.5 秒以上，不提前泄露悬念|
|16.2|underline|20 / 21|热词下方同色短线展开再收回。金额、门槛，1.7 秒以上|
|18|glint|22 / 21|热字依次泛光、轻抬。单个重点，1.9 秒左右，避免整行高亮|
|19.8|rule|20 / 21|整句下方金线展开后消隐。段末金句，1.7 秒以上|

```json
{"type":"body","start":1.2,"end":3.2,"text":"先留足10万元","anim":"underline","animFrames":18,"hot":[{"word":"10万元","color":"#ffda63"}]}
```

- 实际帧数 N = round(end × 30) − round(start × 30)。新动效入场最多 floor(0.4 × N) 帧，截短时 QA 提示 ANIM_LIMIT。N 小于 18 时仅淡入 min(3, floor(N / 4)) 帧，零帧直接显示。时间短时先核实语音边界，勿拉长或平移字幕来容纳动效。
- words 使用运行环境的中文 Intl.Segmenter 按词分组，合并连续热字和常用阿拉伯数字算式、单位。分词与浏览器词典有关，交付时固定浏览器版本。分组仅控制入场顺序，不代表逐词发音时间。单组 words 或未命中热词的 lead、underline、glint 改为最多 4 帧淡入。以上简化会提示 ANIM_FALLBACK。字体、排版、hot 放大与颜色沿用原规则。
- 建议连续解释用 fade，换角度时选一次 flip，关键金额用 underline，段末选 rule。每组只强调一个重点，隔几句再用强动作，避免连用擦入和逐词。快速对白可选 focus 配 6 帧，先看样片。所有选择由 JSON 明写，项目不会轮换、随机挑选或改写原字幕。
- 当前演示样片中 wipe、words、lead 分别在约 0.33、0.37、0.27 秒达到下文的显字参考阈值。这里刻意放慢以展示过程。对白紧密时可以把 animFrames 设为 6–8，重新测量。如有疑义优先使用不遮字的强调。

```sh
npm run story -- check story.effects.example.json
npm run story -- preview story.effects.example.json out/effects.mp4 0 21.6
npm run story:qa -- story.effects.example.json --preview out/effects.mp4 --from 0
npm run cognition:test
```

#### 热词高亮

hot 是可选数组。省略时按旧全局规则匹配 global 和下列词，传 [] 完全关闭，传非空数组完全替换。匹配去标点后的连续字符串，大小写敏感，所有出现都放大到 1.42 倍，有重叠时后项覆盖重叠处颜色。显式词未命中会报错。字符串等同于只写 word 的对象。对象 word 必填，color 可省，默认 gold。gold 收益 #ffda63、red 警告 #ff7a66、cyan 时间机会 #7fd8d4、green 行动 #9ad98f，也可直接给 #RGB 或 #RRGGBB。

> 翻身 现金 十件事 投资 底气 干净 一小时 认知差 眼界 资产 负债 睡眠 复盘 复利 注意力 坚持 努力 维护 清晨 财商 心态 形象 环境 身体

#### 完整词语与语义高亮（新集必读）

高亮的目的不是让每条字幕都有颜色，而是让观众一眼看出当前句子最值得记住的意思。**先理解上下文，再选词；宁可不高亮，也不能为了凑字数或颜色截取无意义的文字。** 此规则适用于直接生成 Story JSON 和 plan/build 生成后交付的新集。既有已批准集不自动改写。

1. 先阅读完整原稿及前后句，按完整词语、成语、专有名词、金额或带单位的数字、核心短语判断重点。优先观点、结论、风险、行动、对比和有意义的数据，不要机械地按固定字数截取。
2. 每条 body 通常选 0–2 个最有意义的词或短语；同一重点只强调一次，避免重叠、重复和整句全部着色。没有明确重点、过渡语或仅有残缺词组时，必须显式写 `"hot":[]`。**不要省略 hot 来表示无高亮**，否则会触发旧默认匹配。
3. 每个 `hot[].word` 必须完整、连续地出现在当前字幕的显示文本中（按现有规则去除标点），并在上下文中构成自然、独立、有意义的语义单元。不要拆成语、复合词、数字及单位，不要跨句拼词，不要把相邻词的尾字和首字拼成新词。必要时选其他完整重点，或不高亮；禁止为了高亮更改正文、已对齐时间戳、镜头、动画或旁白。
4. 保留制作人指定的原有颜色及色板（例如 EP09 的八种 HEX），颜色只是表现，不决定选词。没有指定颜色时按现有语义配色规则选择，不为了轮换颜色而添加词。毛笔字和章节不使用 hot。
5. 使用 plan.json 时先只提供需要保护的完整重点词，利用 protect 保证必要词语不被拆；build 完成后逐句复核 story.json 的 body，并按语境明确写入每条 hot。全局词表命中不代表每次出现都需要高亮，同词在非重点句中可以关闭。

|字幕文字|错误高亮|合格高亮|
|---|---|---|
|在当下这个社会|下这个|不高亮（`[]`）|
|你冷漠无情|漠无情|冷漠无情|
|自己是雪中送炭|己是雪、雪中送|雪中送炭|
|对方感激涕零|感激涕|感激涕零|
|这些正规平台|正规平|正规平台|
|已经入不敷出|经入不|入不敷出|
|还款需要10万元|10万（有完整单位时）|10万元|

```json
{"type":"body","start":0,"end":1.8,"text":"已经入不敷出","hot":[{"word":"入不敷出","color":"#FF6B6B"}]}
```

```json
{"type":"body","start":1.8,"end":3,"text":"在当下这个社会","hot":[]}
```

**交付前语义验收（必做）：** 按字幕下标逐条读原句和上下文，检查是否存在不成词、跨词拼接、断数字单位、无意义虚词、重叠、重复或过密高亮；不合格就改为完整词或显式空数组，并确认原字幕 text、start、end、场景和其他字段未变。检查所有词均真实命中、颜色符合原格式，然后执行现有 `npm run story -- check 文件名`，抽看代表性样片。结构校验可以检查格式与命中，**目前不能证明词语语义完整或值得强调**；必须由生成者或审核者完成上述语义复核，不能以 check 通过代替语义验收。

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

## 渲染前 QA（按需运行）

在 Yuange-Remotion 目录内执行。QA 只读原稿、配置和素材，输出本地报告。完整 QA 报告仍为独立命令；但 v2 的 check/render 默认启用第10节硬门禁，不能跳过。不会上传视频、调用模型、变速或修改模板。

```sh
npm run story:qa -- story.example.json
npm run story:qa -- src/cognition/ep08-story.json --reference src/cognition/ep08-motion-props.json
npm run story:qa -- episode.json --reference original.json --alignment speech.json
npm run story:qa:test
```

### 先看结果，再决定是否渲染

每次新建 out/qa-随机串/。控制台和 round-N.txt 供人阅读，round-N.json 供程序读取。issues 数组的 code、location、severity、message、action 分别是问题编号、位置、等级、证据和下一步。数组下标从 0 开始，scenes[13] 是第 14 段。状态 ready（退出 0）表示所提供材料的必检项通过，仍要复核 warning。blocked（退出 1）需补资料或人工处理。exhausted（退出 2）表示三轮用尽。retry 只在中间轮出现。错误阻断，告警和 info 不阻断。

|检查步骤|如何验收|失败时只处理这一项|
|---|---|---|
|结构与文件|原 validate 和 prepare 校验，chapters 可为 []，合法 hex 包括 EP08 八色全部保留|INVALID 先修配置。MEDIA_UNKNOWN、AUDIO_UNKNOWN 或 FONT 按路径补真实文件，不能拿测试片代替|
|分镜和正文|提供 --reference 后核顺序、路径、起点、显式 fx、净文本。未提供时 textCompared 为 false，无原稿一致性结论|检查 FX_DRIFT、MISSING_SCENE、PATH、START、ORDER、EXTRA_SCENE、TEXT_DRIFT、NUMBER_DRIFT。FORMAT 仅提示格式差异|
|镜头时长|plan 每段列计划帧数、plannedSeconds、playSeconds、freezeSeconds。空值代表未知。静态图原速和定格均为 0|LONG_HOLD 超过 3 秒，先复核剪辑意图。短镜头自动裁切，勿循环|
|字幕可读性|SHORT 少于 12 帧，SPLIT_NUMBER 提示相邻数字或数字接万千百亿，SPLIT_WORD 提示跑外/卖、燃/气、实实在/在|这些仅为启发式告警。按录音人工复核，不猜语义或均分时长|
|音轨与语音|audio.seconds 检查音轨覆盖。配置 audioSrc 时还必须通过下方真实时间轴校验。无 audioSrc 时按无全局旁白处理，absent 不代表同步通过|AUDIO_SHORT 提示检查静音尾部。SYNC_UNVERIFIED 时补对齐文件。SPEECH_TEXT 或数字错配先核实实际说法|

视频复用渲染入口的 ffprobe 和末帧解码。计划帧数为 round(下一入点 × 30) − round(本幕入点 × 30)，末幕用片长。prepare 返回的 hold 是本幕运动画面的输出帧数，未调速时等于原速帧数，缺省表示播满本幕。定格秒数为 (计划帧数 − 运动画面帧数) / 30。画面和音轨总时长不能证明逐字同步。

### 原始快照和有意剪辑

--reference 接受旧版 scenes[].image、start、cues[].text，也接受如下独立快照。start 使用原始绝对秒数精确比较。text 是可选完整原稿，优先于 cues。若仅提供路径和时间则不核文案。durationInSeconds 可省，提供时它标记原片结束，之后新增的片尾只做媒体预检。需保护片尾自身的路径与入点时将它也列入快照并使用全片时长。

```json
{
  "durationInSeconds": 8,
  "scenes": [
    {"start": 0, "type": "image", "src": "episodes/ep08/01.jpg"},
    {"start": 3, "type": "micro", "src": "episodes/ep08/02.mp4"}
  ],
  "text": "月薪8000元，一年96000元，仍不到10万。"
}
```

按顺序拼接正文与毛笔字，忽略标点和空白，保留小数点、负号、百分号等。不换算中文数字。8000 × 12 = 96000 和 10 万门槛是两个不同概念。数字词检出不等于自动理解数值。只有剪辑已确认删掉某一镜头时才追加 `--cut 3`，可重复传入原始入点，每项写入报告。此标记不跳过文案检查。缩短一段应明确后续入点并更新审核过的快照，不能用删掉整段代替。

### 真实旁白时间轴

先从最终混音的 TTS 时间戳或实际语音强制对齐结果导出 speech.json。必须映射到最终混音的秒数，包含前置静音、剪辑和拼接偏移。只使用核实过的转写，不能把待检字幕照抄成识别结果。先跑一次 QA，确认 audio.src 是这份实际音轨，从报告取 audio.sha256 绑定文件。指纹只能证明文件对应关系，工具无法鉴别来源真伪。下面是格式示意，不能当 EP08 实测数据。

```json
{
  "source": "tts",
  "audioSha256": "替换为最终音频的64位SHA256",
  "units": [
    {"cue": 0, "start": 0.2, "end": 0.6, "text": "月薪"},
    {"cue": 0, "start": 0.6, "end": 1.3, "text": "8000元"},
    {"cue": 1, "start": 1.5, "end": 2.7, "text": "一年96000元"}
  ]
}
```

- 若只有机器识别的粗粒度时间，可用 source 为 asr 的同格式文件做诊断。报告会给出检测偏移和 lastDetection，保持 ASR_REVIEW、unverified 和 blocked，不允许自动改时，也不会把末词检测峰当作精确收音时间。
- 正式验收的 source 取 tts 或 forced。units 可按字、词、短语提供。每项必填 cue、start、end、text，时间递增、不可重叠，cue 为字幕数组下标，按非降序排列。实际有语音但无字幕填 null。跨两条字幕的短语必须回到原始对齐结果取得真实边界，不能按字数拆时间。
- 同一 cue 用首项起点和末项终点，拼接转写后逐句核字。SPEECH_EXTRA、SPEECH_MISSING、SPEECH_TEXT 标出漏词、多词或错字。sync.rows 保存每句的实际语音区间和字幕区间。偏移 = 字幕时间 − 语音时间，正值表示字幕晚。起止任一偏移绝对值超过 0.20 秒报 CUE_DRIFT。起点偏移中位数及末句与首句偏移差超过同样阈值，分别报 GLOBAL_OFFSET 和 CUMULATIVE_DRIFT。首末差仅为漂移指标，不证明变速。
- sync.narrationEnd 取最后一个语音单元的结束时间。postNarrationSeconds 是片长减该值。若语音到 306 秒、全片 311 秒，剩余 5 秒是无旁白区间，不要求转写水声。未提供有效对齐时显示 unverified，不能根据最后一句字幕推定旁白结束。verified 仅对应提交的转写与时间戳粒度。

### 分开检查口播偏差和入场延迟

```sh
npm run story -- preview episode.json out/end.mp4 299 6
npm run story:qa -- episode.json --alignment speech.json --preview out/end.mp4 --from 299
```

1. 先核对 `audioSrc` 的最终混音、独立转写和 SHA-256。每次更换片头音效、剪辑或混音后重新核对。缺时间戳报 SYNC_UNVERIFIED，指纹不符报 AUDIO_MISMATCH。旧 SRT、估算字速、ASR 峰值和总时长都不能验证准确发音边界。无 audioSrc 的静音演示不评口播。
2. 看 `sync.rows` 中口播与字幕的起止差。再看 `visual.rows` 的入场预算 entryBudgetFrames。没有样片也会按动效公式估算，旧动画入场超过半句时提示 SLOW_ENTRANCE，gold 只计主体入场。预算仅描述动画，不能用来推算语音时长。
3. 传入同一版配置刚渲染的本地 MP4 和对应全片起点秒。要求恒定 30 fps、16:9、最多 30 秒。每个片段单独执行，不与 --repair 或 --retime 同用。工具无法判断传入的视频是否对应这份配置。只检查完整落在样片内的正文，截断或未采样标为 not-sampled，毛笔字为 unsupported。
4. `measurement: "contrast"` 表示在实际画面中测到显字参考点 contrastTime。视频缩放至 480×270，取中央 440×96 灰度区。以倒数第二帧亮度至少 165 且比首帧增加至少 65 的像素为参照，保留 100 个至区域 38% 的样本。连续两帧至少 65% 的参考像素达到亮度增量的 60% 时取第一帧。少于 5 帧、样本不足或没有连续命中记为 unknown，提示 VISUAL_UNKNOWN。整段无可测结果提示 NO_VISUAL_SAMPLE。
5. cueDelay 为显字参考点减按帧取整的字幕起点，voiceDelta 为显字参考点减该句语音参考起点，单位秒，缺依据为 null。前者超过 0.20 秒或后者绝对值超过 0.20 秒提示 VISUAL_LAG。source 为 asr 时差值也只能用于排查。背景运动、切镜、高亮、逐词和低对比度会干扰检测，画面指标无法证明每个字已可读。警告不更改字幕或同步状态。
6. 交付时保存配置、混音指纹、独立时间轴和对应样片的报告。口播必须核字并通过真实时间轴检查。若时间正确但显字偏迟，只复核该句入场，可在确认后缩短新动画。画面结果未知、偏差过大或断词时逐帧复听，复检修改点及相邻两句。仅凭 QA 无阻断项不能宣布全片同步。

### 有界纠错与接续

```sh
npm run story:qa -- episode.json --reference original.json --alignment speech.json --repair
npm run story:qa -- episode.json --reference original.json --alignment speech.json --retime
npm run story:qa -- episode.json --reference original.json --alignment speech.json --resume out/qa-XXXXXX/round-1.json
```

- 默认只报告。--repair 仅从可信快照恢复明确缺失的 type、src、start。旧快照无 type 时需人工补齐。--retime 要求原稿比对通过、实际音轨指纹相符、每句转写一一匹配且存在超阈值时间误差，按对应语音起止重设字幕时间。两项可并用。均不改正文、高亮、动画、章节、音轨、已有镜头和片尾。新增镜头可能影响后续按幕序交替的默认运镜方向，需预览。
- 每轮保存报告，后续轮另存 round-N-attempt.json，仅复检 ready 才另写 candidate.json。最多三轮，缺素材、存在未授权差异、语义不明或阻断项未减少就停。失败的 attempt 不能当成验收通过。核对候选后显式执行 `npm run story -- render out/qa-XXXXXX/candidate.json out/episode.mp4`。
- --resume 指向本人上轮未经修改的 JSON 报告，仍要传入本次原稿、时间轴及删镜参数。结构和可访问性每次复核，按文件路径、inode、大小、变更时间、计划帧数和工具版本复用成功预检。只改字幕不会重解码未变视频。原稿、断句和同步按各自输入变化复算，未知素材重试。显式修复首次检查忽略外部缓存，后续轮复用本次结果。更换 ffmpeg 或怀疑缓存时省略 --resume。

### EP08 实例复核

#### 新片头混音的独立候选

运行 `node tools/ep08-sync-test.cjs --refturn`，最后一行给出新建的 `out/ep08-refturn-随机串/refturn-candidate.json`。脚本先执行历史回归，再核实当前混音和候选的 SHA-256，只把已校时版本的 audioSrc 指向实测新版。输出保留原首镜、高亮、口播数字、原速流水和 304.4 秒终点。不会改写任何已批准文件。命令开头的历史识别结果和 `--export` 的旧证据只适用于旧混音。

本次复核使用的项目音轨为 `cognition/ep08-audio-water-tail-refturn.mp3`，SHA-256 为 `8071dc4efdde893d1fc60800708abbbb917b7c9d7c0e5b6aba2c47b4e30fe237`。新版文件与提供的完整 MP3 逐字节相同，解码 PCM 也相同。两轮本地识别使用同一模型家族的 SenseVoice 与 WSYue-ASR，按有序文本匹配 220 句，保留 60 毫秒量化的首峰和末峰。两轮都支持开头与门槛的 10 万、年薪的 96000。以下数据来自新混音的独立复核，运行上述导出命令不会重新识别。

|指标|原配置|候选|
|---|---:|---:|
|起点偏移中位数 A / B|+413 / +420 毫秒|−40 / −27 毫秒|
|起点偏差绝对值超过 200 毫秒的句数 A / B|171 / 173|0 / 0|
|末句起点，首字检测峰为 303.48 秒|304.28 秒|303.433 秒|
|“如果这条视频对你有帮助”显字参考点距首峰|+1.007 秒|+0.173 秒|
|“请点赞关注”显字参考点距首峰|+0.980 秒|+0.147 秒|

对照样片从 299 秒开始，原版 180 帧，候选 162 帧。两段解码音频相对于各自参考混音，整段和首尾各 1.5 秒的互相关峰均在 0 个采样点。两个例句的淡入仍分别占约 0.20 和 0.17 秒。原末句未完整落在对照样片内，候选末句显字参考点为 303.567 秒。保留旧样式，未根据亮度测量再调时。

**验收仍为 blocked / unverified**。优先复听 59 条，含 30 条转写差异、4 条两轮首峰差超过 60 毫秒、33 条尾部差超过 200 毫秒，分类有重叠。全部 220 条仍需与这份混音对应的 TTS 或经核实的强制对齐证据。不要复用旧报告、按字数拆时间或给旧数据换指纹。复核包内两份 asr 文件仅供诊断。

#### 历史分镜快照

以下命令在有完整 Git 历史时可复核两个版本，生成全新临时目录，不覆盖当前配置。预期两次都是 blocked。仓库中缺少匹配该混音的真实语音时间轴。

```sh
mkdir -p out
run=$(mktemp -d out/review-XXXXXX)
git show 6919c1c:Yuange-Remotion/src/cognition/ep08-story.json > "$run/older.json"
git show a9697bf:Yuange-Remotion/src/cognition/ep08-story.json > "$run/newer.json"
npm run story:qa -- "$run/older.json" --reference src/cognition/ep08-motion-props.json
npm run story:qa -- "$run/newer.json" --reference src/cognition/ep08-motion-props.json
```

|快照|原 17 段中未见的入点（秒）|实测原速和尾帧|
|---|---|---|
|6919c1c，14 段正文加片尾|261.55、280.62、299.57|第 14 段 243.27 至 306，计划 62.73 秒，原速 5 秒，定格 57.73 秒|
|a9697bf，13 段正文加片尾|243.27、261.55、280.62、299.57|第 13 段 231.67 至 306，计划 74.33 秒，原速 5 秒，定格 69.33 秒|

两版的水流片尾均为 306 至 311 秒。与原稿相比，开头和门槛处的 10 万分别被写成九万六或 96000。两个位置都应人工对照旁白。分镜是否有意省略需制作人确认，以上记录不授权改动任何一集。

## 交给另一个 AI

> 阅读 Yuange-Remotion/STORY.md（尤其第10节）、AGENTS.md 和 story.custom.example.json。根据我提供的真实时间戳、授权素材清单及最终旁白生成一份 version 2 JSON，附两份实际独立对齐证据；旧版仅用于原样复现已有集数。缺时长、文件名或时间戳先向我索取，不编造。按绝对秒给 scenes 写 start、type、src，迁移时保留原有 fx，尤其是首幕 fx 1。静态图保持默认轻推拉，需静止才写 off。微动 micro、实拍 video 原速，禁止循环变速。subtitles 逐句写 type、start、end、text，平叙 body（新集默认画面中央），开场钩子/重点句 body 加 `"position":"center"`（同组一致）；全局位置用 `subtitleLayout`，单条 body/brush/chapter 可按需加 `position` 预设或 `{"x":...,"y":...}`，金句可用 brush 替换当句，热词只标正文，保留给定 hex，严格遵守上文“完整词语与语义高亮”：先理解前后文，每句只选 0–2 个完整关键语义单元，无重点明确写 `"hot":[]`，禁止截词和机械凑字；交付前逐句审核所有 hot，不能只检查字符串命中。章节另放 chapters 用 chapter，允许跨幕。按意群拆短句，同轨不重叠。财富认知局新集有“好了，这里是财富认知局”时，顶层写 `"outro":"water"`，让“好了”从正文字幕开头起，确保最后一条 end 覆盖完整尾音。只填正文分镜，不重复添加流水或独立尾巴。旧集已展开的收尾镜头原样保留。已有 anim 原样保留。只在指定时选新动效，快句先保可读性。交付时按最终旁白与两份独立时间戳核字、核对 SHA256，按需标注 sfx 并回填真实授权音源；抽样测显字延迟，缺可靠对齐不得出片，不能拿 SRT 或字数估时充当口播时间。遵守字段白名单、可选覆盖及默认模板；执行 npm run story -- check 文件名，修正所有报错并通过真实预览和成片听审再交付。

## 10. 新版可配置模板 v2（新项目必须遵守；旧版保留）

**财富认知局默认模板不变。** 现有 v1 JSON、旧成片、字体、位置、高亮、18 种字幕动画、转场、流水收尾均保持原样；新字段均为可选覆盖，不填时视觉/声音保持原规则。新一期制作应交付 v2 JSON，而不是用 v1 绕开验收。独立素材仍须使用 public/ 相对路径，不写绝对路径、网络 URL、私钥或未授权素材。示例 `story.custom.example.json` 是完整的**结构示例**，其中 demo 路径和音频时间需替换为实际文件及实测时间，不是已具备真实语音证据的可发布成片。

### 10.1 Agent 分工及交付顺序（必须执行）

1. **文案 Agent**：交付定稿、标题、章节标题和关键词。文本和数字不得被音效、排版或配音 Agent 随意改写。
2. **配音 Agent**：先生成最终单独旁白 `audioSrc`，再获取真实 TTS 时间戳或使用强制对齐工具。按真实词/语句边界拆成字幕，不按总时长比例分配，不伪造 `source: "forced"`。保留原始测量结果与音频 SHA256。
3. **独立复核 Agent**：对同一最终旁白，使用另一套强制对齐工具重新测量，不复制主对齐 JSON，不拿字幕已有时间假装语音时间。遇到不确定的 ASR、口误、数字不一致先复听修正；纯 ASR 结果不能冒充强制对齐。保存第二份独立证据。
4. **分镜/字幕 Agent**：根据最终语音分配场景、断句、正文/毛笔/章节角色、可选位置与样式；高亮必须完整词语或完整关键短语，每句 0–2 个，正文显式写 `hot: []` 表示不高亮。不得拆词凑长度。素材不够就补镜；不要把微动倒回、强制加速或长时间冻帧来糊弄。
5. **音效 Agent**：根据字幕/章节 `sfx` 的语义标签和描述选合法可用于视频的音效；另存独立音轨文件并回填 `src`、触发偏移、必要时裁剪时长和音量，记录素材来源/授权于制作记录。**不要把同一音效预先混进旁白再交给渲染器重复播放。** 换配音必须重新对齐；只换独立音效不影响旁白指纹。
6. **渲染 Agent**：读取本规范和示例，使用 `npm run story -- check input.json`，通过后才允许 `render`；先做少量预览，校验最终画面、听清旁白和所有重点音效，检查字幕入场是否慢于说话、换镜与收尾。最终 `npm run story:qa -- ...` 仍用于报告与可视抽查。若任何硬门禁报错，退回对应 Agent 修复，不准降低门槛、删掉 quality、改回 v1 或用比例时间戳规避。

### 10.2 字幕/章节音效（可扩展，不固定声音文件）

在任意正文、毛笔字、章节字幕添加 `sfx` 数组（0–3 项）。不填或空数组默认无音效；允许不同字幕使用同一音效文件。音效是独立于旁白和画面原声音的非循环轨道。推荐音效只用在少量真正需要提示的地方。

| 字段 | 规则 | 默认 |
|---|---|---|
| `id` | 小写英文标识，1–48 字符，可自定义，如 `soft_follow` | 必填 |
| `description` | 具体声质、用途，单行≤120字；自定义 id 必填 | 标准标签可省 |
| `src` | public/内 WAV/MP3/M4A/OGG 文件，相对路径；策划阶段可暂缺，但渲染/预检必须有可读音轨 | 无 |
| `offset` | 相对该字幕实际时间起点的延迟，秒，触发需在该字幕结束前 | 0 |
| `volume` | 0–0.5，建议 0.08–0.22，绝非百分比 | 0.18 |
| `duration` | 裁剪播放前 N 秒，1/30–8 秒；不能超过素材和片尾 | 播放整个音效（≤8秒且不越片尾） |

推荐 10 个语义标识（**不是固定音源，也不是自动强制生成**）：

| ID | 场景 | 声音方向 |
|---|---|---|
| impact | 开头钩子、反转、关键结论 | 低沉短促、克制 |
| whoosh | 过渡、章节切换 | 轻微气流，不压人声 |
| brush | 毛笔标题、观点落版 | 一笔落纸、厚重但短 |
| tick | 数字跳动、枚举 | 短促清晰 |
| cash | 钱、收入、存款 | 轻微金属/纸币声，非夸张赌场感 |
| reveal | 揭晓结果、前后对比 | 短上扬空气声 |
| warning | 风险或错误 | 低调提示，非刺耳警报 |
| ding | 关键知识点 | 清脆单次提示 |
| click | 点赞/按钮 | 轻点击 |
| follow | 关注/片尾提示 | 克制清晰的提示音，避免卡通 |

例：配音 Agent 按“点赞加关注”实际读音决定 `offset`，以下仅为结构示意，不可直接当真实时间戳。
```json
{"type":"body","text":"点赞加关注","start":120.2,"end":121.6,"hot":[],
 "sfx":[{"id":"click","description":"点赞时轻点击","offset":0,"volume":0.12,"src":"episodes/ep11/sfx/click.wav"},
        {"id":"follow","description":"关注时清脆克制的提示音","offset":0.68,"volume":0.15,"src":"episodes/ep11/sfx/follow.wav","duration":0.4}]}
```
允许用自定义 id 如 `paper_rustle`，必须写 description 和最终文件。默认不随动画类型自动响，不用静音占位逃过验收。音效与字幕共用 30fps 绝对时间，触发帧 = round((start+offset)×30)。音量乘全局 `audioMix.sfx`。

### 10.3 可选模板覆盖：字幕、运镜、转场、叠加、品牌、混音

- 字幕位置：沿用 §5 的 `subtitleLayout`、每句 `position`，新集普通正文、钩子和毛笔居中，小标题顶部；旧版与显式位置保持原样。顶层 `subtitleStyle` 支持 `body`、`hook`、`chapter`，单句正文/章节可写 `style`；优先级：旧默认 → body 或 chapter → 选择 center 的 hook → 单句 style。毛笔继续使用原 `brush` 参数（不是正文 style），保持毛笔画法。
- 正文字体 `font: "serif"|"sans"`（默认原衬线），`size` 20–200（自适应安全宽高后封顶），`color`、`highlightColor`、`strokeColor` HEX，`strokeWidth` 0–5，`shadowOpacity` 0–1，`weight` 400–900，`letterSpacing` 0–5。高亮指定颜色优先，highlightColor 仅覆盖默认金色。章标题支持 font/size/color/strokeColor/strokeWidth/shadowOpacity/weight/letterSpacing，字号范围 20–72，不支持高亮。既有 anim、animFrames、brush、hot 继续适用。
- 每幕 `camera`：仅用于 fx=0 或未指定 fx、motion 非 off 的镜头；`zoom` 1–1.35（1.10 表示最大 110%），`cycleSeconds` 1–90（auto/pan 的往返时长），`panX/panY` -1–1（安全范围比例），`focusX/focusY` 0–100（缩放锚点百分比）。默认原自动慢放大/缩小，显式 off 仍关闭。非零 fx 不能同时使用 camera；不能借运镜伪造真实人物微动。原素材时长、尾帧逻辑不变。
- 每幕 `transition: {"speed":1.2}`：仅非零 fx，speed 0.5–2；数字越大转场越快，默认 1，现有 fx 类型与顺序不变。此参数调入场/展开节奏，不改变素材播放速度。
- `overlays`：独立定时叠加层，`type` 支持 text / badge / number / bar（进度条型简易图表）；每项 start/end（绝对秒）和 text，x 160–1760、y 160–880（中心像素，默认960/380），color/background HEX，size 24–110，bar 的 value 为 0–100。叠加位于正文下层、品牌层下层，避免遮挡活跃字幕或人物；不支持任意 HTML/JS。纯文本或数字需要更复杂图表时先提供已确认静态素材作为镜头。点赞动画可先采用 badge + click/follow 音效。
- `branding`：showBrand/showNotice 布尔；watermarkOpacity 0–1、watermarkSize 16–64、watermarkTravel 5–120 秒/每段弧线（默认原 0.55/36/30）。`brand`、`notice`、`showRec` 原字段仍用。封面单独遵循 `COVER.md` 的 JSON 组件，不在视频字幕 JSON 混入封面。片尾仍用 `outro:"water"`；另做片尾时须去掉这个自动预设，显式配置最后场景及素材，禁止重复流水。
- 顶层 `audioMix`：voice（旁白增益）、scene（场景原声增益）、sfx（音效总增益）均 0–1，不填默认 1；既有 scene.volume 仍生效。可明确提供有权使用的背景轨 `background: {"src":"...","volume":0.12}`（0–0.35，默认 0.12，不循环，缺省无背景轨）。不要在已有混音的音频上重复叠加同一内容。默认保留原流水音量。合成后听审人声、背景、音效，并检查实际解码峰值；音量参数并不能等同于主观响度或保证无爆音。

### 10.4 强制双证据验收

新版 `version: 2` 必填 `audioSrc` 与 `quality`。旧 v1 仍可使用原流程；**新制作不得降级**。v1 若明确填写 quality 也启用新门禁。主对齐与独立证据是两个 public/ 内 JSON 文件：

```json
{"alignmentSrc":"episodes/ep11/alignment-primary.json",
 "independentAlignmentSrc":"episodes/ep11/alignment-independent.json",
 "maxHoldSeconds":3}
```

两份证据使用原 `story:qa` 对齐格式：`source`（主 TTS/forced、独立 forced），`audioSha256`（最终旁白精确字节 SHA256），`provenance`（真实引擎名称 `engine` 与实际独立运行编号 `runId`），`units`（每单元 `text/start/end/cue`，cue 为最终字幕 0 起下标，不可按比例制造）。独立文件必须不同、并采用不同测量工具及 runId。预检对两份证据分别检查漏词、多词、数字/文字准确性、字幕首尾差异（均≤0.2 秒）、首尾累积偏移、超出音频/成片、两次测量互差（≤0.2 秒）。**校验器验证提交的证据，不会凭空运行 Whisper，也不能证明填写的引擎名字是真的**；Agent 必须保存真的运行记录并在需要时复听，不得仅修改标签通过。

正文要求显式 0–2 个语义高亮、无则 []。中文分词检查仅为可重复的审查规则，不代表机器一定懂全部语义。误判时可用 `quality.reviewedBoundaries` 写明逐条复核依据：`{"cue":12,"kind":"highlight","word":"财富逻辑","reason":"原稿特指的完整概念，已人工核对"}`，或 kind=split（无 word）确认指定字幕的尾部断句。不得批量加无意义例外；未复核的疑似碎词拦截。视频冻结默认最多 3 秒（静图不算冻结）；必须先补镜，确需特意停顿可明确调整 maxHoldSeconds 0–15 并写制作理由。出片后测解码峰值，接近满幅（≥-0.1 dBFS）标记未验收并退出错误；它不能代替试听背景是否盖住人声。动画实际显字延迟仍需抽帧/人工试听验收。

### 10.5 指令和示例

- `story.custom.example.json`：新模板字段完整示范，替换全部 demo 资源及真实测量证据后才可出片。
- `npm run story:custom:test`：使用临时合成测试音和明确标为 TEST_ONLY 的模拟证据进行回归；这些不是生产时间戳。
- `npm run story -- check path/to/story.json`：硬门禁，未解析音效/缺文件/错轨/不匹配证据/过长尾帧等返回非零。
- `npm run story -- preview path/to/story.json out/preview.mp4 0 5`：短预览，预检仍开启。须检查入场、字词、音效触发、画面边缘。
- `npm run story -- render path/to/story.json out/final.mp4`：正式渲染，v2 合成后测音频峰值。只有命令成功且听审完成才标记验收通过。

`story:plan init` 默认生成包含 quality 的新版计划，编译时支持上述全局模板/场景字段；若 plan 提供 quality 则输出 v2（旧的没有 quality 的计划依旧输出 v1）。建议先让旧编译器从真实语音生成时间轴，在最终 story JSON 定稿后填写每字幕 sfx、style 并补上 v2 quality，保证证据 cue 与最终分页对应。不能通过另起绕过主脚本的方式直接渲染未验收 v2。
