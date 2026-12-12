export type Channel = "ooh" | "dooh" | "digital" | "ai";

export type FileKind = "jpg" | "png" | "gif" | "html" | "tiff" | "mp4";

export type DisclaimerMode = "required" | "omit";

export interface FormatSpec {
  id: string;
  channel: Channel;
  title: string;
  /** Имя размера в папке и в файле: миллиметры для OOH, пиксели для остальных. */
  sizeLabel: string;
  widthPx: number;
  heightPx: number;
  safePx: number;
  fileKind: FileKind;
  disclaimer: DisclaimerMode;
  defaultOn: boolean;
  hint?: string;
  widthMm?: number;
  heightMm?: number;
  dpi?: number;
  /** Минимальная высота плашки дисклеймера в пикселях кадра. */
  disclaimerMinPx?: number;
  /** Хронометраж ролика, секунды. */
  durationSec?: number;
  /** Верхняя граница веса файла, килобайты. */
  maxKb?: number;
  /** Доля площади кадра, которую может занимать текст. Лимит VK Ads. */
  maxTextShare?: number;
  /** Строка маркировки рекламы, если площадка её требует. */
  adLabel?: string;
}

export interface DeliveryFile {
  folder: string;
  filename: string;
  kind: "preview-jpg" | "print-tiff" | "digital" | "dooh-mp4" | "ai-mp4";
  note?: string;
}

export interface DeliveryManifest {
  offer: string;
  campaign: string;
  contractor: string;
  rules: Record<Channel, string>;
  files: DeliveryFile[];
}
