# EP12 出片交接（2027-01-02）

- 正式配置：`ep12-story.json`（Story v2，直接交给仓库的 story CLI，不是带 story 包裹的 Remotion 临时 props）。
- 最终旁白：`ep12-voice-374.mp3`，用户第二次上传原件，76.944 秒，原速不变（未使用之前误发的114.576秒文件）；SHA256 `86769414f6475d5c84cdeb011833c59dc0fa7a98c890346a05666a04e78dff14`。
- 两份独立强制对齐文件：`alignment-primary.json`（Charsiu-js 0.2.0 Mandarin XLSR 音素 DTW）与 `alignment-independent.json`（Parseh zh Wav2Vec2 CTC/Viterbi）。基于同一最终旁白独立测量，主对齐按实测语音停顿分段。62 条字幕均有对应证据，两次首尾对齐互差最大 0.133 秒，低于 0.2 秒门限。详见 `ep12-alignment-report.json`。另用 faster-whisper small 完整转写与 44–49.2、50.7–54 秒选段复查；机器听辨存在同音字，按上下文校正“赛道、赢面、尝尝、掀开看看、那坛好酒”等，不把 ASR 结果冒充强制对齐。
- 20 幕安排：首幕用户提供的巴菲特实拍从0秒至5秒原速完整播放，后续六条微动素材仍用当前仓库原件，全部分镜时长≤5秒，无连续重播、无需冻结尾帧。流水从74.4秒进入，原始0.25增益保留。正文和钩子居中，渐变蒙层强度0.65，首帧铺底连续。关键词按完整语义标注，短句用快速显字动画。
- 本期为账号对投资理念的归纳，而非巴菲特原话或原声。伯克希尔[1992 年股东信](https://www.berkshirehathaway.com/letters/1992.html)阐述的是少数正确决策并避免重大错误，并没有在这段文字承诺只做两件事即可致富；[1996 年股东信](https://www.berkshirehathaway.com/letters/1996.html)另谈长期持有与理性价格。保留已定旁白，画面明确标为账号观点归纳（非原话、原声）；若要改成严谨的逐字引用，须重新配音并重新对齐。实拍来源见 `01-footage-source.md`。

## 渲染前（从仓库根目录执行）

```sh
cd Yuange-Remotion
mkdir -p public/episodes/ep12
for n in 01 02 03 04 05 06 07; do
  cp "../work/ep12/${n}-motion-5s.mp4" "public/episodes/ep12/${n}.mp4"
done
cp ../work/ep12/ep12-voice-374.mp3 ../work/ep12/alignment-primary.json ../work/ep12/alignment-independent.json public/episodes/ep12/
npm run story -- check ../work/ep12/ep12-story.json
npm run story -- render ../work/ep12/ep12-story.json out/ep12.mp4
```

当前提交验证实际 Story CLI 的结构、双对齐、素材时长、冻结门禁；尚未生成和听审完整成片，渲染后仍需执行成片峰值与视听验收。禁止再用旧版 props 直接绕过预检。
