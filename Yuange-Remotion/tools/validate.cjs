const { waterAnchor, waterShot } = require("./water-outro.cjs");
const frame = (s) => Math.round(s * 30);
const hex = /^#(?:[\da-f]{3}|[\da-f]{6})$/i;
function check(ok, path, msg) {
  if (!ok) throw Error(path + " " + msg);
}
function fields(o, path, keys) {
  check(o && typeof o === "object" && !Array.isArray(o), path, "应为对象");
  for (const k of Object.keys(o))
    check(keys.split(" ").includes(k), path + "." + k, "未知或互斥字段");
}
function range(n, path, min, max) {
  check(
    Number.isFinite(n) && n >= min && n <= max,
    path,
    "应在 " + min + " 至 " + max + " 之间",
  );
}
function line(s, path, max) {
  check(
    typeof s === "string" &&
      s.trim() &&
      !/[\r\n\t]/.test(s) &&
      Array.from(s).length <= max,
    path,
    "需单行非空文本，最多 " + max + " 字",
  );
}
function asset(s, path, re) {
  check(
    typeof s === "string" &&
      /^[\p{L}\p{N}_.\/-]+$/u.test(s) &&
      !s.startsWith("public/") &&
      s.split("/").every((x) => x && !x.startsWith(".")) &&
      re.test(s),
    path,
    "需 public 内相对路径并匹配媒体格式",
  );
}
function validate(d) {
  fields(
    d,
    "root",
    "version durationInSeconds scenes subtitles chapters audioSrc brand notice showRec outro",
  );
  check(d.version === 1, "version", "仅支持 1");
  range(d.durationInSeconds, "durationInSeconds", 1 / 30, 86400);
  const end = frame(d.durationInSeconds);
  if ("audioSrc" in d) asset(d.audioSrc, "audioSrc", /\.(wav|mp3|m4a)$/i);
  if ("showRec" in d)
    check(typeof d.showRec === "boolean", "showRec", "需布尔值");
  if ("brand" in d) line(d.brand, "brand", 12);
  if ("notice" in d) line(d.notice, "notice", 40);
  for (const key of ["scenes", "subtitles", "chapters"]) {
    const a = key === "chapters" && d.chapters === undefined ? [] : d[key];
    check(
      Array.isArray(a) && (key !== "scenes" || a.length),
      key,
      "需数组，场景不可空",
    );
    let cursor = 0;
    a.forEach((x, i) => {
      const p = key + "[" + i + "]";
      const scene = key === "scenes",
        chapter = key === "chapters";
      fields(
        x,
        p,
        scene
          ? "start type src motion fx volume"
          : chapter
            ? "start end type text"
            : x?.type === "brush"
              ? "start end type text brush"
              : "start end type text anim hot",
      );
      range(x.start, p + ".start", 0, d.durationInSeconds);
      const f = frame(x.start);
      check(f >= cursor && f < end, p, "起点乱序、重叠或越界");
      if (scene) {
        check(i || x.start === 0, p, "首幕从 0 开始");
        cursor = f + 1;
        const image = x.type === "image";
        check(
          image || ["micro", "video"].includes(x.type),
          p + ".type",
          "需 image/micro/video",
        );
        asset(
          x.src,
          p + ".src",
          image ? /\.(png|jpe?g)$/i : /\.(mp4|mov|webm)$/i,
        );
        if ("volume" in x) {
          check(!image, p, "图片无声音");
          range(x.volume, p + ".volume", 0, 1);
        }
        if ("fx" in x)
          check(
            [0, 1, 2, 3, 5].includes(x.fx) ||
              (image && [6, 7, 8].includes(x.fx)),
            p + ".fx",
            "支持转场 0/1/2/3/5，图片另支持 6/7/8",
          );
        if ("motion" in x)
          check(
            !x.fx && ["auto", "off", "in", "out", "pan"].includes(x.motion),
            p + ".motion",
            "需 auto/off/in/out/pan，非零 fx 自带运镜",
          );
        return;
      }
      range(x.end, p + ".end", x.start, d.durationInSeconds);
      cursor = frame(x.end);
      check(cursor > f, p, "至少一帧");
      check(
        chapter ? x.type === "chapter" : ["body", "brush"].includes(x.type),
        p + ".type",
        "角色与轨道不匹配",
      );
      line(x.text, p + ".text", chapter ? 14 : x.type === "brush" ? 6 : 12);
      if (chapter) return;
      const clean = x.text.replace(
        /[，。！？、；：,.!?;:"'“”‘’《》【】（）()…—·]/g,
        "",
      );
      check(clean.trim(), p, "去标点后为空");
      if (x.type === "brush") {
        if ("brush" in x) {
          const b = x.brush;
          fields(
            b,
            p + ".brush",
            "size y angle weight strokeHeight enter red gold",
          );
          for (const [k, [min, max]] of Object.entries({
            size: [100, 360],
            y: [500, 600],
            angle: [-4, 4],
            weight: [0, 0.06],
            strokeHeight: [0.1, 1],
            enter: [0, 1],
          }))
            if (k in b) range(b[k], p + ".brush." + k, min, max);
          if ("red" in b)
            check(
              b.red === false || (hex.test(b.red) && typeof b.red === "string"),
              p + ".brush.red",
              "需 hex 或 false",
            );
          if ("gold" in b)
            check(
              Array.isArray(b.gold) &&
                b.gold.length === 5 &&
                b.gold.every((c) => typeof c === "string" && hex.test(c)),
              p + ".brush.gold",
              "需五个 hex",
            );
        }
        return;
      }
      if ("anim" in x)
        check(
          ["smash", "left", "right", "fade", "gold", "chars"].includes(x.anim),
          p + ".anim",
          "未知动画",
        );
      if ("hot" in x) {
        check(Array.isArray(x.hot), p + ".hot", "需数组");
        x.hot.forEach((h, j) => {
          const q = p + ".hot[" + j + "]";
          if (typeof h !== "string") {
            fields(h, q, "word color");
            if ("color" in h)
              check(
                typeof h.color === "string" &&
                  (["gold", "red", "cyan", "green"].includes(h.color) ||
                    hex.test(h.color)),
                q,
                "未知颜色",
              );
          }
          const w = typeof h === "string" ? h : h.word;
          line(w, q, 12);
          check(clean.includes(w), q, "未命中去标点后的文本");
        });
      }
    });
  }
  if ("outro" in d) {
    const { outro, ...story } = d;
    check(outro === "water", "outro", "仅支持 water");
    const index = waterAnchor(d.subtitles, d.scenes);
    const cue = d.subtitles[index];
    check(cue.type === "body", "outro", "“好了”应使用正文字幕");
    // CenterSubtitle starts transparent. Switch picture and sound on the first visible frame.
    const startFrame = frame(cue.start) + 1;
    check(frame(cue.end) > startFrame, "outro", "“好了”至少需两帧");
    check(
      frame(d.scenes.at(-1).start) < startFrame,
      "outro",
      "收尾区间内已有镜头，请只保留正文镜头",
    );
    return validate({
      ...story,
      durationInSeconds: d.subtitles.at(-1).end,
      scenes: [...d.scenes, waterShot(startFrame / 30)],
    });
  }
  return d;
}
module.exports = { validate, frame, asset, fields };
