import { pickMaster } from "./adapt";
import { DISCLAIMER_MIN_AREA } from "./brand";
import { type Insets } from "./checks";

export type Aspect = "landscape" | "portrait" | "square" | "strip" | "skyscraper";

export interface RelBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function aspectOf(width: number, height: number): Aspect {
  const ratio = width / height;
  // Короткий квадрат (логотип 50×50) — не полоса: полоса широкая и низкая.
  if ((height <= 250 && ratio >= 4) || (height <= 120 && ratio >= 2.5)) return "strip";
  if (ratio <= 0.45) return "skyscraper";
  if (ratio >= 1.2) return "landscape";
  if (ratio <= 0.85) return "portrait";
  return "square";
}

/** Пропорции, которые считаются «той же самой»: дальше этого кадр точно не копия мастера. */
export const SAME_RATIO_GAP = 0.04;

/**
 * Любой кадр собирается заново по сетке брендбука.
 * Копия KV_Trail в те же 16:9 (демо 1280×720) оставляет карточку «140»
 * маленькой посреди пустого поля, логотип и заголовок — по центру.
 */
export function needsReflow(masterW: number, masterH: number, targetW: number, targetH: number): boolean {
  return masterW > 0 && masterH > 0 && targetW > 0 && targetH > 0;
}

export interface ClusterItem {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Блок слоёв вписывается в зону целиком и с одним коэффициентом.
 * Картинка «140 1» не растягивается по осям и не обрезается зоной.
 */
export function fitCluster(
  items: ClusterItem[],
  zone: RelBox,
  anchor: "start" | "center",
): Array<{ k: number; x: number; y: number }> {
  if (items.length === 0 || zone.w <= 0 || zone.h <= 0) {
    return items.map((item) => ({ k: 1, x: item.x, y: item.y }));
  }
  const minX = Math.min(...items.map((item) => item.x));
  const minY = Math.min(...items.map((item) => item.y));
  const maxX = Math.max(...items.map((item) => item.x + item.w));
  const maxY = Math.max(...items.map((item) => item.y + item.h));
  const blockW = Math.max(1, maxX - minX);
  const blockH = Math.max(1, maxY - minY);
  const fitted = Math.min(zone.w / blockW, zone.h / blockH);
  const k = fitted > 0 ? fitted : 1;
  const usedW = blockW * k;
  const usedH = blockH * k;
  const originX = anchor === "center" ? zone.x + (zone.w - usedW) / 2 : zone.x;
  const originY = anchor === "center" ? zone.y + (zone.h - usedH) / 2 : zone.y;
  return items.map((item) => ({
    k,
    x: originX + (item.x - minX) * k,
    y: originY + (item.y - minY) * k,
  }));
}

/**
 * Левый край знака по брендбуку: отступ равен высоте горизонтального знака
 * и трети высоты вертикального. Если знак с отступом не входит в кадр, отступ сжимается.
 * В центр кадр знак не переносит.
 */
export function logoLeftInset(markH: number, stacked: boolean, frameW: number, markW: number): number {
  const inset = edgeMarginPx(markH, stacked);
  const max = Math.max(0, frameW - Math.max(1, markW));
  return Math.max(0, Math.min(inset, max));
}

/**
 * Знак вписывается в свой блок целиком.
 * Блок у левого края садится на отступ брендбука.
 * Блок справа от карточки (полоса) остаётся в колонке: сдвиг на левое поле сажает знак в карточку.
 * Отступ считается по высоте уже уменьшенного знака, а не по более высокому слоту.
 */
export function placeLogoCluster(
  items: ClusterItem[],
  zone: RelBox,
  frameW: number,
): Array<{ k: number; x: number; y: number }> {
  const fitted = fitCluster(items, zone, "start");
  if (fitted.length === 0 || items.length === 0) return fitted;
  const k = fitted[0].k;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (let index = 0; index < items.length; index += 1) {
    const x = fitted[index].x;
    const y = fitted[index].y;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x + items[index].w * k);
    maxY = Math.max(maxY, y + items[index].h * k);
  }
  const markW = Math.max(1, maxX - minX);
  const markH = Math.max(1, maxY - minY);
  const inset = logoLeftInset(markH, markH > markW, frameW, markW);
  // Колонка карточки начинается заметно правее левого поля. Небольшой сдвиг
  // квадрата к отступу знака колонкой не считается.
  const anchor = zone.x > Math.max(inset + markH, frameW * 0.15) ? zone.x : inset;
  const dx = anchor - minX;
  return fitted.map((item) => ({ k: item.k, x: item.x + dx, y: item.y }));
}

/**
 * Тот же блок заполняет зону целиком: масштаб по большей стороне, центр оффера остаётся в зоне.
 * Лишнее срезает рамка ячейки, а не пустое поле вокруг маленькой карточки.
 */
export function fillCluster(
  items: ClusterItem[],
  zone: RelBox,
): Array<{ k: number; x: number; y: number }> {
  if (items.length === 0 || zone.w <= 0 || zone.h <= 0) {
    return items.map((item) => ({ k: 1, x: item.x, y: item.y }));
  }
  const minX = Math.min(...items.map((item) => item.x));
  const minY = Math.min(...items.map((item) => item.y));
  const maxX = Math.max(...items.map((item) => item.x + item.w));
  const maxY = Math.max(...items.map((item) => item.y + item.h));
  const blockW = Math.max(1, maxX - minX);
  const blockH = Math.max(1, maxY - minY);
  const k = Math.max(zone.w / blockW, zone.h / blockH);
  const usedW = blockW * k;
  const usedH = blockH * k;
  const originX = zone.x + (zone.w - usedW) / 2;
  const originY = zone.y + (zone.h - usedH) / 2;
  return items.map((item) => ({
    k,
    x: originX + (item.x - minX) * k,
    y: originY + (item.y - minY) * k,
  }));
}

/**
 * Брендбук, «Дизайн-система → Сетка».
 * Горизонтальный знак: отступ от края равен полной высоте логотипа.
 * Вертикальный знак: отступ равен 1/3 высоты логотипа.
 * Охранное поле вокруг знака на странице «Логотип → Охранные поля» задаётся буквой «о».
 */
export function edgeMarginPx(logoHeight: number, stacked: boolean): number {
  if (!(logoHeight > 0)) return 0;
  return Math.round(logoHeight * (stacked ? 1 / 3 : 1));
}

export interface LogoBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Левый край блока логотипов садится на поле. Взаимное расположение слоёв внутри блока сохраняется. */
export function shiftLogoBlock(
  boxes: LogoBox[],
  frameW: number,
  frameH: number,
  safePx: number | { x: number; y: number },
): Array<{ x: number; y: number }> {
  if (boxes.length === 0 || frameW <= 0 || frameH <= 0) return boxes.map((box) => ({ x: box.x, y: box.y }));
  const safeX = typeof safePx === "number" ? safePx : safePx.x;
  const safeY = typeof safePx === "number" ? safePx : safePx.y;
  const primary = boxes.reduce((best, box) => (box.w * box.h > best.w * best.h ? box : best));
  const mark = edgeMarginPx(primary.h, primary.h > primary.w);
  const insetX = Math.max(0, safeX, mark);
  const insetY = Math.max(0, safeY, mark);
  const minX = Math.min(...boxes.map((box) => box.x));
  const minY = Math.min(...boxes.map((box) => box.y));
  const maxR = Math.max(...boxes.map((box) => box.x + box.w));
  const maxB = Math.max(...boxes.map((box) => box.y + box.h));
  let dx = insetX - minX;
  if (maxR + dx > frameW) dx -= maxR + dx - frameW;
  if (minX + dx < 0) dx = -minX;
  let dy = minY < insetY ? insetY - minY : 0;
  if (maxB + dy > frameH) dy -= maxB + dy - frameH;
  if (minY + dy < 0) dy = -minY;
  return boxes.map((box) => ({ x: box.x + dx, y: box.y + dy }));
}

