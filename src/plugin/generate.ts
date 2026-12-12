import { isFullBleed, isPlate, outpaintPlan, pickMaster, placeLayer, type LayerFacts } from "../shared/adapt";
import { DISCLAIMER } from "../shared/brand";
import { aspectOf, safeBounds, typeLimits } from "../shared/layout";
import type { GenerateRequest } from "../shared/messages";
import { filesFor, layerNameFor } from "../shared/naming";
import { roleFromName, type Role } from "../shared/roles";
import type { Channel, DisclaimerMode, FormatSpec } from "../shared/types";
import { requestImage } from "./bridge";
import { fitText, loadTreeFonts, scaleLayer } from "./fonts";
import { isMasterNode } from "./slots";

export const PAGE_NAME = "Ресайзы";

const SECTION_TITLE: Record<Channel, string> = {
  ooh: "OOH · статика",
  dooh: "DOOH · цифра",
  digital: "Digital",
  ai: "AI-ролик",
};

type MasterNode = FrameNode | ComponentNode | InstanceNode;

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

  const masters: MasterNode[] = [];
  for (const id of request.masterIds) {
    const node = await figma.getNodeByIdAsync(id);
    if (node && node.type !== "DOCUMENT" && node.type !== "PAGE" && isMasterNode(node)) masters.push(node);
  }
  if (masters.length === 0) throw new Error("Выделите фрейм мастер-макета");

  const named = masters.some((master) => master.children.some((child) => roleFromName(child.name)));
  await loadTreeFonts(masters);

  const page = await ensurePage();
  clearPack(page);
  page.setPluginData("campaign", campaign);
  page.setPluginData("contractor", contractor);

  const warnings: string[] = [];
  if (!named) {
    warnings.push("Слои не названы. Масштаб и дорисовка сработают, но проверка не отличит логотип от фона. Назовите слои или пометьте #bg и #fix.");
  }
  const grouped = new Map<Channel, FrameNode[]>();
  const completed: string[] = [];
  const cache = new Map<string, string | null>();
  let count = 0;
  let painted = 0;
  let notedKey = false;

  for (const format of request.formats) {
    if (cancelled) {
      warnings.push("Остановлено до конца списка.");
      break;
    }
    const spec = withDisclaimer(format, request.overrides);
    const master = pickMaster(masters, spec.widthPx, spec.heightPx);
    const art = plateHasArt(master);
    const plan = outpaintPlan(master.width, master.height, spec.widthPx, spec.heightPx, request.ai.model);
    const label = `${spec.widthPx}×${spec.heightPx} ${spec.title}`;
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
      figma.ui.postMessage({ type: "progress", done: count, total: request.formats.length });
      postLog(`${label}: готово${imageHash ? " (фон от модели)" : ""}`);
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
    w: node.width,
    h: node.height,
    hasImage: hasImage(node),
    masterW,
    masterH,
  };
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
    const items = frame.children.map((child) => ({
      node: child,
      box: { x: child.x, y: child.y, w: child.width, h: child.height },
      plate: isPlate(facts(child, masterW, masterH)),
      role: roleFromName(child.name),
    }));
    if (frame.layoutMode !== "NONE") frame.layoutMode = "NONE";
    frame.resizeWithoutConstraints(format.widthPx, format.heightPx);
    frame.clipsContent = true;
    frame.name = layerNameFor(files);
    frame.setPluginData("pack", "frame");
    frame.setPluginData("formatId", format.id);
    frame.setPluginData("mode", imageHash ? "adapt-ai" : "adapt");
    frame.setPluginData("hasArt", art || imageHash ? "1" : "0");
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
    }));
    frame.exportSettings = [{ format: exportKind(format), contentsOnly: true, suffix: "" }];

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
        if (isFullBleed(item.box, masterW, masterH) && item.node.type !== "TEXT" && "resize" in item.node) {
          item.node.resize(Math.max(1, (item.box.w / masterW) * format.widthPx), Math.max(1, (item.box.h / masterH) * format.heightPx));
          item.node.x = (item.box.x / masterW) * format.widthPx;
          item.node.y = (item.box.y / masterH) * format.heightPx;
        } else {
          const placed = placeLayer(item.box, masterW, masterH, format.widthPx, format.heightPx, !item.plate, item.plate ? 0 : format.safePx);
          scaleLayer(item.node, placed.k);
          item.node.x = placed.x;
          item.node.y = placed.y;
        }
        if (item.plate) item.node.setPluginData("plate", "1");
        const slot = item.role ?? (item.plate ? (hasImage(item.node) ? "visual" : "bg") : null);
        if (slot) tag(item.node, slot, item.node.width, item.node.height);
      } catch (error) {
        warnings.push(`${format.title}: слой «${item.node.name}» не сдвинулся (${error instanceof Error ? error.message : String(error)})`);
      }
    }

    if (imageHash) {
      frame.fills = [{ type: "IMAGE", imageHash, scaleMode: "FILL" }];
    }

    hideNestedDisclaimer(frame);
    if (format.disclaimer === "required") addLegalBar(frame, format);
    addGuide(frame, format);
    return frame;
  } catch (error) {
    frame.remove();
    throw error;
  }
}

function hideNestedDisclaimer(frame: FrameNode): void {
  for (const node of frame.findAll((child) => roleFromName(child.name) === "disclaimer")) {
    node.visible = false;
  }
}

function addLegalBar(frame: FrameNode, format: FormatSpec): void {
  const safe = safeBounds(format.widthPx, format.heightPx, format.safePx);
  const aspect = aspectOf(format.widthPx, format.heightPx);
  const ratio = aspect === "strip" ? 0.36 : aspect === "skyscraper" ? 0.2 : 0.16;
  const band = Math.min(Math.round(safe.h * 0.42), Math.max(20, Math.round(format.heightPx * ratio)));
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
  text.fontName = { family: "Inter", style: "Regular" };
  text.characters = DISCLAIMER;
  text.fills = [{ type: "SOLID", color: { r: 1, g: 1, b: 1 } }];
  wrap.appendChild(text);
  text.x = 4;
  text.y = 2;
  const limits = typeLimits(Math.min(format.widthPx, format.heightPx)).disclaimer;
  fitText(text, Math.max(4, width - 8), Math.max(4, height - 4), limits.max, limits.min);
  return wrap;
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
