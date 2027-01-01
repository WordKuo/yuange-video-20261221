import { soundKinds } from "../../src/cognition/customization";
import { isAnim, isEffect } from "../../src/cognition/subtitle-motion";
import { waterAnchor, waterShot } from "./water-outro";
import type { Story, StoryInput } from "../../src/cognition/story-types";
type JsonObject = Record<string, unknown>;
const list = (x: unknown): x is unknown[] => Array.isArray(x);
const includes = (values: readonly unknown[], value: unknown) =>
  values.includes(value);

export const frame = (s: number) => Math.round(s * 30);
const hex = /^#(?:[\da-f]{3}|[\da-f]{6})$/i;
function check(ok: unknown, path: string, msg: string): asserts ok {
  if (!ok) throw Error(path + " " + msg);
}
export function fields(
  o: unknown,
  path: string,
  keys: string,
): asserts o is JsonObject {
  check(o && typeof o === "object" && !Array.isArray(o), path, "应为对象");
  for (const k of Object.keys(o))
    check(keys.split(" ").includes(k), path + "." + k, "未知或互斥字段");
}
function range(
  n: unknown,
  path: string,
  min: number,
  max: number,
): asserts n is number {
  check(
    typeof n === "number" && Number.isFinite(n) && n >= min && n <= max,
    path,
    "应在 " + min + " 至 " + max + " 之间",
  );
}
function line(s: unknown, path: string, max: number): asserts s is string {
  check(
    typeof s === "string" &&
      s.trim() &&
      !/[\r\n\t]/.test(s) &&
      Array.from(s).length <= max,
    path,
    "需单行非空文本，最多 " + max + " 字",
  );
}
export function asset(
  s: unknown,
  path: string,
  re: RegExp,
): asserts s is string {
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
function anchor(value: unknown, path: string, role: string) {
  fields(value, path, "x y");
  check("x" in value || "y" in value, path, "至少填写 x 或 y");
  if ("x" in value) range(value.x, path + ".x", 240, 1680);
  if ("y" in value) range(value.y, path + ".y", role === "chapter" ? 98 : 160, role === "chapter" ? 980 : 880);
}
function position(value: unknown, path: string, role: string) {
  if (typeof value === "string")
    check(includes(["center", "lower", "upper"], value), path, "支持 center/lower/upper 或坐标对象");
  else anchor(value, path, role);
}
function optionalRange(v: JsonObject, p: string, k: string, min: number, max: number) {
  if (k in v) range(v[k],p+"."+k,min,max);
}
function color(v: JsonObject,p:string,k:string) {
  if (k in v) check(typeof v[k]==="string" && /^#(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i.test(v[k] as string),p+"."+k,"需 HEX 颜色");
}
function textStyle(v: unknown, p:string, role:string) {
  fields(v,p,role==="chapter" ? "font size color strokeColor strokeWidth shadowOpacity weight letterSpacing" : "font size color highlightColor strokeColor strokeWidth shadowOpacity weight letterSpacing");
  if ("font" in v) check(includes(["serif","sans"],v.font),p+".font","需 serif/sans");
  optionalRange(v,p,"size",20,role==="chapter"?72:200); optionalRange(v,p,"strokeWidth",0,5);
  optionalRange(v,p,"shadowOpacity",0,1); optionalRange(v,p,"weight",400,900);
  optionalRange(v,p,"letterSpacing",0,5);
  for (const k of ["color","highlightColor","strokeColor"]) color(v,p,k);
}
function effects(v: unknown,p:string,start:number,end:number,duration:number) {
  check(list(v)&&v.length<=3,p,"音效数组，每句最多3个");
  v.forEach((e,i)=>{
    const q=p+"["+i+"]"; fields(e,q,"id description src offset volume duration");
    check(typeof e.id==="string"&&/^[a-z][a-z0-9_-]{0,47}$/.test(e.id),q+".id","需标准标签或自定义英文 ID");
    if ("description" in e) line(e.description,q+".description",120);
    if (!includes(soundKinds,e.id)) check(typeof e.description==="string"&&e.description.trim(),q+".description","自定义音效必须说明用途");
    if ("src" in e) asset(e.src,q+".src",/\.(wav|mp3|m4a|ogg)$/i);
    optionalRange(e,q,"offset",0,end-start);
    const t=start+((e.offset as number|undefined)??0);
    check(frame(t)<frame(end),q+".offset","触发必须落在字幕内");
    optionalRange(e,q,"volume",0,.5); optionalRange(e,q,"duration",1/30,8);
    if ("duration" in e) check(frame(t+Number(e.duration))<=frame(duration),q+".duration","音效不得超出片尾");
  });
}
function checkInput(d: unknown): asserts d is StoryInput {
  fields(
    d,
    "root",
    "version durationInSeconds scenes subtitles chapters audioSrc brand notice showRec outro speechEnd subtitleLayout subtitleStyle sceneStyle audioMix branding overlays quality",
  );
  check(d.version === 1 || d.version === 2, "version", "支持旧版1与新版2");
  range(d.durationInSeconds, "durationInSeconds", 1 / 30, 86400);
  const duration = d.durationInSeconds;
  const end = frame(duration);
  if ("audioSrc" in d) asset(d.audioSrc, "audioSrc", /\.(wav|mp3|m4a)$/i);
  if ("showRec" in d)
    check(typeof d.showRec === "boolean", "showRec", "需布尔值");
  if ("brand" in d) line(d.brand, "brand", 12);
  if ("notice" in d) line(d.notice, "notice", 40);
  if ("subtitleLayout" in d) {
    fields(d.subtitleLayout, "subtitleLayout", "body hook brush chapter");
    for (const [role, value] of Object.entries(d.subtitleLayout))
      anchor(value, "subtitleLayout." + role, role);
  }
  if (d.version===2) check("quality" in d && "audioSrc" in d,"quality","新版必须提供最终旁白及两份真实对齐证据");
  if ("quality" in d) {
    fields(d.quality,"quality","alignmentSrc independentAlignmentSrc maxHoldSeconds reviewedBoundaries");
    asset(d.quality.alignmentSrc,"quality.alignmentSrc",/\.json$/i);
    asset(d.quality.independentAlignmentSrc,"quality.independentAlignmentSrc",/\.json$/i);
    check(d.quality.alignmentSrc!==d.quality.independentAlignmentSrc,"quality","需独立证据文件");
    optionalRange(d.quality,"quality","maxHoldSeconds",0,15);
    check("audioSrc" in d,"quality","需要最终旁白");
    if ("reviewedBoundaries" in d.quality) {
      check(list(d.quality.reviewedBoundaries)&&d.quality.reviewedBoundaries.length<=200,"quality.reviewedBoundaries","需数组");
      d.quality.reviewedBoundaries.forEach((b,i)=>{
        const p="quality.reviewedBoundaries["+i+"]"; fields(b,p,"cue kind word reason");
        check(Number.isInteger(b.cue)&&Number(b.cue)>=0&&list(d.subtitles)&&Number(b.cue)<d.subtitles.length,p+".cue","字幕下标无效");
        check(includes(["split","highlight"],b.kind),p+".kind","需 split/highlight");
        if(b.kind==="highlight") line(b.word,p+".word",12);else check(!("word" in b),p+".word","仅 highlight 可带 word");
        line(b.reason,p+".reason",120);
      });
    }
  }
  if ("subtitleStyle" in d) {
    fields(d.subtitleStyle,"subtitleStyle","body hook chapter");
    for(const [role,v] of Object.entries(d.subtitleStyle)) textStyle(v,"subtitleStyle."+role,role);
  }
  if ("sceneStyle" in d) {
    fields(d.sceneStyle, "sceneStyle", "shadeOpacity continuousBackground");
    optionalRange(d.sceneStyle, "sceneStyle", "shadeOpacity", 0, 1);
    if ("continuousBackground" in d.sceneStyle) check(typeof d.sceneStyle.continuousBackground === "boolean", "sceneStyle.continuousBackground", "需布尔值");
  }
  if ("audioMix" in d) {
    const a=d.audioMix; fields(a,"audioMix","voice scene sfx background");
    for(const k of ["voice","scene","sfx"]) optionalRange(a,"audioMix",k,0,1);
    if ("background" in a) { fields(a.background,"audioMix.background","src volume"); asset(a.background.src,"audioMix.background.src",/\.(wav|mp3|m4a|ogg)$/i); optionalRange(a.background,"audioMix.background","volume",0,.35); }
  }
  if ("branding" in d) {
    const b=d.branding;fields(b,"branding","showBrand showNotice watermarkOpacity watermarkSize watermarkTravel");
    for(const k of ["showBrand","showNotice"]) if(k in b) check(typeof b[k]==="boolean","branding."+k,"需布尔值");
    optionalRange(b,"branding","watermarkOpacity",0,1);optionalRange(b,"branding","watermarkSize",16,64);optionalRange(b,"branding","watermarkTravel",5,120);
  }
  if ("overlays" in d) {
    check(list(d.overlays)&&d.overlays.length<=500,"overlays","最多500个叠加项");
    d.overlays.forEach((o,i)=>{const p="overlays["+i+"]";fields(o,p,"start end type text x y color background size value");
      check(includes(["text","badge","number","bar"],o.type),p+".type","支持 text/badge/number/bar");
      range(o.start,p+".start",0,duration);range(o.end,p+".end",o.start,duration);check(frame(o.end)>frame(o.start),p,"至少一帧");
      line(o.text,p+".text",32);optionalRange(o,p,"x",160,1760);optionalRange(o,p,"y",160,880);optionalRange(o,p,"size",24,110);
      color(o,p,"color");color(o,p,"background");
      if(o.type==="bar") range(o.value,p+".value",0,100);else check(!("value" in o),p+".value","仅 bar 支持 value");
    });
  }
  for (const key of ["scenes", "subtitles", "chapters"]) {
    const a = key === "chapters" && d.chapters === undefined ? [] : d[key];
    check(list(a) && (key !== "scenes" || a.length), key, "需数组，场景不可空");
    let cursor = 0;
    a.forEach((x, i) => {
      const p = key + "[" + i + "]";
      const scene = key === "scenes",
        chapter = key === "chapters";
      fields(
        x,
        p,
        scene
          ? "start type src motion fx volume playbackRate camera transition"
          : chapter
            ? "start end type text position style sfx"
            : x && typeof x === "object" && "type" in x && x.type === "brush"
              ? "start end type text brush position sfx"
              : "start end type text anim animFrames hot position style sfx",
      );
      range(x.start, p + ".start", 0, duration);
      const f = frame(x.start);
      check(f >= cursor && f < end, p, "起点乱序、重叠或越界");
      if (scene) {
        check(i || x.start === 0, p, "首幕从 0 开始");
        cursor = f + 1;
        const image = x.type === "image";
        check(
          image || includes(["micro", "video"], x.type),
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
        if ("playbackRate" in x) { check(!image, p, "image has no playbackRate"); range(x.playbackRate, p + ".playbackRate", 0.1, 1); }
    if ("fx" in x)
          check(
            includes([0, 1, 2, 3, 5], x.fx) ||
              (image && includes([6, 7, 8], x.fx)),
            p + ".fx",
            "支持转场 0/1/2/3/5，图片另支持 6/7/8",
          );
        if ("motion" in x)
          check(
            !x.fx && includes(["auto", "off", "in", "out", "pan"], x.motion),
            p + ".motion",
            "需 auto/off/in/out/pan，非零 fx 自带运镜",
          );
        if ("camera" in x) {
          fields(x.camera,p+".camera","zoom cycleSeconds panX panY focusX focusY");
          check(!x.fx && x.motion!=="off",p+".camera","自定义运镜仅支持 fx=0 且 motion 非 off");
          optionalRange(x.camera,p+".camera","zoom",1,1.35);optionalRange(x.camera,p+".camera","cycleSeconds",1,90);
          for(const k of ["panX","panY"]) optionalRange(x.camera,p+".camera",k,-1,1);
          for(const k of ["focusX","focusY"]) optionalRange(x.camera,p+".camera",k,0,100);
        }
        if ("transition" in x) {
          fields(x.transition,p+".transition","speed");check(!!x.fx,p+".transition","需非零 fx");
          optionalRange(x.transition,p+".transition","speed",.5,2);
        }
        return;
      }
      range(x.end, p + ".end", x.start, duration);
      cursor = frame(x.end);
      check(cursor > f, p, "至少一帧");
      check(
        chapter ? x.type === "chapter" : includes(["body", "brush"], x.type),
        p + ".type",
        "角色与轨道不匹配",
      );
      line(x.text, p + ".text", chapter ? 14 : x.type === "brush" ? 6 : 12);
      if ("position" in x) position(x.position, p + ".position", chapter ? "chapter" : String(x.type));
      if ("style" in x) textStyle(x.style,p+".style",chapter?"chapter":"body");
      if ("sfx" in x) effects(x.sfx,p+".sfx",x.start,x.end,duration);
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
              b.red === false || (typeof b.red === "string" && hex.test(b.red)),
              p + ".brush.red",
              "需 hex 或 false",
            );
          if ("gold" in b)
            check(
              list(b.gold) &&
                b.gold.length === 5 &&
                b.gold.every((c) => typeof c === "string" && hex.test(c)),
              p + ".brush.gold",
              "需五个 hex",
            );
        }
        return;
      }
      if ("anim" in x) check(isAnim(x.anim), p + ".anim", "未知动画");
      if ("animFrames" in x) {
        check(isEffect(x.anim), p + ".animFrames", "仅适用于可调帧数的新动画");
        range(x.animFrames, p + ".animFrames", 6, 24);
        check(Number.isInteger(x.animFrames), p + ".animFrames", "需整数帧");
      }
      if ("hot" in x) {
        check(list(x.hot), p + ".hot", "需数组");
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
  if ("outro" in d) check(d.outro === "water", "outro", "仅支持 water");
}
export function validate(d: unknown): Story {
  checkInput(d);
  if ("outro" in d) {
    const { outro, ...story } = d;

    const index = waterAnchor(d.subtitles, d.scenes);
    const cue = d.subtitles[index];
    check(cue.type === "body", "outro", "“好了”应使用正文字幕");
    // CenterSubtitle starts transparent. Switch picture and sound on the first visible frame.
    const startFrame = frame(cue.start) + 1;
    check(frame(cue.end) > startFrame, "outro", "“好了”至少需两帧");
    check(
      frame(d.scenes[d.scenes.length - 1].start) < startFrame,
      "outro",
      "收尾区间内已有镜头，请只保留正文镜头",
    );
    const subtitleEnd = d.subtitles[d.subtitles.length - 1].end;
    // speechEnd is the measured end of the last spoken line; the outro
    // stops there instead of trailing water to the subtitle end. The
    // slowdown rate still uses the planned subtitle span so the water
    // motion speed does not change when speech ends early.
    const end = d.speechEnd ?? subtitleEnd;
    check(
      end > d.subtitles[d.subtitles.length - 1].start && end <= subtitleEnd,
      "speechEnd",
      "speechEnd must fall inside the last subtitle",
    );
    return validate({
      ...story,
      durationInSeconds: end,
      subtitles: [
        ...d.subtitles.slice(0, -1),
        { ...d.subtitles[d.subtitles.length - 1], end },
      ],
      scenes: [...d.scenes, waterShot(startFrame / 30, subtitleEnd)],
    });
  }
  return d;
}
