# Story 工具的 TypeScript 迁移

第一阶段保留原有命令、JSON v1、旧集配置和 CommonJS 导出。浏览器端继续由 Remotion 打包，命令行端只使用项目锁定的 TypeScript。没有新增安装依赖。基线提交为 `aa0c384`。

## 如何运行

在 Yuange-Remotion 内按锁文件执行 `npm ci`，需要 FFmpeg、ffprobe 和渲染用的 Chromium。推荐 Node 22 LTS 或 24。Node 22.12 无需开启实验性 TS 支持。不要直接调用 `node tools/story-core/validate.ts`。Node 20 及以下未列入本项目支持范围。

```sh
npm run check
node node_modules/typescript/bin/tsc -p tsconfig.story.json --noEmit
npm run story -- check story.example.json
npm run story:qa -- story.water.example.json --reference story.water.example.json
npm run story -- preview story.water.example.json out/check-water.mp4 1.7 1.4
npm run story:test
npm run story:plan:test
npm run story:qa:test
npm run cognition:test
npm run ep07:test
node tools/ep08-sync-test.cjs
```

`npm run check` 对 src 和 tools/story-core 同时做 strict 检查。第二条命令独立检查 Node16 模块解析和 CommonJS 发射所需的类型条件。Node16 是 TypeScript 的模块解析模式，不代表项目支持 Node 16。

首次从 CJS 加载时，`tools/story-core.cjs` 调用本地 tsc，在 `node_modules/.cache/yuange-story/` 下按源码、配置、编译器版本和桥接文件摘要生成 CommonJS。构建成功后原子发布，失败不会回退到旧代码。需要该目录可写，勿把缓存随项目提交。相同版本再次启动时复用产物。QA 缓存指纹包含同一版本，校验逻辑发生变化会重新检查。测试和脚本仍可直接 require 旧路径。新增核心源码放在 tools/story-core 目录直属的 .ts 文件中，若引入其他源目录，也要将它们加入桥接文件的缓存输入。

## 已迁移

|位置|职责与兼容方式|
|---|---|
|src/cognition/story-types.ts|从 JsonStory.tsx 抽出 StoryInput、Story、ShotSpec、Shot 和 ReadyShot。复用 types.ts 的字幕、笔刷、动画和高亮类型。原组件继续导出 Story 与 StoryInput|
|tools/story-core/validate.ts|接收 unknown，逐层检查字段、素材路径、时间、互斥项和热词。校验通过返回 Story。tools/validate.cjs 仅转发|
|tools/story-core/water-outro.ts|唯一收尾口播定位、流水素材与音量。tools/water-outro.cjs 仅转发|
|tools/story-core/planning.ts|真实语音单元分页、保护词、数字、分镜排程。tools/story-plan.cjs 继续导出 paginate、schedule 和 compile|

## 其余 JS 与 CJS

迁移前此项目受版本控制的 JS 系列文件共 20 个，均为 CJS。原 20 个路径全部保留，另增一个 CJS 编译桥。没有独立 .js 或 .mjs 文件。

|保留文件|原因与后续顺序|
|---|---|
|tools/story.cjs、tools/story-plan.cjs、tools/story-qa.cjs|包含进程调用、文件读写、媒体解码、临时目录和退出码。分镜编排的纯逻辑已抽出。保留命令边界，最后再收窄为参数解析和调度|
|tools/story-compare.cjs、tools/story-sync.cjs|下阶段优先统一快照、对齐数据、问题报告类型，再迁移文本比较、缺镜检测与对齐检查，保留语音真值门槛|
|tools/story-test.cjs、tools/story-output-test.cjs、tools/story-plan-test.cjs、tools/story-qa-test.cjs|以旧消费者身份验证真实 CJS 入口、错误消息、导出和媒体输出。保留独立对照|
|tools/cognition-qa.cjs、tools/cognition-test.cjs、tools/ep07.cjs、tools/ep07-test.cjs、tools/ep08-sync-test.cjs|旧集和候选片专用的生成、资产与历史证据核验，单独按集迁移|
|prepare.cjs、tools/export.cjs、horizontal/check.cjs、horizontal/states.cjs|其他版式的准备、导出与状态测试，使用不同数据格式或加载方式，后续按版式处理|

## 对等性验收

story-plan-test.cjs 保存迁移前的分页、分镜、错误消息和接口快照。story-test.cjs 校验流水预设和 EP08 手写配置相等。EP08 历史识别结果只绑定当时的音轨，不能作为后续新混音已逐字同步的证据。

跨版本比对时，对两个版本分别用上述 preview 命令输出不同文件名。对每个文件执行以下两条命令，比对视频的每帧校验值和解码音频的摘要，保持同一操作系统、字体、浏览器和编码工具版本。不要仅比较文件时长。

```sh
ffmpeg -v error -i out/check-water.mp4 -map 0:v -f framemd5 -
ffmpeg -v error -i out/check-water.mp4 -map 0:a -c:a pcm_s16le -f hash -
```