/** Высота плашки: не ниже 5% кадра, не ниже значения из ТТ и не ниже доли макета. */
export function disclaimerBandPx(width: number, height: number, safeH: number, statedPx = 0): number {
  const areaFloor = Math.ceil(Math.max(0, height) * DISCLAIMER_MIN_AREA);
  const aspect = aspectOf(width, height);
  const ratio = aspect === "strip" ? 0.36 : aspect === "skyscraper" ? 0.2 : 0.16;
  const designed = Math.max(20, Math.round(Math.max(0, height) * ratio));
  const room = Math.max(4, Math.round(Math.max(0, safeH)));
  const band = Math.max(areaFloor, statedPx, Math.min(designed, Math.round(room * 0.42)));
  return Math.max(4, Math.min(band, room));
}

export interface SafeSpec {
  safePx: number;
  safeTopPx?: number;
  safeRightPx?: number;
  safeBottomPx?: number;
  safeLeftPx?: number;
}

function uniformInset(width: number, height: number, inset: number): Insets {
  const safe = Math.max(0, Math.min(inset, Math.floor(width / 4), Math.floor(height / 4)));
  return { top: safe, right: safe, bottom: safe, left: safe };
}

/** Одинаковый отступ safePx либо поля листа, если сверху и по бокам они разные. */
export function safeInsets(width: number, height: number, format: SafeSpec): Insets {
  const custom = [format.safeTopPx, format.safeRightPx, format.safeBottomPx, format.safeLeftPx].some((value) => value != null);
  if (!custom) return uniformInset(width, height, format.safePx);
  return {
    top: Math.max(0, format.safeTopPx ?? 0),
    right: Math.max(0, format.safeRightPx ?? 0),
    bottom: Math.max(0, format.safeBottomPx ?? 0),
    left: Math.max(0, format.safeLeftPx ?? 0),
  };
}

export function safeBounds(width: number, height: number, inset: number | Insets): RelBox {
  const pad = typeof inset === "number" ? uniformInset(width, height, inset) : inset;
  return {
    x: pad.left,
    y: pad.top,
    w: Math.max(1, width - pad.left - pad.right),
    h: Math.max(1, height - pad.top - pad.bottom),
  };
}

/**
 * Плашка дисклеймера. Высота «5% кадра» при ширине уже кадра даёт площадь меньше 5%.
 * Высота растёт, пока ширина плашки × высота не закроет 5% площади кадра.
 * Полный текст остаётся внутри этой плашки.
 */
export function disclaimerBarBox(frameW: number, frameH: number, safe: RelBox, statedPx = 0): RelBox {
  const minArea = Math.max(0, frameW) * Math.max(0, frameH) * DISCLAIMER_MIN_AREA;
  const designed = disclaimerBandPx(frameW, frameH, safe.h, statedPx);
  const width = Math.max(1, Math.round(Math.min(frameW, safe.w)));
  const room = Math.max(1, Math.round(Math.min(safe.h, frameH)));
  const needed = Math.ceil(minArea / width);
  if (needed <= room) {
    const height = Math.min(room, Math.max(designed, needed, 4));
    const y = Math.round(safe.y + safe.h - height);
    return {
      x: Math.round(safe.x),
      y: Math.max(0, Math.min(y, frameH - height)),
      w: width,
      h: height,
    };
  }
  const fullW = Math.max(1, Math.round(frameW));
  const height = Math.min(frameH, Math.max(4, designed, Math.ceil(minArea / fullW)));
  return { x: 0, y: Math.max(0, frameH - height), w: fullW, h: height };
}

/**
 * Плашка закрывает текст и 5% площади кадра.
 * Нижний край сохраняется. Лишняя высота над текстом снимается:
 * запас 5% остаётся над глифами, не под последней строкой.
 */
export function growDisclaimerBox(
  frameW: number,
  frameH: number,
  band: RelBox,
  textH: number,
  pad: number,
): RelBox {
  const minArea = Math.max(0, frameW) * Math.max(0, frameH) * DISCLAIMER_MIN_AREA;
  let w = Math.max(1, band.w);
  let h = Math.max(4, textH + pad * 2);
  let x = band.x;
  let y = band.y + band.h - h;
  if (w * h < minArea) {
    const taller = Math.ceil(minArea / w);
    if (taller <= frameH) {
      y -= taller - h;
      h = taller;
    } else {
      x = 0;
      w = Math.max(1, frameW);
      h = Math.min(frameH, Math.max(h, Math.ceil(minArea / w)));
      y = frameH - h;
    }
  }
  if (y < 0) {
    h += y;
    y = 0;
  }
  if (y + h > frameH) h = frameH - y;
  if (x < 0) x = 0;
  if (x + w > frameW) w = frameW - x;
  return { x, y, w: Math.max(1, w), h: Math.max(4, h) };
}

/** Figma textAlignVertical у дисклеймера: глифы у нижнего края плашки, запас над ними. */
export const DISCLAIMER_TEXT_ALIGN = "BOTTOM" as const;

/**
 * Последняя строка лежит на нижнем крае плашки.
 * Зазор до края кадра — только поле под плашкой, без пустоты внутри неё.
 */
export function disclaimerTextAnchor(
  frameH: number,
  box: { y: number; h: number },
  textH: number,
): { align: typeof DISCLAIMER_TEXT_ALIGN; textY: number; gapUnderLastLine: number } {
  const glyphH = Math.max(0, Math.min(Math.max(0, textH), Math.max(0, box.h)));
  const textY = box.y + Math.max(0, box.h - glyphH);
  return {
    align: DISCLAIMER_TEXT_ALIGN,
    textY,
    gapUnderLastLine: frameH - (textY + glyphH),
  };
}

export function placeBox(safe: RelBox, rel: RelBox): RelBox {
  return {
    x: safe.x + rel.x * safe.w,
    y: safe.y + rel.y * safe.h,
    w: Math.max(1, rel.w * safe.w),
    h: Math.max(1, rel.h * safe.h),
  };
}


/**
 * Композиция кадра по схемам «Дизайн-система → Макет» (брендбук, стр. 49 и 51).
 * stack — логотип, текст, картинка и дисклеймер друг под другом (вертикаль, квадрат, небоскрёб);
 * split — заголовок слева, картинка справа, дисклеймер полосой по нижнему краю;
 * row — полоса по файлу статики: карточка слева целиком, знак и заголовок справа,
 * дисклеймер полосой по нижнему краю, текст слева, не по центру.
 */
export type Composition = "stack" | "split" | "row";

/** Шире этого заголовок слева и карточка справа, как в файле статики (300×250, 1280×720).
 * От 2.2 карточка снова слева: 1200×500 и 970×250. */
export const SPLIT_RATIO = 1.15;
export const ROW_RATIO = 2.2;

export function compositionOf(width: number, height: number): Composition {
  const ratio = width / Math.max(1, height);
  if (aspectOf(width, height) === "strip" || ratio >= ROW_RATIO) return "row";
  if (ratio > SPLIT_RATIO) return "split";
  return "stack";
}

/**
 * 18+ на линии логотипа, сразу справа от знака, по вертикали по его центру.
 * Широкая полоса (728×90 и соседние): знак и заголовок в один ряд, 18+ под знаком.
 * Узкая полоса: 18+ справа от знака, заголовок ниже. В конец строки дисклеймера знак не ставится.
 */
