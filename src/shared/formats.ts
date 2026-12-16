import type { Channel, DisclaimerMode, FileKind, FormatSpec } from "./types";
import { AGE_TO_LEGAL } from "./layout";
import { mmToPx } from "./units";

/**
 * Стартовый набор — листы «ТТ_Статика», «ТТ_Цифра», «Digital» и «AI Ролик».
 * Мастера KV_Trail 1920×1080 и KV_Trail1 1080×1920 в таблицу носителей не входят.
 * Слайды 16:9 дизайн-системы тоже не носители.
 *
 * Строки статики без dpi (призма 5,8×3, BB 6000×3000, призма 6×2,8 — размер
 * из её ТТ) собираются при 60 dpi, как остальные BB листа; дисклеймер — 5% площади.
 * DOOH MF без размера в пикселях в список не попал.
 */

const AD_LABEL = "Реклама. Рекламодатель: ООО «ОЗОН Банк», ИНН 9703077050";

function printFormat(args: {
  id: string;
  title: string;
  printW: number;
  printH: number;
  infoW: number;
  infoH: number;
  dpi: number;
  disclaimerMm?: number;
  /** Высота цифры 18+ из ТТ оператора, мм. */
  ageMm?: number;
  areaDisclaimer?: boolean;
  sizeLabel: string;
  defaultOn?: boolean;
  hint: string;
}): FormatSpec {
  const widthPx = mmToPx(args.printW, args.dpi);
  const heightPx = mmToPx(args.printH, args.dpi);
  const insetX = Math.max(0, Math.round((widthPx - mmToPx(args.infoW, args.dpi)) / 2));
  const insetY = Math.max(0, Math.round((heightPx - mmToPx(args.infoH, args.dpi)) / 2));
  const stated = args.disclaimerMm ? mmToPx(args.disclaimerMm, args.dpi) : 0;
  const area = args.areaDisclaimer ? Math.ceil(heightPx * 0.05) : 0;
  const disclaimerMinPx = Math.max(stated, area);
  return {
    id: args.id,
    channel: "ooh",
    title: args.title,
    sizeLabel: args.sizeLabel,
    widthPx,
    heightPx,
    safePx: Math.max(insetX, insetY),
    safeTopPx: insetY,
    safeRightPx: insetX,
    safeBottomPx: insetY,
    safeLeftPx: insetX,
    fileKind: "tiff",
    disclaimer: "required",
    defaultOn: args.defaultOn ?? false,
    hint: args.hint,
    widthMm: args.printW,
    heightMm: args.printH,
    dpi: args.dpi,
    disclaimerMinPx: disclaimerMinPx || undefined,
    legalLetterPx: stated || undefined,
    ageDigitPx: args.ageMm ? mmToPx(args.ageMm, args.dpi) : stated ? Math.round(stated * AGE_TO_LEGAL) : undefined,
  };
}

function motion(args: {
  channel: "dooh" | "ai";
  id: string;
  title: string;
  width: number;
  height: number;
  durationSec?: number;
  maxKb?: number;
  disclaimer: DisclaimerMode;
  disclaimerPx?: number;
  /**
   * Высота цифры 18+ из ТТ оператора, px.
   * null — в строке листа высоты цифры нет, отношение 1,75 к букве не подставляется.
   */
  agePx?: number | null;
  safePx?: number;
  safeTopPx?: number;
  safeRightPx?: number;
  safeBottomPx?: number;
  safeLeftPx?: number;
  sizeLabel?: string;
  defaultOn?: boolean;
  hint: string;
}): FormatSpec {
  const area = args.disclaimer === "required" ? Math.ceil(args.height * 0.05) : 0;
  const stated = args.disclaimerPx ?? 0;
  const disclaimerMinPx = args.disclaimer === "required" ? Math.max(stated, area) : undefined;
  return {
    id: args.id,
    channel: args.channel,
    title: args.title,
    sizeLabel: args.sizeLabel ?? `${args.width}x${args.height}`,
    widthPx: args.width,
    heightPx: args.height,
    safePx: args.safePx ?? (stated > 0 ? stated : area),
    safeTopPx: args.safeTopPx,
    safeRightPx: args.safeRightPx,
    safeBottomPx: args.safeBottomPx,
    safeLeftPx: args.safeLeftPx,
    fileKind: "mp4",
    disclaimer: args.disclaimer,
    defaultOn: args.defaultOn ?? false,
    hint: args.hint,
    durationSec: args.durationSec,
    maxKb: args.maxKb,
    disclaimerMinPx,
    legalLetterPx: args.disclaimer === "required" && stated > 0 ? stated : undefined,
    ageDigitPx: args.agePx === null ? undefined : (args.agePx ?? (stated > 0 ? Math.round(stated * AGE_TO_LEGAL) : undefined)),
  };
}

