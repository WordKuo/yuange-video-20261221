export const WIDTH = 1080;
export const HEIGHT = 1440;
export type CoverSpec = {
  version: 1;
  image: string;
  header: string;
  title: [string, string, string];
  footer: [string, string];
  crop?: { x?: number; y?: number; zoom?: number };
  grade?: { warmth?: number; shade?: number };
};

function fields(
  value: unknown,
  name: string,
  keys: string[],
): asserts value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw Error(name + " 需要对象");
  for (const key of Object.keys(value)) {
    if (!keys.includes(key)) throw Error(name + "." + key + " 未知字段");
  }
}

function line(text: unknown, name: string) {
  if (
    typeof text !== "string" ||
    !text.trim() ||
    /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(text)
  )
    throw Error(name + " 应为非空单行文字，不能含换行和控制符");
  if (text !== text.trim()) throw Error(name + " 请去除首尾空白");
  if (Array.from(text).length > 32)
    throw Error(name + " 超过 32 字，请缩短或重新分行");
}
export function validateCover(value: unknown): asserts value is CoverSpec {
  fields(value, "cover", [
    "version",
    "image",
    "header",
    "title",
    "footer",
    "crop",
    "grade",
  ]);
  if (value.version !== 1) throw Error("version 必须为数字 1");
  if (
    typeof value.image !== "string" ||
    !value.image.trim() ||
    /^(?:[a-z][\w+.-]*:(?![\\/])|[a-z][\w+.-]*:\/\/|[/\\]{2})/i.test(
      value.image,
    ) ||
    /[\0\r\n]/.test(value.image) ||
    !/\.(?:jpe?g|png)$/i.test(value.image)
  )
    throw Error("image 需要本地 JPG、JPEG 或静态 PNG 路径");
  line(value.header, "header");
  for (const key of ["title", "footer"] as const) {
    const n = key === "title" ? 3 : 2;
    const lines = value[key];
    if (!Array.isArray(lines) || lines.length !== n)
      throw Error(key + " 需要恰好 " + n + " 行");
    lines.forEach((v, i) => line(v, key + "[" + i + "]"));
  }
  for (const key of ["crop", "grade"] as const) {
    if (!(key in value)) continue;
    const section = value[key];
    fields(
      section,
      key,
      key === "crop" ? ["x", "y", "zoom"] : ["warmth", "shade"],
    );
    for (const [k, v] of Object.entries(section)) {
      const [lo, hi] = k === "zoom" ? [1, 3] : [0, 1];
      if (typeof v !== "number" || !(v >= lo && v <= hi))
        throw Error(key + "." + k + " 需要 " + lo + "–" + hi + " 的数字");
    }
  }
}

export function framing(w: number, h: number, crop: CoverSpec["crop"] = {}) {
  const scale = Math.max(WIDTH / w, HEIGHT / h) * (crop.zoom ?? 1);
  const width = w * scale,
    height = h * scale;
  return {
    width,
    height,
    left: (WIDTH - width) * (crop.x ?? 0.5),
    top: (HEIGHT - height) * (crop.y ?? 0.5),
  };
}
