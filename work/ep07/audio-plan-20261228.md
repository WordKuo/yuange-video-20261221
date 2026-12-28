# ep07 音频规划表 20261228

状态:音频先行预览。文案源=script-20261227.md(改写稿,非原视频逐字稿,assembly-manifest 已标注;原稿到位后同流程重出)。
微动核查(拉最新 f1d29de 后):14/14 齐,全部 1920x1080/5.0s;01-11、14 为24fps,12、13 为16fps(组装时统一帧率,勿直接拼接)。
配音:zh-CN-YunJianNeural,rate=+12%(默认实测约252字/分;+12%后全长67.1s,贴14x5s=70s画面;audio-cues 的350字/分会只剩约51s,与画面不贴,待定版确认)。段间留白0.35s,首句延迟0.08s,loudnorm I=-16/TP=-1.5,实测 mean -17.9dB max -1.7dB。
成品(下载):audio/ep07-voiceover-preview-20261228.mp3 (67.104s,1.61MB,192kbps);分段 audio/00-hook.mp3..08-tail.mp3。
BGM:未混入(无已授权曲目文件);按 audio-cues 选 Pixabay positive uplifting piano strings,组装时压在人声下 -18~-22dB,硬点句不盖人声。
SFX:未烘焙进人声轨;组装时加:首帧点击声(0.00s)+人声0.08s跟进,硬点句轻 ding。

|镜|画面|口播段|BGM|音效/硬点|
|---|---|---|---|---|
|01|工厂|00钩子前半:时间换钱只是过渡|激昂钢琴弦乐起|首帧点击,0.08s人声|
|02|厨房|00钩子后半+01攒种子钱|稳住|硬点:种子钱 ding|
|03|街道|02学技能前半|稳住|脚步/街声低混|
|04|农场|02学技能后半|稳住|—|
|05|车站|03小生意首收|渐快|硬点:第一笔 ding|
|06|银行|04被动收入前半|渐快|—|
|07|门廊|04被动收入后半|渐快转暖|—|
|08|工资外收入|05守现金流前半|明亮绽放|硬点:现金流 ding|
|09|车库租金账单|05守现金流后半|明亮|纸张轻响|
|10|银行守现金流|06不担保前半|明亮收|—|
|11|不替人担保|06不担保后半|收|硬点:不担保 ding|
|12|门廊陪家人|07挣够陪家人|温暖收尾|—|
|13|流水|08尾问:钱像水|温暖|流水低混|
|14|山水留白|尾问收束/留白|淡出|末尾留白1s|

待定:1)原视频逐字稿到位后重出定版;2)语速350字/分 vs 贴画面67s二选一;3)BGM选曲与授权截图;4)12/13镜16fps转24fps。

## 20261228 真曲分段版
成品:audio/ep07-audio-realbgm-sample-20261228.mp3(67.104s,1.61MB)。开头转折(钩子->第一章,10.05s)加咔嚓快门声;硬点 ding 保留。
分段真曲(Kevin MacLeod, incompetech.com, CC BY 4.0,发布需署名):
- 0.00-10.27 钩子:Inspired
- 10.27-26.07 第一二章:Wallpaper
- 26.07-40.62 第三四章:Carefree
- 40.62-48.10 第五章:Bright Wish
- 48.10-67.10 第六七章+尾:Clean Soul
段间0.8s交叉淡化,BGM侧链压低避让人声。署名文案:Music by Kevin MacLeod (incompetech.com), licensed under CC BY 4.0.

## 20261228 亢奋弦乐+ref-turn咔嚓版
成品:audio/ep07-audio-strings-kacha-20261228.mp3(67.104s,1.61MB,mean -18.1dB/max -1.6dB)。
咔嚓:第一帧0.00s全幅(ref-turn),配音0.08s紧跟;钩子转折10.05s再一记咔嚓。硬点轻叮保留。
BGM亢奋弦乐真曲(Kevin MacLeod,incompetech.com,CC BY 4.0):0-26.07 Prelude and Action;26.07-48.10 Heroic Age;48.10-67.10 Undaunted。段间1.2s交叉淡化,侧链压低避让人声。

## 20261228 小提琴亢奋+ref-turn原声版
成品:audio/ep07-audio-violin-refturn-20261228.mp3(67.104s,1.61MB,mean -18.1dB/max -1.7dB)。
咔嚓:用户提供的 audio/ref-turn.mp3 原声(1.306s),第一帧0.00s全幅,配音0.08s紧跟;钩子转折10.05s再用一次(0.7音量)。
BGM亢奋小提琴/弦乐真曲(Kevin MacLeod,incompetech.com,CC BY 4.0):0-26.07 Run Amok;26.07-48.10 Clash Defiant;48.10-67.10 Volatile Reaction。段间1.2s交叉淡化,侧链压低。

## 20261228 用户三首BGM版
成品:audio/ep07-audio-bgm-abc-20261228.mp3(67.104s,1.61MB,mean -18.4dB/max -1.7dB)。
BGM为用户提供三首(audio/bgm-user/bgm-a.mp3 118.6s / bgm-b.mp3 122.6s / bgm-c.mp3 115.2s),分段:0-26.07 A(音量0.50,原曲偏小已补),26.07-48.10 B(0.24),48.10-67.10 C(0.27);各从第5秒取,段间1.2s交叉淡化,侧链压低避让人声。
咔嚓:ref-turn.mp3原声第一帧0.00s全幅,配音0.08s紧跟;转折10.05s再用一次。硬点轻叮保留。