export function ageSeat(
  composition: Composition,
  ageW: number,
  ageH: number,
  _legal: { x: number; y: number; w: number } | null,
  frameW: number,
  _rowY: number,
  gap: number,
  frameH = 0,
  seat?: { x: number; y: number; w: number; h: number } | { right: number; top: number },
): { x: number; y: number } {
  const logo = seat && "w" in seat && seat.w > 0 ? seat : undefined;
  const edges = seat && "right" in seat ? seat : undefined;
  if (logo && logo.w > 0) {
    const wideStrip = composition === "row" && frameH > 0 && frameW / frameH >= 6;
    const beside = logo.x + logo.w + gap;
    const centered = logo.y + Math.max(0, (logo.h - ageH) / 2);
    if (!wideStrip && beside + ageW <= frameW - 2) return { x: beside, y: centered };
    return {
      x: logo.x,
      y: Math.min(logo.y + logo.h + Math.max(2, Math.round(gap * 0.4)), Math.max(0, frameH - ageH)),
    };
  }
  // Поле справа то же, что у логотипа слева (брендбук: поле = высота логотипа).
  if (edges) return { x: Math.max(0, frameW - edges.right - ageW), y: Math.max(0, edges.top) };
  const margin = Math.max(8, Math.round(frameW * 0.03));
  const y = frameH > ageH + 8 ? Math.max(8, Math.round(frameH * 0.045)) : 0;
  return { x: Math.max(0, frameW - margin - ageW), y };
}

/** Крупнейший кегль, при котором текст дисклеймера ещё входит в полосу. */
export function fittedLegalFont(chars: number, width: number, bandH: number, preferred: number): number {
  if (chars <= 0 || width <= 0 || bandH <= 0) return Math.max(6, preferred);
  if (legalTextHeight(chars, preferred, width) <= bandH + 0.5) return preferred;
  let lo = 6;
  let hi = Math.max(6, preferred);
  for (let step = 0; step < 24 && hi - lo > 0.4; step += 1) {
    const mid = (lo + hi) / 2;
    if (legalTextHeight(chars, mid, width) <= bandH + 0.5) lo = mid;
    else hi = mid;
  }
  return Math.max(6, Math.floor(lo * 2) / 2);
}

/** Запасные доли кегля, если шрифт не измерить: строчная «н» и цифра. */
export const X_HEIGHT_SHARE = 0.5;
export const DIGIT_HEIGHT_SHARE = 0.7;
/**
 * Если в ТТ есть высота дисклеймера, но нет высоты 18+, цифра не ниже 1,75 буквы
 * дисклеймера: меньшее отношение из ТТ Russ (20/35 px DBB, 10/27 px DSS, 35/105 мм BB).
 */
export const AGE_TO_LEGAL = 1.75;

/** Наименьший кегль, при котором строчная буква не ниже ТТ. */
export function legalFontFloor(letterPx: number | undefined, xShare = X_HEIGHT_SHARE): number {
  if (!letterPx || letterPx <= 0) return 0;
  return Math.ceil(letterPx / Math.max(0.2, xShare));
}

/** Наименьший кегль 18+, при котором цифра не ниже ТТ. */
export function ageFontFloor(digitPx: number | undefined, digitShare = DIGIT_HEIGHT_SHARE): number {
  if (!digitPx || digitPx <= 0) return 0;
  return Math.ceil(digitPx / Math.max(0.3, digitShare));
}

/**
 * Оценка высоты набивки дисклеймера: средняя ширина знака 0,6 кегля
 * (две первые строки заглавными), интерлиньяж 110%, три абзаца.
 */
export function legalTextHeight(chars: number, fontPx: number, width: number): number {
  if (chars <= 0 || fontPx <= 0) return 0;
  const lines = Math.ceil((chars * fontPx * 0.6) / Math.max(1, width)) + 2;
  return Math.ceil(lines * fontPx * 1.1);
}

export interface PlanInput {
  width: number;
  height: number;
  safePx: number;
  /** Ширина к высоте блока логотипа в мастере. */
  logoAspect: number;
  /** Вертикальная компоновка знака: отступ — треть высоты, а не полная. */
  stackedLogo: boolean;
  ageW: number;
  ageH: number;
  legal: boolean;
  /** Лимит площади текста (VK Ads). Текстовая зона тогда ниже. */
  textShare?: number;
  /** Разные поля листа (Native Rent, DBB). Без них действует один safePx. */
  insets?: Insets;
  /** Наименьший кегль дисклеймера по ТТ и длина его текста. */
  legalFontPx?: number;
  legalChars?: number;
  /** Высота блока заголовка, если её уже выбрали (минимум брендбука). */
  headlineH?: number;
  /** Доля левой колонки в широком кадре. Без неё — 46%. */
  columnShare?: number;
}

export interface LegalZone {
  x: number;
  w: number;
  /** Нижняя граница плашки. */
  bottom: number;
  /** Не ниже 5% площади кадра и не ниже ТТ. */
  minH: number;
  maxH: number;
  /** В полосе плашка — колонка на всю высоту. */
  fixedY?: number;
  fixedH?: number;
}

export interface FramePlan {
  composition: Composition;
  margin: number;
  marginRight: number;
  marginBottom: number;
  gap: number;
  logo: RelBox;
  age: { x: number; y: number };
  text: RelBox;
  legal: LegalZone | null;
}

/**
 * Две строки заголовка. Кегль считается от короткой стороны и не сжимается заранее под лимит VK:
 * лимит 20% проверяется уже по готовому кадру. Так 1080×1350 и 720×1280 получают одну и ту же долю.
 */
function headlineBlock(width: number, height: number, composition: Composition, fixed?: number): number {
  if (fixed && fixed > 0) return fixed;
  const cap = typeLimits(width, height, composition).headline.max;
  if (composition === "row") return Math.max(cap, height * 0.5);
  // Широкий кадр статики: блок заголовка около 28% высоты (1280×720 — 200 px).
  if (composition === "split") return Math.min(height * 0.28, cap * 2.2);
  // Две строки. Кегль — доля высоты кадра, как у заголовка в портретном мастере.
  return Math.min(height * 0.2, cap * 2.35);
}

/** Средняя ширина знака, как у оценки дисклеймера. Заголовок ею только проверяется. */
const HEADLINE_CHAR_EM = 0.6;

/**
 * Заголовок входит в свой блок: самое длинное слово не шире колонки,
 * переносы не выше блока. Иначе проверка пишет «не помещается в свой блок».
 */
export function headlineFits(text: string, width: number, height: number, fontPx: number): boolean {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0 || !(width > 0) || !(height > 0) || !(fontPx > 0)) return false;
  const charW = fontPx * HEADLINE_CHAR_EM;
  let lines = 1;
  let used = 0;
  for (const word of words) {
    const wordW = word.length * charW;
    if (wordW > width + 0.5) return false;
    if (used > 0 && used + charW + wordW > width + 0.5) {
      lines += 1;
      used = wordW;
    } else {
      used += (used > 0 ? charW : 0) + wordW;
    }
  }
  return lines * fontPx * 1.1 <= height + 0.5;
}

/** Крупнейший кегль из диапазона, при котором самое длинное слово ещё входит в колонку. */
export function headlineColumnFont(text: string, width: number, minPx: number, maxPx: number): number {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const longest = words.reduce((best, word) => Math.max(best, word.length), 1);
  const fit = Math.floor((Math.max(0, width) + 0.5) / Math.max(0.1, longest * HEADLINE_CHAR_EM));
  return Math.max(1, minPx, Math.min(maxPx, fit));
}

