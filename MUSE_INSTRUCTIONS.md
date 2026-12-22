# 给 Muse 或接手模型的素材替换说明

在仓库的 Yuange-Remotion 目录下操作。当前为 EpisodeHorizontal 横屏界面审样版，已有开场、选题、画面对比。其余四章可以通过 screenSrc 显示整段录屏或图片，留空时仍为待确认版式。请保留原示例、竖屏和 React 源码。只处理获授权的素材，不上传私人文件。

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
| 圆窗 | 顶层 hostSrc | 照片或全片同步视频，按全片时间取帧。320px 圆形居中裁切，脸留在中心。 |
| 独立短片 | overlays 中单个 hostCircle 的 src | 优先于 hostSrc。每次出镜从该短片第 0 秒播放，适合开头、转场和结尾分别录制。每次 3–6 秒。两种来源都空则隐藏。 |
| 录屏或截图 | 对应 chapters 条目的 screenSrc | 覆盖本章主体，保留章节条、字幕及圆窗。视频从章首播放，完整显示。清空可恢复榜单、对比等内置布局。 |
| 对比素材 | 顶层 beforeSrc / afterSrc | 只在 image 章生效。该章 screenSrc 应留空。视频从章首同步播放。 |
| 配音 | 顶层 audio | 单个 WAV 或 MP3，从全片开头播放。其他视频均静音，不自动抽取声音、生成配音或同步口型。 |
| 字幕 | 顶层 cues | 全片毫秒，含起点不含终点。每条含 startMs、endMs、text、keywords。无强调词填 []。按真实时间戳拆短句。 |
| 榜单 | 顶层 rows | 1–4 行，按分数降序提供。每行 title、score、trend。trend 为 0–100 数组。正式数据缺失时填 [] 留白。 |
| 开场 | 顶层 headline | 两个短字符串，分别为白字与金字。 |

优先用浏览器可解码的 H.264 MP4、PNG、JPG。短片需覆盖指定时段。全片固定 120 秒，30fps。示例时间仅用于定位。换掉模拟内容后再将 isExample 设为 false，手工检查音画同步、榜单、文字长度和来源。校验脚本只查配置和本地路径，无法验证口型或媒体时长。

public/episodes/ 和 horizontal/*.local.json 已加入 Git 忽略。它们仍可能被 Studio、本地预览或打包工具读取。不得把含真人素材的构建目录部署到公开地址。向其他模型提供文件时使用私有工作区。
