/**
 * Сборка AI-ролика: шоты из aiFilm.ts, текст на экране и логотип → MP4 1080×1920, до 10 с и 50 МБ.
 *
 * Сценарий читается из src/shared/aiFilm.ts (то же ТЗ, что рисует плагин).
 *
 * Чистовой ролик:
 *   node scripts/assemble-ai-film.mjs --shots shots --audio voice.wav --logo logo.png --campaign ролик
 *
 *   --shots   папка с шотами видеомодели: 01.mp4 … 05.mp4 (mp4/mov/webm) или имена фреймов из Figma.
 *   --audio   запись диктора (wav/mp3/m4a). Голос не ускоряется больше чем на 8%: если запись длиннее
 *             ролика сильнее, скрипт остановится — лучше перезаписать, чем получить «бурундука».
 *   --logo    PNG логотипа Ozon Банка (белый, прозрачный фон). Ставится по левому краю:
 *             отступ равен высоте знака после масштаба, низ знака выше субтитров.
 *   --music   необязательно, подложка; уводится под голос.
 *   --out     путь файла; по умолчанию 1080x1920/1080x1920_<campaign>_mp4.mp4 (формат сдачи «Цифра»).
 *             SRT и текст голоса пишутся в соседнюю папку _service, в папке размера остаётся только MP4.
 *
 * Черновик (аниматик) из PNG-кадров плагина и синтезированного голоса:
 *   node scripts/assemble-ai-film.mjs --draft --shots frames
 *   PNG в этом черновике получают медленный наезд. В плагине те же шоты играют слоями 2.5D.
 *   Голос — edge-tts, say или системный голос Windows; логотип можно не давать.
 *   Черновик не для сдачи: в имени файла будет _draft.
 *
 * Субтитры вшиваются в кадр (белый текст на синей #005AFF плашке) и дополнительно пишутся рядом .srt.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync, copyFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const MAX_BYTES = 50 * 1024 * 1024;
const MAX_TEMPO = 1.08;
const FPS = 30;
const VIDEO_EXT = new Set([".mp4", ".mov", ".webm", ".mkv", ".m4v"]);
const IMAGE_EXT = new Set([".png", ".jpg", ".jpeg"]);
const SUB_FONT = "GT Eesti Pro Display";

function arg(flag) {
  const index = process.argv.indexOf(flag);
  if (index < 0) return "";
  return process.argv[index + 1] ?? "";
}

function flag(name) {
  return process.argv.includes(name);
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

function totalOf(film) {
  return Math.round(film.shots.reduce((sum, shot) => sum + shot.durationSec, 0) * 1000) / 1000;
}

function srtStamp(sec) {
  const total = Math.max(0, Math.round(sec * 1000));
  const hours = Math.floor(total / 3600000);
  const minutes = Math.floor((total % 3600000) / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  const millis = total % 1000;
  const pad = (value, width = 2) => String(value).padStart(width, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)},${pad(millis, 3)}`;
}

function toSrt(cues) {
  const blocks = cues
    .filter((cue) => cue.text.trim())
    .map((cue, index) => `${index + 1}\n${srtStamp(cue.startSec)} --> ${srtStamp(cue.endSec)}\n${cue.text.trim()}\n`);
  return `${blocks.join("\n")}\n`;
}

function assStamp(sec) {
  const cs = Math.max(0, Math.round(sec * 100));
  const h = Math.floor(cs / 360000);
  const m = Math.floor((cs % 360000) / 6000);
  const s = Math.floor((cs % 6000) / 100);
  const c = cs % 100;
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(c).padStart(2, "0")}`;
}

/** Разбивает реплику на две строки примерно поровну, чтобы плашка не закрывала лицо. */
function twoLines(text) {
  const words = text.trim().split(/\s+/);
  if (text.length <= 26 || words.length < 3) return text.trim();
  let best = 1;
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i += 1) {
    const left = words.slice(0, i).join(" ").length;
    const right = words.slice(i).join(" ").length;
    const diff = Math.abs(left - right);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = i;
    }
  }
  return `${words.slice(0, best).join(" ")}\\N${words.slice(best).join(" ")}`;
}