/** Сетка из логотипа: отступ от края равен высоте горизонтального знака или трети вертикального. */
function layoutPlan(input: PlanInput, statedLegalPx: number, composition: Composition): FramePlan {
  const W = Math.max(1, input.width);
  const H = Math.max(1, input.height);
  const aspect = Math.max(0.3, Math.min(12, input.logoAspect > 0 ? input.logoAspect : 4));
  const marginShare = input.stackedLogo ? 1 / 3 : 1;
  const safe = Math.max(0, input.safePx);

  let logoH: number;
  if (composition === "row") {
    // 728×90: знак 25 px, это 28% высоты полосы, и он стоит справа от карточки.
    logoH = Math.min(H * 0.28, (W * 0.26) / aspect);
  } else if (input.stackedLogo) {
    logoH = Math.min((W * 0.22) / aspect, H * 0.12);
  } else {
    // Референс статики: высота горизонтального знака — 7,3% короткой стороны
    // (1280×720 — 53 px, 5700×2900 при 60 dpi — 501 px). Отступ потом равен этой высоте.
    logoH = Math.min(W, H) * 0.073;
    logoH = Math.min(logoH, (W * 0.55) / aspect);
  }
  if (composition !== "row") logoH = Math.min(logoH, W / (aspect + 2 * marginShare));
  // На 300×250 и 1000×750 знак уже 7,3% короткой стороны: 13 px и 45 px.
  // Иначе колонка съедает карточку справа.
  if (composition === "split" && W / H < 1.7) logoH = Math.min(logoH, (W * 0.3) / aspect);
  logoH = Math.max(4, logoH);
  const logoW = logoH * aspect;

  const short = Math.min(W, H);
  const brandCap = Math.min(logoH * marginShare, short * 0.14);
  const pad = input.insets ?? { top: safe, right: safe, bottom: safe, left: safe };
  const marginL = Math.round(Math.max(pad.left, brandCap));
  const marginR = Math.round(Math.max(pad.right, brandCap));
  const marginT = Math.round(Math.max(pad.top, brandCap));
  const marginB = Math.round(Math.max(pad.bottom, brandCap));
  const margin = marginL;
  const gap = Math.max(4, Math.round(composition === "row" ? logoH * 0.5 : Math.max(margin * 0.5, logoH * 0.5)));
  const marginV = composition === "row" ? Math.round(Math.max(pad.top, H * 0.08, 2)) : marginT;

  const logo: RelBox = {
    x: marginL,
    y: composition === "row" ? Math.max(marginV, (H - logoH) / 2) : marginT,
    w: logoW,
    h: logoH,
  };
  const age = ageSeat(composition, input.ageW, input.ageH, null, W, logo.y, gap, H, logo);

  const floor = (zoneW: number) => Math.max(
    Math.ceil((W * H * DISCLAIMER_MIN_AREA) / Math.max(1, zoneW)),
    Math.round(statedLegalPx),
  );
  const need = (zoneW: number) => legalTextHeight(input.legalChars ?? 0, input.legalFontPx ?? 0, zoneW);

  if (composition === "row") {
    // Файл статики, полоса (728×90, 1000×120, 1200×120, 320×100):
    // карточка слева и целиком, знак и заголовок справа от неё,
    // дисклеймер на всю ширину по нижнему краю. Текст слева, не по центру.
    // У 728×90 плашка 30 px (треть высоты), предупреждение у левого края.
    const edge = Math.round(pad.bottom);
    const rowEdge = Math.max(edge, Math.round(Math.min(8, H * 0.04)));
    const rowType = typeLimits(W, H, "row");
    const readable = input.legalFontPx && input.legalFontPx > 0
      ? input.legalFontPx
      : (input.legalChars ?? 0) > 0
        ? rowType.disclaimer.min
        : 0;
    const fullW = Math.max(8, W - rowEdge * 2);
    const measure = (zoneW: number, font: number) => legalTextHeight(input.legalChars ?? 0, font, zoneW);
    const textNeed = input.legal ? measure(fullW, readable || rowType.disclaimer.min) : 0;
    const areaH = input.legal ? floor(fullW) : 0;
    const roomH = Math.max(4, H - edge);
    const bandTarget = Math.round(H * 0.33);
    let legalH = input.legal
      ? Math.min(Math.round(roomH * 0.55), Math.max(4, areaH, textNeed, Math.min(bandTarget, roomH - 16)))
      : 0;
    if (input.legal && textNeed > legalH) legalH = Math.min(Math.round(roomH * 0.55), Math.max(legalH, textNeed));
    let legalY = H - edge - legalH;
    if (legalY < 0) {
      legalH = Math.max(4, H - edge);
      legalY = 0;
    }
    const topY = Math.max(rowEdge, Math.round(H * 0.07));
    const topLimit = input.legal ? legalY - 2 : H - edge;
    const master = pickMaster([{ width: 1920, height: 1080 }, { width: 1080, height: 1920 }], W, H);
    const source = masterCardBox(master.width, master.height);
    const cardAspect = source.w / Math.max(1, source.h);
    const cardH = Math.max(4, H - topY - rowEdge);
    const wideStrip = W / H >= 6;
    const cardW = Math.min(cardH * cardAspect, W * (wideStrip ? 0.22 : 0.46));
    const logoX = rowEdge + cardW + gap;
    let fittedLogoH = Math.max(4, Math.min(logoH, topLimit - topY));
    let fittedLogoW = fittedLogoH * aspect;
    const minHead = 36;
    if (logoX + fittedLogoW + gap + minHead > W - rowEdge) {
      fittedLogoW = Math.max(8, W - rowEdge - logoX - gap - minHead);
      fittedLogoH = Math.max(4, fittedLogoW / aspect);
    }
    const rowLogo = { x: logoX, y: topY, w: fittedLogoW, h: fittedLogoH };
    const rowAge = ageSeat(composition, input.ageW, input.ageH, null, W, topY, gap, H, rowLogo);
    const headBeside = wideStrip;
    const headX = headBeside ? logoX + fittedLogoW + gap : logoX;
    const headY = headBeside ? topY : Math.max(topY, rowAge.y + input.ageH + 2);
    const headW = Math.max(8, W - rowEdge - headX);
    const headH = Math.max(4, topLimit - headY);
    return {
      composition,
      margin: rowEdge,
      marginRight: rowEdge,
      marginBottom: edge,
      gap,
      logo: rowLogo,
      age: rowAge,
      text: { x: headX, y: headY, w: headW, h: headH },
      legal: input.legal
        ? {
          x: rowEdge,
          w: fullW,
          bottom: H - edge,
          minH: legalH,
          maxH: legalH,
          fixedY: legalY,
          fixedH: legalH,
        }
        : null,
    };
  }

  if (composition === "split") {
    // Референс статики: заголовок слева, карточка справа, дисклеймер полосой
    // на всю ширину по нижнему краю. Полоса не выше 22% кадра, иначе карточка
    // становится маркой. Если кегль ТТ в эту полосу не входит, его уменьшают.
    const colShare = input.columnShare && input.columnShare > 0.2 && input.columnShare < 0.7 ? input.columnShare : 0.42;
    const colW = (W - marginL - marginR - gap) * colShare;
    const textY = logo.y + logo.h + gap;
    const fullW = Math.max(8, W - marginL - marginR);
    const areaH = input.legal ? floor(fullW) : 0;
    const capH = Math.max(areaH, Math.round(H * 0.22));
    const stated = input.legalFontPx && input.legalFontPx > 0
      ? input.legalFontPx
      : Math.max(8, Math.round(Math.min(W, H) * 0.02));
    const textNeed = input.legal ? legalTextHeight(input.legalChars ?? 0, stated, fullW) : 0;
    const legalH = input.legal ? Math.max(areaH, Math.min(Math.max(textNeed, areaH), capH)) : 0;
    // Нижний край плашки — поле кадра, не отступ логотипа: тот оставлял синюю полосу
    // (~39 px, высота знака). У digital 1280×720 своего поля нет (safePx 0, в ТТ
    // programmatic отступа нет). Берём нижнее поле DBB 1440×720: 20 px. Это safePx
    // формата — буква ТТ-1, её же motion() кладёт в охранное поле, и плашка сидит на нём.
    // Своё поле формата (DBB, печать, 1000×500) не подменяется.
    // Брендбук: поле со всех сторон — высота логотипа. Низ плашки на том же поле,
    // что логотип слева (marginB), а не на 20 px.
    const edge = marginB;
    const room = Math.max(1, H - edge - legalH - gap - textY);
    const wanted = Math.max(headlineBlock(W, H, composition, input.headlineH), Math.round(H * 0.28));
    // Широкий кадр держит короткий заголовок: карточка стоит под логотипом.
    // На 300×250 колонка узкая, заголовок переносится, а до дисклеймера ещё есть место.
    // Блок забирает это место. Ширина колонки не растёт, поэтому карточка справа не мельчает.
    const beside = W / H < 1.7;
    const textH = Math.max(1, beside ? room : Math.min(room, wanted));
    // 18+ стоит на линии знака и может быть выше него. Колонка заголовка
    // останавливается перед знаком, а не наезжает на него.
    let headX = marginL;
    let headY = textY;
    let headW = Math.max(8, colW);
    let headH = textH;
    if (input.ageW > 0 && input.ageH > 0) {
      const ageBox = { x: age.x, y: age.y, w: input.ageW, h: input.ageH };
      const hitsAge = headX < ageBox.x + ageBox.w - 1
        && headX + headW > ageBox.x + 1
        && headY < ageBox.y + ageBox.h - 1
        && headY + headH > ageBox.y + 1;
      if (hitsAge) {
        const before = ageBox.x - gap - headX;
        const below = ageBox.y + ageBox.h + Math.max(2, Math.round(gap * 0.5));
        if (before >= 72) headW = before;
        else if (below < headY + headH - 4) {
          headH = Math.max(8, headY + headH - below);
          headY = below;
        }
      }
    }
    return {
      composition,
      margin,
      marginRight: marginR,
      marginBottom: marginB,
      gap,
      logo,
      age,
      text: { x: headX, y: headY, w: headW, h: headH },
      legal: input.legal
        ? {
          x: marginL,
          w: fullW,
          bottom: H - edge,
          minH: legalH,
          maxH: legalH,
          fixedY: H - edge - legalH,
          fixedH: legalH,
        }
        : null,
    };
  }

  const textY = logo.y + logo.h + gap;
  const textW = W - marginL - marginR;
  return {
    composition,
    margin,
    marginRight: marginR,
    marginBottom: marginB,
    gap,
    logo,
    age,
    text: { x: marginL, y: textY, w: textW, h: headlineBlock(W, H, composition, input.headlineH) },
    legal: input.legal
      ? { x: marginL, w: textW, bottom: H - marginB, minH: Math.max(floor(textW), need(textW)), maxH: Math.max(H * 0.3, need(textW)) }
      : null,
  };
}

