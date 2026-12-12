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

export function filesFor(format: FormatSpec, campaign: string, contractor: string): DeliveryFile[] {
  const name = sanitizeFilePart(campaign);
  const size = sanitizeFilePart(format.sizeLabel);
  if (format.channel === "ooh") {
    return [
      { folder: size, filename: `${size}_${name}_jpg.jpg`, kind: "preview-jpg" },
      {
        folder: size,
        filename: `${size}_${name}_tiff.tiff`,
        kind: "print-tiff",
        note: "Тот же кадр. Figma отдаёт JPG-превью, в сдачу кладётся TIFF.",
      },
    ];
  }
  if (format.channel === "dooh") {
    return [
      {
        folder: size,
        filename: `${size}_${name}_mp4.mp4`,
        kind: "dooh-mp4",
        note: "Кадр задаёт размер ролика. MP4 собирается из анимации.",
      },
    ];
  }
  if (format.channel === "ai") {
    return [
      {
        folder: size,
        filename: `${size}_${name}_mp4.mp4`,
        kind: "ai-mp4",
        note: "Без дисклеймера и маркировки.",
      },
    ];
  }
  const owner = sanitizeFilePart(contractor);
  return [
    {
      folder: owner,
      filename: `${owner}_${size}.${format.fileKind}`,
      kind: "digital",
      note: format.fileKind === "gif" || format.fileKind === "html"
        ? "Кадр — исходник. HTML и GIF собираются отдельно, в имени размер, не вес."
        : undefined,
    },
  ];
}

export function layerNameFor(files: DeliveryFile[]): string {
  const primary = files.find((file) => file.kind !== "print-tiff") ?? files[0];
  return primary.filename.replace(/\.[^.]+$/, "");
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
  ooh: "Папка — размер макета. Два файла: размер_название_jpg и размер_название_tiff.",
  dooh: "Папка — размер ролика в пикселях. Файл: размер_название_mp4.",
  digital: "Папка — подрядчик. Файл: подрядчик_размер. Размер — габариты, не вес.",
  ai: "Один ролик по ТЗ. Дисклеймер и маркировку не добавляем.",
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