/** ASS: белый жирный текст на синей плашке #005AFF (в ASS цвет пишется &HAABBGGRR). */
function toAss(film) {
  const header = [
    "[Script Info]",
    "ScriptType: v4.00+",
    `PlayResX: ${film.width}`,
    `PlayResY: ${film.height}`,
    "WrapStyle: 2",
    "ScaledBorderAndShadow: yes",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    `Style: Sub,${SUB_FONT},54,&H00FFFFFF,&H00FFFFFF,&H00FF5A00,&H00FF5A00,-1,0,0,0,100,100,0,0,3,16,0,2,90,90,300,204`,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];
  const events = film.cues
    .filter((cue) => cue.text.trim())
    .map((cue) => `Dialogue: 0,${assStamp(cue.startSec)},${assStamp(cue.endSec)},Sub,,0,0,0,,${twoLines(cue.text)}`);
  return `${header.concat(events).join("\n")}\n`;
}

function voiceoverText(cues) {
  return cues.map((cue) => cue.text.trim()).filter(Boolean).join("\n");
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

function run(cmd, args, cwd) {
  const result = spawnSync(cmd, args, { encoding: "utf8", cwd, maxBuffer: 64 * 1024 * 1024 });
  if (result.error) throw new Error(`${cmd}: ${result.error.message}`);
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || "").trim().split("\n").slice(-12).join("\n");
    throw new Error(detail || `${cmd} завершился с кодом ${result.status}`);
  }
  return result.stdout ?? "";
}

function shotIndex(file) {
  const base = file.toLowerCase();
  const ext = extname(base);
  if (!VIDEO_EXT.has(ext) && !IMAGE_EXT.has(ext)) return null;
  const stem = base.slice(0, -ext.length);
  let match = stem.match(/^0*(\d+)$/);
  if (match) return Number(match[1]);
  match = stem.match(/_0*(\d+)_[0-9]+(?:\.[0-9]+)?s$/);
  if (match) return Number(match[1]);
  match = stem.match(/(?:shot|шот)[-_ ]?0*(\d+)$/);
  if (match) return Number(match[1]);
  return null;
}

function findShots(dir, film, draft) {
  if (!existsSync(dir)) fail(`Нет папки шотов: ${dir}`);
  const found = new Map();
  for (const name of readdirSync(dir).sort()) {
    const index = shotIndex(name);
    if (!index) continue;
    const isVideo = VIDEO_EXT.has(extname(name.toLowerCase()));
    const prev = found.get(index);
    // Видео важнее картинки с тем же номером.
    if (prev && (prev.isVideo || !isVideo)) continue;
    found.set(index, { file: join(dir, name), isVideo });
  }
  const missing = film.shots.filter((shot) => !found.has(shot.index)).map((shot) => String(shot.index).padStart(2, "0"));
  if (missing.length > 0) {
    fail(`В папке нет шотов ${missing.join(", ")}. Нужны 01–${String(film.shots.length).padStart(2, "0")} (mp4/mov/webm; PNG только для --draft).`);
  }
  const shots = film.shots.map((shot) => ({ ...shot, ...found.get(shot.index) }));
  const stills = shots.filter((shot) => !shot.isVideo).map((shot) => String(shot.index).padStart(2, "0"));
  if (stills.length > 0 && !draft) {
    fail(
      `Шоты ${stills.join(", ")} — картинки, а не видео. Чистовой ролик собирается из шотов видеомодели (image-to-video по промптам из сценария).\n` +
      "Для черновика из PNG добавьте --draft.",
    );
  }
  return shots;
}

function probeFrameSize(file) {
  const out = run("ffprobe", [
    "-v", "error",
    "-select_streams", "v:0",
    "-show_entries", "stream=width,height",
    "-of", "csv=p=0:s=x",
    file,
  ]);
  const [w, h] = out.trim().split("x").map((part) => Number(part));
  if (!Number.isFinite(w) || !Number.isFinite(h) || w < 1 || h < 1) {
    fail(`Не удалось прочитать размер логотипа: ${file}`);
  }
  return { w, h };
}

/**
 * Брендбук, «Сетка»: у горизонтального знака отступ слева равен его высоте,
 * у вертикального — трети высоты. Низ знака остаётся выше блока субтитров
 * (MarginV 300, две строки 54px, обводка 16px).
 */
