import { isPlate, outpaintPlan, pickMaster, placeLayer, shouldStretch, type LayerFacts } from "../shared/adapt";
import { AGE_MARK, disclaimerText, legalBoldRanges } from "../shared/brand";
import { overlapRatio } from "../shared/checks";
import { edgeMarginPx, aspectOf, disclaimerBandPx, fitCluster, layoutBoxes, needsReflow, placeBox, safeBounds, shiftLogoBlock, typeLimits } from "../shared/layout";
import type { GenerateRequest } from "../shared/messages";
import { filesFor, layerNameFor } from "../shared/naming";
import { isProtectedVisual, roleFromName, roleOf, type Role } from "../shared/roles";
import type { Channel, DisclaimerMode, FormatSpec } from "../shared/types";
import { buildAiStoryboard } from "./aiStoryboard";
import { requestImage } from "./bridge";
import { fitText, loadBrandFonts, loadTreeFonts, scaleLayer, uiFont } from "./fonts";
import { resolveMasters, type MasterNode } from "./masters";
import { isMasterNode } from "./slots";

export const PAGE_NAME = "Ресайзы";

const SECTION_TITLE: Record<Channel, string> = {
  ooh: "OOH · статика",
  dooh: "DOOH · цифра",
  digital: "Digital",
  ai: "AI-ролик",
};

let cancelled = false;

export function cancelGeneration(): void {
  cancelled = true;
}

