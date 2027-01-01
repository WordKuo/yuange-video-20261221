#!/usr/bin/env python3
"""ep11: 7 micro-motion scenes + flowing-water outro.
Subtitles aligned to the real attached dubbing (ep11-sample.mp3, 36.576s)
via faster-whisper small word/segment timestamps, text corrected by hand.
No SFX in this pass (added last, per instruction)."""
import hashlib, json, shutil, subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
EP = ROOT / "Yuange-Remotion/episodes/ep11"
PUB = ROOT / "Yuange-Remotion/public/episodes/ep11"
EP.mkdir(parents=True, exist_ok=True); PUB.mkdir(parents=True, exist_ok=True)

# (start, end, text) from ASR on the real dubbing; boundaries cross-checked
# with two runs (with/without prompt), agreement within 0.02s.
UNITS = [
 (0.40, 1.82, "真正会赚钱的人"),
 (1.82, 2.68, "敢得罪这三种人"),
 (2.68, 4.46, "你越不好意思拒绝"),
 (4.46, 5.76, "越容易把自己的时间赔进去"),
 (5.76, 7.50, "第一种拉你凑热闹的人"),
 (7.50, 8.76, "一句就差你了"),
 (8.76, 10.34, "你连自己的计划都推了"),
 (10.34, 11.66, "第二种总把你当"),
 (11.66, 12.48, "免费劳动力的人"),
 (12.48, 13.98, "第三种半夜还找你"),
 (13.98, 14.64, "倒苦水的人"),
 (14.64, 16.16, "你以为积累人脉"),
 (16.16, 17.08, "其实是在透支自己"),
 (17.08, 18.50, "真正聪明的人"),
 (18.50, 19.16, "不是认识的人多"),
 (19.16, 20.66, "而是知道谁值得交往"),
 (20.66, 21.86, "不是所有人"),
 (21.86, 22.76, "都值得走近你的生活"),
 (22.76, 24.82, "圈子越干净脑子越清醒"),
 (24.82, 26.88, "少凑热闹少掺烂摊子"),
 (26.88, 27.82, "把剩下的时间"),
 (27.82, 29.34, "用来赚钱读书锻炼"),
 (29.34, 31.00, "才是对自己最好的投资"),
 (31.00, 32.00, "这三种人"),
 (32.00, 33.08, "你最难拒绝哪一种"),
 (33.08, 34.46, "这里是财富认知局"),
 (34.46, 35.32, "我们下期再见"),
]
AUDIO_DUR = 36.576
# scene -> first speech unit it covers (7 micro scenes, then water outro)
SCENE_UNITS = [0, 4, 7, 11, 16, 19, 23]

for i in range(1, 8):
    # 01-03: crop 1680x945 from top-left to drop the bottom-right Jimeng logo
    # (keeps the AI生成 label), scale back to 1920x1080; also fixes SAR 351:352.
    vf = "crop=1680:945:0:0,scale=1920:1080:flags=lanczos,setsar=1" if i <= 3 else "setsar=1"
    subprocess.run(["ffmpeg","-v","error","-y","-i",str(ROOT / f"work/ep11/0{i}-motion-5s.mp4"),"-vf",vf,"-c:v","libx264","-crf","18","-pix_fmt","yuv420p","-c:a","copy",str(PUB / f"0{i}-motion-5s.mp4")],check=True)
audio = PUB / "ep11-sample.mp3"
src_audio = ROOT / "work/ep11/incoming/ep11-sample.mp3"
if src_audio.exists(): shutil.copy(src_audio, audio)
sha = hashlib.sha256(audio.read_bytes()).hexdigest()

speech = {
    "source": "forced",  # faster-whisper-small timestamps on real dubbing, hand-corrected
    "audioSha256": sha,
    "units": [{"start": s, "end": e, "text": t} for s, e, t in UNITS],
}
(EP / "speech.json").write_text(json.dumps(speech, ensure_ascii=False, indent=2) + "\n")

plan = {
    "audioSrc": "episodes/ep11/ep11-sample.mp3",
    "outro": "water",
    "chapters": [],
    "brand": "财富认知局",
    "notice": "观点分享，仅供参考",
    "showRec": True,
    "sceneStyle": {"shadeOpacity": 0, "continuousBackground": True},
    "subtitleLayout": {"body": {"x": 960, "y": 540}, "hook": {"x": 960, "y": 540}},  # all ep11 subtitles centered
    "text": "".join(t for _, _, t in UNITS),
    "protect": ["真正会赚钱的人", "不好意思拒绝", "免费劳动力", "倒苦水", "积累人脉", "透支自己", "圈子越干净", "财富认知局"],
    "hot": [
        {"word": "敢得罪", "color": "#FFD23F"},
        {"word": "凑热闹", "color": "#FFD23F"},
        {"word": "免费劳动力", "color": "#FFD23F"},
        {"word": "倒苦水", "color": "#FFD23F"},
        {"word": "透支自己", "color": "#FFD23F"},
        {"word": "圈子越干净", "color": "#FFD23F"},
        {"word": "最好的投资", "color": "#FFD23F"},
    ],
    "scenes": [
        {"type": "micro", "fx": i % 2, "src": f"episodes/ep11/0{i+1}-motion-5s.mp4", "unit": u}
        for i, u in enumerate(SCENE_UNITS)
    ],
}
(EP / "plan.json").write_text(json.dumps(plan, ensure_ascii=False, indent=2) + "\n")
print("plan+speech written, audio sha", sha[:12], "units", len(UNITS))