function logoLayout(film, logoPath) {
  const native = probeFrameSize(logoPath);
  const stacked = native.h > native.w;
  const ratio = native.h / native.w;
  const marginFor = (height) => Math.max(1, Math.round(height * (stacked ? 1 / 3 : 1)));
  const subtitleTop = film.height - 300 - (54 + 16) * 2 - 24;
  let width = Math.round(film.width * 0.42);
  let height = Math.max(1, Math.round(width * ratio));
  for (let guard = 0; guard < 12; guard += 1) {
    const inset = marginFor(height);
    const fitsWidth = inset + width <= film.width - 4;
    const fitsHeight = inset + height <= subtitleTop;
    if (fitsWidth && fitsHeight) {
      return { width, height, x: inset, y: Math.round(subtitleTop - height) };
    }
    width = Math.max(1, Math.floor(width * 0.85));
    height = Math.max(1, Math.round(width * ratio));
  }
  const inset = marginFor(height);
  return {
    width,
    height,
    x: Math.max(0, Math.min(inset, film.width - width)),
    y: Math.max(0, Math.min(Math.round(subtitleTop - height), film.height - height)),
  };
}

function probeDuration(file) {
  const out = run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", file]);
  const value = Number(out.trim());
  if (!Number.isFinite(value)) throw new Error(`ffprobe не прочитал длительность ${file}`);
  return value;
}

/** Каждый шот → 1080×1920, 30 fps, ровно своей длительности. */
function renderShot(shot, film, output) {
  const { width: W, height: H } = film;
  const dur = shot.durationSec;
  const frames = Math.round(dur * FPS);
  const cover = `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1`;
  if (shot.isVideo) {
    const src = probeDuration(shot.file);
    const pad = src < dur ? `,tpad=stop_mode=clone:stop_duration=${(dur - src + 0.1).toFixed(2)}` : "";
    run("ffmpeg", [
      "-y", "-i", shot.file, "-an",
      "-vf", `${cover},fps=${FPS}${pad}`,
      "-frames:v", String(frames),
      "-c:v", "libx264", "-preset", "medium", "-crf", "14", "-pix_fmt", "yuv420p", output,
    ]);
  } else {
    // Медленный наезд 1.00 → 1.06, чтобы аниматик не стоял.
    const zoom = `zoompan=z='1+0.06*on/${frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${W}x${H}:fps=${FPS}`;
    run("ffmpeg", [
      "-y", "-loop", "1", "-i", shot.file,
      "-vf", `scale=${W * 2}:${H * 2}:force_original_aspect_ratio=increase,crop=${W * 2}:${H * 2},${zoom},setsar=1`,
      "-frames:v", String(frames),
      "-c:v", "libx264", "-preset", "medium", "-crf", "14", "-pix_fmt", "yuv420p", output,
    ]);
  }
}

function concatVideo(files, output) {
  const listPath = `${output}.txt`;
  writeFileSync(listPath, files.map((file) => `file '${file.split("\\").join("/")}'`).join("\n"), "utf8");
  run("ffmpeg", ["-y", "-f", "concat", "-safe", "0", "-i", listPath, "-c", "copy", output]);
}

/** Запись диктора: без ускорения больше 8%, затем точно по длине ролика. */
function fitVoice(input, total, output) {
  const dur = probeDuration(input);
  const filters = [];
  if (dur > total + 0.05) {
    const tempo = dur / total;
    if (tempo > MAX_TEMPO) {
      fail(
        `Озвучка ${dur.toFixed(2)} с, а ролик ${total} с: пришлось бы ускорить голос в ${tempo.toFixed(2)} раза, это слышно.\n` +
        "Перезапишите в темпе ~3 слова в секунду или срежьте паузы в начале и конце.",
      );
    }
    filters.push(`atempo=${tempo.toFixed(4)}`);
  }
  filters.push("apad", `atrim=0:${total}`);
  run("ffmpeg", ["-y", "-i", input, "-af", filters.join(","), "-ar", "48000", "-ac", "2", "-c:a", "pcm_s16le", output]);
  return dur;
}

