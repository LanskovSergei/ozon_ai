import { DISCLAIMER_MIN_AREA } from "./brand";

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

/** Пропорции, которые считаются «той же самой»: дальше этого кадр верстается по сетке. */
export const SAME_RATIO_GAP = 0.04;

/**
 * Мастер переносится как есть только в кадр почти тех же пропорций.
 * Всё остальное собирается заново по сетке брендбука: простой масштаб
 * оставляет пустоты и сдвигает логотип на текст.
 */
export function needsReflow(masterW: number, masterH: number, targetW: number, targetH: number): boolean {
  if (masterW <= 0 || masterH <= 0 || targetW <= 0 || targetH <= 0) return false;
  return Math.abs(Math.log((targetW / targetH) / (masterW / masterH))) > SAME_RATIO_GAP;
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
  const margin = Math.round(Math.max(safe, Math.min(logoH * marginShare, short * 0.14)));
  const gap = Math.max(4, Math.round(composition === "row" ? logoH * 0.5 : Math.max(margin * 0.5, logoH * 0.5)));
  const marginV = composition === "row" ? Math.round(Math.max(safe, H * 0.08, 2)) : margin;

  const logo: RelBox = {
    x: margin,
    y: composition === "row" ? Math.max(marginV, (H - logoH) / 2) : margin,
    w: logoW,
    h: logoH,
  };
  const age = { x: W - margin - input.ageW, y: composition === "row" ? marginV : margin };

  const floor = (zoneW: number) => Math.max(
    Math.ceil((W * H * DISCLAIMER_MIN_AREA) / Math.max(1, zoneW)),
    Math.round(statedLegalPx),
  );

  if (composition === "row") {
    // Полоса: логотип | текст | дисклеймер | картинка до правого края.
    const textX = logo.x + logo.w + gap * 1.5;
    const rest = Math.max(10, W - margin - textX);
    const textW = rest * (input.legal ? 0.32 : 0.5);
    const legalW = input.legal ? rest * 0.36 : 0;
    const fixedH = H - marginV * 2;
    return {
      composition,
      margin,
      gap,
      logo,
      age,
      text: { x: textX, y: marginV, w: textW, h: fixedH },
      legal: input.legal
        ? { x: textX + textW + gap, w: legalW, bottom: marginV + fixedH, minH: fixedH, maxH: fixedH, fixedY: marginV, fixedH }
        : null,
    };
  }

  if (composition === "split") {
    const colW = (W - margin * 2 - gap) * 0.46;
    const textY = logo.y + logo.h + gap;
    return {
      composition,
      margin,
      gap,
      logo,
      age,
      text: { x: margin, y: textY, w: colW, h: H * (input.textShare ? 0.24 : 0.4) },
      legal: input.legal
        ? { x: margin, w: colW, bottom: H - margin, minH: floor(colW), maxH: H * 0.45 }
        : null,
    };
  }

  const textY = logo.y + logo.h + gap;
  const textW = W - margin * 2;
  return {
    composition,
    margin,
    gap,
    logo,
    age,
    text: { x: margin, y: textY, w: textW, h: H * (input.textShare ? 0.12 : 0.2) },
    legal: input.legal
      ? { x: margin, w: textW, bottom: H - margin, minH: floor(textW), maxH: H * 0.3 }
      : null,
  };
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
  if (plan.composition === "row") {
    const x = Math.max(textRight, legalRight ?? textRight) + gap;
    return { zone: { x, y: plan.text.y, w: Math.max(1, width - margin - x), h: plan.text.h }, open: { l: false, r: true, t: true, b: true } };
  }
  if (plan.composition === "split") {
    const x = plan.text.x + plan.text.w + gap * 2;
    const y = topRightBottom + gap;
    return {
      zone: { x, y, w: Math.max(1, width - margin - x), h: Math.max(1, height - margin - y) },
      open: { l: false, r: true, t: true, b: true },
    };
  }
  const y = textBottom + gap;
  const bottom = (legalTop ?? height - margin) - gap;
  return {
    zone: { x: margin, y, w: Math.max(1, width - margin * 2), h: Math.max(1, bottom - y) },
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

/** Насколько картинке можно выйти за зону по оси, где она и в мастере уходит за край. */
export const BLEED_SLACK = 1.3;

/**
 * Видимая в мастере часть KV вписывается в зону.
 * Стороны, где KV в мастере срезан краем кадра, и здесь прижимаются к краю кадра:
 * карта не висит в рамке посреди пустого фона.
 */
export function placeVisual(
  visible: RelBox,
  bleed: Sides,
  zone: RelBox,
  open: Sides,
  frameW: number,
  frameH: number,
): { k: number; x: number; y: number; clip: RelBox } {
  const eff: Sides = { l: bleed.l && open.l, r: bleed.r && open.r, t: bleed.t && open.t, b: bleed.b && open.b };
  const left = eff.l ? 0 : zone.x;
  const right = eff.r ? frameW : zone.x + zone.w;
  const top = eff.t ? 0 : zone.y;
  const bottom = eff.b ? frameH : zone.y + zone.h;
  const zw = Math.max(1, right - left);
  const zh = Math.max(1, bottom - top);
  const vw = Math.max(1, visible.w);
  const vh = Math.max(1, visible.h);
  // Выйти за край сильнее зоны можно только по оси, где KV срезан с обеих сторон (как карта в мастерах).
  const kW = (zw / vw) * (eff.l && eff.r ? BLEED_SLACK : 1);
  const kH = (zh / vh) * (eff.t && eff.b ? BLEED_SLACK : 1);
  const k = Math.max(0.01, Math.min(kW, kH));
  const w = vw * k;
  const h = vh * k;
  // Если не влезает, лишнее уходит за правый или нижний край: «до» и монеты сверху остаются в кадре.
  const along = (start: number, size: number, used: number, lead: boolean, trail: boolean): number => {
    if (used <= size) {
      if (lead && !trail) return start;
      if (trail && !lead) return start + size - used;
      return start + (size - used) / 2;
    }
    if (lead && !trail) return start + size - used;
    return start;
  };
  return {
    k,
    x: along(left, zw, w, eff.l, eff.r),
    y: along(top, zh, h, eff.t, eff.b),
    clip: { x: left, y: top, w: zw, h: zh },
  };
}

export interface TypeLimit {
  min: number;
  max: number;
}

/** Кегли от короткой стороны. В полосе — от высоты строки. */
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
    headline: { max: clamp(short * 0.11, 14), min: clamp(short * 0.045, 10) },
    subhead: { max: clamp(short * 0.055, 11), min: clamp(short * 0.026, 8) },
    cta: { max: clamp(short * 0.045, 11), min: clamp(short * 0.024, 9) },
    disclaimer: { max: clamp(short * 0.02, 7), min: clamp(short * 0.011, 6) },
  };
}
