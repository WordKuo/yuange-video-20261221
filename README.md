# 源哥搞 AI · 2026-12-21 视频工程

## V5 横屏预览

[查看全部静帧](Yuange-Remotion/previews/) · [下载离线交互预览](https://raw.githubusercontent.com/WordKuo/yuange-video-20261221/main/Yuange-Remotion/previews/interactive.html) · [素材接入指南](MUSE_INSTRUCTIONS.md)

GitHub 文件页不会播放 HTML。请将交互预览保存为 interactive.html，再用电脑浏览器打开。以下为示例素材。

![七章横屏界面总览](Yuange-Remotion/previews/overview.png)

## 工程目录

- [Remotion 组件库](Yuange-Remotion/README.md) 包含两套主题、时间轴、音效生成和导出工具。进入 Yuange-Remotion 后按说明安装依赖。
- [HyperFrames 演示](work/demo_run/index.html) 包含九组画面、GSAP 和生成脚本。从仓库根目录执行 `node work/demo_run/build.cjs` 可重新生成页面。个人录音和混音未归档，带声音预览需自行补入 work/demo_run/assets/mix.wav。
- hf、localhf 为原 Mac 环境的辅助脚本，依赖本地浏览器及 CLI 路径。未改动的第三方参考工程见 [FredTalk](https://github.com/njrhts2kvv-star/FredTalk)。
