import { ease, slide, windowAt, Pointer } from "./Motion";
import { ChapterBody, type Detail } from "./Chapters";
import {
  AbsoluteFill,
  Audio,
  staticFile,
  useCurrentFrame,
  spring,
} from "remotion";
import type { CSSProperties } from "react";
import { Media, Highlight } from "./Media";
import type { Cue } from "../types";
const gold = "#ffcf35",
  muted = "#aeb6bf",
  ink = "#111417";
type Chapter = {
  id: string;
  label: string;
  layout?: string;
  screenSrc?: string;
  segments?: { type: string; layout: string; fromMs: number; toMs: number }[];
  startMs: number;
  endMs: number;
};
type Overlay = {
  type: string;
  startMs: number;
  endMs: number;
  src?: string;
  position?: string;
  value?: number;
};
export type PreviewProps = Detail & {
  audio?: string;
  beforeSrc?: string;
  afterSrc?: string;
  beforeLabel?: string;
  afterLabel?: string;
  compareTitle?: string;
  compareFocus?: { x: number; y: number; scale: number };
  isExample?: boolean;
  showExampleLabels?: boolean;
  headline: string[];
  rows: { title: string; score: number; trend: number[] }[];
  chapters: Chapter[];
  cues: Cue[];
  overlays: Overlay[];
  hostSrc?: string;
};
const pos = (left: number, top: number): CSSProperties => ({
  position: "absolute",
  left,
  top,
});
const mono: CSSProperties = { fontFamily: "monospace", letterSpacing: 2 };
const pop = (frame: number) =>
  spring({ frame, fps: 30, config: { damping: 14, stiffness: 120 } });