function psQuote(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

function speakSapi(text, wavPath) {
  const scriptPath = `${wavPath}.ps1`;
  const body = `
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$synth.Rate = 1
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
  run("edge-tts", ["--voice", "ru-RU-SvetlanaNeural", "--rate", "+10%", "--text", text, "--write-media", output]);
  if (!existsSync(output) || statSync(output).size < 1000) throw new Error("edge-tts не записал звук");
}

function speakSay(text, output) {
  run("say", ["-o", output, text]);
  if (!existsSync(output) || statSync(output).size < 1000) throw new Error("say не записал звук");
}

/** Черновой голос: каждая реплика ставится на своё время из сценария, без ускорения. */
function synthDraft(film, work, speak, ext, total) {
  const inputs = [];
  const parts = [];
  film.cues.forEach((cue, index) => {
    const raw = join(work, `cue-${index}.${ext}`);
    speak(cue.text, raw);
    const dur = probeDuration(raw);
    const room = cue.endSec - cue.startSec;
    if (dur > room + 0.3) console.warn(`Черновой голос: реплика ${index + 1} длится ${dur.toFixed(1)} с при ${room.toFixed(1)} с в сценарии.`);
    inputs.push("-i", raw);
    const ms = Math.round(cue.startSec * 1000);
    parts.push(`[${index}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${ms}|${ms}[c${index}]`);
  });
  const labels = film.cues.map((_, index) => `[c${index}]`).join("");
  const output = join(work, "voice-draft.wav");
  run("ffmpeg", [
    "-y", ...inputs,
    "-filter_complex", `${parts.join(";")};${labels}amix=inputs=${film.cues.length}:normalize=0,apad,atrim=0:${total}[a]`,
    "-map", "[a]", "-c:a", "pcm_s16le", output,
  ]);
  return output;
}

function resolveVoice(film, work, total, audioArg, draft) {
  if (audioArg) {
    const file = resolve(audioArg);
    if (!existsSync(file)) fail(`Нет файла озвучки: ${file}`);
    if (statSync(file).size < 1000) fail("Файл озвучки пустой. Тихий ролик не считается готовым.");
    const fitted = join(work, "voice.wav");
    const raw = fitVoice(file, total, fitted);
    return { file: fitted, via: `${file} (${raw.toFixed(2)} с)` };
  }
  if (!draft) {
    fail(
      "Нужна запись диктора: --audio voice.wav. Синтезированный голос годится только для черновика (--draft): " +
      "естественность голоса — критерий оценки.",
    );
  }
  const attempts = [];
  if (hasBin("edge-tts")) attempts.push(["edge-tts", () => synthDraft(film, work, speakEdge, "mp3", total)]);
  if (hasBin("say")) attempts.push(["say", () => synthDraft(film, work, speakSay, "aiff", total)]);
  if (process.platform === "win32") attempts.push(["системный голос Windows", () => synthDraft(film, work, speakSapi, "wav", total)]);
  const errors = [];
  for (const [name, make] of attempts) {
    try {
      return { file: make(), via: `${name} (черновик)` };
    } catch (error) {
      errors.push(`${name}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  fail(["Нет озвучки и нечем синтезировать черновую.", errors.join("\n") || "edge-tts и say в PATH нет.", "Положите WAV или MP3 и передайте --audio."].join("\n"));
}

function finalPass({ film, video, voice, music, logo, out, total, bitrate, work }) {
  const args = ["-y", "-i", video, "-i", voice];
  const filters = [];
  let v = "[0:v]";
  let next = 2;
  if (music) {
    args.push("-i", music);
    filters.push(`[1:a]volume=1.0[vo];[${next}:a]atrim=0:${total},volume=0.15,afade=t=out:st=${(total - 0.6).toFixed(2)}:d=0.6[mu];[vo][mu]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[a]`);
    next += 1;
  } else {
    filters.push("[1:a]loudnorm=I=-16:TP=-1.5:LRA=11[a]");
  }
  if (logo) {
    args.push("-loop", "1", "-t", String(total), "-i", logo);
    const from = film.logoFromSec;
    const placed = logoLayout(film, logo);
    filters.push(`[${next}:v]scale=${placed.width}:${placed.height},format=rgba,fade=t=in:st=${from}:d=0.3:alpha=1[lg]`);
    filters.push(`${v}[lg]overlay=${placed.x}:${placed.y}:enable='gte(t,${from})'[vl]`);
    v = "[vl]";
    next += 1;
  }
  filters.push(`${v}subtitles=subs.ass:fontsdir=.[v]`);
  args.push(
    "-filter_complex", filters.join(";"),
    "-map", "[v]", "-map", "[a]",
    "-c:v", "libx264", "-profile:v", "high", "-pix_fmt", "yuv420p",
    "-b:v", bitrate, "-maxrate", bitrate, "-bufsize", "16000k",
    "-r", String(FPS),
    "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
    "-t", total.toFixed(3),
    "-movflags", "+faststart",
    out,
  );
  run("ffmpeg", args, work);
}

// Папка размера уходит клиенту как есть: в ней только MP4 («Цифра»: 1080x1920/1080x1920_<название>_mp4).
// Субтитры и текст голоса — рядом, в _service, чтобы не попасть в сдачу.
function writeSidecars(out, film) {
  const service = join(dirname(dirname(out)), "_service");
  const stem = basename(out).replace(/\.[^.]+$/, "");
  const srtPath = join(service, `${stem}.srt`);
  const textPath = join(service, `${stem}.voice.txt`);
  mkdirSync(dirname(out), { recursive: true });
  mkdirSync(service, { recursive: true });
  writeFileSync(srtPath, toSrt(film.cues), "utf8");
  writeFileSync(textPath, `${voiceoverText(film.cues)}\n`, "utf8");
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
  const total = totalOf(film);
  if (total > film.maxSec + 0.001) fail(`Раскадровка ${total} с длиннее ${film.maxSec} с`);
  if (process.argv.includes("--dump")) {
    process.stdout.write(toSrt(film.cues));
    return;
  }
  const draft = flag("--draft");
  const shotsDir = arg("--shots");
  if (!shotsDir) fail("Нужна папка шотов: node scripts/assemble-ai-film.mjs --shots <папка> --audio <файл> --logo <logo.png>");
  const shots = findShots(resolve(shotsDir), film, draft);
  const logoArg = arg("--logo");
  const logo = logoArg ? resolve(logoArg) : "";
  if (logo && !existsSync(logo)) fail(`Нет файла логотипа: ${logo}`);
  if (!logo && !draft) fail("Нужен логотип: --logo logo.png (белый, прозрачный фон). Модель логотип не рисует — он искажается.");
  const musicArg = arg("--music");
  const music = musicArg ? resolve(musicArg) : "";
  if (music && !existsSync(music)) fail(`Нет файла музыки: ${music}`);
  const campaign = sanitize(arg("--campaign") || "ai");
  const out = resolve(arg("--out") || join("1080x1920", `1080x1920_${campaign}_mp4${draft ? "_draft" : ""}.mp4`));
  const { srtPath, textPath } = writeSidecars(out, film);
  if (!hasBin("ffmpeg") || !hasBin("ffprobe")) {
    fail(["ffmpeg не найден в PATH. Субтитры уже записаны, MP4 появится той же командой после установки ffmpeg.", `SRT: ${srtPath}`].join("\n"));
  }
  const work = mkdtempSync(join(tmpdir(), "ozon-ai-"));
  try {
    writeFileSync(join(work, "subs.ass"), toAss(film), "utf8");
    const fontsDir = join(root, "fonts");
    if (existsSync(fontsDir)) {
      for (const name of readdirSync(fontsDir)) {
        if (/\.(otf|ttf)$/i.test(name)) copyFileSync(join(fontsDir, name), join(work, name));
      }
    }
    const parts = shots.map((shot, index) => {
      const file = join(work, `shot-${index + 1}.mp4`);
      renderShot(shot, film, file);
      return file;
    });
    const video = join(work, "video.mp4");
    concatVideo(parts, video);
    const voice = resolveVoice(film, work, total, arg("--audio"), draft);
    let bitrate = "12000k";
    finalPass({ film, video, voice: voice.file, music, logo, out, total, bitrate, work });
    let size = statSync(out).size;
    if (size > MAX_BYTES) {
      bitrate = "6000k";
      finalPass({ film, video, voice: voice.file, music, logo, out, total, bitrate, work });
      size = statSync(out).size;
    }
    const duration = probeDuration(out);
    if (duration > film.maxSec + 0.05 || size > MAX_BYTES) {
      rmSync(out, { force: true });
      fail(`Ролик ${duration.toFixed(2)} с и ${(size / 1024 / 1024).toFixed(1)} МБ не проходит ТЗ (до ${film.maxSec} с и ${film.maxMb} МБ). Файл удалён.`);
    }
    console.log(`MP4: ${out}${draft ? " (черновик, не для сдачи)" : ""}`);
    console.log(`SRT: ${srtPath}`);
    console.log(`Текст голоса: ${textPath}`);
    console.log(`Озвучка: ${voice.via}`);
    if (!logo) console.log("Логотип не наложен (черновик).");
    console.log(`Хроно ${duration.toFixed(2)} с, вес ${(size / 1024 / 1024).toFixed(1)} МБ, 1080×1920`);
    console.log(`Шрифт субтитров: ${SUB_FONT}. Если он не установлен в системе, положите .otf в папку fonts/ репозитория.`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

main();
