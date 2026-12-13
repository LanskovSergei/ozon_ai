/**
 * Проверки, которым нужен Node, а не песочница типов плагина:
 * логотип сборщика и конвертер TIFF/WEBP/GIF.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

function check(name, fn) {
  try {
    fn();
    console.log(`ok ${name}`);
  } catch (error) {
    console.error(`FAIL ${name}`);
    console.error(error);
    process.exitCode = 1;
  }
}

check("assembler logo follows the clear-space rule", () => {
  const source = readFileSync("scripts/assemble-ai-film.mjs", "utf8");
  if (source.includes("scale=520") || source.includes("overlay=96")) throw new Error("logo box is still hardcoded");
  if (!source.includes("marginFor") || !source.includes("subtitleTop")) {
    throw new Error("logo must use its height and clear the subtitle");
  }
});

check("delivery converter writes a real file or names the missing tool", () => {
  const usage = spawnSync(process.execPath, ["scripts/convert-delivery.mjs"], { encoding: "utf8" });
  if (usage.status === 0 || !String(usage.stderr).includes("--max-kb")) throw new Error(usage.stderr || usage.stdout);
  const bad = spawnSync(process.execPath, ["scripts/convert-delivery.mjs", "--in", "кадр.png", "--out", "сдача.webp", "--max-kb", "0"], { encoding: "utf8" });
  if (bad.status === 0 || !String(bad.stderr).includes("больше нуля")) throw new Error(bad.stderr || bad.stdout);
  const dir = mkdtempSync(join(tmpdir(), "ozon-conv-"));
  try {
    const input = join(dir, "frame.png");
    const output = join(dir, "frame.webp");
    writeFileSync(input, Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
      "base64",
    ));
    const result = spawnSync(process.execPath, [
      "scripts/convert-delivery.mjs",
      "--in", input,
      "--out", output,
      "--max-kb", "50",
    ], { encoding: "utf8" });
    const text = `${result.stderr}\n${result.stdout}`;
    if (result.status !== 0) {
      if (!text.includes("Сейчас нет ни ffmpeg, ни sharp")) throw new Error(text);
      return;
    }
    const bytes = readFileSync(output);
    if (bytes.subarray(0, 4).toString("ascii") !== "RIFF" || bytes.subarray(8, 12).toString("ascii") !== "WEBP") {
      throw new Error("output is not webp");
    }
    if (bytes.length > 50 * 1024) throw new Error("webp is over the cap");
    const tiff = join(dir, "frame.tiff");
    const printed = spawnSync(process.execPath, ["scripts/convert-delivery.mjs", "--in", input, "--out", tiff], { encoding: "utf8" });
    if (printed.status !== 0) throw new Error(printed.stderr || printed.stdout);
    const head = readFileSync(tiff).subarray(0, 4);
    const le = head[0] === 0x49 && head[1] === 0x49 && head[2] === 42;
    const be = head[0] === 0x4d && head[1] === 0x4d && head[3] === 42;
    if (!le && !be) throw new Error("output is not tiff");
    const gif = join(dir, "frame.gif");
    const animated = spawnSync(process.execPath, ["scripts/convert-delivery.mjs", "--in", input, "--out", gif, "--max-kb", "50"], { encoding: "utf8" });
    if (animated.status !== 0) throw new Error(animated.stderr || animated.stdout);
    if (readFileSync(gif).subarray(0, 3).toString("ascii") !== "GIF") throw new Error("output is not gif");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

if (process.exitCode) throw new Error("delivery checks failed");
