import * as fs from "node:fs";
import * as path from "node:path";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import { bundle } from "@remotion/bundler";
import {
  openBrowser,
  renderStill,
  selectComposition,
} from "@remotion/renderer";
import { WIDTH, HEIGHT, validateCover } from "../src/cover/spec";

const help = `本地封面 · 1080×1440 PNG
  npm run cover -- check cover.example.json
  npm run cover -- render cover.example.json out/cover.png
image 相对 JSON 所在文件夹，输出相对当前目录。仅使用本地 JPG/PNG，已有文件不覆盖。
指定浏览器可设置 STORY_BROWSER 为 Chrome/Chromium 可执行文件路径。详见 COVER.md。`;

const fontName = "NotoSerifSC-Black.ttf";
const png = Buffer.from("89504e470d0a1a0a", "hex");

function browserPath() {
  const candidates = process.env.STORY_BROWSER
    ? [process.env.STORY_BROWSER]
    : [
        "/usr/bin/chromium",
        "/usr/bin/chromium-browser",
        "/usr/bin/google-chrome",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        "/Applications/Chromium.app/Contents/MacOS/Chromium",
        ...[
          process.env.PROGRAMFILES,
          process.env["PROGRAMFILES(X86)"],
          process.env.LOCALAPPDATA,
        ]
          .filter((dir): dir is string => Boolean(dir))
          .map((dir) => path.join(dir, "Google/Chrome/Application/chrome.exe")),
      ];
  const file = candidates.find(
    (f) => fs.existsSync(f) && fs.statSync(f).isFile(),
  );
  if (!file)
    throw Error("未找到本地 Chrome/Chromium，请设置 STORY_BROWSER，不自动下载");
  return path.resolve(file);
}

function localFile(file: string, limit: number) {
  const stat = fs.statSync(file);
  if (!stat.isFile() || stat.size > limit)
    throw Error(file + " 必须是普通文件且不超过 " + limit + " 字节");
  return fs.readFileSync(file);
}

// The pinned font has a Unicode format 12 cmap. Reject missing glyphs rather
// than letting the OS silently choose a different typeface on each machine.
export function verifyFont(font: Buffer, lines: string[]) {
  if (
    createHash("sha256").update(font).digest("hex") !==
    "b67b487254c202ff21543675c20494b17794e94b8ab1df3f514d54f61760feec"
  )
    throw Error(fontName + " 与项目固定字体不符，请恢复原文件");
  let cmap = 0;
  for (let i = 0; i < font.readUInt16BE(4); i++) {
    const p = 12 + 16 * i;
    if (font.toString("ascii", p, p + 4) === "cmap")
      cmap = font.readUInt32BE(p + 8);
  }
  const ranges: [number, number][] = [];
  for (let i = 0; i < font.readUInt16BE(cmap + 2); i++) {
    const table = cmap + font.readUInt32BE(cmap + 8 + i * 8);
    if (font.readUInt16BE(table) !== 12) continue;
    for (let j = 0; j < font.readUInt32BE(table + 12); j++) {
      const p = table + 16 + j * 12;
      ranges.push([font.readUInt32BE(p), font.readUInt32BE(p + 4)]);
    }
    break;
  }
  for (const c of new Set(lines.join(""))) {
    const cp = c.codePointAt(0)!;
    if (!ranges.some(([a, b]) => a <= cp && cp <= b))
      throw Error(fontName + " 不含字符「" + c + "」，请核对原稿");
  }
}

export function photoExtension(file: string, data: Buffer) {
  if (
    /\.jpe?g$/i.test(file) &&
    data.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex"))
  )
    return "jpg";
  if (/\.png$/i.test(file) && data.subarray(0, 8).equals(png)) {
    for (let p = 8; p + 12 <= data.length; p += data.readUInt32BE(p) + 12) {
      const type = data.toString("ascii", p + 4, p + 8);
      if (type === "acTL") throw Error("image 不接受 APNG 动图");
      if (type === "IDAT") return "png";
    }
  }
  throw Error("image 内容必须与 JPG/PNG 后缀匹配");
}

export async function main(args: string[]) {
  const [mode, input, output] = args;
  if (!args.length || ["help", "--help", "-h"].includes(mode)) {
    console.log(help);
    return;
  }
  if (
    !input ||
    !(
      (mode === "check" && args.length === 2) ||
      (mode === "render" && args.length === 3 && /\.png$/i.test(output))
    )
  )
    throw Error(help);
  if (output && fs.existsSync(output))
    throw Error("拒绝覆盖已有文件 " + output);
  const spec: unknown = JSON.parse(
    localFile(input, 65536)
      .toString("utf8")
      .replace(/^\uFEFF/, ""),
  );
  validateCover(spec);
  const img = path.resolve(path.dirname(input), spec.image);
  const bytes = localFile(img, 40 * 1024 * 1024);
  const image = "photo." + photoExtension(img, bytes);
  const font = localFile(
    path.join("public/cognition", fontName),
    32 * 1024 * 1024,
  );
  verifyFont(font, [spec.header, ...spec.title, ...spec.footer]);
  const browserExecutable = browserPath();
  const temp = fs.mkdtempSync(path.join(tmpdir(), "yuange-cover-"));
  try {
    const assets = path.join(temp, "assets");
    fs.mkdirSync(assets);
    fs.writeFileSync(path.join(assets, image), bytes);
    fs.mkdirSync(path.join(assets, "cognition"));
    fs.writeFileSync(path.join(assets, "cognition", fontName), font);
    const serveUrl = await bundle({
      entryPoint: path.resolve("src/cover/index.tsx"),
      publicDir: assets,
      outDir: path.join(temp, "bundle"),
      gitSource: null,
    });
    const browser = await openBrowser("chrome", { browserExecutable });
    try {
      const opts = {
        serveUrl,
        browserExecutable,
        puppeteerInstance: browser,
        inputProps: { spec: { ...spec, image } },
      };
      const composition = await selectComposition({
        ...opts,
        id: "LocalCover",
      });
      const { buffer } = await renderStill({
        ...opts,
        composition,
        imageFormat: "png",
      });
      if (
        !buffer ||
        !buffer.subarray(0, 8).equals(png) ||
        buffer.readUInt32BE(16) !== WIDTH ||
        buffer.readUInt32BE(20) !== HEIGHT
      )
        throw Error("输出未通过 1080×1440 PNG 校验");
      if (output) {
        fs.mkdirSync(path.dirname(output), { recursive: true });
        fs.writeFileSync(output, buffer, { flag: "wx" });
      }
      console.log(
        output ? "已导出 " + output : "试排通过，未写入图片",
        "1080×1440 PNG",
        fontName,
      );
    } finally {
      await browser.close({ silent: true });
    }
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}
if (require.main === module)
  main(process.argv.slice(2)).catch((e: unknown) => {
    console.error("封面处理失败", e instanceof Error ? e.message : String(e));
    process.exitCode = 1;
  });
