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
  isExample?: boolean;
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
  };
  return (
    <div
      style={{
        ...pos(o.position === "bottomRight" ? 1560 : 40, 660),
        width: 320,
        height: 320,
        borderRadius: "50%",
        border: "3px solid " + gold,
        boxSizing: "border-box",
        overflow: "hidden",
        boxShadow: "0 18px 55px #000a",
        transform: "scale(" + (0.8 + 0.2 * pop(f)) + ")",
        opacity: Math.min(1, (o.endMs * 0.03 - frame) / 6),
      }}
    >
      <Media path={path} style={style} fromMs={o.src ? o.startMs : 0} />
    </div>
  );
}
function Hero({ headline }: Pick<PreviewProps, "headline">) {
  return (
    <>
      <div
        style={{
          ...pos(100, 199),
          fontSize: 38,
          color: gold,
          fontWeight: 700,
          letterSpacing: 6,
        }}
      >
        01 — 个人创作实录
      </div>
      <div
        style={{
          ...pos(88, 282),
          fontWeight: 900,
          letterSpacing: -6,
          fontSize: 140,
          lineHeight: 1.14,
        }}
      >
        {headline[0]}
        <br />
        <span style={{ color: gold }}>{headline[1]}</span>
      </div>
      <div style={{ ...pos(408, 765), fontSize: 40, fontWeight: 600 }}>
        选题　<span style={{ color: gold }}>↗</span>　配音　
        <span style={{ color: gold }}>↗</span>　画面　
        <span style={{ color: gold }}>↗</span>　发布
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
            stroke={gold}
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
          stroke={gold}
          strokeWidth="8"
          strokeDasharray="1080 600"
          transform="rotate(-96 374 372)"
        />
        <circle cx="374" cy="372" r="186" fill={gold} />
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
              10 + 56 * Math.abs(Math.sin(i * 0.29) * Math.cos(i * 1.6));
            return (
              <rect
                key={i}
                x={132 + i * 7}
                y={654 - h / 2}
                width="4"
                height={h}
                fill={i < 43 ? gold : muted}
              />
            );
          })}
          <path d="M430 583v144" stroke="white" strokeWidth="4" />
          <path d="M415 582h30l-15 22Z" fill="white" />
        </g>
      </svg>
    </>
  );
}
function Radar({ rows, isExample }: Pick<PreviewProps, "rows" | "isExample">) {
  return (
    <>
      <div style={{ ...pos(82, 143), fontSize: 76, fontWeight: 800 }}>
        选题先看<span style={{ color: gold }}>潜力分</span>
      </div>
      <div
        style={{
          ...pos(84, 290),
          width: 1746,
          background: "#191f25",
          borderRadius: 26,
          border: "2px solid #363e45",
          paddingBottom: 30,
        }}
      >
        <div
          style={{
            padding: "28px 50px",
            fontSize: 36,
            fontWeight: 700,
            borderBottom: "1px solid #47505a",
          }}
        >
          <span style={{ color: gold }}>◉　</span>热点雷达　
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
        ].map(([n, t, g, v], i) => (
          <div
            key={n}
            style={{
              height: i ? 112 : 83,
              display: "grid",
              gridTemplateColumns: "175px 740px 380px 1fr",
              alignItems: "center",
              paddingLeft: 50,
              background: i === 1 ? "#393423" : "transparent",
              color: i === 1 ? gold : i ? "white" : muted,
              fontSize: i ? 38 : 32,
              fontWeight: i ? 600 : 500,
            }}
          >
            <span>{n}</span>
            <span>{t}</span>
            {i ? (
              <svg width="245" height="76">
                <polyline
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
                  stroke={i === 1 ? gold : "#87a9b7"}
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
                textAlign: "center",
                fontSize: i ? 52 : 32,
                borderRadius: 14,
                border: i === 1 ? "4px solid " + gold : undefined,
              }}
            >
              {v}
            </span>
          </div>
        ))}
      </div>
      <div
        style={{
          ...pos(1300, 176),
          transform: "rotate(-3deg)",
          background: gold,
          color: ink,
          fontSize: 38,
          fontWeight: 800,
          padding: "15px 36px",
          borderRadius: 12,
        }}
      >
        先点开榜首，看实际效果
      </div>
      <svg style={pos(1580, 554)} width="80" height="94">
        <path
          d="M6 6L68 46 40 51 24 78Z"
          fill="white"
          stroke="black"
          strokeWidth="5"
        />
      </svg>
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
}: PreviewProps & { startMs: number }) {
  const custom = Boolean(beforeSrc && afterSrc);
  return (
    <>
      <div style={{ ...pos(80, 137), fontSize: 75, fontWeight: 800 }}>
        {custom ? (
          compareTitle
        ) : (
          <>
            同一张脸，<span style={{ color: gold }}>细节差多少？</span>
          </>
        )}
      </div>
      {[0, 1].map((i) => (
        <div
          key={i}
          style={{
            ...pos(80 + i * 894, 284),
            width: 866,
            height: 650,
            overflow: "hidden",
            borderRadius: 22,
            border: "3px solid " + (i ? gold : "#56606a"),
            background: "#233041",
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
                    filter: i ? "none" : "blur(13px)",
                  }
            }
          />
          <div
            style={{
              ...pos(27, 28),
              fontSize: 32,
              padding: "10px 24px",
              background: i ? gold : ink,
              color: i ? ink : "white",
              fontWeight: 800,
              borderRadius: 9,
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
          background: gold,
          color: ink,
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
    </>
  );
}
export function Preview(props: PreviewProps) {
  const { chapters, cues, overlays, hostSrc, audio, isExample } = props;
  if (Boolean(props.beforeSrc) !== Boolean(props.afterSrc))
    throw new Error("beforeSrc 与 afterSrc 需成对填写");

  const frame = useCurrentFrame(),
    ms = (frame * 1000) / 30,
    active = (v: { startMs: number; endMs: number }) =>
      ms >= v.startMs && ms < v.endMs;
  const ch = chapters.find(active),
    cue = cues.find(active);
  if (!ch) return null;
  const p = pop(frame - ch.startMs * 0.03);
  return (
    <AbsoluteFill
      style={{
        fontFamily: '"Noto Sans SC Variable",sans-serif',
        color: "white",
        background:
          "radial-gradient(circle at 80% 34%,#ffcd3018,transparent 43%),linear-gradient(#ffffff07 1px,transparent 1px),linear-gradient(90deg,#ffffff07 1px,transparent 1px),#101418",
        backgroundSize: "auto,56px 56px,56px 56px,auto",
      }}
    >
      <div
        style={{
          ...pos(80, 36),
          width: 1760,
          borderBottom: "1px solid #ffffff44",
          paddingBottom: 18,
          fontSize: 34,
          fontWeight: 700,
        }}
      >
        <span style={{ color: gold }}>◢ 源哥搞AI</span>　{" "}
        <span style={{ ...mono, color: muted, fontSize: 26 }}>
          CREATOR LAB{isExample ? "　/　界面示例" : ""}
        </span>
        <span style={{ float: "right" }}>
          <span style={{ color: gold }}>0{chapters.indexOf(ch) + 1}</span> /
          07　{ch.label}
        </span>
      </div>
      <AbsoluteFill
        style={{ transform: "translateX(" + (1 - p) * 30 + "px)", opacity: p }}
      >
        {ch.screenSrc ? (
          <div style={{ ...pos(80, 126), width: 1760, height: 842 }}>
            <Media
              path={ch.screenSrc}
              fromMs={ch.startMs}
              style={{ width: "100%", height: "100%", objectFit: "contain" }}
            />
          </div>
        ) : ch.layout === "hero" ? (
          <Hero headline={props.headline} />
        ) : ch.id === "topic" ? (
          <Radar rows={props.rows} isExample={isExample} />
        ) : ch.id === "image" ? (
          <Compare {...props} startMs={ch.startMs} />
        ) : (
          <ChapterBody id={ch.id} d={props} t={ms - ch.startMs} ms={ms} />
        )}
      </AbsoluteFill>
      {audio && <Audio src={staticFile(audio)} />}
      {overlays
        .filter(active)
        .map(
          (o) =>
            o.type === "hostCircle" && (
              <Host key={o.startMs} o={o} frame={frame} hostSrc={hostSrc} />
            ),
        )}
      {cue && (
        <div
          style={{
            ...pos(0, 992),
            width: 1920,
            background: "#030405",
            fontWeight: 800,
            fontSize: 60,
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
