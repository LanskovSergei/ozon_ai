/**
 * Сборка AI-ролика: PNG-шоты + SRT + голос за кадром → MP4 1080×1920, до 10 с и 50 МБ.
 *
 * Сценарий читается из src/shared/aiFilm.ts (то же ТЗ, что рисует плагин).
 * Figma скрипт не открывает: шоты нужно экспортировать PNG.
 *
 *   node scripts/assemble-ai-film.mjs --shots shots --audio voice.wav --campaign ролик
 *
 * Файл сдачи: 1080x1920/1080x1920_ролик_mp4.mp4 и рядом .srt.
 * Без --audio скрипт пробует edge-tts, say и системный голос Windows.
 * Без озвучки MP4 не пишется.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const MAX_BYTES = 50 * 1024 * 1024;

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

function loadFilm() {
  const source = readFileSync(join(root, "src", "shared", "aiFilm.ts"), "utf8");
  const marker = "export const AI_FILM_JSON = `";
  const start = source.indexOf(marker);
  if (start < 0) fail("Не найден сценарий в src/shared/aiFilm.ts");
  const from = start + marker.length;
  const end = source.indexOf("`;", from);
  if (end < 0) fail("Сценарий в src/shared/aiFilm.ts оборван");
  return JSON.parse(source.slice(from, end));
}

function srtStamp(ms) {
  const total = Math.max(0, Math.round(ms));
  const hours = Math.floor(total / 3600000);
  const minutes = Math.floor((total % 3600000) / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  const millis = total % 1000;
  const pad = (value, width = 2) => String(value).padStart(width, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)},${pad(millis, 3)}`;
}

function toSrt(shots) {
  let cursor = 0;
  const blocks = [];
  for (const shot of shots) {
    const start = cursor;
    cursor += Math.round(shot.durationSec * 1000);
    const line = shot.voice.trim();
    if (!line) continue;
    blocks.push(`${blocks.length + 1}\n${srtStamp(start)} --> ${srtStamp(cursor)}\n${line}\n`);
  }
  return `${blocks.join("\n")}\n`;
}

function voiceoverText(shots) {
  return shots.map((shot) => shot.voice.trim()).filter(Boolean).join("\n");
}

function sanitize(input) {
  const cleaned = String(input ?? "")
    .trim()
    .replace(/\s+/g, "_")
    .replace(/[\\/:*?"<>|]/g, "")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
  return cleaned || "maket";
}

function hasBin(name) {
  const probe = process.platform === "win32" ? "where.exe" : "which";
  const result = spawnSync(probe, [name], { encoding: "utf8" });
  return result.status === 0;
}

function run(cmd, args) {
  const result = spawnSync(cmd, args, { encoding: "utf8" });
  if (result.error) throw new Error(`${cmd}: ${result.error.message}`);
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || "").trim();
    throw new Error(detail || `${cmd} завершился с кодом ${result.status}`);
  }
  return result.stdout ?? "";
}

function shotIndex(file) {
  const base = file.toLowerCase();
  let match = base.match(/^0*(\d+)\.(png|jpe?g)$/);
  if (match) return Number(match[1]);
  match = base.match(/_0*(\d+)_[0-9]+(?:\.[0-9]+)?s\.(png|jpe?g)$/);
  if (match) return Number(match[1]);
  match = base.match(/(?:shot|шот)[-_ ]0*(\d+)\.(png|jpe?g)$/);
  if (match) return Number(match[1]);
  return null;
}

function findShots(dir, film) {
  if (!existsSync(dir)) fail(`Нет папки шотов: ${dir}`);
  const found = new Map();
  for (const name of readdirSync(dir)) {
    const index = shotIndex(name);
    if (!index || found.has(index)) continue;
    found.set(index, join(dir, name));
  }
  const missing = film.shots.filter((shot) => !found.has(shot.index)).map((shot) => String(shot.index).padStart(2, "0"));
  if (missing.length > 0) {
    fail(
      `В папке нет PNG шотов ${missing.join(", ")}. Экспортируйте кадры со страницы «Ресайзы» в PNG 1× и назовите 01.png–04.png (или оставьте имя фрейма).`,
    );
  }
  return film.shots.map((shot) => ({ ...shot, file: found.get(shot.index) }));
}

function probeDuration(file) {
  const out = run("ffprobe", [
    "-v", "error",
    "-show_entries", "format=duration",
    "-of", "default=noprint_wrappers=1:nokey=1",
    file,
  ]);
  const value = Number(out.trim());
  if (!Number.isFinite(value)) throw new Error(`ffprobe не прочитал длительность ${file}`);
  return value;
}

function fitClip(input, durationSec, output) {
  const dur = probeDuration(input);
  const filters = [];
  if (dur > durationSec + 0.04) {
    let tempo = dur / durationSec;
    const parts = [];
    while (tempo > 2) {
      parts.push("atempo=2");
      tempo /= 2;
    }
    if (tempo > 1.001) parts.push(`atempo=${tempo.toFixed(4)}`);
    if (parts.length > 0) filters.push(parts.join(","));
  }
  filters.push("apad", `atrim=0:${durationSec}`);
  run("ffmpeg", [
    "-y", "-i", input,
    "-af", filters.join(","),
    "-t", String(durationSec),
    "-ar", "48000",
    "-ac", "2",
    "-c:a", "pcm_s16le",
    output,
  ]);
}

function silence(durationSec, output) {
  run("ffmpeg", [
    "-y",
    "-f", "lavfi",
    "-i", "anullsrc=channel_layout=stereo:sample_rate=48000",
    "-t", String(durationSec),
    "-c:a", "pcm_s16le",
    output,
  ]);
}

function concatAudio(wavs, output) {
  const list = wavs.map((file) => `file '${file.split("\\").join("/")}'`).join("\n");
  const listPath = `${output}.txt`;
  writeFileSync(listPath, list, "utf8");
  run("ffmpeg", ["-y", "-f", "concat", "-safe", "0", "-i", listPath, "-c:a", "pcm_s16le", output]);
}

function psQuote(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

function speakSapi(text, wavPath) {
  const scriptPath = `${wavPath}.ps1`;
  const body = `
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$synth.Rate = 0
try {
  $ru = @($synth.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Culture.Name -like 'ru*' }) | Select-Object -First 1
  if ($ru) { $synth.SelectVoice($ru.VoiceInfo.Name) }
} catch {}
$synth.SetOutputToWaveFile(${psQuote(wavPath)})
$synth.Speak(${psQuote(text)})
$synth.Dispose()
`;
  writeFileSync(scriptPath, `\uFEFF${body}`, "utf8");
  run("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", scriptPath]);
  if (!existsSync(wavPath) || statSync(wavPath).size < 1000) throw new Error("системный голос Windows не записал звук");
}

function speakEdge(text, output) {
  run("edge-tts", ["--voice", "ru-RU-SvetlanaNeural", "--text", text, "--write-media", output]);
  if (!existsSync(output) || statSync(output).size < 1000) throw new Error("edge-tts не записал звук");
}

function speakSay(text, output) {
  run("say", ["-o", output, text]);
  if (!existsSync(output) || statSync(output).size < 1000) throw new Error("say не записал звук");
}

function synthShots(film, work, speak, ext) {
  const wavs = [];
  film.shots.forEach((shot, index) => {
    const fitted = join(work, `fit-${index}.wav`);
    const line = shot.voice.trim();
    if (!line) silence(shot.durationSec, fitted);
    else {
      const raw = join(work, `raw-${index}.${ext}`);
      speak(line, raw);
      fitClip(raw, shot.durationSec, fitted);
    }
    wavs.push(fitted);
  });
  const joined = join(work, "voice.wav");
  concatAudio(wavs, joined);
  return joined;
}

function resolveAudio(film, work, audioArg) {
  if (audioArg) {
    const file = resolve(audioArg);
    if (!existsSync(file)) fail(`Нет файла озвучки: ${file}`);
    if (statSync(file).size < 1000) fail("Файл озвучки пустой. Тихий ролик не считается готовым.");
    const fitted = join(work, "voice.wav");
    const total = film.shots.reduce((sum, shot) => sum + shot.durationSec, 0);
    fitClip(file, total, fitted);
    return { file: fitted, via: file };
  }
  const attempts = [];
  if (hasBin("edge-tts")) attempts.push(["edge-tts", () => synthShots(film, work, speakEdge, "mp3")]);
  if (hasBin("say")) attempts.push(["say", () => synthShots(film, work, speakSay, "aiff")]);
  if (process.platform === "win32") attempts.push(["системный голос Windows", () => synthShots(film, work, speakSapi, "wav")]);
  const errors = [];
  for (const [name, make] of attempts) {
    try {
      return { file: make(), via: name };
    } catch (error) {
      errors.push(`${name}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  const command = "node scripts/assemble-ai-film.mjs --shots <папка> --audio <файл.wav> --campaign <название>";
  fail([
    "Нет озвучки. MP4 без голоса за кадром не собирается.",
    errors.length ? errors.join("\n") : "edge-tts и say в PATH нет.",
    `Положите WAV или MP3 и запустите:\n${command}`,
  ].join("\n"));
}

function assemble(shots, audio, out, totalSec, bitrate) {
  const args = ["-y"];
  for (const shot of shots) args.push("-loop", "1", "-framerate", "30", "-t", String(shot.durationSec), "-i", shot.file);
  args.push("-i", audio);
  const scaled = shots.map((_, index) =>
    `[${index}:v]scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2:color=0x005AFF,setsar=1,fps=30[v${index}]`,
  ).join(";");
  const inputs = shots.map((_, index) => `[v${index}]`).join("");
  args.push(
    "-filter_complex", `${scaled};${inputs}concat=n=${shots.length}:v=1:a=0[v]`,
    "-map", "[v]",
    "-map", `${shots.length}:a:0`,
    "-c:v", "libx264",
    "-profile:v", "high",
    "-pix_fmt", "yuv420p",
    "-b:v", bitrate,
    "-maxrate", bitrate,
    "-bufsize", "8000k",
    "-c:a", "aac",
    "-b:a", "160k",
    "-ar", "48000",
    "-ac", "2",
    "-t", totalSec.toFixed(3),
    "-movflags", "+faststart",
    out,
  );
  run("ffmpeg", args);
}

function writeSidecars(out, film) {
  const srtPath = out.replace(/\.[^.]+$/, ".srt");
  const textPath = out.replace(/\.[^.]+$/, ".voice.txt");
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(srtPath, toSrt(film.shots), "utf8");
  writeFileSync(textPath, `${voiceoverText(film.shots)}\n`, "utf8");
  return { srtPath, textPath };
}

function main() {
  try {
    runMain();
  } catch (error) {
    if (error && error.exit) {
      console.error(error.message);
      process.exit(1);
    }
    throw error;
  }
}

function runMain() {
  const film = loadFilm();
  const total = film.shots.reduce((sum, shot) => sum + shot.durationSec, 0);
  if (total > film.maxSec + 0.001) fail(`Раскадровка ${total} с длиннее ${film.maxSec} с`);
  if (process.argv.includes("--dump")) {
    process.stdout.write(toSrt(film.shots));
    return;
  }
  const shotsDir = arg("--shots");
  if (!shotsDir) {
    fail("Нужна папка PNG: node scripts/assemble-ai-film.mjs --shots <папка> --audio <файл> --campaign <название>");
  }
  const shots = findShots(resolve(shotsDir), film);
  const campaign = arg("--campaign");
  const out = resolve(arg("--out") || join("1080x1920", `1080x1920_${sanitize(campaign || "ai")}_mp4.mp4`));
  const { srtPath, textPath } = writeSidecars(out, film);
  if (!hasBin("ffmpeg") || !hasBin("ffprobe")) {
    fail([
      "ffmpeg не найден в PATH. Субтитры уже записаны, MP4 появится той же командой, когда ffmpeg будет установлен:",
      `node scripts/assemble-ai-film.mjs ${process.argv.slice(2).join(" ")}`,
      `SRT: ${srtPath}`,
    ].join("\n"));
  }
  const work = mkdtempSync(join(tmpdir(), "ozon-ai-"));
  try {
    const audio = resolveAudio(film, work, arg("--audio"));
    assemble(shots, audio.file, out, total, "3500k");
    let size = statSync(out).size;
    if (size > MAX_BYTES) {
      assemble(shots, audio.file, out, total, "800k");
      size = statSync(out).size;
    }
    const duration = probeDuration(out);
    if (duration > film.maxSec + 0.05 || size > MAX_BYTES) {
      rmSync(out, { force: true });
      fail(`Ролик ${duration.toFixed(2)} с и ${(size / 1024 / 1024).toFixed(1)} МБ не проходит ТЗ (до ${film.maxSec} с и ${film.maxMb} МБ). Файл удалён.`);
    }
    console.log(`MP4: ${out}`);
    console.log(`SRT: ${srtPath}`);
    console.log(`Текст голоса: ${textPath}`);
    console.log(`Озвучка: ${audio.via}`);
    console.log(`Хроно ${duration.toFixed(2)} с, вес ${(size / 1024 / 1024).toFixed(1)} МБ`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

main();