/** Подрядчик digital-формата по id: папка «название подрядчика» при сдаче клиенту. */
const DIGITAL_CONTRACTORS: Record<string, string> = {
  vk: "VK",
  avito: "Avito",
  prg: "Programmatic",
  bankiros: "Банкирос",
  fm: "Formats_Media",
  gnezdo: "Gnezdo",
  rent: "Native_Rent",
  scan: "Scanners",
};

export function digitalContractorOf(id: string): string | undefined {
  const key = /^dig-([a-z]+)-/.exec(id)?.[1];
  return key ? DIGITAL_CONTRACTORS[key] : undefined;
}

function banner(args: {
  id: string;
  title: string;
  width: number;
  height: number;
  fileKind?: FileKind;
  maxKb?: number;
  disclaimer?: DisclaimerMode;
  safePx?: number;
  safeTopPx?: number;
  safeRightPx?: number;
  safeBottomPx?: number;
  safeLeftPx?: number;
  sizeLabel?: string;
  defaultOn?: boolean;
  hint: string;
  maxTextShare?: number;
  adLabel?: string;
  ageMark?: boolean;
}): FormatSpec {
  return {
    id: args.id,
    channel: "digital",
    title: args.title,
    contractor: digitalContractorOf(args.id),
    sizeLabel: args.sizeLabel ?? `${args.width}x${args.height}`,
    widthPx: args.width,
    heightPx: args.height,
    safePx: args.safePx ?? 0,
    safeTopPx: args.safeTopPx,
    safeRightPx: args.safeRightPx,
    safeBottomPx: args.safeBottomPx,
    safeLeftPx: args.safeLeftPx,
    fileKind: args.fileKind ?? "jpg",
    disclaimer: args.disclaimer ?? "required",
    defaultOn: args.defaultOn ?? false,
    hint: args.hint,
    maxKb: args.maxKb,
    maxTextShare: args.maxTextShare,
    adLabel: args.adLabel,
    ageMark: args.ageMark,
  };
}

