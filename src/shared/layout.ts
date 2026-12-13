import { DISCLAIMER_MIN_AREA } from "./brand";
import type { Insets } from "./checks";

export type Aspect = "landscape" | "portrait" | "square" | "strip" | "skyscraper";

export interface RelBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function aspectOf(width: number, height: number): Aspect {
  const ratio = width / height;
  if (height <= 120 || (height <= 250 && ratio >= 4)) return "strip";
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
 * Плашка растёт, пока в неё не влезет текст и пока площадь не закроет 5% кадра.
 * Нижний край сохраняется: запас забирается сверху.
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
  let h = Math.max(4, band.h, textH + pad * 2);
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
 * split — текст и дисклеймер в левой колонке, картинка справа на всю высоту;
 * row — полоса: логотип, текст, картинка и дисклеймер в один ряд.
 */
export type Composition = "stack" | "split" | "row";

/** Шире этого текст и картинка встают рядом; уже — друг под другом. 300×250 и 400×300 собираются столбиком. */
export const SPLIT_RATIO = 1.4;

export function compositionOf(width: number, height: number): Composition {
  if (aspectOf(width, height) === "strip") return "row";
  if (width / height > SPLIT_RATIO) return "split";
  return "stack";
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

/** Сетка из логотипа: отступ от края равен высоте горизонтального знака или трети вертикального. */
export function planFrame(input: PlanInput, statedLegalPx = 0): FramePlan {
  const W = Math.max(1, input.width);
  const H = Math.max(1, input.height);
  const composition = compositionOf(W, H);
  const aspect = Math.max(0.3, Math.min(12, input.logoAspect > 0 ? input.logoAspect : 4));
  const marginShare = input.stackedLogo ? 1 / 3 : 1;
  const safe = Math.max(0, input.safePx);

  let logoH: number;
  if (composition === "row") {
    logoH = input.stackedLogo ? H * 0.6 : H / 3;
    logoH = Math.min(logoH, (W * 0.18) / aspect);
  } else if (composition === "split") {
    logoH = Math.min((W * (input.stackedLogo ? 0.1 : 0.2)) / aspect, H * (input.stackedLogo ? 0.2 : 0.1));
  } else {
    logoH = Math.min((W * (input.stackedLogo ? 0.22 : 0.36)) / aspect, H * (input.stackedLogo ? 0.12 : 0.07));
    logoH = Math.min(logoH, W / (aspect + 2 * marginShare));
  }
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
  const age = { x: W - marginR - input.ageW, y: composition === "row" ? marginV : marginT };

  const floor = (zoneW: number) => Math.max(
    Math.ceil((W * H * DISCLAIMER_MIN_AREA) / Math.max(1, zoneW)),
    Math.round(statedLegalPx),
  );

  if (composition === "row") {
    // Полоса: логотип | текст | дисклеймер | картинка до правого края.
    const textX = logo.x + logo.w + gap * 1.5;
    const rest = Math.max(10, W - marginR - textX);
    const textW = rest * (input.legal ? 0.32 : 0.5);
    const legalW = input.legal ? rest * 0.36 : 0;
    const fixedH = H - marginV * 2;
    return {
      composition,
      margin,
      marginRight: marginR,
      marginBottom: marginB,
      gap,
      logo,
      age,
      text: { x: textX, y: marginV, w: textW, h: fixedH },
      legal: input.legal
        ? { x: textX + textW + gap, w: legalW, bottom: marginV + fixedH, minH: fixedH, maxH: fixedH, fixedY: marginV, fixedH }
        : null,
    };
  }

  const need = (zoneW: number) => legalTextHeight(input.legalChars ?? 0, input.legalFontPx ?? 0, zoneW);

  if (composition === "split") {
    const colW = (W - marginL - marginR - gap) * 0.46;
    const textY = logo.y + logo.h + gap;
    if (input.legal && need(colW) > H * 0.45) {
      // Кегль из ТТ не помещается в колонку: дисклеймер на всю ширину внизу.
      const fullW = W - marginL - marginR;
      const legalH = Math.max(floor(fullW), need(fullW));
      const textH = Math.max(1, Math.min(H * (input.textShare ? 0.24 : 0.4), H - marginB - legalH - gap - textY));
      return {
        composition,
        margin,
        marginRight: marginR,
        marginBottom: marginB,
        gap,
        logo,
        age,
        text: { x: marginL, y: textY, w: colW, h: textH },
        legal: { x: marginL, w: fullW, bottom: H - marginB, minH: legalH, maxH: Math.max(H * 0.45, legalH) },
      };
    }
    return {
      composition,
      margin,
      marginRight: marginR,
      marginBottom: marginB,
      gap,
      logo,
      age,
      text: { x: marginL, y: textY, w: colW, h: H * (input.textShare ? 0.24 : 0.4) },
      legal: input.legal
        ? { x: marginL, w: colW, bottom: H - marginB, minH: Math.max(floor(colW), need(colW)), maxH: H * 0.45 }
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
    text: { x: marginL, y: textY, w: textW, h: H * (input.textShare ? 0.12 : 0.2) },
    legal: input.legal
      ? { x: marginL, w: textW, bottom: H - marginB, minH: Math.max(floor(textW), need(textW)), maxH: Math.max(H * 0.3, need(textW)) }
      : null,
  };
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
  textRight: number,
  legalTop: number | null,
  legalRight: number | null,
  topRightBottom: number,
): { zone: RelBox; open: Sides } {
  const { margin, gap } = plan;
  const marginRight = plan.marginRight ?? margin;
  const marginBottom = plan.marginBottom ?? margin;
  if (plan.composition === "row") {
    const x = Math.max(textRight, legalRight ?? textRight) + gap;
    return { zone: { x, y: plan.text.y, w: Math.max(1, width - marginRight - x), h: plan.text.h }, open: { l: false, r: true, t: true, b: true } };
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

/** Кегли от короткой стороны. В полосе — от высоты строки. */
/** Доля ячейки, которую должен закрывать ключевой визуал. Меньше — карточка висит островом. */
export const KV_CELL_COVER = 0.85;

/**
 * Ячейка ключевого визуала по сетке брендбука: то, что осталось после логотипа, заголовка и дисклеймера.
 * В полосе это правый хвост ряда, в широком кадре — правая колонка над нижней плашкой, в столбике — поле между заголовком и плашкой.
 * Это не фиксированные 28% кадра: у 728×90 и у кадра с крупным дисклеймером по ТТ ячейка честно меньше.
 */
export function brandKvCell(
  width: number,
  height: number,
  blocks: ReadonlyArray<{ slot: string; x: number; y: number; w: number; h: number }>,
): RelBox {
  const composition = compositionOf(width, height);
  const logo = blocks.find((block) => block.slot === "logo");
  const head = blocks.find((block) => block.slot === "headline");
  const legal = blocks.find((block) => block.slot === "disclaimer");
  const gap = 8;
  if (composition === "row") {
    const right = Math.max(
      logo ? logo.x + logo.w : 0,
      head ? head.x + head.w : 0,
      legal ? legal.x + legal.w : 0,
    );
    const x = right + gap;
    return { x, y: 0, w: Math.max(1, width - x), h: Math.max(1, height) };
  }
  if (composition === "split") {
    const column = Math.max(logo ? logo.x + logo.w : 0, head ? head.x + head.w : 0);
    const x = column + gap;
    const y = (logo ? logo.y + logo.h : 0) + gap;
    let bottom = height;
    if (legal && legal.w >= width * 0.55 && legal.y > y + 8) bottom = legal.y;
    return { x, y, w: Math.max(1, width - x), h: Math.max(1, bottom - y) };
  }
  const inset = Math.max(gap, logo ? logo.x : gap);
  const y = Math.max(logo ? logo.y + logo.h : 0, head ? head.y + head.h : 0) + gap;
  const bottom = legal && legal.y > y + 8 ? legal.y - gap : height - inset;
  return { x: inset, y, w: Math.max(1, width - inset * 2), h: Math.max(1, bottom - y) };
}

/** Визуал закрывает свою ячейку. Остров в большой пустой ячейке не проходит. */
export function kvFillsCell(visual: RelBox, cell: RelBox): boolean {
  if (cell.w < 8 || cell.h < 8) return true;
  const overlapW = Math.min(visual.x + visual.w, cell.x + cell.w) - Math.max(visual.x, cell.x);
  const overlapH = Math.min(visual.y + visual.h, cell.y + cell.h) - Math.max(visual.y, cell.y);
  if (overlapW <= 0 || overlapH <= 0) return false;
  const area = cell.w * cell.h;
  return (overlapW * overlapH) / area >= KV_CELL_COVER && (visual.w * visual.h) / area >= KV_CELL_COVER;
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
  return {
    headline: { max: clamp(short * 0.16, 18), min: clamp(short * 0.07, 14) },
    subhead: { max: clamp(short * 0.055, 11), min: clamp(short * 0.026, 8) },
    cta: { max: clamp(short * 0.045, 11), min: clamp(short * 0.024, 9) },
    disclaimer: { max: clamp(short * 0.02, 7), min: clamp(short * 0.011, 6) },
  };
}
