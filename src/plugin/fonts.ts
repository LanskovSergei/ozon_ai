import { BRAND_FONT_FAMILY } from "../shared/brand";

const FALLBACK: FontName = { family: "Inter", style: "Regular" };

let brandReady = false;

/** GT Eesti Pro Display, если шрифт установлен. Иначе дисклеймер собирается Inter. */
export async function loadBrandFonts(): Promise<void> {
  await figma.loadFontAsync({ family: "Inter", style: "Regular" });
  await figma.loadFontAsync({ family: "Inter", style: "Bold" });
  try {
    await figma.loadFontAsync({ family: BRAND_FONT_FAMILY, style: "Light" });
    await figma.loadFontAsync({ family: BRAND_FONT_FAMILY, style: "Regular" });
    await figma.loadFontAsync({ family: BRAND_FONT_FAMILY, style: "Bold" });
    brandReady = true;
  } catch {
    brandReady = false;
  }
}

export function uiFont(weight: "Light" | "Regular" | "Bold"): FontName {
  if (brandReady) return { family: BRAND_FONT_FAMILY, style: weight };
  if (weight === "Bold") return { family: "Inter", style: "Bold" };
  return FALLBACK;
}

export async function loadTreeFonts(roots: SceneNode[]): Promise<void> {
  const fonts = new Map<string, FontName>();
  const add = (font: FontName) => fonts.set(`${font.family}|${font.style}`, font);
  const visit = (node: SceneNode) => {
    if (node.removed) return;
    if (node.type === "TEXT") {
      if (node.fontName === figma.mixed) {
        for (let index = 0; index < node.characters.length; index += 1) {
          add(node.getRangeFontName(index, index + 1) as FontName);
        }
      } else {
        add(node.fontName);
      }
    }
    if ("children" in node) {
      for (const child of node.children) {
        if (!child.removed) visit(child);
      }
    }
  };
  for (const root of roots) visit(root);
  add(FALLBACK);
  add({ family: "Inter", style: "Medium" });
  add({ family: "Inter", style: "Bold" });
  for (const font of fonts.values()) {
    try {
      await figma.loadFontAsync(font);
    } catch {
      // Шрифт мастера может отсутствовать. Текст тогда собирается Inter.
    }
  }
  await figma.loadFontAsync(FALLBACK);
}

