import { OFFER_TITLE } from "./brand";
import type { Channel, DeliveryFile, DeliveryManifest, FormatSpec } from "./types";

export function sanitizeFilePart(input: string): string {
  const cleaned = input
    .trim()
    .replace(/\s+/g, "_")
    .replace(/[\\/:*?"<>|]/g, "")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
  return cleaned || "maket";
}

function sourceNote(format: FormatSpec): string {
  if (format.fileKind === "gif") {
    return "Плагин отдаёт PNG. Настоящий GIF с лимитом веса собирает node scripts/convert-delivery.mjs. В имени размер, не вес.";
  }
  if (format.fileKind === "webp") {
    return "Плагин отдаёт PNG. Настоящий WEBP с лимитом веса собирает node scripts/convert-delivery.mjs.";
  }
  if (format.fileKind === "svg") return "Figma экспортирует SVG.";
  if (format.fileKind === "html") return "Кадр — исходник. HTML собирается отдельно, в имени размер, не вес.";
  return "";
}

function weightLabel(maxKb: number): string {
  return maxKb % 1024 === 0 ? `${maxKb / 1024} МБ` : `${maxKb} КБ`;
}

function deliveryNote(format: FormatSpec, base: string): string {
  const parts = [base];
  if (format.durationSec) parts.push(`Хроно ${format.durationSec} с.`);
  if (format.maxKb) parts.push(`Вес до ${weightLabel(format.maxKb)}.`);
  if (format.adLabel) parts.push(format.adLabel);
  return parts.join(" ");
}

/** Пиксели кадра в имени сдачи. Латинская x — как в уже существующих именах, не знак ×. */
function pixelSize(format: FormatSpec): string {
  return `${format.widthPx}x${format.heightPx}`;
}

export function filesFor(format: FormatSpec, campaign: string, contractor: string): DeliveryFile[] {
  const name = sanitizeFilePart(campaign);
  if (format.channel === "ooh") {
    const size = sanitizeFilePart(format.sizeLabel);
    return [
      {
        folder: size,
        filename: `${size}_${name}_jpg`,
        kind: "preview-jpg",
        note: "Preview. Figma отдаёт этот кадр как JPG. Плагин файл на диск не пишет.",
      },
      {
        folder: size,
        filename: `${size}_${name}_tiff`,
        kind: "print-tiff",
        note: "Имя для TIFF, который сохраняют из Figma с этого же кадра. Плагин байты TIFF не пишет. Из JPG его собирает node scripts/convert-delivery.mjs.",
      },
    ];
  }
  if (format.channel === "dooh") {
    const size = pixelSize(format);
    return [
      {
        folder: size,
        filename: `${size}_${name}_mp4`,
        kind: "dooh-mp4",
        note: deliveryNote(
          format,
          "Кадр задаёт размер ролика. Плагин не экспортирует MP4: ролик собирается из Master_KK-140day_1920х1080 или Master_KK-140day_1080х1920, проект After Effects «ФРК август». Эти файлы в репозиторий не кладутся.",
        ),
      },
    ];
  }
  if (format.channel === "ai") {
    const size = pixelSize(format);
    return [
      {
        folder: size,
        filename: `${size}_${name}_mp4.mp4`,
        kind: "ai-mp4",
        note: deliveryNote(
          format,
          "Без дисклеймера и маркировки. На экране «Кредитная карта» и «до 140 дней», как в Master_KK-140day, 5 с. Картинка — слои мастера KV_Trail / KV_Trail1, они двигаются между шотами, карточка не обрезается. Nano Banana выключена, пока не включена галка. Ролик на странице «Ресайзы»: выделите кадр «AI-ролик · Motion» и нажмите Play на таймлайне Motion.",
        ),
      },
    ];
  }
  // Папка — подрядчик формата из медиаплана (VK, Avito, Scanners…). Поле «Подрядчик»
  // нужно только своим форматам из CSV, у которых подрядчика нет.
  const owner = sanitizeFilePart(format.contractor || contractor);
  const size = pixelSize(format);
  const base = sourceNote(format);
  const note = deliveryNote(format, base).trim();
  return [
    {
      folder: owner,
      filename: `${owner}_${size}`,
      kind: "digital",
      note: note || undefined,
    },
  ];
}

export function layerNameFor(files: DeliveryFile[]): string {
  const primary = files.find((file) => file.kind !== "print-tiff") ?? files[0];
  return primary.filename.replace(/\.(jpg|jpeg|png|tif|tiff|mp4|svg|webp|gif|html)$/i, "");
}

export function deliveryTree(files: DeliveryFile[]): string {
  const grouped = new Map<string, DeliveryFile[]>();
  for (const file of files) {
    const list = grouped.get(file.folder) ?? [];
    list.push(file);
    grouped.set(file.folder, list);
  }
  const lines: string[] = [];
  for (const [folder, entries] of grouped) {
    lines.push(`${folder}/`);
    for (const entry of entries) lines.push(`  ${entry.filename}`);
  }
  return lines.join("\n");
}

const RULES: Record<Channel, string> = {
  ooh: "Папка — размер макета. Два файла: размер_название_jpg (preview, JPG из Figma) и размер_название_tiff (имя TIFF, который сохраняют из Figma; плагин байты TIFF не пишет). Кадр в пикселях считается из миллиметров и dpi листа «ТТ_Статика».",
  dooh: "Папка — размер ролика в пикселях. Файл: размер_название_mp4. Плагин пишет кадр, не MP4. Исходник движения — Master_KK-140day, его в репозиторий не кладём.",
  digital: "Папка — подрядчик (площадка из медиаплана: VK, Avito, Scanners…). Файл: подрядчик_размер. Размер — пиксели, не вес. У digital-баннера из дисклеймера убрана первая строка «ООО «ОЗОН БАНК».",
  ai: "Ролик 9:16, 1080×1920, 5 с (в ТТ до 10 с и 50 МБ). Картинка — слои KV_Trail / KV_Trail1, они двигаются между шотами. Nano Banana выключена. На экране «Кредитная карта» и «до 140 дней». Дисклеймер не ставим. Ролик на странице «Ресайзы»: выделите кадр «AI-ролик · Motion» и нажмите Play на таймлайне Motion.",
};

export function buildManifest(
  formats: FormatSpec[],
  campaign: string,
  contractor: string,
): DeliveryManifest {
  const files = formats.flatMap((format) => filesFor(format, campaign, contractor));
  return {
    offer: OFFER_TITLE,
    campaign: campaign.trim(),
    contractor: contractor.trim(),
    rules: RULES,
    files,
  };
}