const OOH: FormatSpec[] = [
  printFormat({
    id: "ooh-cf-1200x1760",
    title: "CF 1,2×1,8",
    printW: 1200,
    printH: 1760,
    infoW: 1070,
    infoH: 1660,
    dpi: 72,
    areaDisclaimer: true,
    sizeLabel: "1200x1760",
    defaultOn: true,
    hint: "Запечатка 1200×1760 мм, инфополе 1070×1660 мм, 72 dpi, TIFF. Дисклеймер не меньше 5% площади.",
  }),
  printFormat({
    id: "ooh-bb-5700x2900-60",
    title: "BB 6×3 5700×2900",
    printW: 5700,
    printH: 2900,
    infoW: 5600,
    infoH: 2800,
    dpi: 60,
    disclaimerMm: 35,
    ageMm: 105,
    sizeLabel: "5700x2900",
    hint: "Запечатка 5700×2900 мм, инфополе 5600×2800 мм, дисклеймер 35 мм (высота строчной буквы), 18+ 105 мм (высота цифры, ТТ-135 Russ), 60 dpi, TIFF.",
  }),
  printFormat({
    id: "ooh-bb-6000x3000-60-29",
    title: "BB 6×3 6000×3000 · 60 dpi · 29 мм",
    printW: 6000,
    printH: 3000,
    infoW: 5800,
    infoH: 2800,
    dpi: 60,
    disclaimerMm: 29,
    sizeLabel: "6000x3000_60dpi_29mm",
    hint: "Запечатка 6000×3000 мм, инфополе 5800×2800 мм, дисклеймер 29 мм, 60 dpi, TIFF.",
  }),
  printFormat({
    id: "ooh-bb-6000x3000-40-35",
    title: "BB 6×3 6000×3000 · 40 dpi · 35 мм",
    printW: 6000,
    printH: 3000,
    infoW: 5800,
    infoH: 2800,
    dpi: 40,
    disclaimerMm: 35,
    sizeLabel: "6000x3000_40dpi_35mm",
    hint: "Запечатка 6000×3000 мм, инфополе 5800×2800 мм, дисклеймер 35 мм, 40 dpi, TIFF.",
  }),
  printFormat({
    id: "ooh-bb-6000x3000-60-35",
    title: "BB 6×3 6000×3000 · 60 dpi · 35 мм",
    printW: 6000,
    printH: 3000,
    infoW: 5800,
    infoH: 2800,
    dpi: 60,
    disclaimerMm: 35,
    sizeLabel: "6000x3000_60dpi_35mm",
    hint: "Запечатка 6000×3000 мм, инфополе 5800×2800 мм, дисклеймер 35 мм, 60 dpi, TIF.",
  }),
  printFormat({
    id: "ooh-bb-6100x3050-60",
    title: "BB 6×3 6100×3050",
    printW: 6100,
    printH: 3050,
    infoW: 5800,
    infoH: 2800,
    dpi: 60,
    disclaimerMm: 29,
    sizeLabel: "6100x3050",
    hint: "Запечатка 6100×3050 мм, инфополе 5800×2800 мм, дисклеймер 29 мм, 60 dpi, TIFF.",
  }),
  printFormat({
    id: "ooh-bb-6100x3100-60",
    title: "BB 6×3 6100×3100",
    printW: 6100,
    printH: 3100,
    infoW: 5800,
    infoH: 2800,
    dpi: 60,
    disclaimerMm: 29,
    sizeLabel: "6100x3100",
    hint: "Запечатка 6100×3100 мм, инфополе 5800×2800 мм, дисклеймер 29 мм, 60 dpi, TIFF.",
  }),
  printFormat({
    id: "ooh-bb-6150x3000-60",
    title: "BB 6×3 6150×3000",
    printW: 6150,
    printH: 3000,
    infoW: 5800,
    infoH: 2800,
    dpi: 60,
    disclaimerMm: 29,
    sizeLabel: "6150x3000",
    hint: "Запечатка 6150×3000 мм, инфополе 5800×2800 мм, дисклеймер 29 мм, 60 dpi, TIF.",
  }),
  printFormat({
    id: "ooh-prism-5800x3000",
    title: "BB 6×3 призма 5800×3000",
    printW: 5800,
    printH: 3000,
    infoW: 5600,
    infoH: 2800,
    dpi: 60,
    areaDisclaimer: true,
    sizeLabel: "5800x3000",
    hint: "Призматрон 5,8×3,0 м, значимое не ближе 10 см от края. Дисклеймер не меньше 5% площади. В ТТ нет dpi — взято 60, как у остальных BB, уточните у оператора. TIFF.",
  }),
  printFormat({
    id: "ooh-bb-6000x3000-nodpi",
    title: "BB 6×3 6000×3000 · без dpi",
    printW: 6000,
    printH: 3000,
    infoW: 5800,
    infoH: 2800,
    dpi: 60,
    areaDisclaimer: true,
    sizeLabel: "6000x3000",
    hint: "Запечатка 6000×3000 мм, инфополе 5800×2800 мм, TIFF. В ТТ нет dpi и высоты дисклеймера — взято 60 dpi и 5% площади, уточните у оператора.",
  }),
  printFormat({
    id: "ooh-prism-6000x2800",
    title: "BB 6×3 призма 6000×2800",
    printW: 6000,
    printH: 2800,
    infoW: 5800,
    infoH: 2600,
    dpi: 60,
    areaDisclaimer: true,
    sizeLabel: "6000x2800",
    hint: "Призматрон 6×2,8 м (размер из ТТ по ссылке, в таблице строка пустая), значимое не ближе 10 см от края. Дисклеймер не меньше 5% площади. В ТТ нет dpi — взято 60. TIFF.",
  }),
];

