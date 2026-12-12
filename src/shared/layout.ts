import { DISCLAIMER_MIN_AREA } from "./brand";
import type { Role } from "./roles";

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

/**
 * Зоны дизайн-системы, стр. «Макет» (брендбук 49 и 51, слайды Slide 16:9).
 * Логотип слева. Текст — в серых колонках. Картинка — в большом розовом поле:
 * справа на широком кадре, снизу на высоком, в ряд на полосе.
 * Эти зоны нужны только когда пропорции формата не совпадают с мастером.
 * KV_Trail и KV_Trail1 на своём формате сохраняют собственную раскладку.
 */
const RECIPES: Record<Aspect, Partial<Record<Role, RelBox>>> = {
  landscape: {
    logo: { x: 0, y: 0, w: 0.32, h: 0.14 },
    headline: { x: 0, y: 0.18, w: 0.46, h: 0.26 },
    subhead: { x: 0, y: 0.46, w: 0.44, h: 0.14 },
    cta: { x: 0, y: 0.64, w: 0.28, h: 0.1 },
    visual: { x: 0.5, y: 0, w: 0.5, h: 0.78 },
    disclaimer: { x: 0, y: 0.82, w: 1, h: 0.18 },
  },
  portrait: {
    logo: { x: 0, y: 0, w: 0.42, h: 0.09 },
    headline: { x: 0, y: 0.12, w: 0.92, h: 0.14 },
    subhead: { x: 0, y: 0.27, w: 0.9, h: 0.08 },
    visual: { x: 0, y: 0.38, w: 1, h: 0.42 },
    cta: { x: 0.12, y: 0.82, w: 0.6, h: 0.06 },
    disclaimer: { x: 0, y: 0.84, w: 1, h: 0.16 },
  },
  square: {
    logo: { x: 0, y: 0, w: 0.34, h: 0.12 },
    headline: { x: 0, y: 0.16, w: 0.48, h: 0.24 },
    subhead: { x: 0, y: 0.42, w: 0.46, h: 0.14 },
    cta: { x: 0, y: 0.58, w: 0.36, h: 0.1 },
    visual: { x: 0.52, y: 0.12, w: 0.48, h: 0.62 },
    disclaimer: { x: 0, y: 0.8, w: 1, h: 0.2 },
  },
  strip: {
    logo: { x: 0, y: 0.08, w: 0.16, h: 0.7 },
    headline: { x: 0.2, y: 0.08, w: 0.32, h: 0.36 },
    subhead: { x: 0.2, y: 0.46, w: 0.32, h: 0.28 },
    visual: { x: 0.56, y: 0.08, w: 0.44, h: 0.7 },
    disclaimer: { x: 0, y: 0.8, w: 1, h: 0.2 },
  },
  skyscraper: {
    logo: { x: 0, y: 0, w: 0.72, h: 0.08 },
    headline: { x: 0, y: 0.1, w: 0.92, h: 0.14 },
    subhead: { x: 0, y: 0.25, w: 0.92, h: 0.08 },
    visual: { x: 0.04, y: 0.36, w: 0.92, h: 0.4 },
    cta: { x: 0.08, y: 0.78, w: 0.84, h: 0.06 },
    disclaimer: { x: 0, y: 0.84, w: 1, h: 0.16 },
  },
};

export function layoutBoxes(aspect: Aspect, legal: boolean, stacked = false): Partial<Record<Role, RelBox>> {
  const source = RECIPES[aspect];
  const boxes: Partial<Record<Role, RelBox>> = {};
  for (const role of Object.keys(source) as Role[]) {
    const box = source[role];
    if (!box) continue;
    if (!legal && role === "disclaimer") continue;
    boxes[role] = { ...box };
  }
  if (stacked && boxes.logo) {
    boxes.logo = { ...boxes.logo, w: Math.min(boxes.logo.w, 0.22) };
  }
  return boxes;
}

/** Семья пропорций другая: раскладка берётся из схемы макета, а не из простого масштаба. */
export function needsReflow(masterW: number, masterH: number, targetW: number, targetH: number): boolean {
  if (masterW <= 0 || masterH <= 0 || targetW <= 0 || targetH <= 0) return false;
  return aspectOf(masterW, masterH) !== aspectOf(targetW, targetH);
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
  const k = Math.min(zone.w / blockW, zone.h / blockH);
  const usedW = blockW * k;
  const usedH = blockH * k;
  const originX = anchor === "center" ? zone.x + (zone.w - usedW) / 2 : zone.x;
  const originY = anchor === "center" ? zone.y + (zone.h - usedH) / 2 : zone.y;
  return items.map((item) => ({
    k: Math.max(0.01, k),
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
  safePx: number,
): Array<{ x: number; y: number }> {
  if (boxes.length === 0 || frameW <= 0 || frameH <= 0) return boxes.map((box) => ({ x: box.x, y: box.y }));
  const primary = boxes.reduce((best, box) => (box.w * box.h > best.w * best.h ? box : best));
  const inset = Math.max(0, safePx, edgeMarginPx(primary.h, primary.h > primary.w));
  const minX = Math.min(...boxes.map((box) => box.x));
  const minY = Math.min(...boxes.map((box) => box.y));
  const maxR = Math.max(...boxes.map((box) => box.x + box.w));
  const maxB = Math.max(...boxes.map((box) => box.y + box.h));
  let dx = inset - minX;
  if (maxR + dx > frameW) dx -= maxR + dx - frameW;
  if (minX + dx < 0) dx = -minX;
  let dy = minY < inset ? inset - minY : 0;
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

export function safeBounds(width: number, height: number, inset: number): RelBox {
  const safe = Math.max(0, Math.min(inset, Math.floor(width / 4), Math.floor(height / 4)));
  return {
    x: safe,
    y: safe,
    w: Math.max(1, width - safe * 2),
    h: Math.max(1, height - safe * 2),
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

export interface TypeLimit {
  min: number;
  max: number;
}

export function typeLimits(shortSide: number): Record<"headline" | "subhead" | "cta" | "disclaimer", TypeLimit> {
  const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
  return {
    headline: {
      max: Math.round(clamp(shortSide * 0.12, 14, 280)),
      min: Math.round(clamp(shortSide * 0.045, 10, 64)),
    },
    subhead: {
      max: Math.round(clamp(shortSide * 0.06, 11, 120)),
      min: Math.round(clamp(shortSide * 0.028, 8, 40)),
    },
    cta: {
      max: Math.round(clamp(shortSide * 0.045, 11, 72)),
      min: Math.round(clamp(shortSide * 0.025, 9, 28)),
    },
    disclaimer: {
      max: Math.round(clamp(shortSide * 0.032, 8, 42)),
      min: Math.round(clamp(shortSide * 0.016, 6, 18)),
    },
  };
}
