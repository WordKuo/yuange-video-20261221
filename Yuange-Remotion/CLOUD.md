# 给云电脑的交接说明

解压后进入含 package.json 的目录。推荐 Node.js 22 LTS，使用 npm ci 按锁文件安装。Linux 云主机应具备 Chrome Headless Shell 所需系统库。首次安装需要 npm 和浏览器下载网络。音频、图片和时间戳请不要放到 src 里。

## 用原始七段示例检查工程

```sh
npm ci
npm run check
node prepare.cjs
npm run dark
npm run paper
```

两条视频分别在 out/demo.mp4、out/paper.mp4。默认 1080×1920，30 fps，28 秒。示例只有提示音，不是正式配音。Gallery 用于单独检查其他卡片。

## 用 A 版配音出片

把配音放在 public/voice.wav，按 timings.json 字段准备真实的 A.json。每个舞台对应一句，顺序和 example.json 中 scenes 一致。若是真实逐字数据，先按分镜合成句级起止毫秒。若文案不同，请同步更新 scenes 的标题和卡片内容。默认演示波形为模拟，可将采样振幅写入 wave.amplitudes。

```sh
node prepare.cjs example.json A.json voice.wav dark
npx remotion render DemoDark out/A-dark.mp4 --props=episode.generated.json
node prepare.cjs example.json A.json voice.wav paper
npx remotion render DemoPaper out/A-paper.mp4 --props=episode.generated.json
```

两次准备会覆盖生成的中间配置，不会修改输入文件。若用 mp3，把示例中的 voice.wav 一并替换成实际文件名。内存有限可在 render 命令末尾加 --concurrency=2。出片前重点核对字幕与停顿、画面主标题、价格及发布成功提示是否符合实际。
