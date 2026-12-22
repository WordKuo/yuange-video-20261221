import { Pointer, ease, slide, windowAt } from "./Motion";
import { spring } from "remotion";
import type { CSSProperties } from "react";
import { Media } from "./Media";
import type { PreviewProps } from "./Preview";
const gold = "#ffcf35",
  white = "#fafafa",
  gray = "#aeb6bf",
  black = "#111417",
  line = "#394149";
const at = (left: number, top: number): CSSProperties => ({
  position: "absolute",
  left,
  top,
});
const mono: CSSProperties = { fontFamily: "monospace", letterSpacing: 2 };
const panel: CSSProperties = {
  borderRadius: 26,
  background: "#1b2026",
  border: "2px solid " + line,
  boxSizing: "border-box",
};
const enter = (ms: number) =>
  spring({
    fps: 30,
    frame: ms * 0.03,
    config: { damping: 16, stiffness: 140 },
  });
const rise = (ms: number): CSSProperties => ({
  opacity: enter(ms),
  transform: "translateY(" + (1 - enter(ms)) * 36 + "px)",
});
const num = (n: number) => n.toLocaleString("en-US");
export type Detail = {
  stats: { label: string; src: string }[];
  sound: {
    switchAtMs: number;
    tracks: { label: string; note: string; amplitudes: number[] }[];
  };
  publish: { src: string; steps: string[] };
  bill: { rows: { label: string; amount: number }[]; paidAmount: number };
  items: string[];
};
type Args = { d: PreviewProps; t: number; ms: number };
function Stats({ d, t, ms }: Args) {
  const metrics = d.overlays.filter((o) => o.type === "dataSmash");
  const focus = metrics.findIndex((o) => ms >= o.startMs && ms < o.endMs);
  const metric = metrics[focus];
  return (
    <>
      <div style={{ ...at(92, 148), fontSize: 76, fontWeight: 900 }}>
        两条视频，<span style={{ color: gold }}>两种结果</span>
      </div>
      {d.stats.map(({ label, src }, i) => {
        const active = focus === i;
        const lift = windowAt(
          ms,
          metrics[i].startMs,
          metrics[i].endMs - 360,
          360,
        );
        const arrival = ease(t, 80 + i * 130, 510);
        return (
          <div
            key={i}
            style={{
              ...at(128 + i * 337, 330 - i * 20),
              ...panel,
              width: 340,
              height: 534,
              overflow: "hidden",
              border: active ? "5px solid " + gold : "3px solid #545c67",
              opacity: arrival,
              transform:
                "translateY(" +
                ((1 - arrival) * 115 - 18 * lift) +
                "px) rotate(" +
                (i ? 6 : -7) * (1 - 0.65 * lift) +
                "deg) scale(" +
                (1 + 0.06 * lift) +
                ")",
              zIndex: active ? 2 : 1,
              boxShadow: "0 24px 42px #0008",
            }}
          >
            {src ? (
              <Media
                path={src}
                style={{ width: "100%", height: "100%", objectFit: "contain" }}
              />
            ) : (
              <svg width="100%" height="100%" viewBox="0 0 340 534">
                <rect
                  width="340"
                  height="534"
                  fill={i ? "#292540" : "#103e49"}
                />
                {Array.from({ length: 25 }, (_, k) =>
                  i ? (
                    <rect
                      key={k}
                      x={25 + k * 5}
                      y={89 + k * 5}
                      width={290 - k * 10}
                      height={290 - k * 10}
                      rx={k + 3}
                      fill="none"
                      stroke="#bcabff"
                      transform={"rotate(" + k * 4 + " 170 234)"}
                    />
                  ) : (
                    <circle
                      key={k}
                      cx={238 - k * 3}
                      cy={294 - k * 4}
                      r={210 - k * 6}
                      fill="none"
                      stroke="#6fecdb"
                      strokeWidth={2}
                    />
                  ),
                )}
                <circle cx="170" cy="236" r="64" fill="#0b101acc" />
                <path d="M154 203L204 236 154 269Z" fill="white" />
              </svg>
            )}
            <div
              style={{
                ...at(14, 16),
                ...mono,
                fontSize: 26,
                padding: "6px 14px",
                borderRadius: 9,
                background: black,
              }}
            >
              0{i + 1}
            </div>
            <div
              style={{
                position: "absolute",
                bottom: 0,
                width: "100%",
                textAlign: "center",
                background: "#101317ee",
                fontSize: 38,
                fontWeight: 700,
                padding: "22px 0",
              }}
            >
              {label}
            </div>
          </div>
        );
      })}
      <div style={{ ...at(914, 302), width: 860, textAlign: "center" }}>
        <div style={{ fontSize: 36, color: gray, letterSpacing: 4 }}>
          {metric
            ? d.stats[focus].label + "　/　播放量"
            : t < 2000
              ? "播放数据"
              : "复盘笔记"}
          {d.isExample ? "　·　示例" : ""}
        </div>
        {metric ? (
          <div
            style={{
              fontSize: Math.min(320, 1150 / String(metric.value).length),
              fontWeight: 900,
              lineHeight: 1.28,
              color: gold,
              transform:
                "rotate(-2deg) scale(" +
                (1 + 0.2 * (1 - enter(ms - metric.startMs))) +
                ")",
            }}
          >
            {metric.value}
          </div>
        ) : (
          <div
            style={{
              fontSize: 86,
              fontWeight: 900,
              marginTop: 68,
              lineHeight: 1.4,
            }}
          >
            {t < 2000 ? (
              "先看结果"
            ) : (
              <>
                下一条，
                <br />
                <span style={{ color: gold }}>先把过程拍清楚</span>
              </>
            )}
          </div>
        )}
      </div>
      <div
        style={{
          ...at(965, 812),
          width: 751,
          fontSize: 34,
          color: gray,
          borderTop: "2px solid " + line,
          paddingTop: 22,
          textAlign: "center",
        }}
      >
        仅凭播放量，无法判断限流原因
      </div>
    </>
  );
}
function Sound({ d, t }: Args) {
  const { switchAtMs, tracks } = d.sound;
  const duration = d.chapters.find((c) => c.id === "sound")!;
  return (
    <>
      <div style={{ ...at(84, 146), fontSize: 76, fontWeight: 900 }}>
        同一句话，<span style={{ color: gold }}>听停顿</span>
      </div>
      <div style={{ ...at(1385, 198), fontSize: 31, color: gray }}>
        {d.isExample ? "示例波形　/　" : "波形对比　/　"}A → B
      </div>
      {tracks.map(({ label, note, amplitudes }, i) => {
        const active = Number(t >= switchAtMs) === i;
        const progress = Math.max(
          0,
          Math.min(
            1,
            i
              ? (t - switchAtMs) /
                  (duration.endMs - duration.startMs - switchAtMs)
              : t / switchAtMs,
          ),
        );
        const color = active ? gold : gray;
        return (
          <div
            key={i}
            style={{
              ...at(82, 298 + i * 331),
              ...slide(t, 60 + i * 120, i ? 90 : -90),
              boxShadow: active
                ? "0 0 " +
                  (12 + 18 * (1 - ease(t, i ? switchAtMs : 0, 1000))) +
                  "px #ffcf3520"
                : "none",
              ...panel,
              width: 1756,
              height: 296,
              background: active
                ? "linear-gradient(110deg,#332e1b,#171b20 55%)"
                : "#171c22",
              border: active ? "3px solid " + gold : "2px solid " + line,
            }}
          >
            <div
              style={{ ...at(40, 34), fontSize: 32, color, fontWeight: 700 }}
            >
              {i ? "B" : "A"}　{active ? "● 当前片段" : i ? "待对比" : "已对比"}
            </div>
            <div style={{ ...at(38, 92), fontSize: 53, fontWeight: 900 }}>
              {label}
            </div>
            <div style={{ ...at(42, 192), fontSize: 32, color: gray }}>
              {note}
            </div>
            {amplitudes.length ? (
              <svg
                style={at(480, 24)}
                width="1235"
                height="244"
                viewBox="0 0 1235 244"
              >
                {Array.from({ length: 25 }, (_, j) => (
                  <line
                    key={j}
                    x1={16 + j * 50}
                    x2={16 + j * 50}
                    y1={20}
                    y2={222}
                    stroke="#ffffff0f"
                  />
                ))}
                {amplitudes.map((a, j) => {
                  const x = 16 + ((j + 0.5) * 1200) / amplitudes.length;
                  return (
                    <line
                      key={j}
                      x1={x}
                      x2={x}
                      y1={122 - a * 95}
                      y2={122 + a * 95}
                      stroke={
                        active && j / amplitudes.length <= progress
                          ? gold
                          : i
                            ? "#b69847"
                            : "#7e899b"
                      }
                      strokeWidth={Math.min(10, 810 / amplitudes.length)}
                      strokeLinecap="round"
                    />
                  );
                })}
                {active && (
                  <g transform={"translate(" + (16 + progress * 1200) + " 0)"}>
                    <path d="M0 15V226" stroke={white} strokeWidth="4" />
                    <path d="M-12 10H12L0 27Z" fill="white" />
                  </g>
                )}
              </svg>
            ) : (
              <div style={{ ...at(905, 110), color: gray, fontSize: 42 }}>
                暂无波形
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}
function Publish({ d, t }: Args) {
  const { steps, src } = d.publish;
  const current = t < 4500 ? 0 : t < 9000 ? 1 : 2;
  return (
    <>
      <div style={{ ...at(88, 194), fontSize: 83, fontWeight: 900 }}>
        发布之前
        <br />
        <span style={{ color: gold }}>再查三项</span>
      </div>
      {steps.map((s, i) => (
        <div
          key={i}
          style={{
            ...at(95, 514 + i * 123),
            ...rise(t - i * 170),
            color: current === i ? gold : white,
            fontWeight: 700,
            fontSize: 45,
          }}
        >
          <span
            style={{
              ...mono,
              marginRight: 32,
              color: current === i ? gold : gray,
              fontSize: 34,
            }}
          >
            0{i + 1}　
          </span>
          {s}
        </div>
      ))}
      <div
        style={{
          ...at(708, 174),
          ...slide(t, 0, 100),
          ...panel,
          width: 1100,
          height: 734,
          overflow: "hidden",
          boxShadow: "0 30px 90px #0006",
        }}
      >
        {src ? (
          <Media
            path={src}
            fromMs={d.chapters.find((c) => c.id === "publish")!.startMs}
            style={{ width: "100%", height: "100%", objectFit: "contain" }}
          />
        ) : (
          <>
            <div
              style={{
                padding: "28px 44px",
                fontSize: 34,
                borderBottom: "2px solid " + line,
                color: gray,
              }}
            >
              作品发布　/　示意界面
              <span style={{ float: "right", letterSpacing: 6 }}>•••</span>
            </div>
            <div
              style={{
                ...at(52, 147),
                width: 200,
                height: 254,
                borderRadius: 15,
                background:
                  "repeating-radial-gradient(circle at 85% 80%,#222e38 0 11px,#486176 12px 13px)",
                fontWeight: 900,
                fontSize: 42,
                boxSizing: "border-box",
                padding: 22,
              }}
            >
              AI 视频
              <br />
              <span style={{ color: gold }}>怎么做</span>
            </div>
            <div style={{ ...at(300, 154), fontSize: 32, color: gray }}>
              作品标题
            </div>
            <div style={{ ...at(300, 216), fontWeight: 700, fontSize: 42 }}>
              一个人的 AI 视频制作流程
            </div>
            <div style={{ ...at(300, 322), fontSize: 32, color: "#9cc3ea" }}>
              #AI工具　 #创作分享
            </div>
            {["内容含 AI 生成素材", "已核对可见范围"].map((text, i) => (
              <div
                key={i}
                style={{
                  ...at(42, 444 + i * 127),
                  width: 1008,
                  height: 105,
                  boxSizing: "border-box",
                  padding: "20px 29px",
                  fontSize: 38,
                  borderRadius: 14,
                  border:
                    current === i + 1
                      ? "3px solid " + gold
                      : "2px solid " + line,
                  background: current === i + 1 ? "#393423" : "#242931",
                }}
              >
                {text}
                <span
                  style={{
                    float: "right",
                    borderRadius: 12,
                    transform:
                      "scale(" +
                      (1 +
                        0.25 *
                          windowAt(t, 4900 + i * 4500, 5090 + i * 4500, 180)) +
                      ")",
                    background: t >= 4900 + i * 4500 ? gold : line,
                    width: 52,
                    textAlign: "center",
                    color: black,
                    fontWeight: 900,
                  }}
                >
                  {t >= 4900 + i * 4500 ? "✓" : "　"}
                </span>
              </div>
            ))}
          </>
        )}
      </div>
      {!src && (
        <Pointer
          t={t}
          stops={[
            [0, 1140, 502],
            [1680, 1480, 460],
            [4820, 1690, 684],
            [9320, 1690, 811],
            [11000, 1720, 850],
          ]}
          clicks={[4900, 9400]}
        />
      )}
      {!src && (
        <div
          style={{
            ...at(1480, 140),
            background: gold,
            color: black,
            padding: "10px 30px",
            borderRadius: 8,
            fontSize: 34,
            fontWeight: 800,
            transform: "rotate(4deg)",
          }}
        >
          发布前自查
        </div>
      )}
    </>
  );
}
function Summary({ d, t }: Args) {
  const seg = d.chapters
    .find((c) => c.id === "summary")!
    .segments!.find((s) => t >= s.fromMs && t < s.toMs)!;
  const local = t - seg.fromMs;
  if (seg.type === "bill" && seg.layout === "data") {
    const { rows, paidAmount } = d.bill,
      total = rows.reduce((n, r) => n + r.amount, 0);
    const k = Math.min(1, Math.max(0, (local - 1800) / 1000));
    return (
      <div
        style={{
          ...at(204, 202),
          ...panel,
          width: 1512,
          height: 676,
          padding: 60,
        }}
      >
        <div style={{ fontSize: 48, fontWeight: 800 }}>
          制作费用{" "}
          <span style={{ color: gold, fontSize: 34 }}>　/　模拟报价</span>
        </div>
        {rows.map((r, i) => (
          <div
            key={i}
            style={{
              ...at(64, 185 + i * 104),
              ...rise(local - i * 400),
              width: 642,
              fontSize: 41,
              borderBottom: "1px solid " + line,
              paddingBottom: 14,
            }}
          >
            {r.label}
            <span style={{ float: "right", ...mono }}>¥{num(r.amount)}</span>
            {r.amount > 0 && total > paidAmount && (
              <div
                style={{
                  ...at(0, 34),
                  height: 4,
                  width:
                    640 *
                    Math.max(0, Math.min(1, (local - i * 400 - 300) / 200)),
                  background: gold,
                  transform: "rotate(-2deg)",
                }}
              />
            )}
          </div>
        ))}
        <div
          style={{
            ...at(780, 158),
            width: 672,
            height: 380,
            textAlign: "center",
            borderLeft: "2px solid " + line,
            paddingTop: 55,
            fontSize: 36,
            color: gray,
          }}
        >
          原价合计 ¥{num(total)}
          <div
            style={{
              color: gold,
              fontWeight: 900,
              fontSize: 132,
              transform: "scale(" + (1 + 0.1 * (1 - enter(local - 2800))) + ")",
            }}
          >
            ¥{num(Math.round(paidAmount + (total - paidAmount) * (1 - k) ** 3))}
          </div>
          模拟实付
        </div>
      </div>
    );
  }
  return (
    <>
      <div style={{ ...at(108, 146), fontSize: 80, fontWeight: 900 }}>
        四步清单　<span style={{ fontSize: 36, color: gold }}>截图收藏 ↘</span>
      </div>
      {d.items.map((item, i) => (
        <div
          key={i}
          style={{
            ...at(404, 315 + i * 146),
            ...rise(local - i * 500),
            width: 850,
            fontSize: 46,
            fontWeight: 700,
            paddingBottom: 28,
            borderBottom: "1px solid " + line,
          }}
        >
          <span style={{ ...mono, fontSize: 34, color: gold }}>0{i + 1}　</span>
          {item}
        </div>
      ))}
      <div
        style={{
          ...at(1350, 244),
          width: 393,
          height: 554,
          background: gold,
          color: black,
          borderRadius: 20,
          opacity: ease(local, 0, 420),
          transform:
            "translateX(" +
            (1 - enter(local)) * 160 +
            "px) rotate(" +
            (7 + 12 * (1 - enter(local))) +
            "deg)",
          boxShadow: "-17px 18px 0 #514828,-36px 37px 0 #282b30",
        }}
      >
        <div
          style={{
            ...at(94, -25),
            width: 205,
            height: 68,
            borderRadius: 15,
            background: "#343c47",
            border: "3px solid #697280",
          }}
        />
        <div style={{ ...at(36, 83), ...mono, fontSize: 32, fontWeight: 700 }}>
          WORKFLOW
        </div>
        {[0, 1, 2, 3].map((i) => (
          <svg key={i} style={at(40, 163 + i * 87)} width="310" height="66">
            <rect
              x="4"
              y="4"
              width="50"
              height="50"
              rx="9"
              fill="none"
              stroke={black}
              strokeWidth="5"
            />
            <path
              d="M14 26L28 40 62 3"
              fill="none"
              stroke={black}
              strokeWidth="8"
              pathLength="1"
              strokeDasharray="1"
              strokeDashoffset={
                1 - Math.min(1, Math.max(0, (local - i * 500) / 300))
              }
            />
            <rect
              x="94"
              y="23"
              width={i === 3 ? 132 : 208}
              height="11"
              rx="5"
              fill={black}
            />
          </svg>
        ))}
      </div>
    </>
  );
}
export function ChapterBody({ id, ...args }: Args & { id: string }) {
  switch (id) {
    case "stats":
      return <Stats {...args} />;
    case "sound":
      return <Sound {...args} />;
    case "publish":
      return <Publish {...args} />;
    case "summary":
      return <Summary {...args} />;
    default:
      throw new Error("未知章节 " + id + "，请检查 chapters.id");
  }
}
