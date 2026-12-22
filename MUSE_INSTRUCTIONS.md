# 给 Muse 或接手模型的素材替换说明

在仓库的 Yuange-Remotion 目录下操作。当前为 EpisodeHorizontal 横屏界面审样版，七章均有独立版式。请从最新版示例复制配置，保留两条 dataSmash 记录。请保留原示例、竖屏和 React 源码。只处理获授权的素材，不上传私人文件。

## 最快换脸流程

1. 创建 public/episodes/01/，把人物素材放进去。复制 horizontal/episode.example.json 为 horizontal/01.local.json，保留完整七章。
2. 在副本中修改以下顶层字段。以下为局部示例，按实际文件名填写。路径从 public/ 内开始，不写绝对路径。只有头像照片也能替换，照片不会自动对口型。

```json
{
  "hostSrc": "episodes/01/face.jpg",
  "beforeSrc": "episodes/01/before.jpg",
  "afterSrc": "episodes/01/after.jpg",
  "beforeLabel": "原图",
  "afterLabel": "处理后",
  "compareTitle": "人物细节对比",
  "audio": "episodes/01/voice.wav",
  "overlays": [
    {"type":"hostCircle","startMs":0,"endMs":6000,"position":"bottomLeft"},
    {"type":"dataSmash","startMs":8000,"endMs":12000,"value":693},
    {"type":"dataSmash","startMs":12000,"endMs":16000,"value":3},
    {"type":"hostCircle","startMs":114000,"endMs":120000,"src":"episodes/01/end.mp4"}
  ]
}
```

3. 按实际需求填字段。没有配音就保留空字符串。对比素材必须成对填写，左右均按原比例完整显示，无额外模糊。尽量使用相同画幅和人脸尺度。仅替换圆窗时，两张对比图仍是示例。
4. 在 Yuange-Remotion 目录执行下列命令。全新环境先按 README 安装依赖。

```sh
node horizontal/check.cjs horizontal/01.local.json
npm run check
npm run studio -- --props=horizontal/01.local.json
```

选 EpisodeHorizontal，查看第 90、750、2190、3450 帧。普通 npm run studio 加载内置示例。只交付界面时无需渲染视频。

## 素材与时间规则

| 作用 | 填写位置 | 播放规则 |
|---|---|---|
| 圆窗 | 顶层 hostSrc | 照片或全片同步视频，按全片时间取帧。280px 圆窗，裁切位置横向 50%、纵向 25%，保留头顶空间。 |
| 独立短片 | overlays 中单个 hostCircle 的 src | 优先于 hostSrc。每次出镜从该短片第 0 秒播放，适合开头、转场和结尾分别录制。每次 3–6 秒。两种来源都空则隐藏。 |
| 录屏或截图 | 对应 chapters 条目的 screenSrc | 覆盖本章主体，保留章节条、字幕及圆窗。视频从章首播放，完整显示。清空可恢复榜单、对比等内置布局。 |
| 对比素材 | 顶层 beforeSrc / afterSrc | 只在 image 章生效。该章 screenSrc 应留空。视频从章首同步播放。 |
| 配音 | 顶层 audio | 单个 WAV 或 MP3，从全片开头播放。其他视频均静音，不自动抽取声音、生成配音或同步口型。 |
| 字幕 | 顶层 cues | 全片毫秒，含起点不含终点。每条含 startMs、endMs、text、keywords。无强调词填 []。按真实时间戳拆短句。 |
| 榜单 | 顶层 rows | 1–4 行，按分数降序提供。每行 title、score、trend。trend 为 0–100 数组。正式数据缺失时填 [] 留白。 |
| 开场 | 顶层 headline | 两个短字符串，分别为白字与金字。 |

优先用浏览器可解码的 H.264 MP4、PNG、JPG。短片需覆盖指定时段。全片固定 120 秒，30fps。示例时间仅用于定位。换掉模拟内容后再将 isExample 设为 false，手工检查音画同步、榜单、文字长度和来源。校验脚本只查配置和本地路径，无法验证口型或媒体时长。

public/episodes/ 和 horizontal/*.local.json 已加入 Git 忽略。它们仍可能被 Studio、本地预览或打包工具读取。不得把含真人素材的构建目录部署到公开地址。向其他模型提供文件时使用私有工作区。

## 四个新增章节

- 数据复盘。stats 两项的 src 放作品封面或数据截图，9∶16 竖图，审样时留空显示中性占位。overlays 中两项 dataSmash.value 依次为第一、二条播放量。换数字时同步改 cues 文案。示例数字不代表限流结论。
- 配音。sound.tracks 两项分别填 label、note、amplitudes（0–1 振幅数组，可留空数组）。switchAtMs 相对本章开始，默认 12000。波形只负责显示，实际 A/B 试听须事先混入全片 audio。未准备好真实波形时不要把模拟波形当分析结果。
- 发布。publish.src 填脱敏截图或录屏可保留左侧三项 steps。若要整页录屏，用 publish 章的 screenSrc，优先级更高。界面不会操作发布。
- 总结。summary 章 segments 先 bill 后 checklist，时间相对章首。bill.rows 填四项名称与金额，paidAmount 为模拟实付。四条 items 为截图清单。审样时账单标注模拟报价，正式版请填真实支出。
- 真实素材接入时保留旧版副本，新建配置。若从三章旧配置迁移，复制旧数据到新版模板对应字段，保留新增章节参数和两条数字叠加。彻底替换示例内容后再关闭 isExample。

## 动效与真实素材

画面对比从并排切到叠放扫线，再回到并排。可在配置顶层加 `"compareFocus":{"x":0.5,"y":0.42,"scale":1.45}`。x 和 y 是对比面板内的归一化缩放中心（0–1），两侧使用同一位置；scale 取 1–2，设为 1 关闭放大。请预先对齐脸部并使用相同画幅，不会自动检测或跟踪人物。第 84 秒适合检查滑动对比。

榜单中的模拟鼠标、焦点框以及发布页勾选仅适用于内置界面。替换 screenSrc 会保留章节入退场，隐藏模板指针；替换 publish.src 也会关闭模拟勾选。波形动画使用输入振幅，未对音频做分析。离线 HTML 为独立示例快照，替换 JSON 后请在 Studio 中查看。

## V5 审样和正式素材

- 默认 isExample 和 showExampleLabels 均为 true，显示带标识的示例内容。保留这份模板，用副本接入真实素材。
- 只把 showExampleLabels 设为 false 可检查缺失项。此时如 isExample 仍为 true，榜单、波形、账单保留缺素材提示，避免把演示数据误当真实数据。
- 正式交付前请逐项替换封面、播放数字、榜单和趋势、波形、对比素材、发布录屏、账单与字幕，再把两个开关都设为 false。正式模式下没有头像就不显示圆窗。缺少第二章封面、第五章对比或第六章截图时显示补料提示，也可给对应章节提供 screenSrc。
- 开关无法判断数据真假。不要只隐藏标签就发布。请检查字幕中的示例字样和示例金额是否已替换。独立 HTML 只用于审样，真实配置请使用 Studio。
