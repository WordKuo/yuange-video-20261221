import {
  AbsoluteFill,
  Img,
  OffthreadVideo,
  staticFile,
  useCurrentFrame,
  spring,
} from "remotion";
import type { CSSProperties } from "react";
import type { Cue } from "../types";
const gold = "#ffcf35",
  muted = "#aeb6bf",
  ink = "#111417";
type Chapter = {
  id: string;
  label: string;
  layout?: string;
  startMs: number;
  endMs: number;
};
type Overlay = {
  type: string;
  startMs: number;
  endMs: number;
  src?: string;
  position?: string;
};
export type PreviewProps = {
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
  const f = frame - o.startMs * 0.03,
    src = staticFile(path);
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
      {/\.(mp4|webm|mov)$/i.test(path) ? (
        <OffthreadVideo muted src={src} style={style} />
      ) : (
        <Img src={src} style={style} />
      )}
    </div>
  );
}
function Hero() {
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
        一个人，如何用
        <br />
        <span style={{ color: gold }}>AI 做完整条视频？</span>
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
function Radar() {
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
            今日榜单　·　模拟数据
          </span>
        </div>
        {[
          ["排名", "热门选题", "近 24 小时", "视频潜力分"],
          ["01", "用一段录音，给整条视频配音", "", "96"],
          ["02", "让 AI 自动匹配字幕时间轴", "", "88"],
          ["03", "用一张图生成连续镜头", "", "82"],
          ["04", "自动整理本周选题清单", "", "75"],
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
                  points={Array.from(
                    { length: 18 },
                    (_, j) =>
                      j * 14 +
                      "," +
                      (58 - j * (3.1 - i * 0.35) + Math.sin(i * j * 1.3) * 10),
                  ).join(" ")}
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
function Compare() {
  return (
    <>
      <div style={{ ...pos(80, 137), fontSize: 75, fontWeight: 800 }}>
        同一张脸，<span style={{ color: gold }}>细节差多少？</span>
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
          <Img
            src={staticFile("horizontal/host.svg")}
            style={{
              ...pos(-52, -130),
              width: 970,
              filter: i ? "none" : "blur(13px)",
            }}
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
            {i ? "B　清晰示例" : "A　模糊示例"}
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
export function Preview({ chapters, cues, overlays, hostSrc }: PreviewProps) {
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
          CREATOR LAB　/　界面示例
        </span>
        <span style={{ float: "right" }}>
          <span style={{ color: gold }}>0{chapters.indexOf(ch) + 1}</span> /
          07　{ch.label}
        </span>
      </div>
      <AbsoluteFill
        style={{ transform: "translateX(" + (1 - p) * 30 + "px)", opacity: p }}
      >
        {ch.layout === "hero" ? (
          <Hero />
        ) : ch.id === "topic" ? (
          <Radar />
        ) : ch.id === "image" ? (
          <Compare />
        ) : (
          <div style={{ margin: "auto", fontSize: 64 }}>
            {ch.label} · 待确认版式
          </div>
        )}
      </AbsoluteFill>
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
          {cue.text.split(cue.keywords[0]).map((s, i) => (
            <span key={i}>
              {i > 0 && (
                <span style={{ color: gold, fontSize: 68 }}>
                  {cue.keywords[0]}
                </span>
              )}
              {s}
            </span>
          ))}
        </div>
      )}
    </AbsoluteFill>
  );
}