const DOOH: FormatSpec[] = [
  motion({ channel: "dooh", id: "dooh-dbs-2160x3840", title: "DBS 0,81×1,44", width: 2160, height: 3840, durationSec: 5, disclaimer: "required", disclaimerPx: 25, defaultOn: true, hint: "2160×3840, 5 с, H.264. Дисклеймер 25 px." }),
  motion({ channel: "dooh", id: "dooh-dcf-416x572", title: "DCF 1,2×1,8 416×572", width: 416, height: 572, durationSec: 5, disclaimer: "required", disclaimerPx: 10, hint: "416×572, 5 с, H.264. Дисклеймер 10 px." }),
  motion({ channel: "dooh", id: "dooh-dcf-512x704", title: "DCF 1,2×1,8 512×704", width: 512, height: 704, durationSec: 5, disclaimer: "required", disclaimerPx: 8, hint: "512×704, 5 с, H.264. Дисклеймер 8 px." }),
  motion({ channel: "dooh", id: "dooh-dss-1248x416", title: "DSS 15×5 1248×416", width: 1248, height: 416, durationSec: 5, disclaimer: "required", disclaimerPx: 10, agePx: 27, hint: "1248×416, 5 с, H.264. Дисклеймер 10 px по строчной букве, 18+ 27 px по цифре (ТТ-10 Russ)." }),
  motion({ channel: "dooh", id: "dooh-dss-900x300", title: "DSS 15×5 900×300", width: 900, height: 300, durationSec: 5, disclaimer: "required", hint: "900×300, 5 с, H.264. Дисклеймер не меньше 5% площади." }),
  motion({ channel: "dooh", id: "dooh-dcb-440x320", title: "DCB 3,7×2,7 440×320", width: 440, height: 320, durationSec: 5, disclaimer: "required", disclaimerPx: 7, hint: "440×320, 5 с, H.264. Дисклеймер 7 px." }),
  motion({ channel: "dooh", id: "dooh-dcb-770x562", title: "DCB 3,7×2,7 770×562", width: 770, height: 562, durationSec: 5, disclaimer: "required", disclaimerPx: 9, hint: "770×562, 5 с, H.264. Дисклеймер 9 px." }),
  motion({ channel: "dooh", id: "dooh-dcb-960x720", title: "DCB 3,7×2,7 960×720", width: 960, height: 720, durationSec: 5, disclaimer: "required", disclaimerPx: 9, hint: "960×720, 5 с, H.264. Дисклеймер 9 px." }),
  motion({ channel: "dooh", id: "dooh-dcb-768x544", title: "DCB 4×3 768×544", width: 768, height: 544, durationSec: 5, disclaimer: "required", disclaimerPx: 8, hint: "768×544, 5 с, H.264. Дисклеймер 8 px." }),
  motion({ channel: "dooh", id: "dooh-dbb-1152x576", title: "DBB 6×3 1152×576", width: 1152, height: 576, durationSec: 5, disclaimer: "required", hint: "1152×576, 5 с, H.264. Дисклеймер не меньше 5% площади." }),
  motion({ channel: "dooh", id: "dooh-dbb-1440x720-5", title: "DBB 6×3 1440×720 · 5 с", width: 1440, height: 720, durationSec: 5, disclaimer: "required", disclaimerPx: 20, agePx: 35, sizeLabel: "1440x720_5s", defaultOn: true, hint: "1440×720, 5 с, H.264. Дисклеймер 20 px по строчной букве, 18+ 35 px по цифре, полужирный (ТТ-1 Russ)." }),
  motion({ channel: "dooh", id: "dooh-dbb-540x270", title: "DBB 6×3 540×270", width: 540, height: 270, durationSec: 5, disclaimer: "required", disclaimerPx: 7, hint: "540×270, 5 с, H.264. Дисклеймер 7 px." }),
  motion({ channel: "dooh", id: "dooh-dbb-592x304", title: "DBB 6×3 592×304", width: 592, height: 304, durationSec: 5, disclaimer: "required", disclaimerPx: 9, hint: "592×304, 5 с, H.264. Дисклеймер 9 px." }),
  motion({ channel: "dooh", id: "dooh-dbb-720x360-5", title: "DBB 6×3 720×360 · 5 с", width: 720, height: 360, durationSec: 5, disclaimer: "required", disclaimerPx: 30, agePx: null, sizeLabel: "720x360_5s", hint: "720×360, 5 с. В ТТ_Цифра колонка «Дисклеймер» — 30 px, высоты цифры 18+ в строке нет. В ТТ также AVI." }),
  motion({
    channel: "dooh",
    id: "dooh-dbb-1000x500",
    title: "DBB 6×3 1000×500",
    width: 1000,
    height: 500,
    durationSec: 10,
    disclaimer: "required",
    disclaimerPx: 12,
    safePx: 0,
    safeTopPx: 50,
    safeBottomPx: 50,
    safeLeftPx: 100,
    safeRightPx: 100,
    hint: "1000×500, значимое поле 800×400 по центру: 100 px слева и справа, 50 px сверху и снизу. 10 с, H.264. Дисклеймер 12 px.",
  }),
  motion({ channel: "dooh", id: "dooh-dbb-1440x720-10", title: "DBB 6×3 1440×720 · 10 с", width: 1440, height: 720, durationSec: 10, disclaimer: "required", disclaimerPx: 20, sizeLabel: "1440x720_10s", hint: "1440×720, 10 с, H.264. Дисклеймер 20 px." }),
  motion({ channel: "dooh", id: "dooh-dbb-576x288", title: "DBB 6×3 576×288", width: 576, height: 288, durationSec: 10, disclaimer: "required", disclaimerPx: 30, agePx: null, hint: "576×288, 10 с. В ТТ_Цифра колонка «Дисклеймер» — 30 px, высоты цифры 18+ в строке нет. Строка помечена «можно пропустить»." }),
  motion({ channel: "dooh", id: "dooh-dbb-720x360-10", title: "DBB 6×3 720×360 · 10 с", width: 720, height: 360, durationSec: 10, disclaimer: "required", disclaimerPx: 30, agePx: null, sizeLabel: "720x360_10s", hint: "720×360, 10 с. В ТТ_Цифра колонка «Дисклеймер» — 30 px, высоты цифры 18+ в строке нет. В ТТ также AVI." }),
];