function cardMetrics(plan: FramePlan, input: PlanInput): { share: number; legalShare: number } {
  const W = Math.max(1, input.width);
  const H = Math.max(1, input.height);
  const legalH = plan.legal ? (plan.legal.fixedH ?? plan.legal.minH) : 0;
  const legalY = plan.legal ? (plan.legal.fixedY ?? Math.max(0, plan.legal.bottom - legalH)) : H;
  const legalBox = plan.legal
    ? { x: plan.legal.x, y: legalY, w: plan.legal.w, h: Math.max(4, Math.min(legalH, H - legalY)) }
    : null;
  const age = plan.age;
  const blocks = [
    { slot: "logo", x: plan.logo.x, y: plan.logo.y, w: plan.logo.w, h: plan.logo.h },
    { slot: "headline", x: plan.text.x, y: plan.text.y, w: plan.text.w, h: plan.text.h },
    ...(legalBox ? [{ slot: "disclaimer", x: legalBox.x, y: legalBox.y, w: legalBox.w, h: legalBox.h }] : []),
    ...(input.ageW > 0 ? [{ slot: "age", x: age.x, y: age.y, w: input.ageW, h: input.ageH }] : []),
  ];
  const cell = brandKvCell(W, H, blocks, plan.composition);
  const master = pickMaster([{ width: 1920, height: 1080 }, { width: 1080, height: 1920 }], W, H);
  const card = placeKv(master.width, master.height, cell, W, H).content;
  const frame = W * H;
  return {
    share: (card.w * card.h) / frame,
    legalShare: legalBox ? (legalBox.w * legalBox.h) / frame : 0,
  };
}

function largerPlan(input: PlanInput, statedLegalPx: number, modes: readonly Composition[], tight: boolean): FramePlan {
  let best = layoutPlan(input, statedLegalPx, modes[0]);
  let bestShare = cardMetrics(best, input).share;
  const W = Math.max(1, input.width);
  const H = Math.max(1, input.height);
  for (const mode of modes) {
    const limits = typeLimits(W, H, mode);
    const heights = tight
      ? [undefined, limits.headline.min * 1.25, Math.min(H * 0.2, limits.headline.min * 2.35)]
      : [undefined];
    const columns = tight && mode === "split" ? [undefined, 0.34] : [undefined];
    for (const headlineH of heights) {
      for (const columnShare of columns) {
        const plan = layoutPlan({ ...input, headlineH, columnShare }, statedLegalPx, mode);
        const share = cardMetrics(plan, input).share;
        if (share > bestShare + 0.001) {
          best = plan;
          bestShare = share;
        }
      }
    }
  }
  return best;
}

/**
 * Сетка кадра. Среди схем брендбука берётся та, где целая карточка крупнее.
 * Кадр, где карточка уже около трети (портрет, 1280×720), не перекладывается.
 */
export function planFrame(input: PlanInput, statedLegalPx = 0): FramePlan {
  const W = Math.max(1, input.width);
  const H = Math.max(1, input.height);
  const ratio = W / H;
  if (aspectOf(W, H) === "strip" || ratio >= ROW_RATIO) return layoutPlan(input, statedLegalPx, "row");
  if (ratio > SPLIT_RATIO) return largerPlan(input, statedLegalPx, ["split"], true);
  const design = largerPlan(input, statedLegalPx, ["stack", "split"], false);
  // Портрет с долей карточки около мастера сохраняет его заголовок.
  if (H > W * 1.05 && cardMetrics(design, input).share >= 0.30) return design;
  return largerPlan(input, statedLegalPx, ["stack", "split"], true);
}

/**
 * Крупнейшая целая карточка, которую формат вмещает при минимальных размерах
 * логотипа, заголовка и дисклеймера по ТТ. От текущей раскладки не зависит.
 */
export function achievableCard(input: PlanInput, statedLegalPx = 0): { share: number; legalShare: number; composition: Composition } {
  const modes: Composition[] = compositionOf(input.width, input.height) === "stack"
    ? ["stack", "split"]
    : [compositionOf(input.width, input.height)];
  const plan = largerPlan(input, statedLegalPx, modes, aspectOf(input.width, input.height) !== "strip");
  const metrics = cardMetrics(plan, input);
  return { ...metrics, composition: plan.composition };
}

/**
 * Окно картинки: зона картинки, продлённая до края кадра там, где KV уходил за край
 * в мастере, — но не дальше ближайшего текста, логотипа или дисклеймера.
 * Так за окном остаётся только то, что и в мастере было за кадром.
 */
export function extendToEdges(
  zone: RelBox,
  bleed: { l: boolean; r: boolean; t: boolean; b: boolean },
  obstacles: readonly RelBox[],
  width: number,
  height: number,
  gap: number,
): RelBox {
  let left = zone.x;
  let top = zone.y;
  let right = zone.x + zone.w;
  let bottom = zone.y + zone.h;
  const spansY = (box: RelBox) => box.y < bottom && box.y + box.h > top;
  const spansX = (box: RelBox) => box.x < right && box.x + box.w > left;
  if (bleed.l) {
    const stop = obstacles.filter((box) => spansY(box) && box.x + box.w <= left + 0.5).map((box) => box.x + box.w + gap);
    left = Math.max(0, ...stop);
  }
  if (bleed.r) {
    const stop = obstacles.filter((box) => spansY(box) && box.x >= right - 0.5).map((box) => box.x - gap);
    right = Math.min(width, ...stop);
  }
  if (bleed.t) {
    const stop = obstacles.filter((box) => spansX(box) && box.y + box.h <= top + 0.5).map((box) => box.y + box.h + gap);
    top = Math.max(0, ...stop);
  }
  if (bleed.b) {
    const stop = obstacles.filter((box) => spansX(box) && box.y >= bottom - 0.5).map((box) => box.y - gap);
    bottom = Math.min(height, ...stop);
  }
  left = Math.min(left, zone.x);
  top = Math.min(top, zone.y);
  right = Math.max(right, zone.x + zone.w);
  bottom = Math.max(bottom, zone.y + zone.h);
  return { x: left, y: top, w: Math.max(1, right - left), h: Math.max(1, bottom - top) };
}

