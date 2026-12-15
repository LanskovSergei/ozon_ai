export type Channel = "ooh" | "dooh" | "digital" | "ai";

export type FileKind = "jpg" | "png" | "gif" | "html" | "tiff" | "mp4" | "svg" | "webp";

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
  /** Если задано, охранное поле не одинаковое со всех сторон. Иначе берётся safePx. */
  safeTopPx?: number;
  safeRightPx?: number;
  safeBottomPx?: number;
  safeLeftPx?: number;
  fileKind: FileKind;
  /**
   * Digital: подрядчик (площадка) из медиаплана — папка и префикс файла при сдаче клиенту.
   * Пусто — берётся поле «Подрядчик» в плагине (свой список форматов из CSV).
   */
  contractor?: string;
  disclaimer: DisclaimerMode;
  defaultOn: boolean;
  hint?: string;
  /**
   * false — отдельный ассет листа Digital (иконка, логотип площадки), не баннер:
   * офферный дисклеймер и бейдж 18+ на кадр не ставятся.
   * Пустое значение значит «ставить», кроме канала ai.
   */
  ageMark?: boolean;
  widthMm?: number;
  heightMm?: number;
  dpi?: number;
  /** Минимальная высота плашки дисклеймера в пикселях кадра. */
  disclaimerMinPx?: number;
  /**
   * Высота строчной буквы дисклеймера («н», «т») по ТТ оператора, пиксели кадра.
   * Это не высота плашки: кегль считается из реальной высоты буквы шрифта.
   */
  legalLetterPx?: number;
  /** Высота цифры знака 18+ по ТТ, пиксели кадра. Шрифт полужирный. */
  ageDigitPx?: number;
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
