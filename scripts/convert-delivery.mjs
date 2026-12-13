/**
 * Настоящие TIFF, WEBP и GIF из PNG или JPG, которые умеет отдать Figma.
 * Переименованный PNG файлом этого формата не считается.
 *
 *   node scripts/convert-delivery.mjs --in кадр.png --out сдача.tiff
 *   node scripts/convert-delivery.mjs --in кадр.png --out сдача.webp --max-kb 200
 *   node scripts/convert-delivery.mjs --in кадр.png --out сдача.gif --max-kb 150
 *
 * Для WEBP и GIF --max-kb обязателен: скрипт снижает качество, пока файл не
 * уложится в лимит листа, иначе останавливается. TIFF без --max-kb пишется как LZW.
 * Нужен ffmpeg в PATH или пакет sharp. Если нет ни того ни другого, команда та же
 * после установки одного из них.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, extname } from "node:path";

function arg(flag) {
  const index = process.argv.indexOf(flag);
  if (index < 0) return "";
  return process.argv[index + 1] ?? "";
}

function fail(message) {
  const error = new Error(message);
  error.exit = true;
  throw error;
}

function hasBin(name) {
  const probe = process.platform === "win32" ? "where.exe" : "which";
  const result = spawnSync(probe, [name], { encoding: "utf8" });
  return result.status === 0;
}

function run(cmd, args) {
  const result = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (result.error) throw new Error(`${cmd}: ${result.error.message}`);
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || "").trim().split("\n").slice(-8).join("\n");
    throw new Error(detail || `${cmd} завершился с кодом ${result.status}`);
  }
}

function kindOf(file) {
  const ext = extname(file).toLowerCase();
  if (ext === ".webp") return "webp";
  if (ext === ".gif") return "gif";
  if (ext === ".tif" || ext === ".tiff") return "tiff";
  return "";
}

function overCap(bytes, maxBytes) {
  const kb = Math.max(1, Math.ceil(bytes / 1024));
  const limit = Math.max(1, Math.ceil(maxBytes / 1024));
  return `Файл весит ${kb} КБ при лимите ${limit} КБ. Сжатие не уложилось в лимит листа.`;
}

function assertMagic(file, kind) {
  const bytes = readFileSync(file);
  const head = bytes.subarray(0, 12);
  if (kind === "webp") {
    const riff = head.subarray(0, 4).toString("ascii");
    const webp = head.subarray(8, 12).toString("ascii");
    if (riff !== "RIFF" || webp !== "WEBP") fail("На выходе не WEBP. Переименованный PNG не записываю.");
  } else if (kind === "gif") {
    const mark = head.subarray(0, 3).toString("ascii");
    if (mark !== "GIF") fail("На выходе не GIF. Переименованный PNG не записываю.");
  } else if (kind === "tiff") {
    const le = head[0] === 0x49 && head[1] === 0x49 && head[2] === 42 && head[3] === 0;
    const be = head[0] === 0x4d && head[1] === 0x4d && head[2] === 0 && head[3] === 42;
    if (!le && !be) fail("На выходе не TIFF. Переименованный PNG или JPG не записываю.");
  }
  return bytes.length;
}

function missingTools() {
  return [
    "Нет инструмента для конвертации.",
    "Нужен ffmpeg в PATH или пакет sharp. Сейчас нет ни ffmpeg, ни sharp.",
    "PNG или JPG, переименованный в .tiff, .webp или .gif, этим форматом не является.",
    "Та же команда сработает, когда один из инструментов будет установлен:",
    "node scripts/convert-delivery.mjs --in кадр.png --out сдача.webp --max-kb 200",
  ].join("\n");
}

async function loadSharp() {
  try {
    const loaded = await import("sharp");
    return loaded.default ?? loaded;
  } catch {
    return null;
  }
}

function accept(output, kind, maxBytes) {
  const size = assertMagic(output, kind);
  if (maxBytes && size > maxBytes) throw new Error(overCap(size, maxBytes));
  return size;
}

async function sharpStill(sharp, input, kind, options) {
  let pipeline = sharp(input);
  if (kind === "webp") pipeline = pipeline.webp({ quality: options.quality });
  else if (kind === "tiff" && options.compression === "jpeg") pipeline = pipeline.tiff({ compression: "jpeg", quality: options.quality });
  else if (kind === "tiff") pipeline = pipeline.tiff({ compression: "lzw" });
  else pipeline = pipeline.gif(options.colours ? { colours: options.colours, effort: 7 } : {});
  return pipeline.toBuffer();
}

async function writeUnderCap(sharp, input, output, kind, maxBytes, steps) {
  let last = 0;
  for (const step of steps) {
    const bytes = await sharpStill(sharp, input, kind, step);
    writeFileSync(output, bytes);
    last = bytes.length;
    assertMagic(output, kind);
    if (!maxBytes || last <= maxBytes) return last;
  }
  rmSync(output, { force: true });
  throw new Error(overCap(last, maxBytes));
}

function ffmpegWebp(input, output, quality) {
  run("ffmpeg", ["-y", "-i", input, "-c:v", "libwebp", "-quality", String(quality), output]);
}

function ffmpegTiff(input, output, jpegQ) {
  if (jpegQ == null) {
    run("ffmpeg", ["-y", "-i", input, "-compression_algo", "lzw", output]);
    return;
  }
  run("ffmpeg", ["-y", "-i", input, "-compression_algo", "jpeg", "-q:v", String(jpegQ), output]);
}

function ffmpegGif(input, output, colors) {
  run("ffmpeg", [
    "-y", "-i", input,
    "-vf", `split[s0][s1];[s0]palettegen=max_colors=${colors}:stats_mode=single[p];[s1][p]paletteuse=dither=bayer`,
    "-frames:v", "1",
    output,
  ]);
}

function ffmpegUnderCap(input, output, kind, maxBytes) {
  const steps = kind === "webp"
    ? [80, 70, 60, 50, 40, 30, 20, 12, 6]
    : kind === "gif"
      ? [256, 128, 64, 32, 16]
      : [null, 5, 8, 12, 18, 24, 31];
  let last = 0;
  for (const step of steps) {
    if (kind === "webp") ffmpegWebp(input, output, step);
    else if (kind === "gif") ffmpegGif(input, output, step);
    else ffmpegTiff(input, output, step);
    last = accept(output, kind, 0);
    if (!maxBytes || last <= maxBytes) return last;
  }
  rmSync(output, { force: true });
  throw new Error(overCap(last, maxBytes));
}

async function convert(input, output, kind, maxBytes) {
  const sharp = await loadSharp();
  const ffmpeg = hasBin("ffmpeg");
  if (!sharp && !ffmpeg) fail(missingTools());
  const errors = [];
  if (sharp) {
    try {
      if (kind === "webp") {
        return await writeUnderCap(sharp, input, output, kind, maxBytes, [80, 70, 60, 50, 40, 30, 20, 12, 6].map((quality) => ({ quality })));
      }
      if (kind === "gif") {
        return await writeUnderCap(sharp, input, output, kind, maxBytes, [256, 128, 64, 32, 16].map((colours) => ({ colours })));
      }
      const steps = [{ compression: "lzw" }];
      if (maxBytes) for (const quality of [80, 60, 40, 25, 12]) steps.push({ compression: "jpeg", quality });
      return await writeUnderCap(sharp, input, output, kind, maxBytes, steps);
    } catch (error) {
      errors.push(`sharp: ${error instanceof Error ? error.message : String(error)}`);
    }
  } else {
    errors.push("sharp не установлен");
  }
  if (ffmpeg) {
    try {
      return ffmpegUnderCap(input, output, kind, maxBytes);
    } catch (error) {
      errors.push(`ffmpeg: ${error instanceof Error ? error.message : String(error)}`);
    }
  } else {
    errors.push("ffmpeg не найден в PATH");
  }
  fail(["Не удалось собрать файл нужного формата в лимите листа.", ...errors].join("\n"));
}

async function main() {
  const input = arg("--in");
  const output = arg("--out");
  if (!input || !output) {
    fail([
      "Нужны --in и --out.",
      "node scripts/convert-delivery.mjs --in кадр.png --out сдача.webp --max-kb 200",
      "node scripts/convert-delivery.mjs --in кадр.jpg --out сдача.tiff",
      "node scripts/convert-delivery.mjs --in кадр.png --out сдача.gif --max-kb 150",
    ].join("\n"));
  }
  const kind = kindOf(output);
  if (!kind) fail("Выходной файл должен быть .webp, .gif, .tif или .tiff");
  const rawLimit = arg("--max-kb");
  let maxBytes = 0;
  if (rawLimit) {
    const kb = Number(String(rawLimit).replace(",", "."));
    if (!Number.isFinite(kb) || kb <= 0) fail("Лимит --max-kb должен быть числом больше нуля");
    maxBytes = Math.round(kb * 1024);
  }
  if ((kind === "webp" || kind === "gif") && !maxBytes) {
    fail("Для WEBP и GIF нужен --max-kb: это лимит листа. Без него файл не считается сдачей.");
  }
  if (!existsSync(input)) fail(`Нет исходного файла: ${input}`);
  mkdirSync(dirname(output), { recursive: true });
  const size = await convert(input, output, kind, maxBytes);
  const limit = maxBytes ? `, лимит ${Math.ceil(maxBytes / 1024)} КБ` : "";
  console.log(`${kind.toUpperCase()}: ${output}, ${Math.max(1, Math.ceil(size / 1024))} КБ${limit}`);
}

main().catch((error) => {
  if (error && error.exit) {
    console.error(error.message);
    process.exit(1);
  }
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