export interface Sides {
  l: boolean;
  r: boolean;
  t: boolean;
  b: boolean;
}

/**
 * Картинка занимает всё, что осталось после текста: брендбук, «Иерархия».
 * open — стороны, где картинка может уходить за край кадра, как в мастерах.
 */
export function visualZone(
  plan: FramePlan,
  width: number,
  height: number,
  textBottom: number,
  _textRight: number,
  legalTop: number | null,
  legalRight: number | null,
  topRightBottom: number,
): { zone: RelBox; open: Sides } {
  const { margin, gap } = plan;
  const marginRight = plan.marginRight ?? margin;
  const marginBottom = plan.marginBottom ?? margin;
  if (plan.composition === "row") {
    const inset = Math.max(4, Math.round(Math.min(8, height * 0.07)));
    const right = Math.min(plan.logo.x, plan.text.x) - Math.min(gap, inset);
    const bottom = height - Math.min(inset, marginBottom);
    return {
      zone: { x: inset, y: inset, w: Math.max(1, right - inset), h: Math.max(1, bottom - inset - 2) },
      open: { l: false, r: false, t: false, b: false },
    };
  }
  if (plan.composition === "split") {
    const x = plan.text.x + plan.text.w + gap * 2;
    const y = topRightBottom + gap;
    let bottom = height - marginBottom;
    const legalW = legalRight != null && plan.legal ? legalRight - plan.legal.x : 0;
    if (legalTop != null && legalW >= width * 0.55 && legalTop > y + 8) bottom = Math.min(bottom, legalTop);
    return {
      zone: { x, y, w: Math.max(1, width - marginRight - x), h: Math.max(1, bottom - y) },
      open: { l: false, r: true, t: true, b: bottom >= height - marginBottom - 0.5 },
    };
  }
  const y = textBottom + gap;
  const bottom = (legalTop ?? height - marginBottom) - gap;
  return {
    zone: { x: margin, y, w: Math.max(1, width - margin - marginRight), h: Math.max(1, bottom - y) },
    open: { l: true, r: true, t: false, b: true },
  };
}

/**
 * Видимая часть KV без прозрачного края, который в мастере лежит под текстом.
 * В KV_Trail1 картинка начинается выше заголовка, в KV_Trail — левее него:
 * эту полосу не нужно втискивать в зону картинки.
 */
export function trimUnderText(visible: RelBox, text: RelBox | null): RelBox {
  if (!text || text.w <= 0 || text.h <= 0) return visible;
  const dx = (visible.x + visible.w / 2) - (text.x + text.w / 2);
  const dy = (visible.y + visible.h / 2) - (text.y + text.h / 2);
  if (Math.abs(dy) / visible.h >= Math.abs(dx) / visible.w) {
    if (dy <= 0) return visible;
    const cut = Math.min(text.y + text.h, visible.y + visible.h) - visible.y;
    if (cut <= 0 || cut > visible.h * 0.4) return visible;
    return { x: visible.x, y: visible.y + cut, w: visible.w, h: visible.h - cut };
  }
  if (dx <= 0) return visible;
  const cut = Math.min(text.x + text.w, visible.x + visible.w) - visible.x;
  if (cut <= 0 || cut > visible.w * 0.4) return visible;
  return { x: visible.x + cut, y: visible.y, w: visible.w - cut, h: visible.h };
}

/**
 * Картинка целиком вписывается в зону одним коэффициентом.
 * Если зона меньше рисунка, он уменьшается, а не обрезается краем кадра.
 * `clip` — рамка самого рисунка, а не окно, которое его срезает.
 * Стороны bleed/open только прижимают рисунок к краю зоны, не выводя за неё.
 */
export function placeVisual(
  visible: RelBox,
  bleed: Sides,
  zone: RelBox,
  open: Sides,
  frameW: number,
  frameH: number,
): { k: number; x: number; y: number; clip: RelBox } {
  const left = Math.max(0, Math.min(zone.x, Math.max(0, frameW - 1)));
  const top = Math.max(0, Math.min(zone.y, Math.max(0, frameH - 1)));
  const right = Math.max(left + 1, Math.min(frameW, zone.x + zone.w));
  const bottom = Math.max(top + 1, Math.min(frameH, zone.y + zone.h));
  const zw = right - left;
  const zh = bottom - top;
  const vw = Math.max(1, visible.w);
  const vh = Math.max(1, visible.h);
  const fitted = Math.min(zw / vw, zh / vh);
  const k = fitted > 0 ? fitted : 1;
  const w = vw * k;
  const h = vh * k;
  const eff: Sides = { l: bleed.l && open.l, r: bleed.r && open.r, t: bleed.t && open.t, b: bleed.b && open.b };
  const along = (start: number, size: number, used: number, lead: boolean, trail: boolean): number => {
    if (lead && !trail) return start;
    if (trail && !lead) return start + Math.max(0, size - used);
    return start + Math.max(0, size - used) / 2;
  };
  const x = along(left, zw, w, eff.l, eff.r);
  const y = along(top, zh, h, eff.t, eff.b);
  return { k, x, y, clip: { x, y, w, h } };
}

export interface TypeLimit {
  min: number;
  max: number;
}

/**
 * Вписывает картинку в ячейку целиком и с одним коэффициентом.
 * Карточка не обрезается: касается ячейки по одной оси и остаётся внутри по другой.
 */
/**
 * Фиолетовая карточка с монетами в кадре мастера.
 * Замер кадров Master_KK-140day: в обоих пропорциях правый край карточки на краю кадра,
 * площадь карточки около 33% кадра.
 */
export const MASTER_CARD_SHARE = 0.33;

export function masterCardBox(masterW: number, masterH: number): RelBox {
  const portrait = masterH > masterW;
  const box = portrait
    ? { x: 0.02, y: 0.32, w: 0.98, h: 0.43 }
    : { x: 0.42, y: 0.02, w: 0.58, h: 0.73 };
  return { x: box.x * masterW, y: box.y * masterH, w: box.w * masterW, h: box.h * masterH };
}

/**
 * Карточка целиком и как можно крупнее. Прижата вверх ячейки (под заголовок, без пустой полосы)
 * и к её правому краю — в мастере карточка доходит до правого края кадра.
 */
export function placeCard(source: RelBox, cell: RelBox): RelBox {
  const fitted = containBox(source, cell);
  return {
    x: cell.x + Math.max(0, cell.w - fitted.w),
    y: cell.y,
    w: fitted.w,
    h: fitted.h,
  };
}

/**
 * Доли мастера, снятые с кадра Master_KK-140day, а не с прямоугольника карточки.
 * Портрет (1080×1920): «до» начинается с 4,8% ширины, скругление подложки с 3,7%,
 * низ карточки около 74%, спираль доходит примерно до 90% и уходит под дисклеймер,
 * правый край подложки — на краю кадра. Альбом: «дней» около 98% ширины, подложка до краёв.
 */
export function masterKvFractions(masterW: number, masterH: number): {
  content: { x: number; y: number; w: number; h: number };
  art: { x: number; y: number; w: number; h: number };
} {
  if (masterH > masterW) {
    return {
      content: { x: 0.037, y: 0.30, w: 0.90, h: 0.46 },
      art: { x: 0, y: 0.25, w: 1, h: 0.65 },
    };
  }
  return {
    content: { x: 0.42, y: 0.02, w: 0.57, h: 0.73 },
    art: { x: 0.42, y: 0, w: 0.58, h: 1 },
  };
}

