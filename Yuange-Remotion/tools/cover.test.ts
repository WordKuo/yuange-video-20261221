import { test } from "node:test";
import * as assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import * as os from "node:os";
import { validateCover, framing, WIDTH, HEIGHT } from "../src/cover/spec";
import { main, photoExtension, verifyFont } from "./cover";

const example = JSON.parse(fs.readFileSync("cover.example.json", "utf8"));
test("preserve title, spacing, numbers and punctuation", () => {
  const d = { ...example, title: ["月薪 8000", "一年也才", "9万6！"] };
  const before = JSON.stringify(d);
  validateCover(d);
  assert.equal(JSON.stringify(d), before);
  const font = fs.readFileSync("public/cognition/NotoSerifSC-Black.ttf");
  verifyFont(font, [...d.title, ...d.footer, d.header, "断舍离·给生活留白"]);
  assert.throws(() => verifyFont(font, ["🧮"]), /不含字符/);
  assert.throws(() => verifyFont(Buffer.alloc(0), []), /固定字体/);
});
test("strict fields and fixed line counts", () => {
  for (const changes of [
    { version: "1" },
    { title: ["一", "二"] },
    { title: ["一", "二", 3] },
    { footer: [""] },
    { header: "换\n行" },
    { header: "空".repeat(33) },
    { image: "https://host/x.jpg" },
    { image: "test.gif" },
    { grade: { shade: 1.1 } },
    { crop: { x: "0.6" } },
    { crop: { zoom: 0.9 } },
    { crop: { left: 0 } },
    { grade: null },
    { color: "green" },
  ])
    assert.throws(() => validateCover({ ...example, ...changes }));
  const bytes = fs.readFileSync(example.image);
  assert.equal(photoExtension("中文 空格.JPG", bytes), "jpg");
  assert.throws(() => photoExtension("f.png", bytes), /后缀/);
  assert.throws(() => photoExtension("f.jpg", Buffer.from("<svg>")), /后缀/);
  assert.throws(
    () =>
      photoExtension(
        "f.png",
        Buffer.from("89504e470d0a1a0a000000006163544c00000000", "hex"),
      ),
    /动图/,
  );
});
test("landscape, 3:4, tall and zoom crops preserve aspect and cover the frame", () => {
  assert.equal(framing(1086, 1448).width, 1080);
  for (const [w, h] of [
    [1920, 1080],
    [1080, 1440],
    [800, 2000],
  ]) {
    for (const x of [0, 0.17, 0.5, 1])
      for (const zoom of [1, 1.1, 3]) {
        const b = framing(w, h, { x, y: 1 - x, zoom });
        assert.ok(Math.abs(b.width / b.height - w / h) < 1e-9);
        assert.ok(
          b.left <= 0 &&
            b.top <= 0 &&
            b.left + b.width >= WIDTH - 1e-8 &&
            b.top + b.height >= HEIGHT - 1e-8,
        );
      }
  }
});
test("refuse overwrites before starting Chromium", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "cover-test-"));
  try {
    const f = path.join(dir, "saved.png");
    fs.writeFileSync(f, "saved");
    await assert.rejects(main(["render", "cover.example.json", f]), /拒绝覆盖/);
    assert.equal(fs.readFileSync(f, "utf8"), "saved");
    await assert.rejects(
      main(["render", "cover.example.json", "bad.jpg"]),
      /1080/,
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
