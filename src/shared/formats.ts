import type { Channel, DisclaimerMode, FileKind, FormatSpec } from "./types";
import { mmToPx } from "./units";

/**
 * Стартовый набор носителей.
 * В презентации брифа нет медиаплана и таблиц площадок — только правила сдачи.
 * Этот список заменяется вставкой своего ТТ, его не нужно считать медиапланом тендера.
 */

function digital(
  id: string,
  title: string,
  width: number,
  height: number,
  hint: string,
  defaultOn = false,
): FormatSpec {
  const shortSide = Math.min(width, height);
  const safePx = height <= 120
    ? Math.max(4, Math.round(height * 0.08))
    : Math.max(8, Math.round(shortSide * 0.04));
  return {
    id,
    channel: "digital",
    title,
    sizeLabel: `${width}x${height}`,
    widthPx: width,
    heightPx: height,
    safePx,
    fileKind: "jpg",
    disclaimer: "required",
    defaultOn,
    hint,
  };
}

function screen(
  channel: "dooh" | "ai",
  id: string,
  title: string,
  width: number,
  height: number,
  hint: string,
  defaultOn = false,
): FormatSpec {
  const shortSide = Math.min(width, height);
  return {
    id,
    channel,
    title,
    sizeLabel: `${width}x${height}`,
    widthPx: width,
    heightPx: height,
    safePx: Math.max(16, Math.round(shortSide * 0.05)),
    fileKind: "mp4",
    disclaimer: channel === "ai" ? "omit" : "required",
    defaultOn,
    hint,
  };
}

function printFormat(
  id: string,
  title: string,
  widthMm: number,
  heightMm: number,
  dpi: number,
  safeMm: number,
  hint: string,
  defaultOn = false,
): FormatSpec {
  return {
    id,
    channel: "ooh",
    title,
    sizeLabel: `${widthMm}x${heightMm}`,
    widthPx: mmToPx(widthMm, dpi),
    heightPx: mmToPx(heightMm, dpi),
    safePx: mmToPx(safeMm, dpi),
    fileKind: "tiff",
    disclaimer: "required",
    defaultOn,
    hint,
    widthMm,
    heightMm,
    dpi,
  };
}

export const STARTER_FORMATS: FormatSpec[] = [
  printFormat("ooh-city", "Ситиформат", 1200, 1800, 30, 40, "1200×1800 мм, 30 dpi. Вылеты в кадр не входят.", true),
  printFormat("ooh-billboard", "Щит 6×3", 6000, 3000, 12, 80, "6000×3000 мм, 12 dpi. Вылеты в кадр не входят.", true),
  printFormat("ooh-supersite", "Суперсайт 15×5", 15000, 5000, 6, 150, "15000×5000 мм, 6 dpi. Вылеты в кадр не входят."),
  printFormat("ooh-pillar", "Пиллар", 1400, 3000, 24, 50, "1400×3000 мм, 24 dpi. Вылеты в кадр не входят."),

  screen("dooh", "dooh-fhd", "DOOH FHD", 1920, 1080, "Горизонтальный экран", true),
  screen("dooh", "dooh-portrait", "DOOH портрет", 1080, 1920, "Вертикальный экран", true),
  screen("dooh", "dooh-uhd", "DOOH 4K", 3840, 2160, "Горизонтальный 4K"),
  screen("dooh", "dooh-hd", "DOOH HD", 1280, 720, "Горизонтальный HD"),
  screen("dooh", "dooh-square", "DOOH квадрат", 1080, 1080, "Квадратный экран"),

  digital("d-300x250", "Медиабаннер", 300, 250, "Yandex / VK / myTarget", true),
  digital("d-240x400", "240×400", 240, 400, "Yandex"),
  digital("d-300x600", "300×600", 300, 600, "Yandex", true),
  digital("d-728x90", "728×90", 728, 90, "Yandex", true),
  digital("d-160x600", "160×600", 160, 600, "Yandex"),
  digital("d-970x250", "970×250", 970, 250, "Yandex"),
  digital("d-320x50", "320×50", 320, 50, "Мобильный баннер"),
  digital("d-320x100", "320×100", 320, 100, "Мобильный баннер"),
  digital("d-336x280", "336×280", 336, 280, "IAB"),
  digital("d-1080", "Квадрат 1080", 1080, 1080, "VK / performance", true),
  digital("d-1080x1350", "Портрет 4:5", 1080, 1350, "VK"),
  digital("d-stories", "Stories", 1080, 1920, "Stories", true),
  digital("d-1920x1080", "Обложка 16:9", 1920, 1080, "Digital / video cover", true),

  screen("ai", "ai-fhd", "AI-ролик", 1920, 1080, "Кадр раскадровки. Дисклеймер не ставится. Размер замените, если во вкладке ТТ он другой.", true),
];

const CHANNELS: Channel[] = ["ooh", "dooh", "digital", "ai"];
const KINDS: FileKind[] = ["jpg", "png", "gif", "html", "tiff", "mp4"];
const MODES: DisclaimerMode[] = ["required", "omit"];

const CHANNEL_ALIASES: Record<string, Channel> = {
  ooh: "ooh",
  print: "ooh",
  статика: "ooh",
  печать: "ooh",
  dooh: "dooh",
  цифра: "dooh",
  digital: "digital",
  диджитал: "digital",
  баннер: "digital",
  ai: "ai",
  аи: "ai",
  "ai-ролик": "ai",
};

const KIND_ALIASES: Record<string, FileKind> = {
  jpg: "jpg",
  jpeg: "jpg",
  png: "png",
  gif: "gif",
  html: "html",
  htm: "html",
  tiff: "tiff",
  tif: "tiff",
  mp4: "mp4",
};

