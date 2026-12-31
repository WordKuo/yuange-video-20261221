// Build once per source version, including for direct require() on Node 22.
// No global TypeScript loader, no generated code in source control.
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const root = path.resolve(__dirname, "..");
const hash = require("node:crypto").createHash("sha256");
for (const file of [
  __filename,
  require.resolve("typescript/package.json"),
  "tsconfig.json",
  "tsconfig.story.json",
  "src/cognition/types.ts",
  "src/cognition/subtitle-motion.ts",
  "src/cognition/subtitleFit.ts",
  "src/cognition/theme.ts",
  "src/cognition/text-layout.ts",
  "src/cognition/story-types.ts",
  "src/cognition/customization.ts",
  ...fs
    .readdirSync(path.join(__dirname, "story-core"))
    .filter((f) => f.endsWith(".ts"))
    .sort()
    .map((f) => "tools/story-core/" + f),
])
  hash.update(fs.readFileSync(path.resolve(root, file))).update("\0");
const version = hash.digest("hex");
const cache = path.join(root, "node_modules", ".cache", "yuange-story");
const dir = path.join(cache, version);
if (!fs.existsSync(dir)) {
  fs.mkdirSync(cache, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(cache, "build-"));
  try {
    execFileSync(
      process.execPath,
      [
        require.resolve("typescript/bin/tsc"),
        "-p",
        "tsconfig.story.json",
        "--outDir",
        tmp,
      ],
      { cwd: root, stdio: "inherit" },
    );
    try {
      fs.renameSync(tmp, dir);
    } catch (e) {
      // A parallel CLI may already have published this identical build.
      if (!fs.existsSync(dir)) throw e;
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
const core = path.join(dir, "tools", "story-core");
module.exports = {
  version,
  validate: require(path.join(core, "validate.js")),
  water: require(path.join(core, "water-outro.js")),
  visibility: require(path.join(core, "visibility.js")),
  planning: require(path.join(core, "planning.js")),
  customization: require(path.join(dir, "src", "cognition", "customization.js")),
};