export async function generatePack(request: GenerateRequest): Promise<{ count: number; warnings: string[]; painted: number }> {
  cancelled = false;
  const campaign = request.campaign.trim();
  const contractor = request.contractor.trim();
  if (!campaign) throw new Error("Нужно название макета");
  if (request.formats.length === 0) throw new Error("Выберите хотя бы один формат");
  if (request.formats.some((format) => format.channel === "digital") && !contractor) {
    throw new Error("Для digital нужно имя подрядчика: оно становится папкой и префиксом файла");
  }

  const needsMaster = request.formats.some((format) => format.channel !== "ai");
  const masters: MasterNode[] = [];
  const notes: string[] = [];
  if (needsMaster) {
    const selected: MasterNode[] = [];
    for (const id of request.masterIds) {
      const node = await figma.getNodeByIdAsync(id);
      if (node && node.type !== "DOCUMENT" && node.type !== "PAGE" && isMasterNode(node)) selected.push(node);
    }
    const resolved = await resolveMasters(selected);
    masters.push(...resolved.masters);
    notes.push(...resolved.notes);
    if (masters.length === 0) {
      throw new Error("Выделите KV_Trail и KV_Trail1 из файла «Исходники для подрядчиков»");
    }
  }

  const named = masters.some((master) => master.children.some((child) => roleFromName(child.name)));
  await loadTreeFonts(masters);
  await loadBrandFonts();

  const page = await ensurePage();
  clearPack(page);
  page.setPluginData("campaign", campaign);
  page.setPluginData("contractor", contractor);

  const warnings: string[] = [...notes];
  if (needsMaster && !named) {
    warnings.push("Слои не названы. Масштаб и дорисовка сработают, но проверка не отличит логотип от фона. Назовите слои или пометьте #bg и #fix.");
  }
  const grouped = new Map<Channel, FrameNode[]>();
  const completed: string[] = [];
  const cache = new Map<string, string | null>();
  let count = 0;
  let painted = 0;
  let notedKey = false;
  let notedAi = false;

  for (const format of request.formats) {
    if (cancelled) {
      warnings.push("Остановлено до конца списка.");
      break;
    }
    const spec = withDisclaimer(format, request.overrides);
    const label = `${spec.widthPx}×${spec.heightPx} ${spec.title}`;
    if (spec.channel === "ai") {
      if (!notedAi) {
        notedAi = true;
        warnings.push("AI-ролик — раскадровка 1080×1920, пять шотов с разными ракурсами, 9,8 с, без дисклеймера. Кадры — стартовые для видеомодели, не финальная картинка. MP4 собирает scripts/assemble-ai-film.mjs из видео-шотов, записи диктора и файла логотипа.");
      }
      if (spec.widthPx !== 1080 || spec.heightPx !== 1920) {
        warnings.push(`${label}: в ТЗ кадр 1080×1920. Раскадровка собрана в размере формата, скрипт при сборке приводит PNG к 1080×1920.`);
      }
      const board = buildAiStoryboard(spec, campaign, contractor);
      const list = grouped.get(spec.channel) ?? [];
      list.push(...board);
      grouped.set(spec.channel, list);
      completed.push(spec.id);
      const shots = board.filter((node) => node.getPluginData("pack") === "frame").length;
      count += shots;
      figma.ui.postMessage({ type: "progress", done: completed.length, total: request.formats.length });
      postLog(`${label}: раскадровка, ${shots} шотов`);
      continue;
    }
    const master = pickMaster(masters, spec.widthPx, spec.heightPx);
    const art = plateHasArt(master);
    const plan = outpaintPlan(master.width, master.height, spec.widthPx, spec.heightPx, request.ai.model);
    let imageHash: string | null = null;

    if (plan.needed && art && request.ai.enabled && !request.ai.apiKey && !notedKey) {
      notedKey = true;
      warnings.push("Ключ Gemini не указан — далёкие пропорции собираются без дорисовки фона.");
    }

    if (plan.needed && art && request.ai.enabled && request.ai.apiKey) {
      const key = `${master.id}|${plan.ratio}|${request.ai.size}|${request.ai.anchor}|${request.ai.keep ? 1 : 0}|${request.ai.extra}`;
      if (!cache.has(key)) {
        postLog(`${label}: дорисовка фона ${plan.ratio} из «${master.name}»…`);
        try {
          const plate = await exportPlate(master);
          const out = await requestImage({ bytes: plate, ratio: plan.ratio, settings: request.ai });
          if (cancelled) {
            warnings.push("Остановлено до конца списка.");
            break;
          }
          cache.set(key, figma.createImage(out).hash);
          painted += 1;
        } catch (error) {
          cache.set(key, null);
          const text = error instanceof Error ? error.message : String(error);
          warnings.push(`${label}: ${text}. Кадр собран без дорисовки.`);
          postLog(`${label}: ${text}`);
        }
      }
      imageHash = cache.get(key) ?? null;
    }

    try {
      const frame = buildFrame(master, spec, campaign, contractor, imageHash, art, warnings);
      const list = grouped.get(spec.channel) ?? [];
      list.push(frame);
      grouped.set(spec.channel, list);
      completed.push(spec.id);
      count += 1;
      figma.ui.postMessage({ type: "progress", done: completed.length, total: request.formats.length });
      postLog(`${label}: готово из «${master.name}»${imageHash ? " (фон от модели)" : ""}`);
    } catch (error) {
      warnings.push(`${spec.title}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  page.setPluginData("formatIds", JSON.stringify(cancelled ? completed : request.formats.map((format) => format.id)));

  let cursorY = 0;
  const made: FrameNode[] = [];
  for (const channel of ["ooh", "dooh", "digital", "ai"] as Channel[]) {
    const frames = grouped.get(channel);
    if (!frames || frames.length === 0) continue;
    const section = figma.createSection();
    section.name = SECTION_TITLE[channel];
    section.setPluginData("pack", "section");
    page.appendChild(section);
    section.x = 0;
    section.y = cursorY;
    const height = layoutSection(section, frames);
    cursorY += height + 160;
    made.push(...frames);
  }

  if (made.length > 0) {
    figma.currentPage.selection = made;
    figma.viewport.scrollAndZoomIntoView(made);
  }
  return { count, warnings, painted };
}

function withDisclaimer(format: FormatSpec, overrides: Record<string, DisclaimerMode>): FormatSpec {
  const disclaimer = overrides[format.id] ?? format.disclaimer;
  return disclaimer === format.disclaimer ? format : { ...format, disclaimer };
}

async function ensurePage(): Promise<PageNode> {
  const existing = figma.root.children.find((page) => page.type === "PAGE" && page.name === PAGE_NAME);
  const page = existing ?? figma.createPage();
  page.name = PAGE_NAME;
  await page.loadAsync();
  await figma.setCurrentPageAsync(page);
  return page;
}

function clearPack(page: PageNode): void {
  for (const child of [...page.children]) {
    if (child.getPluginData("pack")) child.remove();
  }
}

function duplicate(master: MasterNode): FrameNode {
  if (master.type === "COMPONENT") return master.createInstance().detachInstance();
  if (master.type === "INSTANCE") return master.clone().detachInstance();
  return master.clone();
}

function hasImage(node: SceneNode): boolean {
  if ("fills" in node && Array.isArray(node.fills)) {
    if (node.fills.some((paint) => paint.type === "IMAGE" && paint.visible !== false)) return true;
  }
  if ("children" in node) return node.children.some((child) => hasImage(child));
  return false;
}

function facts(node: SceneNode, masterW: number, masterH: number): LayerFacts {
  return {
    name: node.name,
    type: node.type,
    x: node.x,
    y: node.y,
    w: node.width,
    h: node.height,
    hasImage: hasImage(node),
    masterW,
    masterH,
  };
}

function carriesOfferImage(master: MasterNode): boolean {
  const visit = (node: SceneNode): boolean => {
    if (isProtectedVisual(node.name) && hasImage(node)) return true;
    if ("children" in node) return node.children.some((child) => visit(child));
    return false;
  };
  return visit(master);
}

function plateHasArt(master: MasterNode): boolean {
  if ("fills" in master && Array.isArray(master.fills)) {
    if (master.fills.some((paint) => paint.type === "IMAGE" && paint.visible !== false)) return true;
  }
  return master.children.some((child) => isPlate(facts(child, master.width, master.height)) && hasImage(child));
}

async function exportPlate(master: MasterNode): Promise<Uint8Array> {
  const copy = duplicate(master);
  figma.currentPage.appendChild(copy);
  copy.x = -200000;
  copy.y = -200000;
  try {
    for (const child of [...copy.children]) {
      if (!isPlate(facts(child, master.width, master.height))) child.remove();
    }
    const wide = copy.width >= copy.height;
    const edge = Math.max(1, Math.min(2048, Math.round(wide ? copy.width : copy.height)));
    return await copy.exportAsync({
      format: "PNG",
      constraint: { type: wide ? "WIDTH" : "HEIGHT", value: edge },
    });
  } finally {
    copy.remove();
  }
}

function buildFrame(
  master: MasterNode,
  format: FormatSpec,
  campaign: string,
  contractor: string,
  imageHash: string | null,
  art: boolean,
  warnings: string[],
): FrameNode {
  const files = filesFor(format, campaign, contractor);
  const frame = duplicate(master);
  figma.currentPage.appendChild(frame);
  try {
    const masterW = master.width;
    const masterH = master.height;
    const items = frame.children.map((child) => {
      const layer = facts(child, masterW, masterH);
      return {
        node: child,
        box: { x: child.x, y: child.y, w: child.width, h: child.height },
        plate: isPlate(layer),
        stretch: shouldStretch(layer),
        role: roleOf(child.name, { x: child.x, y: child.y, w: child.width, h: child.height }, { w: masterW, h: masterH }, child.type, hasImage(child)),
      };
    });
    if (frame.layoutMode !== "NONE") frame.layoutMode = "NONE";
    frame.resizeWithoutConstraints(format.widthPx, format.heightPx);
    frame.clipsContent = true;
    frame.name = layerNameFor(files);
    frame.setPluginData("pack", "frame");
    frame.setPluginData("formatId", format.id);
    const reflow = needsReflow(masterW, masterH, format.widthPx, format.heightPx);
    frame.setPluginData("mode", imageHash ? "adapt-ai" : reflow ? "design" : "adapt");
    frame.setPluginData("sourceMaster", master.name);
    frame.setPluginData("hasArt", art || imageHash || carriesOfferImage(master) ? "1" : "0");
    const aspect = aspectOf(format.widthPx, format.heightPx);
    if (aspect === "strip" || aspect === "skyscraper") frame.setPluginData("draft", "narrow");
    frame.setPluginData("layerName", frame.name);
    frame.setPluginData("spec", JSON.stringify({
      id: format.id,
      channel: format.channel,
      title: format.title,
      widthPx: format.widthPx,
      heightPx: format.heightPx,
      safePx: format.safePx,
      disclaimer: format.disclaimer,
      sizeLabel: format.sizeLabel,
      maxTextShare: format.maxTextShare,
    }));
    frame.exportSettings = [{ format: exportKind(format), contentsOnly: true, suffix: "" }];

    const logos: Array<{ node: SceneNode; x: number; y: number; w: number; h: number }> = [];
    const pending: typeof items = [];
    for (const item of items) {
      try {
        if (item.role === "disclaimer") {
          item.node.remove();
          continue;
        }
        if (imageHash && item.plate) {
          item.node.remove();
          continue;
        }
        if (item.stretch && "resize" in item.node) {
          item.node.resize(Math.max(1, (item.box.w / masterW) * format.widthPx), Math.max(1, (item.box.h / masterH) * format.heightPx));
          item.node.x = (item.box.x / masterW) * format.widthPx;
          item.node.y = (item.box.y / masterH) * format.heightPx;
          if (item.plate) item.node.setPluginData("plate", "1");
          const slot = item.role ?? (hasImage(item.node) ? "visual" : "bg");
          if (slot) tag(item.node, slot, item.node.width, item.node.height);
          continue;
        }
        pending.push(item);
      } catch (error) {
        warnings.push(`${format.title}: слой «${item.node.name}» не сдвинулся (${error instanceof Error ? error.message : String(error)})`);
      }
    }

    const settled = new Set<SceneNode>();
    if (reflow) {
      const logoBoxes = pending.filter((item) => item.role === "logo").map((item) => item.box);
      const stacked = largestIsStacked(logoBoxes);
      const zones = layoutBoxes(aspect, format.disclaimer === "required", stacked);
      const inset = logoClearance(logoBoxes, format.widthPx, format.heightPx, format.safePx, stacked, zones.logo);
      const safe = safeBounds(format.widthPx, format.heightPx, inset);
      for (const role of ["logo", "headline", "subhead", "cta", "visual"] as const) {
        const rel = zones[role];
        const group = pending.filter((item) => item.role === role);
        if (!rel || group.length === 0) continue;
        const fitted = fitCluster(group.map((item) => item.box), placeBox(safe, rel), role === "visual" ? "center" : "start");
        group.forEach((item, index) => {
          try {
            applyFit(item.node, fitted[index]);
            if (role === "logo") rememberLogo(logos, item.node);
            tag(item.node, role, item.node.width, item.node.height);
            settled.add(item.node);
          } catch (error) {
            warnings.push(`${format.title}: слой «${item.node.name}» не сдвинулся (${error instanceof Error ? error.message : String(error)})`);
          }
        });
      }
    }

    for (const item of pending) {
      if (settled.has(item.node)) continue;
      try {
        const placed = placeLayer(item.box, masterW, masterH, format.widthPx, format.heightPx, !item.plate, item.plate ? 0 : format.safePx);
        applyFit(item.node, placed);
        if (item.role === "logo") rememberLogo(logos, item.node);
        if (item.plate) item.node.setPluginData("plate", "1");
        const slot = item.role ?? (item.plate ? (hasImage(item.node) ? "visual" : "bg") : null);
        if (slot) tag(item.node, slot, item.node.width, item.node.height);
      } catch (error) {
        warnings.push(`${format.title}: слой «${item.node.name}» не сдвинулся (${error instanceof Error ? error.message : String(error)})`);
      }
    }

    const shifted = shiftLogoBlock(
      logos.map((logo) => ({ x: logo.x, y: logo.y, w: logo.w, h: logo.h })),
      format.widthPx,
      format.heightPx,
      format.safePx,
    );
    logos.forEach((logo, index) => {
      logo.node.x = shifted[index].x;
      logo.node.y = shifted[index].y;
    });
    if (reflow && logos.length > 0) {
      const block = unionBox(logos.map((logo) => ({
        x: logo.node.x,
        y: logo.node.y,
        w: logo.node.width,
        h: logo.node.height,
      })));
      for (const item of pending) {
        if (item.role === "logo" || item.role === "bg" || !item.node.parent) continue;
        nudgeOffLogo(item.node, block, format.widthPx, format.heightPx);
      }
    }

    if (imageHash) {
      frame.fills = [{ type: "IMAGE", imageHash, scaleMode: "FILL" }];
    }

    hideNestedDisclaimer(frame);
    if (format.disclaimer === "required") addLegalBar(frame, format);
    if (format.channel !== "ai") addAgeMark(frame, format);
    addGuide(frame, format);
    return frame;
  } catch (error) {
    frame.remove();
    throw error;
  }
}

function largestIsStacked(boxes: Array<{ w: number; h: number }>): boolean {
  if (boxes.length === 0) return false;
  const primary = boxes.reduce((best, box) => (box.w * box.h > best.w * best.h ? box : best));
  return primary.h > primary.w;
}

function logoClearance(
  boxes: Array<{ x: number; y: number; w: number; h: number }>,
  width: number,
  height: number,
  safePx: number,
  stacked: boolean,
  zone: { x: number; y: number; w: number; h: number } | undefined,
): number {
  if (!zone || boxes.length === 0) return safePx;
  const fitted = fitCluster(boxes, placeBox(safeBounds(width, height, safePx), zone), "start");
  const scale = fitted[0]?.k ?? 1;
  const minY = Math.min(...boxes.map((box) => box.y));
  const maxY = Math.max(...boxes.map((box) => box.y + box.h));
  return Math.max(safePx, edgeMarginPx((maxY - minY) * scale, stacked));
}

function applyFit(node: SceneNode, placed: { k: number; x: number; y: number }): void {
  scaleLayer(node, placed.k);
  node.x = placed.x;
  node.y = placed.y;
}

function rememberLogo(
  logos: Array<{ node: SceneNode; x: number; y: number; w: number; h: number }>,
  node: SceneNode,
): void {
  logos.push({ node, x: node.x, y: node.y, w: node.width, h: node.height });
}

function unionBox(boxes: Array<{ x: number; y: number; w: number; h: number }>): { x: number; y: number; w: number; h: number } {
  const minX = Math.min(...boxes.map((box) => box.x));
  const minY = Math.min(...boxes.map((box) => box.y));
  const maxX = Math.max(...boxes.map((box) => box.x + box.w));
  const maxY = Math.max(...boxes.map((box) => box.y + box.h));
  return { x: minX, y: minY, w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) };
}

function nudgeOffLogo(
  node: SceneNode,
  logo: { x: number; y: number; w: number; h: number },
  frameW: number,
  frameH: number,
): void {
  const box = { x: node.x, y: node.y, w: node.width, h: node.height };
  if (overlapRatio(box, logo) <= 0.01) return;
  const gap = 4;
  const right = logo.x + logo.w + gap;
  const below = logo.y + logo.h + gap;
  const preferRight = box.x + box.w / 2 >= logo.x + logo.w / 2;
  if (preferRight && right + box.w <= frameW + 1) {
    node.x = right;
    return;
  }
  if (below + box.h <= frameH + 1) node.y = below;
  else if (right + box.w <= frameW + 1) node.x = right;
}

function hideNestedDisclaimer(frame: FrameNode): void {
  for (const node of frame.findAll((child) => roleFromName(child.name) === "disclaimer")) {
    node.visible = false;
  }
}

function addLegalBar(frame: FrameNode, format: FormatSpec): void {
  const safe = safeBounds(format.widthPx, format.heightPx, format.safePx);
  const band = disclaimerBandPx(format.widthPx, format.heightPx, safe.h, format.disclaimerMinPx ?? 0);
  const top = safe.y + safe.h - band;
  for (const child of [...frame.children]) {
    if (!child.visible || child.getPluginData("plate") === "1") continue;
    const bottom = child.y + child.height;
    if (bottom > top) child.y = Math.max(safe.y, top - child.height - 2);
  }
  const legal = createDisclaimer(safe.w, band, format);
  frame.appendChild(legal);
  legal.x = safe.x;
  legal.y = top;
  tag(legal, "disclaimer", safe.w, band);
}

function exportKind(format: FormatSpec): "JPG" | "PNG" {
  if (format.channel === "ooh" || format.fileKind === "jpg") return "JPG";
  return "PNG";
}

function createDisclaimer(width: number, height: number, format: FormatSpec): FrameNode {
  const wrap = figma.createFrame();
  wrap.name = "disclaimer";
  wrap.resize(Math.max(4, width), Math.max(4, height));
  wrap.clipsContent = true;
  wrap.fills = [{ type: "SOLID", color: { r: 0, g: 0, b: 0 }, opacity: 0.55 }];
  const text = figma.createText();
  text.name = "disclaimer-text";
  text.fontName = uiFont("Regular");
  text.characters = disclaimerText(format.channel);
  text.fills = [{ type: "SOLID", color: { r: 1, g: 1, b: 1 } }];
  text.textAlignHorizontal = "LEFT";
  wrap.appendChild(text);
  text.x = 4;
  text.y = 2;
  const limits = typeLimits(Math.min(format.widthPx, format.heightPx)).disclaimer;
  fitText(text, Math.max(4, width - 8), Math.max(4, height - 4), limits.max, limits.min);
  const bold = uiFont("Bold");
  for (const range of legalBoldRanges(text.characters)) {
    if (range.end > range.start) text.setRangeFontName(range.start, range.end, bold);
  }
  return wrap;
}

function addAgeMark(frame: FrameNode, format: FormatSpec): void {
  const safe = safeBounds(format.widthPx, format.heightPx, format.safePx);
  const text = figma.createText();
  text.name = "age-mark";
  text.fontName = uiFont("Bold");
  text.characters = AGE_MARK;
  text.fontSize = Math.max(8, Math.round(Math.min(format.widthPx, format.heightPx) * 0.035));
  text.fills = [{ type: "SOLID", color: { r: 1, g: 1, b: 1 } }];
  text.textAlignHorizontal = "LEFT";
  text.textAutoResize = "WIDTH_AND_HEIGHT";
  const pad = Math.max(3, Math.round(text.fontSize * 0.4));
  const badge = figma.createFrame();
  badge.name = "age-mark";
  badge.fills = [{ type: "SOLID", color: { r: 0, g: 0, b: 0 }, opacity: 0.55 }];
  badge.appendChild(text);
  text.x = pad;
  text.y = Math.round(pad / 2);
  badge.resize(Math.max(4, text.width + pad * 2), Math.max(4, text.height + pad));
  frame.appendChild(badge);
  badge.x = Math.max(safe.x, safe.x + safe.w - badge.width);
  badge.y = safe.y;
}

function tag(node: SceneNode, role: Role, slotW: number, slotH: number): void {
  node.setPluginData("slot", role);
  node.setPluginData("slotW", String(Math.round(slotW)));
  node.setPluginData("slotH", String(Math.round(slotH)));
}

function addGuide(frame: FrameNode, format: FormatSpec): void {
  if (format.safePx <= 0) return;
  const safe = safeBounds(format.widthPx, format.heightPx, format.safePx);
  const guide = figma.createRectangle();
  guide.name = "_safe";
  guide.x = safe.x;
  guide.y = safe.y;
  guide.resize(safe.w, safe.h);
  guide.fills = [];
  guide.strokes = [{ type: "SOLID", color: { r: 1, g: 0.22, b: 0.38 } }];
  guide.strokeWeight = Math.max(1, Math.round(Math.min(format.widthPx, format.heightPx) * 0.004));
  guide.strokeAlign = "INSIDE";
  guide.dashPattern = [8, 6];
  guide.visible = false;
  guide.locked = true;
  frame.appendChild(guide);
}

function layoutSection(section: SectionNode, frames: FrameNode[]): number {
  let x = 48;
  let y = 48;
  let rowHeight = 0;
  let maxX = 48;
  for (const frame of frames) {
    if (x > 48 && x + frame.width > 14000) {
      x = 48;
      y += rowHeight + 80;
      rowHeight = 0;
    }
    section.appendChild(frame);
    frame.x = x;
    frame.y = y;
    x += frame.width + 80;
    rowHeight = Math.max(rowHeight, frame.height);
    maxX = Math.max(maxX, x);
  }
  const height = Math.max(200, y + rowHeight + 48);
  section.resize(Math.max(400, maxX + 48), height);
  return height;
}

function postLog(text: string): void {
  figma.ui.postMessage({ type: "log", text });
}