export function parseFormats(raw: unknown): FormatSpec[] {
  const rows = asRows(raw);
  if (rows.length === 0) throw new Error("В списке нет форматов");
  if (rows.length > 200) throw new Error("Слишком много форматов, максимум 200");
  const formats = rows.map((row, index) => parseRow(row, index + 1));
  const ids = new Set<string>();
  for (const format of formats) {
    if (ids.has(format.id)) throw new Error(`Повторяется id «${format.id}»`);
    ids.add(format.id);
  }
  return formats;
}

function asRows(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === "string") return rowsFromText(raw);
  throw new Error("Нужен JSON-массив или таблица");
}

function rowsFromText(text: string): unknown[] {
  const trimmed = text.trim();
  if (!trimmed) throw new Error("Пустой список");
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      throw new Error("JSON не разбирается");
    }
    if (Array.isArray(parsed)) return parsed;
    throw new Error("JSON должен быть массивом");
  }
  const lines = trimmed.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const delimiter = lines[0].includes(";") ? ";" : lines[0].includes("\t") ? "\t" : ",";
  let start = 0;
  const header = splitCells(lines[0], delimiter).map((cell) => cell.toLowerCase());
  if (header[0] === "channel" || header[0] === "канал") start = 1;
  return lines.slice(start).map((line) => cellsToRow(splitCells(line, delimiter)));
}

function splitCells(line: string, delimiter: string): string[] {
  if (!line.includes('"')) return line.split(delimiter).map((cell) => cell.trim());
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === delimiter && !quoted) {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

function cellsToRow(cells: string[]): Record<string, string> {
  const [channel, title, width, height, safe, fileKind, disclaimer, sizeLabel, defaultOn] = cells;
  return {
    channel: channel ?? "",
    title: title ?? "",
    widthPx: width ?? "",
    heightPx: height ?? "",
    safePx: safe ?? "",
    fileKind: fileKind ?? "",
    disclaimer: disclaimer ?? "",
    sizeLabel: sizeLabel ?? "",
    defaultOn: defaultOn ?? "",
  };
}

function parseRow(row: unknown, line: number): FormatSpec {
  if (!row || typeof row !== "object") throw new Error(`Строка ${line}: нужен объект`);
  const record = row as Record<string, unknown>;
  const channel = readChannel(record.channel, line);
  const widthPx = readPositive(record.widthPx ?? record.width, line, "ширина");
  const heightPx = readPositive(record.heightPx ?? record.height, line, "высота");
  const safePx = readNonNegative(record.safePx ?? record.safe ?? 0, line);
  const fileKind = readKind(blank(record.fileKind) ? (blank(record.kind) ? defaultKind(channel) : record.kind) : record.fileKind, line);
  const disclaimer = readMode(
    blank(record.disclaimer) ? (channel === "ai" ? "omit" : "required") : record.disclaimer,
    line,
  );
  const title = String(record.title ?? `${widthPx}x${heightPx}`).trim();
  if (!title) throw new Error(`Строка ${line}: нет названия`);
  const sizeLabel = String(record.sizeLabel ?? `${widthPx}x${heightPx}`).trim() || `${widthPx}x${heightPx}`;
  const id = String(record.id ?? `${channel}-${sizeLabel}-${line}`).trim();
  const defaultOn = blank(record.defaultOn) ? true : truthy(record.defaultOn);
  const hint = blank(record.hint) ? undefined : String(record.hint);
  return {
    id,
    channel,
    title,
    sizeLabel,
    widthPx,
    heightPx,
    safePx,
    fileKind,
    disclaimer,
    defaultOn,
    hint,
  };
}

function readChannel(value: unknown, line: number): Channel {
  const key = String(value ?? "").trim().toLowerCase().replace(/ё/g, "е");
  const channel = CHANNEL_ALIASES[key];
  if (!channel || !CHANNELS.includes(channel)) {
    throw new Error(`Строка ${line}: канал «${value}» — нужен ooh, dooh, digital или ai`);
  }
  return channel;
}

function readKind(value: unknown, line: number): FileKind {
  const key = String(value ?? "").trim().toLowerCase();
  const kind = KIND_ALIASES[key];
  if (!kind || !KINDS.includes(kind)) throw new Error(`Строка ${line}: формат файла «${value}» не поддерживается`);
  return kind;
}

function readMode(value: unknown, line: number): DisclaimerMode {
  const key = String(value ?? "").trim().toLowerCase();
  if (key === "omit" || key === "нет" || key === "без") return "omit";
  if (key === "required" || key === "да" || key === "") return "required";
  if (!MODES.includes(key as DisclaimerMode)) {
    throw new Error(`Строка ${line}: дисклеймер «${value}» — required или omit`);
  }
  return key as DisclaimerMode;
}

function readPositive(value: unknown, line: number, label: string): number {
  const number = Number(String(value ?? "").replace(",", "."));
  if (!Number.isFinite(number) || number <= 0 || Math.round(number) !== number) {
    throw new Error(`Строка ${line}: ${label} должна быть целым числом больше нуля`);
  }
  return number;
}

function readNonNegative(value: unknown, line: number): number {
  const number = Number(String(value ?? "").replace(",", "."));
  if (!Number.isFinite(number) || number < 0 || Math.round(number) !== number) {
    throw new Error(`Строка ${line}: охранное поле должно быть целым числом от нуля`);
  }
  return number;
}

function defaultKind(channel: Channel): FileKind {
  if (channel === "ooh") return "tiff";
  if (channel === "dooh" || channel === "ai") return "mp4";
  return "jpg";
}

function blank(value: unknown): boolean {
  return value == null || String(value).trim() === "";
}

function truthy(value: unknown): boolean {
  const key = String(value).trim().toLowerCase();
  return key === "1" || key === "true" || key === "да" || key === "yes";
}