export interface KvPlacement {
  k: number;
  originX: number;
  originY: number;
  /** Карточка с выступами. Должна остаться целиком внутри кадра. */
  content: RelBox;
  /** Подложка и спираль. Правый и нижний край могут уходить за кадр. */
  art: RelBox;
}

/**
 * Карточка целиком в ячейке. Подложка, которая в мастере упирается в край кадра,
 * доходит до края нового кадра. Спираль опускается до дисклеймера, а не обрывается
 * под карточкой. Окна, которое режет картинку внутри кадра, нет.
 */
export function placeKv(masterW: number, masterH: number, cell: RelBox, frameW: number, frameH: number): KvPlacement {
  const frac = masterKvFractions(masterW, masterH);
  const contentSrc = {
    x: frac.content.x * masterW,
    y: frac.content.y * masterH,
    w: Math.max(1, frac.content.w * masterW),
    h: Math.max(1, frac.content.h * masterH),
  };
  const artSrc = {
    x: frac.art.x * masterW,
    y: frac.art.y * masterH,
    w: Math.max(1, frac.art.w * masterW),
    h: Math.max(1, frac.art.h * masterH),
  };
  const fitted = containBox(contentSrc, cell);
  const k = fitted.w / contentSrc.w;
  const bleedsRight = frac.art.x + frac.art.w >= 0.999;
  let originX = cell.x + cell.w - (contentSrc.x + contentSrc.w) * k;
  let originY = cell.y - contentSrc.y * k;
  if (bleedsRight) {
    const artRight = originX + (artSrc.x + artSrc.w) * k;
    const need = frameW - artRight;
    if (need > 0.5) {
      const contentRight = originX + (contentSrc.x + contentSrc.w) * k;
      const roomRight = cell.x + cell.w - contentRight;
      originX += Math.min(need, Math.max(0, roomRight));
    }
  }
  const artBottom = () => originY + (artSrc.y + artSrc.h) * k;
  const contentBottom = () => originY + (contentSrc.y + contentSrc.h) * k;
  const legalTop = Math.min(frameH, cell.y + cell.h);
  const needDown = legalTop - artBottom();
  if (needDown > 0.5) {
    const room = legalTop - contentBottom();
    originY += Math.min(needDown, Math.max(0, room));
  }
  return {
    k,
    originX,
    originY,
    content: {
      x: originX + contentSrc.x * k,
      y: originY + contentSrc.y * k,
      w: contentSrc.w * k,
      h: contentSrc.h * k,
    },
    art: {
      x: originX + artSrc.x * k,
      y: originY + artSrc.y * k,
      w: artSrc.w * k,
      h: artSrc.h * k,
    },
  };
}

/**
 * Прямой обрез картинки внутри кадра. Край кадра, как в мастере, ошибкой не считается.
 * Срез слева или сверху — это срезанный выступ («до», монета).
 */
export function kvWindowIssue(
  frameW: number,
  frameH: number,
  full: RelBox,
  visible: RelBox,
): string | null {
  const tol = 2;
  const cutsLeft = full.x < visible.x - tol && visible.x > tol;
  const cutsTop = full.y < visible.y - tol && visible.y > tol;
  const cutsRight = full.x + full.w > visible.x + visible.w + tol && visible.x + visible.w < frameW - tol;
  const cutsBottom = full.y + full.h > visible.y + visible.h + tol && visible.y + visible.h < frameH - tol;
  if (cutsLeft || cutsTop) return "Ключевой визуал обрезан: выступающая часть карточки срезана";
  if (cutsRight || cutsBottom) return "Ключевой визуал обрезан по прямой внутри кадра";
  return null;
}

/** Пустая полоса между картинкой и дисклеймером. В мастере спираль доходит до плашки, зазор около нуля. */
export function kvDeadBandIssue(frameH: number, artBottom: number, legalTop: number): string | null {
  const gap = legalTop - artBottom;
  const limit = Math.max(8, frameH * 0.08);
  if (gap > limit) return `Между картинкой и дисклеймером пустая полоса ${Math.round(gap)} px`;
  return null;
}

/**
 * Доля карточки не должна сильно отставать от мастера (порог 72% от замеренных 33%).
 * Если ячейка сама меньше этого порога, виноват дисклеймер по ТТ, а не масштаб.
 */
/** Жёлтое «карточка занимает N% при M%»: доля ниже 87% потолка и ниже крупной карточки мастера. */
export function cardMissesRoom(share: number, ceiling: number): boolean {
  if (!(ceiling > 0.01)) return false;
  if (share + 0.008 >= MASTER_CARD_SHARE * 0.85) return false;
  return share + 0.008 < ceiling * 0.87;
}

/**
 * Красное «марка» на широком 2:1. Если карточка уже упёрлась в потолок формата
 * (дисклеймер ТТ съел место), это серая справка потолка, а не вторая ошибка.
 */
export function wideStampIssue(
  share: number,
  ceilingShare: number,
  composition: Composition,
  ratio: number,
): string | null {
  if (composition !== "split" || ratio < 1.7 || ratio > 2.4 || !(share < 0.14)) return null;
  if (ceilingShare > 0.01 && !cardMissesRoom(share, ceilingShare)) return null;
  return `Карточка занимает ${Math.round(share * 100)}% кадра: на широком кадре она должна быть крупной, а не маркой`;
}

export function kvShareIssue(
  content: RelBox,
  cell: RelBox,
  frameW: number,
  frameH: number,
  ceiling?: { share: number; legalShare: number },
): string | null {
  const frame = Math.max(1, frameW * frameH);
  const share = (content.w * content.h) / frame;
  const pct = Math.round(share * 100);
  if (ceiling && ceiling.share > 0.01) {
    const capPct = Math.max(1, Math.round(ceiling.share * 100));
    const legalPct = Math.round(Math.max(0, ceiling.legalShare) * 100);
    if (share + 0.008 >= MASTER_CARD_SHARE * 0.85) return null;
    if (share + 0.008 >= ceiling.share * 0.87) {
      if (ceiling.share < MASTER_CARD_SHARE * 0.85) {
        return legalPct >= 15
          ? `Формат вмещает карточку не больше ${capPct}% кадра: дисклеймер по ТТ занимает ${legalPct}%`
          : `Формат вмещает карточку не больше ${capPct}% кадра`;
      }
      return null;
    }
    return `Карточка занимает ${pct}% кадра при ${capPct}%, которые формат вмещает: заголовок, дисклеймер и поля не оставляют места`;
  }
  const floor = MASTER_CARD_SHARE * 0.72;
  if (share >= floor - 0.005) return null;
  const room = (placeCard(content, cell).w * placeCard(content, cell).h) / frame;
  const master = Math.round(MASTER_CARD_SHARE * 100);
  if (room < floor) {
    return `Карточка занимает ${pct}% кадра при ${master}% в мастере: заголовок, дисклеймер и поля не оставляют места`;
  }
  return `Карточка занимает ${pct}% кадра, в мастере ${master}%`;
}

export function containBox(source: RelBox, cell: RelBox): RelBox {
  const sw = Math.max(1, source.w);
  const sh = Math.max(1, source.h);
  const k = Math.min(Math.max(1, cell.w) / sw, Math.max(1, cell.h) / sh);
  const w = sw * k;
  const h = sh * k;
  return {
    x: cell.x + (Math.max(1, cell.w) - w) / 2,
    y: cell.y + (Math.max(1, cell.h) - h) / 2,
    w,
    h,
  };
}

/**
 * Картинка после вписывания: не вылезает из кадра и из ячейки, и касается ячейки по ширине или по высоте.
 * Обрезанная карточка (больше окна) и островок, который не достаёт до края ячейки, не проходят.
 */
