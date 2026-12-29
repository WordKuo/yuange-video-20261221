// Inspect the actual synthetic render, including audio after the one-second cut.
const { execFileSync: run } = require("node:child_process");
const assert = require("node:assert/strict");
const file = "out/story-test.mp4";
const decode = (...args) =>
  run("ffmpeg", ["-v", "error", "-i", file, ...args, "-"], {
    maxBuffer: 8 * 1024 * 1024,
  });
const audio = decode("-vn", "-ac", "1", "-ar", "8000", "-f", "s16le");
function amplitude(freq, start) {
  let x = 0,
    y = 0;
  for (let i = 0; i < 4000; i++) {
    const phase = (2 * Math.PI * freq * i) / 8000;
    const sample = audio.readInt16LE(2 * (i + start * 8000));
    x += sample * Math.sin(phase);
    y += sample * Math.cos(phase);
  }
  return Math.hypot(x, y) / 2000;
}
assert(
  amplitude(300, 0.25) > 500 && amplitude(300, 1.25) > 500,
  "global track stopped",
);
assert(
  amplitude(800, 0.25) > 250 && amplitude(800, 1.25) < 50,
  "source audio did not stop at hold",
);
const ratio = amplitude(800, 0.25) / amplitude(300, 0.25);
assert(
  ratio > 0.38 && ratio < 0.62,
  "source audio gain changed or played twice",
);
const rgb = decode(
  "-ss",
  "1.7",
  "-frames:v",
  "1",
  "-pix_fmt",
  "rgb24",
  "-f",
  "rawvideo",
);
assert.equal(rgb.length, 1920 * 1080 * 3);
let cyan = 0,
  gold = 0;
for (let y = 60; y < 750; y++)
  for (let x = 660; x < 1260; x++) {
    const i = 3 * (1920 * y + x),
      r = rgb[i],
      g = rgb[i + 1],
      b = rgb[i + 2];
    if (y < 135 && r > 130 && g > 110 && b < 125 && r > g && g > b + 45) gold++;
    if (y > 350 && r < 65 && g > 215 && b > 215) cyan++;
  }
assert(
  gold > 300 && cyan > 1500,
  "missing chapter or highlighted subtitle during hold",
);
console.log("rendered audio and text checks passed");