export function fitText(node: TextNode, boxWidth: number, boxHeight: number, maxPx: number, minPx: number): number {
  // Смешанный шрифт (полужирные даты, сайт и банк в дисклеймере) сохраняется.
  // Inter ставится только если какого-то шрифта нет в Figma.
  if (node.hasMissingFont) node.fontName = FALLBACK;
  node.textAlignHorizontal = "LEFT";
  node.textAutoResize = "HEIGHT";
  node.lineHeight = { unit: "PERCENT", value: 110 };
  node.resize(Math.max(4, boxWidth), Math.max(1, node.height));
  const min = Math.max(1, Math.round(Math.min(minPx, maxPx)));
  const max = Math.max(min, Math.round(Math.max(minPx, maxPx)));
  let lo = min;
  let hi = max;
  let best = min;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    node.fontSize = mid;
    if (node.height <= boxHeight + 0.5) {
      best = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  node.fontSize = best;
  return best;
}

export function contain(node: SceneNode, box: { x: number; y: number; w: number; h: number }): void {
  if (node.width <= 0 || node.height <= 0) return;
  const scale = Math.min(box.w / node.width, box.h / node.height);
  scaleNode(node, scale);
  node.x = box.x + (box.w - node.width) / 2;
  node.y = box.y + (box.h - node.height) / 2;
}

export function cover(node: SceneNode, width: number, height: number): void {
  if (node.width <= 0 || node.height <= 0) return;
  const scale = Math.max(width / node.width, height / node.height);
  scaleNode(node, scale);
  node.x = (width - node.width) / 2;
  node.y = (height - node.height) / 2;
}

function scaleNode(node: SceneNode, scale: number): void {
  if (Math.abs(scale - 1) < 0.0001) return;
  const container = node.type === "FRAME"
    || node.type === "GROUP"
    || node.type === "COMPONENT"
    || node.type === "INSTANCE"
    || node.type === "BOOLEAN_OPERATION";
  if (container) {
    node.rescale(scale);
    return;
  }
  if ("resize" in node) {
    const resizable = node as SceneNode & { resize(width: number, height: number): void };
    resizable.resize(Math.max(1, node.width * scale), Math.max(1, node.height * scale));
  }
}

/** Масштаб слоя вместе с кеглем. У текста нет rescale, поэтому размер шрифта меняется отдельно. */
export function scaleLayer(node: SceneNode, factor: number): void {
  if (factor <= 0 || Math.abs(factor - 1) < 0.0001) return;
  if (node.type === "TEXT") {
    scaleTextNode(node, factor);
    return;
  }
  if ("rescale" in node) {
    node.rescale(factor);
    return;
  }
  if ("resize" in node) {
    const resizable = node as SceneNode & { resize(width: number, height: number): void };
    resizable.resize(Math.max(1, node.width * factor), Math.max(1, node.height * factor));
  }
}

function scaleTextNode(node: TextNode, factor: number): void {
  if (node.characters.length === 0) return;
  if (node.fontSize === figma.mixed) {
    const length = node.characters.length;
    let index = 0;
    while (index < length) {
      const size = node.getRangeFontSize(index, index + 1);
      let end = index + 1;
      while (end < length && node.getRangeFontSize(end, end + 1) === size) end += 1;
      if (typeof size === "number") node.setRangeFontSize(index, end, Math.max(1, size * factor));
      index = end;
    }
  } else {
    node.fontSize = Math.max(1, node.fontSize * factor);
  }
  const width = Math.max(1, node.width * factor);
  if (node.textAutoResize === "NONE" || node.textAutoResize === "TRUNCATE") {
    node.resize(width, Math.max(1, node.height * factor));
    return;
  }
  node.resize(width, Math.max(1, node.height));
}

function largestSize(node: TextNode): number {
  if (node.fontSize !== figma.mixed) return node.fontSize;
  let best = 0;
  for (let index = 0; index < node.characters.length; index += 1) {
    const size = node.getRangeFontSize(index, index + 1);
    if (typeof size === "number" && size > best) best = size;
  }
  return best || 12;
}

function setLargestSize(node: TextNode, size: number): void {
  const current = largestSize(node);
  if (current <= 0 || Math.abs(current - size) < 0.01) return;
  const factor = size / current;
  if (node.fontSize !== figma.mixed) {
    node.fontSize = Math.max(1, size);
    return;
  }
  const length = node.characters.length;
  let index = 0;
  while (index < length) {
    const value = node.getRangeFontSize(index, index + 1);
    let end = index + 1;
    while (end < length && node.getRangeFontSize(end, end + 1) === value) end += 1;
    if (typeof value === "number") node.setRangeFontSize(index, end, Math.max(1, value * factor));
    index = end;
  }
}

/** Межстрочный в пикселях не растёт вместе с кеглем: переводим в проценты. */
function relativeLineHeight(node: TextNode): void {
  const line = node.lineHeight;
  if (line === figma.mixed) {
    node.lineHeight = { unit: "PERCENT", value: 105 };
    return;
  }
  if (line.unit === "PIXELS") {
    const size = largestSize(node);
    node.lineHeight = { unit: "PERCENT", value: Math.max(90, Math.min(140, (line.value / size) * 100)) };
  }
}

/**
 * Кегль заголовка подбирается под зону, начертания и цвета мастера сохраняются.
 * Если текст влезает в одну строку, рамка обнимает текст, чтобы площадь текста считалась честно.
 */
export function fitKeepingStyle(node: TextNode, boxWidth: number, boxHeight: number, maxPx: number, minPx: number): number {
  if (node.characters.length === 0) return 0;
  relativeLineHeight(node);
  node.textAutoResize = "HEIGHT";
  node.resize(Math.max(4, boxWidth), Math.max(1, node.height));
  const min = Math.max(1, Math.round(Math.min(minPx, maxPx)));
  const max = Math.max(min, Math.round(Math.max(minPx, maxPx)));
  const probe = wordProbe(node);
  let lo = min;
  let hi = max;
  let best = min;
  try {
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      setLargestSize(node, mid);
      // Слово не должно рваться посередине: «Кредит-ная» хуже, чем кегль на пару пунктов меньше.
      let wordFits = true;
      if (probe) {
        probe.fontSize = mid;
        wordFits = probe.width <= boxWidth + 0.5;
      }
      if (node.height <= boxHeight + 0.5 && wordFits) {
        best = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
  } finally {
    probe?.remove();
  }
  setLargestSize(node, best);
  hugText(node, boxWidth);
  return best;
}

/** Самое длинное слово тем же шрифтом: по нему видно, поместится ли слово в строку целиком. */
function wordProbe(node: TextNode): TextNode | null {
  const words = node.characters.split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;
  let index = 0;
  let longest = words[0];
  let longestAt = 0;
  for (const word of words) {
    const at = node.characters.indexOf(word, index);
    index = at + word.length;
    if (word.length > longest.length) {
      longest = word;
      longestAt = at;
    }
  }
  try {
    const probe = figma.createText();
    probe.fontName = node.getRangeFontName(longestAt, longestAt + 1) as FontName;
    const spacing = node.getRangeLetterSpacing(longestAt, longestAt + 1);
    if (spacing !== figma.mixed) probe.letterSpacing = spacing;
    probe.characters = longest;
    probe.textAutoResize = "WIDTH_AND_HEIGHT";
    probe.visible = false;
    return probe;
  } catch {
    return null;
  }
}

/** Рамка текста по самой длинной строке, без лишней ширины справа. */
export function hugText(node: TextNode, boxWidth: number): void {
  if (node.characters.includes("\n") || node.height <= largestSize(node) * 1.6) {
    node.textAutoResize = "WIDTH_AND_HEIGHT";
    if (node.width <= boxWidth + 0.5) return;
  }
  node.textAutoResize = "HEIGHT";
  node.resize(Math.max(4, boxWidth), Math.max(1, node.height));
  const height = node.height;
  let lo = boxWidth * 0.4;
  let hi = boxWidth;
  // Ширину не ужимаем уже самого длинного слова: иначе Figma режет слово
  // («Кредит / ная карта») при той же высоте блока.
  const probe = wordProbe(node);
  if (probe) {
    try {
      probe.fontSize = largestSize(node);
      lo = Math.min(hi, Math.max(lo, probe.width + 1));
    } finally {
      probe.remove();
    }
  }
  for (let step = 0; step < 8; step += 1) {
    const mid = (lo + hi) / 2;
    node.resize(Math.max(4, mid), Math.max(1, node.height));
    if (node.height > height + 0.5) lo = mid;
    else hi = mid;
  }
  node.resize(Math.max(4, Math.ceil(hi)), Math.max(1, node.height));
}

export function textSize(node: TextNode): number {
  return largestSize(node);
}

export function shrinkText(node: TextNode, factor: number, boxWidth: number): void {
  setLargestSize(node, Math.max(1, largestSize(node) * factor));
  hugText(node, boxWidth);
}
