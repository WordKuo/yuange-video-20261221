import { sans, COLORS, black, header } from "./theme";
export function Notice({
  text = "本内容为个人观点，仅供参考　｜　独立思考，理性判断",
}: {
  text?: string;
}) {
  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        width: "100%",
        height: 230,
        background: header,
      }}
    >
      <div
        style={{
          textAlign: "center",
          fontSize: 26,
          letterSpacing: 4,
          lineHeight: "52px",
          background: COLORS.noticeBg,
          color: COLORS.noticeText,
          fontFamily: sans,
          textShadow: "0 2px 6px " + black(),
        }}
      >
        {text}
      </div>
    </div>
  );
}