function Host({
  o,
  hostSrc,
  frame,
}: {
  o: Overlay;
  hostSrc?: string;
  frame: number;
}) {
  const path = o.src || hostSrc;
  if (!path) return null;
  const f = frame - o.startMs * 0.03;
  const style: CSSProperties = {
    width: "100%",
    height: "100%",
    objectFit: "cover",
    objectPosition: "50% 25%",
    filter:
      path.includes("host.svg") || path.startsWith("data:image/svg")
        ? "grayscale(1)"
        : undefined,
  };
  return (
    <div
      style={{
        ...pos(o.position === "bottomRight" ? 1576 : 64, 684),
        width: 280,
        height: 280,
        borderRadius: "50%",
        border: "3px solid #ffffff30",
        boxSizing: "border-box",
        overflow: "hidden",
        boxShadow: "0 16px 48px rgba(0,0,0,0.5)",
        transform: "scale(" + (0.8 + 0.2 * pop(f)) + ")",
        opacity: Math.min(1, (o.endMs * 0.03 - frame) / 6),
      }}
    >
      <Media path={path} style={style} fromMs={o.src ? o.startMs : 0} />
    </div>
  );
}
function Hero({ headline, t }: { headline: string[]; t: number }) {
  const phase = t / 6000;
  return (
    <>
      <div
        style={{
          ...pos(100, 199),
          ...slide(t, 0, -60),
          fontSize: 38,
          color: muted,
          fontWeight: 700,
          letterSpacing: 6,
        }}
      >
        个人创作实录
      </div>
      <div
        style={{
          ...pos(88, 300),
          ...slide(t, 90, -100),
          fontWeight: 900,
          letterSpacing: "-0.01em",
          fontSize: 130,
          lineHeight: 1.05,
        }}
      >
        {headline[0]}
        <br />
        <span
          style={{
            display: "inline-block",
            color: gold,
            ...slide(t, 400, 0, 45),
          }}
        >
          {headline[1]}
        </span>
      </div>
      <div
        style={{
          ...pos(408, 765),
          clipPath: "inset(0 " + (100 - 100 * ease(t, 950, 1500)) + "% 0 0)",
          fontSize: 40,
          fontWeight: 600,
        }}
      >
        选题　<span style={{ color: muted }}>↗</span>　配音　
        <span style={{ color: muted }}>↗</span>　画面　
        <span style={{ color: muted }}>↗</span>　发布
      </div>
      <svg
        style={pos(1160, 110)}
        width="750"
        height="810"
        viewBox="0 0 750 810"
      >
        {[348, 303, 258, 211].map((r, i) => (
          <circle
            key={r}
            cx="374"
            cy="372"
            r={r}
            fill="none"
            stroke="#88939e"
            strokeOpacity={0.22 + i * 0.13}
            strokeWidth={i === 1 ? 16 : 2}
            strokeDasharray={i === 1 ? "2 12" : "none"}
          />
        ))}
        <circle
          cx="374"
          cy="372"
          r="261"
          fill="none"
          stroke="#88939e"
          strokeWidth="8"
          strokeDasharray="1080 600"
          transform={"rotate(" + (-96 + phase * 320) + " 374 372)"}
        />
        <circle
          cx="374"
          cy="372"
          r={186 + 6 * Math.sin(t * 0.006)}
          fill="#d5dbe0"
        />
        <path
          d="M329 289L468 372 329 455Z"
          fill={ink}
          stroke={ink}
          strokeWidth="20"
          strokeLinejoin="round"
        />
        <g transform="rotate(-8 374 660)">
          <rect
            x="95"
            y="600"
            width="558"
            height="107"
            rx="16"
            fill="#22282e"
            stroke="#666"
          />
          {Array.from({ length: 70 }, (_, i) => {
            const h =
              10 +
              56 *
                Math.abs(
                  Math.sin(i * 0.29 - t * 0.004) *
                    Math.cos(i * 1.6 + t * 0.003),
                );
            return (
              <rect
                key={i}
                x={132 + i * 7}
                y={654 - h / 2}
                width="4"
                height={h}
                fill={i < phase * 70 ? "#f6f8fa" : muted}
              />
            );
          })}
          <g transform={"translate(" + (phase * 490 - 298) + " 0)"}>
            <path d="M430 583v144" stroke="white" strokeWidth="4" />
            <path d="M415 582h30l-15 22Z" fill="white" />
          </g>
        </g>
      </svg>
    </>
  );
}
function Radar({
  rows,
  isExample,
  t,
}: Pick<PreviewProps, "rows" | "isExample"> & { t: number }) {
  const phase =
    t < 5900 ? 0 : t < 11100 ? 1 : t < 16200 ? 2 : t < 20500 ? 3 : 4;
  const box = [
    [1420, 453, 185, 82],
    [1028, 453, 294, 82],
    [279, 453, 725, 82],
    [1420, 453, 185, 82],
    [279, 453, 725, 82],
  ];
  const rect = box[0].map((n, i) =>
    [5900, 11100, 16200, 20500].reduce(
      (v, a, j) => v + (box[j + 1][i] - box[j][i]) * ease(t, a - 350, 700),
      n,
    ),
  );
  const zoom =
    windowAt(t, 2440, 4900) * 0.22 +
    windowAt(t, 6900, 9900) * 0.19 +
    windowAt(t, 12100, 15200) * 0.15 +
    windowAt(t, 17200, 19500) * 0.19;

  return (
    <>
      <div
        style={{
          ...pos(82, 157),
          fontSize: 76,
          lineHeight: 1.05,
          letterSpacing: "-0.01em",
          fontWeight: 800,
        }}
      >
        选题先看潜力分
      </div>
      <div
        style={{
          ...pos(84, 271),
          width: 1746,
          background: "#191f25",
          borderRadius: 12,
          border: "2px solid #363e45",
          paddingBottom: 40,
        }}
      >
        <div
          style={{
            padding: "20px 40px",
            fontSize: 36,
            fontWeight: 700,
            borderBottom: "1px solid #47505a",
          }}
        >
          <span style={{ color: muted }}>◉　</span>热点雷达　
          <span style={{ color: muted, fontSize: 30 }}> /　AI 创作工具</span>
          <span style={{ float: "right", color: muted, fontSize: 32 }}>
            今日榜单{isExample ? "　·　模拟数据" : ""}
          </span>
        </div>
        {[
          ["排名", "热门选题", "近 24 小时", "视频潜力分"],
          ...rows
            .slice(0, 4)
            .map((r, i) => [
              String(i + 1).padStart(2, "0"),
              r.title,
              "",
              String(r.score),
            ]),
        ].map(([n, title, g, v], i) => (
          <div
            key={n}
            style={{
              height: i ? 120 : 76,
              ...slide(t, i * 105, 0, 50),
              display: "grid",
              gridTemplateColumns: "175px 740px 380px 1fr",
              alignItems: "center",
              paddingLeft: 40,
              background: i === 1 ? "#242a31" : "transparent",
              color: i ? "white" : muted,
              fontSize: i ? 38 : 32,
              fontWeight: i ? 600 : 500,
            }}
          >
            <span>{n}</span>
            <span
              style={{
                transformOrigin: "left center",
                color:
                  i === 1 && (phase === 2 || phase === 4) ? gold : undefined,
                transform:
                  i === 1 && (phase === 2 || phase === 4)
                    ? "scale(" + (1 + zoom) + ")"
                    : undefined,
              }}
            >
              {title}
            </span>
            {i ? (
              <svg
                width="245"
                height="76"
                style={{
                  transform:
                    i === 1 && phase === 1
                      ? "scale(" + (1 + zoom) + ")"
                      : undefined,
                }}
              >
                <polyline
                  pathLength="1"
                  strokeDasharray="1"
                  strokeDashoffset={1 - ease(t, 420 + 100 * i, 1100)}
                  points={
                    rows[i - 1].trend?.length
                      ? rows[i - 1].trend
                          .map((y, j, arr) =>
                            [
                              (j * 242) / Math.max(1, arr.length - 1),
                              72 - y * 0.68,
                            ].join(","),
                          )
                          .join(" ")
                      : !isExample
                        ? ""
                        : Array.from(
                            { length: 18 },
                            (_, j) =>
                              j * 14 +
                              "," +
                              (58 -
                                j * (3.1 - i * 0.35) +
                                Math.sin(i * j * 1.3) * 10),
                          ).join(" ")
                  }
                  stroke={i === 1 && phase === 1 ? gold : "#8995a0"}
                  strokeWidth="5"
                  fill="none"
                />
              </svg>
            ) : (
              g
            )}
            <span
              style={{
                width: 185,
                transform:
                  i === 1 && (phase === 0 || phase === 3)
                    ? "scale(" + (1 + zoom) + ")"
                    : undefined,
                textAlign: "center",
                fontSize: i ? 52 : 32,
                color:
                  i === 1 && (phase === 0 || phase === 3) ? gold : undefined,
                borderRadius: 12,
              }}
            >
              {v}
            </span>
          </div>
        ))}
        <div
          style={{
            ...pos(rect[0] - 84, rect[1] - 271),
            width: rect[2],
            height: rect[3],
            border: "4px solid " + gold,
            borderRadius: 12,
            opacity: ease(t, 800),
          }}
        />
        <Pointer
          t={t}
          stops={[
            [0, 620, 574],
            [2250, 1500, 243],
            [6300, 1210, 245],
            [11500, 843, 245],
            [16600, 1500, 243],
            [20900, 843, 245],
          ]}
          clicks={[2320, 6500, 11700, 16800, 21000]}
        />
      </div>
      <div
        style={{
          ...pos(1250, 157),
          background: "#252b32",
          color: "#e1e6ea",
          fontSize: 38,
          fontWeight: 800,
          padding: "15px 36px",
          borderRadius: 12,
        }}
      >
        {
          [
            "先看榜首的潜力分",
            "再看近 24 小时趋势",
            "读一遍，能说清用途吗？",
            "分数只用来初筛",
            "最后，把用途写进标题",
          ][phase]
        }
      </div>
    </>
  );
}
function Compare({
  beforeSrc,
  afterSrc,
  beforeLabel,
  afterLabel,
  compareTitle,
  startMs,
  t,
  compareFocus,
}: PreviewProps & { startMs: number; t: number }) {
  const custom = Boolean(beforeSrc && afterSrc);
  const mix = windowAt(t, 9400, 18400, 750);
  const cut =
    0.5 +
    0.39 * ease(t, 10500, 2200) -
    0.78 * ease(t, 12900, 3000) +
    0.39 * ease(t, 16300, 1600);
  const zoom =
    1 +
    ((compareFocus?.scale ?? 1.45) - 1) *
      (windowAt(t, 3700, 7860, 900) +
        windowAt(t, 12200, 16800, 1100) +
        windowAt(t, 19400, 22500, 780));
  const focus =
    (compareFocus?.x ?? 0.5) * 100 +
    "% " +
    (compareFocus?.y ?? 0.5) * 100 +
    "%";
  return (
    <>
      <div
        style={{
          ...pos(80, 158),
          fontSize: 75,
          lineHeight: 1.05,
          letterSpacing: "-0.01em",
          fontWeight: 800,
        }}
      >
        {custom ? compareTitle : <>同一张脸，细节差多少？</>}
      </div>
      {[0, 1].map((i) => (
        <div
          key={i}
          style={{
            ...pos(80 + i * 894 + (i ? -447 : 447) * mix, 284),
            ...slide(t, i * 125, i ? 120 : -120),
            clipPath: i ? "inset(0 0 0 " + cut * mix * 100 + "%)" : undefined,
            width: 866,
            height: 650,
            overflow: "hidden",
            borderRadius: 12,
            border: "2px solid rgba(255,255,255,.12)",
            background: "#233041",
          }}
        >
          <div
            style={{
              width: "100%",
              height: "100%",
              transformOrigin: focus,
              transform: "scale(" + zoom + ")",
            }}
          >
            <Media
              fromMs={startMs}
              path={(i ? afterSrc : beforeSrc) || "horizontal/host.svg"}
              style={
                custom
                  ? { width: "100%", height: "100%", objectFit: "contain" }
                  : {
                      ...pos(-52, -130),
                      width: 970,
                      filter: i ? "grayscale(1)" : "grayscale(1) blur(13px)",
                    }
              }
            />
          </div>
          <div
            style={{
              ...pos(27, 28),
              opacity: 1 - mix,
              fontSize: 32,
              padding: "10px 24px",
              background: "#171c23ee",
              color: "white",
              fontWeight: 800,
              borderRadius: 12,
            }}
          >
            {custom
              ? i
                ? "B　" + afterLabel
                : "A　" + beforeLabel
              : i
                ? "B　清晰示例"
                : "A　模糊示例"}
          </div>
        </div>
      ))}
      <div
        style={{
          ...pos(902, 550),
          opacity: (1 - mix) * ease(t, 350),
          background: "#232931",
          color: gold,
          border: "2px solid " + gold,
          boxSizing: "border-box",
          width: 116,
          lineHeight: "116px",
          textAlign: "center",
          borderRadius: "50%",
          fontSize: 46,
          fontWeight: 900,
          transform: "rotate(-8deg)",
        }}
      >
        VS
      </div>
      {mix > 0 &&
        [beforeLabel || "模糊示例", afterLabel || "清晰示例"].map((name, i) => (
          <div
            key={i}
            style={{
              ...pos(i ? 1440 : 110, 555),
              opacity: mix,
              width: 380,
              textAlign: "center",
              color: "#fff",
              fontSize: 44,
              fontWeight: 800,
            }}
          >
            {i ? "B" : "A"}　{name}
          </div>
        ))}
      {mix > 0 && (
        <div
          style={{
            ...pos(527 + cut * 872, 284),
            height: 656,
            width: 5,
            background: gold,
            opacity: mix,
          }}
        >
          <div
            style={{
              ...pos(-37, 295),
              width: 80,
              height: 80,
              lineHeight: "74px",
              fontSize: 48,
              textAlign: "center",
              color: ink,
              background: gold,
              borderRadius: "50%",
            }}
          >
            ↔
          </div>
        </div>
      )}
      {zoom > 1.01 && (
        <div
          style={{
            ...pos(1580, 168),
            color: muted,
            fontSize: 42,
            fontWeight: 800,
          }}
        >
          同步放大 ×{zoom.toFixed(2)}
        </div>
      )}
    </>
  );
}
export function Preview(props: PreviewProps) {
  const { chapters, cues, overlays, hostSrc, audio } = props;
  const isExample =
    props.isExample !== false && props.showExampleLabels !== false;
  const realHost = (path?: string) =>
    !!path &&
    !path.endsWith("horizontal/host.svg") &&
    !path.startsWith("data:image/svg");
  const view = { ...props, isExample };
  if (Boolean(props.beforeSrc) !== Boolean(props.afterSrc))
    throw new Error("beforeSrc 与 afterSrc 需成对填写");

  const frame = useCurrentFrame(),
    ms = (frame * 1000) / 30,
    active = (v: { startMs: number; endMs: number }) =>
      ms >= v.startMs && ms < v.endMs;
  const ch = chapters.find(active),
    cue = cues.find(active);
  if (!ch) return null;
  const t = ms - ch.startMs;
  const needsMedia =
    !isExample &&
    !realHost(ch.screenSrc) &&
    ((ch.id === "image" &&
      (!realHost(props.beforeSrc) || !realHost(props.afterSrc))) ||
      (ch.id === "publish" && !realHost(props.publish.src)) ||
      (ch.id === "stats" && props.stats.some((item) => !realHost(item.src))) ||
      (props.isExample !== false &&
        ["topic", "sound", "summary"].includes(ch.id)));
  const p = pop(frame - ch.startMs * 0.03);
  const direction = chapters.indexOf(ch) % 2 ? 1 : -1;
  const leave = ease(ms, ch.endMs - 230, 230);
  return (
    <AbsoluteFill
      style={{
        fontFamily: '"Noto Sans SC Variable",sans-serif',
        color: "white",
        background:
          "radial-gradient(ellipse at 78% 35%,#292928 0%,#111417 65%)",
        fontVariantNumeric: "tabular-nums",
      }}
    >
      <div
        style={{
          ...pos(80, 54),
          width: 1760,
          borderBottom: "1px solid #ffffff1f",
          paddingBottom: 18,
          fontSize: 34,
          fontWeight: 700,
        }}
      >
        <span>源哥搞AI</span>
        <span style={{ float: "right", ...mono, color: muted }}>
          0{chapters.indexOf(ch) + 1} / 07
        </span>
      </div>
      <AbsoluteFill
        style={{
          transform:
            "translateX(" + direction * ((1 - p) * 95 - leave * 36) + "px)",
          opacity: p * (1 - leave * 0.88),
        }}
      >
        {needsMedia ? (
          <div style={{ margin: "auto", fontSize: 48, color: muted }}>
            {ch.label} · 请接入真实素材
          </div>
        ) : ch.screenSrc && (isExample || realHost(ch.screenSrc)) ? (
          <div style={{ ...pos(80, 126), width: 1760, height: 842 }}>
            <Media
              path={ch.screenSrc}
              fromMs={ch.startMs}
              style={{ width: "100%", height: "100%", objectFit: "contain" }}
            />
          </div>
        ) : ch.layout === "hero" ? (
          <Hero t={t} headline={props.headline} />
        ) : ch.id === "topic" ? (
          <Radar t={t} rows={props.rows} isExample={isExample} />
        ) : ch.id === "image" ? (
          <Compare t={t} {...props} startMs={ch.startMs} />
        ) : (
          <ChapterBody id={ch.id} d={props} t={ms - ch.startMs} ms={ms} />
        )}
      </AbsoluteFill>
      <div
        style={{
          ...pos(80, 121),
          height: 4,
          background: "#9ba5af",
          width: (1760 * t) / (ch.endMs - ch.startMs),
        }}
      />
      {t < 500 && (
        <div
          style={{
            ...pos(0, 119),
            height: 855,
            width: 1920,
            overflow: "hidden",
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              width: 100,
              height: 855,
              background: "linear-gradient(90deg,transparent,#ffffff12)",
              borderRight: "2px solid #ffffff60",
              transform:
                "translateX(" +
                (-240 +
                  2350 *
                    (direction < 0 ? ease(t, 0, 500) : 1 - ease(t, 0, 500))) +
                "px) skewX(-9deg)",
            }}
          />
        </div>
      )}
      {audio && <Audio src={staticFile(audio)} />}
      {overlays
        .filter(active)
        .map(
          (o) =>
            o.type === "hostCircle" &&
            (isExample || realHost(o.src || hostSrc)) && (
              <Host key={o.startMs} o={o} frame={frame} hostSrc={hostSrc} />
            ),
        )}
      {cue &&
        !needsMedia &&
        (isExample || !/(模拟|示例|示意)/.test(cue.text)) && (
          <div
            style={{
              ...pos(0, 992),
              transform:
                "translateY(" +
                (1 - pop((ms - cue.startMs) * 0.03)) * 18 +
                "px)",
              width: 1920,
              background: "#030405",
              fontWeight: 800,
              fontSize: 52,
              textAlign: "center",
              lineHeight: "88px",
            }}
          >
            <Highlight {...cue} />
          </div>
        )}
    </AbsoluteFill>
  );
}
