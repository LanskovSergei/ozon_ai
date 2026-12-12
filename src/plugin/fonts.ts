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
      for (const child of node.children) visit(child);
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
  if (node.fontName === figma.mixed) node.fontName = FALLBACK;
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