export function kvContained(content: RelBox, cell: RelBox, frameW: number, frameH: number): string | null {
  const tol = 1.5;
  const sticksOut = (box: RelBox, host: RelBox) => box.x < host.x - tol
    || box.y < host.y - tol
    || box.x + box.w > host.x + host.w + tol
    || box.y + box.h > host.y + host.h + tol;
  const window = { x: 0, y: 0, w: frameW, h: frameH };
  if (sticksOut(content, window)) return "Ключевой визуал обрезан краем кадра";
  if (sticksOut(content, cell)) return "Ключевой визуал обрезан окном ячейки";
  if (content.w < cell.w - tol && content.h < cell.h - tol) return "Ключевой визуал после вписывания не касается края своей ячейки";
  return null;
}

/**
 * Ячейка ключевого визуала по сетке брендбука: то, что осталось после логотипа, заголовка и дисклеймера.
 * В полосе это правый хвост ряда, в широком кадре — правая колонка над нижней плашкой, в столбике — поле между заголовком и плашкой.
 * Это не фиксированные 28% кадра: у 728×90 и у кадра с крупным дисклеймером по ТТ ячейка честно меньше.
 */
function boxesOverlap(a: RelBox, b: RelBox): boolean {
  return a.x < b.x + b.w - 1 && a.x + a.w > b.x + 1 && a.y < b.y + b.h - 1 && a.y + a.h > b.y + 1;
}

/** Самый большой прямоугольник внутри кадра, который не задевает логотип, заголовок, дисклеймер и 18+. */
function largestClearRect(width: number, height: number, obstacles: readonly RelBox[]): RelBox {
  const xs = [0, width];
  const ys = [0, height];
  for (const block of obstacles) {
    xs.push(Math.max(0, block.x), Math.min(width, block.x + block.w));
    ys.push(Math.max(0, block.y), Math.min(height, block.y + block.h));
  }
  const X = [...new Set(xs)].sort((a, b) => a - b);
  const Y = [...new Set(ys)].sort((a, b) => a - b);
  let best: RelBox = { x: 0, y: 0, w: 1, h: 1 };
  let area = 0;
  for (let i = 0; i < X.length; i += 1) {
    for (let j = i + 1; j < X.length; j += 1) {
      for (let k = 0; k < Y.length; k += 1) {
        for (let l = k + 1; l < Y.length; l += 1) {
          const rect = { x: X[i], y: Y[k], w: X[j] - X[i], h: Y[l] - Y[k] };
          if (rect.w < 4 || rect.h < 4) continue;
          if (obstacles.some((block) => boxesOverlap(rect, block))) continue;
          if (rect.w * rect.h > area) {
            best = rect;
            area = rect.w * rect.h;
          }
        }
      }
    }
  }
  return best;
}

export function brandKvCell(
  width: number,
  height: number,
  blocks: ReadonlyArray<{ slot: string; x: number; y: number; w: number; h: number }>,
  composition: Composition = compositionOf(width, height),
): RelBox {
  const logo = blocks.find((block) => block.slot === "logo");
  // Заголовок, подзаголовок и кнопка — один текстовый блок: KV не встаёт ни на один из них.
  const texts = blocks.filter((block) => block.slot === "headline" || block.slot === "subhead" || block.slot === "cta");
  const head = texts.length > 0
    ? (() => {
      const x = Math.min(...texts.map((block) => block.x));
      const y = Math.min(...texts.map((block) => block.y));
      return {
        x,
        y,
        w: Math.max(...texts.map((block) => block.x + block.w)) - x,
        h: Math.max(...texts.map((block) => block.y + block.h)) - y,
      };
    })()
    : undefined;
  const legal = blocks.find((block) => block.slot === "disclaimer");
  const age = blocks.find((block) => block.slot === "age");
  const gap = 8;
  const obstacles = blocks.filter((block) => block.slot === "logo" || block.slot === "headline" || block.slot === "subhead" || block.slot === "cta" || block.slot === "disclaimer" || block.slot === "age");
  let cell: RelBox;
  if (composition === "row") {
    // Карточка слева и целиком, на всю высоту колонки. Нижняя плашка её накрывает, как в файле статики, но не обрезает.
    const inset = Math.max(4, Math.round(Math.min(8, height * 0.07)));
    const right = Math.min(logo ? logo.x : width, head ? head.x : width);
    const x = inset;
    const bottom = height - Math.min(inset, 4);
    cell = { x, y: inset, w: Math.max(1, right - inset - x), h: Math.max(1, bottom - inset) };
  } else if (composition === "split") {
    const column = Math.max(logo ? logo.x + logo.w : 0, head ? head.x + head.w : 0);
    const x = column + gap;
    // Широкий 2:1 держит карточку под короткой строкой логотипа. На 300×250 логотип
    // остаётся слева, и карточка занимает всю правую колонку над дисклеймером.
    const wide = width / Math.max(1, height) >= 1.7;
    let y = wide && logo ? logo.y + logo.h + gap : gap;
    if (!wide && logo && logo.x + logo.w > x - 1) y = Math.max(y, logo.y + logo.h + gap);
    if (age && age.y < height * 0.35 && age.x + age.w > x) y = Math.max(y, age.y + age.h + gap);
    let bottom = height;
    if (legal && legal.x + legal.w > x) bottom = Math.min(bottom, legal.y);
    cell = { x, y, w: Math.max(1, width - x), h: Math.max(1, bottom - y) };
  } else {
    const inset = Math.max(gap, logo ? logo.x : gap);
    const y = Math.max(logo ? logo.y + logo.h : 0, head ? head.y + head.h : 0) + gap;
    let bottom = height - inset;
    if (legal && legal.x < width - inset && legal.x + legal.w > inset) bottom = Math.min(bottom, legal.y - gap);
    if (age && age.y > height * 0.4 && age.x < width - inset && age.x + age.w > inset) bottom = Math.min(bottom, age.y - gap);
    cell = { x: inset, y, w: Math.max(1, width - inset * 2), h: Math.max(1, bottom - y) };
  }
  if (cell.w >= 8 && cell.h >= 8 && !obstacles.some((block) => boxesOverlap(cell, block))) return cell;
  return largestClearRect(width, height, obstacles);
}

export function typeLimits(
  width: number,
  height: number,
  composition: Composition = compositionOf(width, height),
): Record<"headline" | "subhead" | "cta" | "disclaimer", TypeLimit> {
  const short = Math.min(width, height);
  const clamp = (value: number, min: number) => Math.max(min, Math.round(value));
  if (composition === "row") {
    return {
      headline: { max: clamp(height * 0.36, 12), min: clamp(height * 0.16, 9) },
      subhead: { max: clamp(height * 0.2, 9), min: clamp(height * 0.11, 7) },
      cta: { max: clamp(height * 0.18, 9), min: clamp(height * 0.1, 7) },
      disclaimer: { max: clamp(height * 0.09, 6), min: 6 },
    };
  }
  if (composition === "split") {
    // Широкий кадр статики: строка заголовка около 12,5% высоты (1280×720 — блок 200 px на две строки).
    return {
      headline: { max: clamp(height * 0.125, 18), min: clamp(height * 0.05, 14) },
      subhead: { max: clamp(short * 0.055, 11), min: clamp(short * 0.026, 8) },
      cta: { max: clamp(short * 0.045, 11), min: clamp(short * 0.024, 9) },
      disclaimer: { max: clamp(short * 0.02, 7), min: clamp(short * 0.011, 6) },
    };
  }
  return {
    headline: { max: clamp(height * 0.078, 18), min: clamp(height * 0.04, 14) },
    subhead: { max: clamp(short * 0.055, 11), min: clamp(short * 0.026, 8) },
    cta: { max: clamp(short * 0.045, 11), min: clamp(short * 0.024, 9) },
    disclaimer: { max: clamp(short * 0.02, 7), min: clamp(short * 0.011, 6) },
  };
}