const PROGRAMMATIC: Array<[number, number, boolean?]> = [
  [240, 400],
  [300, 250, true],
  [300, 600, true],
  [160, 600],
  [300, 300],
  [970, 250],
  [336, 280],
  [320, 480],
  [480, 320],
  [320, 100],
  [250, 250],
  [720, 1280, true],
  [1280, 720, true],
  [300, 100],
  [240, 600],
  [1000, 120],
  [200, 200],
  [120, 600],
  [300, 500],
];

const DIGITAL: FormatSpec[] = [
  banner({ id: "dig-vk-600x600", title: "VK 1:1", width: 600, height: 600, maxKb: 1024, defaultOn: true, maxTextShare: 0.2, hint: "JPG или PNG. Нужна возрастная маркировка. Текст на изображении не больше 20%." }),
  banner({ id: "dig-vk-1080x1350", title: "VK 4:5", width: 1080, height: 1350, maxKb: 1024, defaultOn: true, maxTextShare: 0.2, hint: "JPG или PNG. Нужна возрастная маркировка. Текст на изображении не больше 20%." }),
  banner({ id: "dig-vk-1080x607", title: "VK 16:9", width: 1080, height: 607, maxKb: 1024, maxTextShare: 0.2, hint: "JPG или PNG. Нужна возрастная маркировка. Текст на изображении не больше 20%." }),
  banner({ id: "dig-vk-256x256", title: "VK иконка", width: 256, height: 256, maxKb: 1024, disclaimer: "omit", ageMark: false, hint: "Иконка 256×256, не баннер. JPG или PNG. Дисклеймер оффера и 18+ не ставятся." }),
  banner({ id: "dig-avito-n-600x1200", title: "Avito натив 1:2", width: 600, height: 1200, maxKb: 2048, hint: "Нативный баннер. JPG или PNG." }),
  banner({ id: "dig-avito-n-472x628", title: "Avito натив 3:4", width: 472, height: 628, maxKb: 2048, hint: "Нативный баннер. JPG или PNG." }),
  banner({ id: "dig-avito-n-720x240", title: "Avito натив 3:1", width: 720, height: 240, maxKb: 2048, hint: "Нативный баннер. JPG или PNG." }),
  banner({ id: "dig-avito-logo-50x50", title: "Avito логотип", width: 50, height: 50, maxKb: 250, disclaimer: "omit", ageMark: false, hint: "Логотип площадки 50×50, не баннер. JPEG или PNG, до 250 КБ. Дисклеймер оффера и 18+ не ставятся." }),
  ...PROGRAMMATIC.map(([width, height, on]) => banner({
    id: `dig-prg-${width}x${height}`,
    title: `Programmatic ${width}×${height}`,
    width,
    height,
    maxKb: 150,
    defaultOn: on === true,
    hint: "JPG, PNG или GIF.",
    adLabel: AD_LABEL,
  })),
  banner({ id: "dig-bankiros-1200x120", title: "Банкирос desk 1200×120", width: 1200, height: 120, fileKind: "gif", maxKb: 150, hint: "Перетяжка, первый ресайз, desk. GIF.", adLabel: AD_LABEL }),
  banner({ id: "dig-bankiros-740x370", title: "Банкирос mob 740×370", width: 740, height: 370, fileKind: "gif", maxKb: 150, hint: "Перетяжка, первый ресайз, mob. GIF.", adLabel: AD_LABEL }),
  banner({ id: "dig-bankiros-1200x240", title: "Банкирос desk 1200×240", width: 1200, height: 240, fileKind: "gif", maxKb: 150, hint: "Перетяжка, второй ресайз, desk. GIF.", adLabel: AD_LABEL }),
  banner({ id: "dig-bankiros-495x360", title: "Банкирос mob 495×360", width: 495, height: 360, fileKind: "gif", maxKb: 150, hint: "Перетяжка, mob. Во втором и третьем ресайзе размер один и тот же. GIF.", adLabel: AD_LABEL }),
  banner({ id: "dig-bankiros-1200x500", title: "Банкирос desk 1200×500", width: 1200, height: 500, fileKind: "gif", maxKb: 150, hint: "Перетяжка, третий ресайз, desk. GIF.", adLabel: AD_LABEL }),
  banner({ id: "dig-avito-m-600x750", title: "Avito медиа 600×750", width: 600, height: 750, maxKb: 2048, hint: "Медийный баннер. JPG или PNG." }),
  banner({ id: "dig-avito-m-720x540", title: "Avito медиа 720×540", width: 720, height: 540, maxKb: 2048, hint: "Медийный баннер. JPG или PNG." }),
  banner({ id: "dig-avito-m-472x472", title: "Avito медиа 472×472", width: 472, height: 472, maxKb: 2048, hint: "Медийный баннер. JPG или PNG." }),
  banner({ id: "dig-avito-m-1372x512", title: "Avito медиа 1372×512", width: 1372, height: 512, maxKb: 2048, hint: "Медийный баннер. JPG или PNG." }),
  banner({ id: "dig-fm-1000x750", title: "Formats Media ТГБ", width: 1000, height: 750, maxKb: 1024, hint: "ТГБ 4:3, 1000×750. JPG или PNG.", adLabel: AD_LABEL }),
  banner({ id: "dig-gnezdo-400x400", title: "Gnezdo ТГБ", width: 400, height: 400, fileKind: "webp", maxKb: 200, hint: "Не меньше 400×400. Сдача — WEBP до 200 КБ. Плагин отдаёт PNG, настоящий WEBP собирает scripts/convert-delivery.mjs.", adLabel: AD_LABEL }),
  banner({
    id: "dig-rent-400x300",
    title: "Native Rent 4:3",
    width: 400,
    height: 300,
    maxKb: 400,
    disclaimer: "omit",
    safePx: 0,
    safeTopPx: 30,
    safeBottomPx: 30,
    safeLeftPx: 0,
    safeRightPx: 0,
    hint: "Не меньше 400×300, горизонталь. В ТТ у дисклеймера прочерк. Значимое в центре: сверху и снизу может срезаться до 10%, по бокам нет.",
    adLabel: AD_LABEL,
  }),
  banner({ id: "dig-scan-240x400", title: "Scanners 240×400", width: 240, height: 400, fileKind: "svg", maxKb: 300, hint: "PNG, GIF, JPG или SVG. Плагин экспортирует SVG.", adLabel: AD_LABEL }),
  banner({ id: "dig-scan-300x250", title: "Scanners 300×250", width: 300, height: 250, fileKind: "svg", maxKb: 300, hint: "PNG, GIF, JPG или SVG. Плагин экспортирует SVG.", adLabel: AD_LABEL }),
  banner({ id: "dig-scan-250x250", title: "Scanners 250×250", width: 250, height: 250, fileKind: "svg", maxKb: 300, hint: "PNG, GIF, JPG или SVG. Плагин экспортирует SVG.", adLabel: AD_LABEL }),
  banner({ id: "dig-scan-120x600", title: "Scanners 120×600", width: 120, height: 600, fileKind: "svg", maxKb: 300, hint: "PNG, GIF, JPG или SVG. Плагин экспортирует SVG.", adLabel: AD_LABEL }),
  banner({ id: "dig-scan-728x90", title: "Scanners 728×90", width: 728, height: 90, fileKind: "svg", maxKb: 300, defaultOn: true, hint: "PNG, GIF, JPG или SVG. Плагин экспортирует SVG. ТТ Scanners, стр. 8: размера заголовка и высоты буквы нет. Предупреждающая набивка — не меньше 5% площади кадра (вкладка «Дисклеймер»).", adLabel: AD_LABEL }),
];

