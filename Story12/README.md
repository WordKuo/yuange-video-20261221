# 财富认知局 · Story12 · 十二镜横屏模板

双击 Story12.html，用 Chrome 打开已打包的离线样片。点击章节可定位，空格播放或暂停。全屏时点击画面控制播放，按 Esc 退出。无需 npm 安装。模板用原生 HTML 和浏览器时间轴，未依赖 HyperFrames CLI 或 Remotion。

## 交给 Muse
1. 在副本中替换 assets/01.jpg 至 12.jpg。横图建议 1920×1080，中心留出标题区域。示例照片来源见 SOURCES.txt。
2. 修改 episode.js。start 和 cues 中的时间都是全片秒数，第一镜从 0 开始，按时间递增，最后填写 duration。lead 和 key 为标题两部分，建议合计不超过 12 个汉字。字幕中出现 key 时自动强调。inset 为中央清晰画框，full 为全幅逐字，red 为闪白与红字整句放大。
3. 如有全片旁白，把 voice 设置为 assets/voice.mp3。建议事先制作好深沉男声并校准到 -14 LUFS，长度与 duration 一致。模板不做语音合成或响度归一化。波形在无配音时为示意。有配音时用浏览器频谱，音效开关只控制转场和落字。
4. 运行 node pack.cjs 重新生成 Story12.html，双击验证。直接打开 index.html 可预览源码版本，浏览器对本地音频有权限限制，优先用单文件。调试时暂停后调用 window.seekTo(6.5) 按秒定位。
5. 需要录屏时先全屏再按空格。单文件会内嵌图片和配音，请勿把带私人素材的版本公开上传。

首镜默认使用城市照片推镜。animatedIntro 保持 false 即可。

品牌与章节可在 episode.js 的 brand、notice、nodes 中修改。四个节点分别从第 1、4、7、10 镜开始，点击节点跳转。
