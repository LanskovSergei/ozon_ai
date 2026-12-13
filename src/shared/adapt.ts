import { isProtectedVisual, roleFromName } from "./roles";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LayerFacts {
  name: string;
  type: string;
  x?: number;
  y?: number;
  w: number;
  h: number;
  hasImage: boolean;
  masterW: number;
  masterH: number;
}

export interface Placed {
  k: number;
  x: number;
  y: number;
}

/** Дальше этого разрыва пропорций фон имеет смысл дорисовывать, а не просто масштабировать. */
export const AI_ASPECT_GAP = 0.15;

/** Если ближайший кадр модели почти как мастер, запрос ничего не меняет. */
export const AI_RATIO_GAP = 0.05;

const RATIOS_BASE = ["1:1", "2:3", "3:2", "3:4", "4:3", "4:5", "5:4", "9:16", "16:9", "21:9"];
const RATIOS_EXT = ["1:4", "4:1", "1:8", "8:1"];

export function ratiosFor(model: string): string[] {
  return /nano-banana-2|3\.1-flash-image/.test(model) ? RATIOS_BASE.concat(RATIOS_EXT) : RATIOS_BASE.slice();
}

export function ratioValue(ratio: string): number {
  const [width, height] = ratio.split(":");
  return Number(width) / Number(height);
}

export function logDist(left: number, right: number): number {
  return Math.abs(Math.log(left / right));
}

export function nearestRatio(aspect: number, list: string[]): string {
  let best = list[0];
  for (let index = 1; index < list.length; index += 1) {
    if (logDist(ratioValue(list[index]), aspect) < logDist(ratioValue(best), aspect)) best = list[index];
  }
  return best;
}

export function outpaintPlan(
  masterW: number,
  masterH: number,
  targetW: number,
  targetH: number,
  model: string,
): { needed: boolean; ratio: string } {
  if (masterW <= 0 || masterH <= 0 || targetW <= 0 || targetH <= 0) return { needed: false, ratio: "1:1" };
  const masterAspect = masterW / masterH;
  const targetAspect = targetW / targetH;
  const ratio = nearestRatio(targetAspect, ratiosFor(model));
  const needed = logDist(targetAspect, masterAspect) > AI_ASPECT_GAP
    && logDist(ratioValue(ratio), masterAspect) > AI_RATIO_GAP;
  return { needed, ratio };
}

/**
 * Мастер с ближайшими пропорциями.
 * При равенстве берётся вертикальный: в нём текст и key visual уже стоят друг под другом.
 */
export function pickMaster<T extends { width: number; height: number }>(masters: T[], width: number, height: number): T {
  if (masters.length === 0) throw new Error("Нет мастера");
  let best = masters[0];
  let bestDistance = Infinity;
  for (const master of masters) {
    const distance = logDist(master.width / master.height, width / height);
    const preferPortrait = Math.abs(distance - bestDistance) <= 1e-6
      && master.height > master.width
      && best.height <= best.width;
    if (distance < bestDistance - 1e-6 || preferPortrait) {
      best = master;
      bestDistance = distance;
    }
  }
  return best;
}

function axisPos(
  pos: number,
  size: number,
  masterSize: number,
  targetSize: number,
  nextSize: number,
  scale: number,
  clamp: boolean,
  inset: number,
): number {
  const lead = pos;
  const trail = masterSize - (pos + size);
  const center = masterSize === 0 ? 0.5 : (pos + size / 2) / masterSize;
  let placed: number;
  if (center > 0.6 && trail < lead) placed = targetSize - trail * scale - nextSize;
  else if (
    center >= 0.4
    && center <= 0.6
    && lead > masterSize * 0.15
    && Math.abs(lead - trail) < Math.max(lead, trail) * 0.2
  ) placed = center * targetSize - nextSize / 2;
  else placed = lead * scale;

  if (!clamp) return placed;
  const proportional = Math.min(Math.min(lead, trail) * scale, targetSize * 0.08);
  const margin = Math.max(inset, proportional);
  if (nextSize + 2 * margin <= targetSize) {
    return Math.min(Math.max(placed, margin), targetSize - nextSize - margin);
  }
  if (nextSize + 2 * inset <= targetSize) {
    return Math.min(Math.max(placed, inset), targetSize - nextSize - inset);
  }
  return (targetSize - nextSize) / 2;
}

/** Масштаб по площади. Живые слои держатся своего края и не вылезают из охранного поля. */
export function placeLayer(
  box: Box,
  masterW: number,
  masterH: number,
  width: number,
  height: number,
  clamp: boolean,
  inset: number | { x: number; y: number },
): Placed {
  if (box.w <= 0 || box.h <= 0 || masterW <= 0 || masterH <= 0) return { k: 1, x: box.x, y: box.y };
  const insetX = typeof inset === "number" ? inset : inset.x;
  const insetY = typeof inset === "number" ? inset : inset.y;
  const scale = Math.sqrt((width * height) / (masterW * masterH));
  let factor = scale > 0 ? scale : 1;
  if (clamp) {
    const roomW = Math.max(1, width - insetX * 2);
    const roomH = Math.max(1, height - insetY * 2);
    factor = Math.min(factor, roomW / box.w, roomH / box.h);
  }
  if (!(factor > 0)) factor = 1;
  const nextW = box.w * factor;
  const nextH = box.h * factor;
  return {
    k: factor,
    x: axisPos(box.x, box.w, masterW, width, nextW, factor, clamp, insetX),
    y: axisPos(box.y, box.h, masterH, height, nextH, factor, clamp, insetY),
  };
}

export function isFullBleed(box: Box, masterW: number, masterH: number): boolean {
  return box.x <= masterW * 0.03
    && box.y <= masterH * 0.03
    && box.x + box.w >= masterW * 0.97
    && box.y + box.h >= masterH * 0.97
    && box.w <= masterW * 1.1
    && box.h <= masterH * 1.1;
}

/**
 * Подложка — фотофон, который можно дорисовать.
 * Группа KV и картинка «140 1» остаются живым слоем: цифры «140» уже нарисованы.
 * `#bg` и `#fix` в имени задают роль вручную и побеждают эвристику.
 */
export function isPlate(layer: LayerFacts): boolean {
  const name = layer.name || "";
  if (name.includes("#bg")) return true;
  if (name.includes("#fix")) return false;
  if (isProtectedVisual(name)) return false;
  const role = roleFromName(name);
  if (role === "bg") return true;
  if (role === "visual") return true;
  if (role === "logo" || role === "headline" || role === "subhead" || role === "cta" || role === "disclaimer") return false;
  if (layer.type === "TEXT") return false;
  if (!layer.hasImage && isFullBleed(bleedBox(layer), layer.masterW, layer.masterH)) return true;
  if (layer.hasImage) return layer.w * layer.h >= layer.masterW * layer.masterH * 0.2;
  return layer.w * layer.h >= layer.masterW * layer.masterH * 0.6;
}

/** Полный кадр можно растянуть по осям. Оффер «140» и логотип масштабируются только равномерно. */
export function shouldStretch(layer: LayerFacts): boolean {
  if (isProtectedVisual(layer.name)) return false;
  if (layer.type === "TEXT") return false;
  if (roleFromName(layer.name) === "logo") return false;
  return isFullBleed(bleedBox(layer), layer.masterW, layer.masterH);
}

function bleedBox(layer: LayerFacts): Box {
  return { x: layer.x ?? 0, y: layer.y ?? 0, w: layer.w, h: layer.h };
}