const AI: FormatSpec[] = [
  motion({
    channel: "ai",
    id: "ai-9x16",
    title: "AI-ролик 9:16",
    width: 1080,
    height: 1920,
    durationSec: 5,
    maxKb: 51200,
    disclaimer: "omit",
    defaultOn: true,
    hint: "1080×1920, мастер Master_KK-140day — 5 с (в ТТ до 10 с и 50 МБ). Ролик из трёх шотов на странице «Ресайзы»: логотип уже в кадре, заголовок «Кредитная карта», карточка целиком с «до 140 дней», дальше удержание. Картинка — слои KV_Trail / KV_Trail1, они меняют место и масштаб. Nano Banana выключена. Выделите кадр «AI-ролик · Motion» и нажмите Play на таймлайне Motion. Отдельный дисклеймер не ставится.",
  }),
];

export const STARTER_FORMATS: FormatSpec[] = [...OOH, ...DOOH, ...DIGITAL, ...AI];

const CHANNELS: Channel[] = ["ooh", "dooh", "digital", "ai"];
const KINDS: FileKind[] = ["jpg", "png", "gif", "html", "tiff", "mp4", "svg", "webp"];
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
  svg: "svg",
  webp: "webp",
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
  const contractor = blank(record.contractor) ? undefined : String(record.contractor).trim();
  return {
    id,
    channel,
    title,
    sizeLabel,
    ...(channel === "digital" && contractor ? { contractor } : {}),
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
