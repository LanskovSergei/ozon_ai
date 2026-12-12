import { isPlate, outpaintPlan, pickMaster, placeLayer, shouldStretch, type LayerFacts } from "../shared/adapt";
import { AGE_MARK, BRAND_COLORS, disclaimerText, legalBoldRanges } from "../shared/brand";
import { compositionOf, fitCluster, needsReflow, placeVisual, planFrame, safeBounds, shiftLogoBlock, trimUnderText, typeLimits, visualZone, type LegalZone } from "../shared/layout";
import { boxOf, isLogoMark, moveBoxTo, prepareCopy, renderBoxOf, visualSize } from "./frameTools";
import type { GenerateRequest } from "../shared/messages";
import { filesFor, layerNameFor } from "../shared/naming";
import { isProtectedVisual, roleFromName, roleOf, type Role } from "../shared/roles";
import type { Channel, DisclaimerMode, FormatSpec } from "../shared/types";
import { buildAiStoryboard } from "./aiStoryboard";
import { requestImage } from "./bridge";
import { fitKeepingStyle, fitText, hugText, loadBrandFonts, loadTreeFonts, scaleLayer, shrinkText, textSize, uiFont } from "./fonts";
import { textShareOf } from "./measure";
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
    const master = chooseMaster(masters, spec.widthPx, spec.heightPx);
    const art = plateHasArt(master);
    const seen = visualSize(master);
    const plan = outpaintPlan(seen.width, seen.height, spec.widthPx, spec.heightPx, request.ai.model);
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

/**
 * Мастер по видимым пропорциям. Вертикальной композиции нужен вертикальный мастер,
 * полосе и широкому кадру — горизонтальный: так картинка сразу стоит как задумано.
 */
export function chooseMaster(masters: MasterNode[], width: number, height: number): MasterNode {
  const seen = masters.map((node) => ({ node, ...visualSize(node) }));
  const composition = compositionOf(width, height);
  const wantPortrait = composition === "stack";
  const family = seen.filter((item) => (item.height > item.width) === wantPortrait);
  return pickMaster(family.length > 0 ? family : seen, width, height).node;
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
  const raw = duplicate(master);
  figma.currentPage.appendChild(raw);
  raw.x = -200000;
  raw.y = -200000;
  const copy = prepareCopy(raw);
  try {
    for (const child of [...copy.children]) {
      if (!isPlate(facts(child, copy.width, copy.height))) child.remove();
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

export function buildFrame(
  master: MasterNode,
  format: FormatSpec,
  campaign: string,
  contractor: string,
  imageHash: string | null,
  art: boolean,
  warnings: string[],
): FrameNode {
  const files = filesFor(format, campaign, contractor);
  const raw = duplicate(master);
  figma.currentPage.appendChild(raw);
  const frame = prepareCopy(raw);
  try {
    replaceMissingFonts(frame, format, warnings);
    const masterW = frame.width;
    const masterH = frame.height;
    const items: Item[] = frame.children.map((child) => {
      const box = boxOf(child, frame);
      const layer = { ...facts(child, masterW, masterH), x: box.x, y: box.y, w: box.w, h: box.h };
      return {
        node: child,
        box,
        plate: isPlate(layer),
        stretch: shouldStretch(layer),
        role: roleOf(child.name, box, { w: masterW, h: masterH }, child.type, hasImage(child)),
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

    const pending: Item[] = [];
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
          moveBoxTo(item.node, frame, (item.box.x / masterW) * format.widthPx, (item.box.y / masterH) * format.heightPx);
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

    const photo = Boolean(imageHash);
    if (imageHash) {
      frame.fills = [{ type: "IMAGE", imageHash, scaleMode: "FILL" }];
    }
    hideNestedDisclaimer(frame);
    const age = createAgeMark(format, photo);
    if (reflow) composeFrame(frame, format, pending, age, photo, masterW, masterH, warnings);
    else adaptFrame(frame, format, pending, age, photo, masterW, masterH, warnings);
    if (format.maxTextShare && format.maxTextShare > 0) keepTextShare(frame, format.maxTextShare);
    addGuide(frame, format);
    return frame;
  } catch (error) {
    frame.remove();
    throw error;
  }
}

interface Item {
  node: SceneNode;
  box: { x: number; y: number; w: number; h: number };
  plate: boolean;
  stretch: boolean;
  role: Role | null;
}

const TEXT_ROLES = ["headline", "subhead", "cta"] as const;

/**
 * Кадр других пропорций собирается заново по сетке брендбука:
 * логотип слева с отступом в его высоту, под ним крупный заголовок, KV забирает всё оставшееся место
 * и уходит за край кадра там же, где в мастере. Дисклеймер — по нижнему краю (в полосе — колонкой).
 */
function composeFrame(
  frame: FrameNode,
  format: FormatSpec,
  pending: Item[],
  age: SceneNode,
  photo: boolean,
  masterW: number,
  masterH: number,
  warnings: string[],
): void {
  const W = format.widthPx;
  const H = format.heightPx;
  // Где в мастере лежит текст — до того, как слои сдвинутся.
  const masterText = pending.filter((item) => item.role === "headline" || item.role === "subhead" || item.role === "cta"
    || (item.role === "logo" && !isLogoMark(item.node.name)));
  const textInMaster = masterText.length > 0 ? unionBox(masterText.map((item) => renderBoxOf(item.node, frame))) : null;
  const logos = pending.filter((item) => item.role === "logo" && !isLogoMark(item.node.name));
  const marks = pending.filter((item) => item.role === "logo" && isLogoMark(item.node.name));
  const logoBlock = logos.length > 0 ? unionBox(logos.map((item) => item.box)) : null;
  const plan = planFrame({
    width: W,
    height: H,
    safePx: format.safePx,
    logoAspect: logoBlock ? logoBlock.w / logoBlock.h : 4,
    stackedLogo: largestIsStacked(logos.map((item) => item.box)),
    ageW: age.width,
    ageH: age.height,
    legal: format.disclaimer === "required",
    textShare: format.maxTextShare,
  }, format.disclaimerMinPx ?? 0);
  const limits = typeLimits(W, H, plan.composition);
  const settled = new Set<SceneNode>();
  const fail = (item: Item, error: unknown) => {
    warnings.push(`${format.title}: слой «${item.node.name}» не сдвинулся (${error instanceof Error ? error.message : String(error)})`);
  };

  if (logos.length > 0) {
    const fitted = fitCluster(logos.map((item) => item.box), plan.logo, "start");
    logos.forEach((item, index) => {
      try {
        placeScaled(item, frame, fitted[index]);
        tag(item.node, "logo", item.node.width, item.node.height);
        settled.add(item.node);
      } catch (error) {
        fail(item, error);
      }
    });
  }

  // Сердечко и 18+ — справа на линии логотипа.
  const lineY = plan.logo.y + plan.logo.h / 2;
  let cursorRight = W - plan.margin;
  for (const item of marks) {
    try {
      const size = plan.logo.h * 0.85;
      const k = size / Math.max(1, Math.max(item.box.w, item.box.h));
      scaleLayer(item.node, k);
      const box = boxOf(item.node, frame);
      moveBoxTo(item.node, frame, cursorRight - box.w, lineY - box.h / 2);
      cursorRight -= box.w + plan.gap * 0.6;
      tag(item.node, "logo", box.w, box.h);
      settled.add(item.node);
    } catch (error) {
      fail(item, error);
    }
  }
  frame.appendChild(age);
  if (marks.length > 0) {
    age.x = cursorRight - age.width;
    age.y = lineY - age.height / 2;
  } else {
    age.x = plan.age.x;
    age.y = plan.composition === "row" ? plan.age.y : Math.max(plan.age.y, lineY - age.height / 2);
  }
  const topRightBottom = Math.max(age.y + age.height, ...marks.map((item) => item.node.y + item.node.height));

  const text = placeTexts(pending, plan.text, limits, plan.composition === "row", settled, format, warnings);

  let legal: FrameNode | null = null;
  if (plan.legal) {
    legal = createDisclaimer(plan.legal, format, limits.disclaimer, text.size, photo);
    frame.appendChild(legal);
  }
  let beforeVisual = legal ? legal.x + legal.width : text.right;
  if (plan.composition === "row" && marks.length === 0) {
    // В полосе 18+ стоит между дисклеймером и картинкой, а не поверх карты.
    age.x = beforeVisual + plan.gap * 0.6;
    age.y = plan.text.y;
    beforeVisual = age.x + age.width;
  }

  const { zone, open } = visualZone(
    plan,
    W,
    H,
    text.bottom,
    text.right,
    legal ? legal.y : null,
    plan.composition === "row" ? beforeVisual : legal ? legal.x + legal.width : null,
    topRightBottom,
  );
  const visuals = pending.filter((item) => item.role === "visual" && !settled.has(item.node));
  if (visuals.length > 0) {
    const group = unionBox(visuals.map((item) => item.box));
    const shown = intersect(group, { x: 0, y: 0, w: masterW, h: masterH }) ?? group;
    const seen = trimUnderText(shown, textInMaster);
    const bleed = {
      l: group.x < -1 && shown.x <= 1,
      r: group.x + group.w > masterW + 1 && shown.x + shown.w >= masterW - 1,
      t: group.y < -1 && shown.y <= 1,
      b: group.y + group.h > masterH + 1 && shown.y + shown.h >= masterH - 1,
    };
    const fit = placeVisual(seen, bleed, zone, open, W, H);
    const clip = figma.createFrame();
    clip.name = "KV-crop";
    clip.fills = [];
    clip.clipsContent = true;
    frame.insertChild(firstContentIndex(frame), clip);
    clip.x = fit.clip.x;
    clip.y = fit.clip.y;
    clip.resizeWithoutConstraints(Math.max(1, fit.clip.w), Math.max(1, fit.clip.h));
    for (const item of visuals) {
      try {
        scaleLayer(item.node, fit.k);
        clip.appendChild(item.node);
        moveBoxTo(item.node, frame, fit.x + (item.box.x - seen.x) * fit.k, fit.y + (item.box.y - seen.y) * fit.k);
        settled.add(item.node);
      } catch (error) {
        fail(item, error);
      }
    }
    tag(clip, "visual", clip.width, clip.height);
  }

  for (const item of pending) {
    if (settled.has(item.node)) continue;
    try {
      const placed = placeLayer(item.box, masterW, masterH, W, H, !item.plate, item.plate ? 0 : format.safePx);
      placeScaled(item, frame, placed);
      if (item.plate) item.node.setPluginData("plate", "1");
      const slot = item.role ?? (item.plate ? (hasImage(item.node) ? "visual" : "bg") : null);
      if (slot) tag(item.node, slot, item.node.width, item.node.height);
    } catch (error) {
      fail(item, error);
    }
  }
  if (legal) frame.appendChild(legal);
  frame.appendChild(age);
}

/** Слой масштабируется и встаёт рамкой в нужную точку, даже если он повёрнут внутри. */
function placeScaled(item: Item, frame: FrameNode, placed: { k: number; x: number; y: number }): void {
  scaleLayer(item.node, placed.k);
  moveBoxTo(item.node, frame, placed.x, placed.y);
}

/** KV ложится под текст и логотип, но над фоном. */
function firstContentIndex(frame: FrameNode): number {
  let index = 0;
  frame.children.forEach((child, position) => {
    if (child.getPluginData("plate") === "1" || child.getPluginData("slot") === "bg") index = position + 1;
  });
  return index;
}

function intersect(a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const r = Math.min(a.x + a.w, b.x + b.w);
  const bottom = Math.min(a.y + a.h, b.y + b.h);
  if (r <= x || bottom <= y) return null;
  return { x, y, w: r - x, h: bottom - y };
}

/** Заголовок, подзаголовок и кнопка друг под другом. Кегль подбирается под зону, стиль мастера сохраняется. */
function placeTexts(
  pending: Item[],
  zone: { x: number; y: number; w: number; h: number },
  limits: ReturnType<typeof typeLimits>,
  centerVertically: boolean,
  settled: Set<SceneNode>,
  format: FormatSpec,
  warnings: string[],
): { bottom: number; right: number; size: number } {
  const present = TEXT_ROLES.filter((role) => pending.some((item) => item.role === role));
  const share: Record<(typeof TEXT_ROLES)[number], number> = present.length === 1
    ? { headline: 1, subhead: 1, cta: 1 }
    : present.includes("cta") && present.length === 3
      ? { headline: 0.55, subhead: 0.25, cta: 0.2 }
      : { headline: 0.64, subhead: 0.36, cta: 0.36 };
  let cursor = zone.y;
  let right = zone.x;
  let headlineSize = 0;
  const placed: SceneNode[] = [];
  for (const role of present) {
    for (const item of pending.filter((entry) => entry.role === role)) {
      const budget = Math.max(4, Math.min(zone.h * share[role], zone.y + zone.h - cursor));
      try {
        if (item.node.type === "TEXT") {
          const lim = limits[role];
          const cap = role === "headline" || headlineSize <= 0 ? lim.max : Math.min(lim.max, Math.floor(headlineSize * 0.7));
          const size = fitKeepingStyle(item.node, zone.w, budget, cap, Math.min(lim.min, cap));
          if (role === "headline") headlineSize = Math.max(headlineSize, size);
          item.node.x = zone.x;
          item.node.y = cursor;
          cursor += item.node.height + Math.max(2, Math.round(size * 0.35));
        } else {
          const fitted = fitCluster([item.box], { x: zone.x, y: cursor, w: zone.w, h: budget }, "start");
          applyFit(item.node, fitted[0]);
          cursor += item.node.height + Math.max(2, Math.round(zone.h * 0.04));
        }
        tag(item.node, role, zone.w, Math.max(item.node.height, budget));
        settled.add(item.node);
        placed.push(item.node);
        right = Math.max(right, item.node.x + item.node.width);
      } catch (error) {
        warnings.push(`${format.title}: текст «${item.node.name}» не уложился (${error instanceof Error ? error.message : String(error)})`);
      }
    }
  }
  if (placed.length === 0) return { bottom: zone.y, right: zone.x, size: 0 };
  const top = Math.min(...placed.map((node) => node.y));
  let bottom = Math.max(...placed.map((node) => node.y + node.height));
  if (centerVertically) {
    const shift = Math.max(0, (zone.h - (bottom - top)) / 2) - (top - zone.y);
    for (const node of placed) node.y += shift;
    bottom += shift;
  }
  return { bottom, right, size: headlineSize };
}

/** Кадр тех же пропорций: мастер масштабируется целиком, как есть; дисклеймер и 18+ добавляются сверху. */
function adaptFrame(
  frame: FrameNode,
  format: FormatSpec,
  pending: Item[],
  age: SceneNode,
  photo: boolean,
  masterW: number,
  masterH: number,
  warnings: string[],
): void {
  const W = format.widthPx;
  const H = format.heightPx;
  const sx = W / Math.max(1, masterW);
  const sy = H / Math.max(1, masterH);
  const k = Math.sqrt(sx * sy);
  const safe = safeBounds(W, H, format.safePx);
  const logos: SceneNode[] = [];
  for (const item of pending) {
    try {
      placeScaled(item, frame, { k, x: item.box.x * sx, y: item.box.y * sy });
      if (item.node.type === "TEXT" && item.role) {
        const room = safe.x + safe.w - item.node.x;
        if (item.node.width > room) hugText(item.node, Math.max(4, room));
      }
      if (item.role === "logo") logos.push(item.node);
      if (item.plate) item.node.setPluginData("plate", "1");
      const slot = item.role ?? (item.plate ? (hasImage(item.node) ? "visual" : "bg") : null);
      if (slot) tag(item.node, slot, item.node.width, item.node.height);
    } catch (error) {
      warnings.push(`${format.title}: слой «${item.node.name}» не сдвинулся (${error instanceof Error ? error.message : String(error)})`);
    }
  }

  if (logos.length > 0) {
    const block = unionBox(logos.map((node) => boxOf(node, frame)));
    if (block.x < safe.x - 1 || block.y < safe.y - 1 || block.x + block.w > safe.x + safe.w + 1) {
      const shifted = shiftLogoBlock(logos.map((node) => boxOf(node, frame)), W, H, format.safePx);
      logos.forEach((node, index) => moveBoxTo(node, frame, shifted[index].x, shifted[index].y));
    }
  }

  // Поля мастера: отступ логотипа слева повторяется справа и у дисклеймера.
  const words = logos.filter((node) => !isLogoMark(node.name));
  const block = words.length > 0 ? unionBox(words.map((node) => boxOf(node, frame))) : null;
  const inset = Math.max(format.safePx, block ? Math.min(block.x, W * 0.08) : 0);
  const limits = typeLimits(W, H);
  if (format.disclaimer === "required") {
    const zone = {
      x: inset,
      w: W - inset * 2,
      bottom: safe.y + safe.h - Math.max(0, inset - format.safePx) * 0.5,
      minH: Math.max(Math.ceil((W * H * 0.05) / Math.max(1, W - inset * 2)), format.disclaimerMinPx ?? 0),
      maxH: safe.h * 0.3,
    };
    const legal = createDisclaimer(zone, format, limits.disclaimer, headlineSizeOf(pending), photo);
    frame.appendChild(legal);
    for (const item of pending) {
      const node = item.node;
      if (!node.parent || item.plate || item.role === "visual" || item.role === "bg") continue;
      const box = boxOf(node, frame);
      if (box.y + box.h > legal.y) moveBoxTo(node, frame, box.x, Math.max(safe.y, legal.y - box.h - 2));
    }
  }
  frame.appendChild(age);
  // 18+ — на линии логотипа у правого поля, левее сердечка, если оно есть.
  const marks = logos.filter((node) => isLogoMark(node.name)).map((node) => boxOf(node, frame));
  const lineY = block ? block.y + block.h / 2 : safe.y + age.height / 2;
  const rightEdge = marks.length > 0 ? Math.min(...marks.map((box) => box.x)) - Math.max(4, Math.round(age.height * 0.4)) : W - inset;
  age.x = Math.max(safe.x, rightEdge - age.width);
  age.y = Math.max(safe.y, lineY - age.height / 2);
}

function headlineSizeOf(pending: Item[]): number {
  const node = pending.find((item) => item.role === "headline" && item.node.type === "TEXT")?.node as TextNode | undefined;
  return node ? textSize(node) : 0;
}

/** VK Ads: текст не больше 20% кадра. Заголовок и подзаголовок уменьшаются, пока не уложатся. */
function keepTextShare(frame: FrameNode, limit: number): void {
  const editable = frame.children.filter((child) => {
    const slot = child.getPluginData("slot");
    return child.type === "TEXT" && (slot === "headline" || slot === "subhead" || slot === "cta");
  }) as TextNode[];
  for (let step = 0; step < 10; step += 1) {
    if (textShareOf(frame) <= limit * 0.92) return;
    for (const node of editable) {
      const width = Number(node.getPluginData("slotW")) || node.width;
      const bottom = node.y + node.height;
      shrinkText(node, 0.9, width);
      node.y = bottom - node.height;
    }
  }
}

function largestIsStacked(boxes: Array<{ w: number; h: number }>): boolean {
  if (boxes.length === 0) return false;
  const primary = boxes.reduce((best, box) => (box.w * box.h > best.w * best.h ? box : best));
  return primary.h > primary.w;
}

function applyFit(node: SceneNode, placed: { k: number; x: number; y: number }): void {
  scaleLayer(node, placed.k);
  node.x = placed.x;
  node.y = placed.y;
}

function unionBox(boxes: Array<{ x: number; y: number; w: number; h: number }>): { x: number; y: number; w: number; h: number } {
  const minX = Math.min(...boxes.map((box) => box.x));
  const minY = Math.min(...boxes.map((box) => box.y));
  const maxX = Math.max(...boxes.map((box) => box.x + box.w));
  const maxY = Math.max(...boxes.map((box) => box.y + box.h));
  return { x: minX, y: minY, w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) };
}

/** Шрифта мастера нет в этой Figma: такой текст нельзя переверстать, он набирается фирменным или Inter. */
function replaceMissingFonts(frame: FrameNode, format: FormatSpec, warnings: string[]): void {
  const missing = frame.findAll((node) => node.type === "TEXT" && (node as TextNode).hasMissingFont) as TextNode[];
  for (const node of missing) {
    try {
      node.fontName = uiFont("Bold");
    } catch {
      // Оставляем как есть: проверка покажет проблему.
    }
  }
  if (missing.length > 0) {
    warnings.push(`${format.title}: шрифта мастера нет в этой Figma, заголовок набран ${uiFont("Bold").family}. Установите GT Eesti Pro Display и соберите заново.`);
  }
}

function hideNestedDisclaimer(frame: FrameNode): void {
  for (const node of frame.findAll((child) => roleFromName(child.name) === "disclaimer")) {
    node.visible = false;
  }
}

function exportKind(format: FormatSpec): "JPG" | "PNG" {
  if (format.channel === "ooh" || format.fileKind === "jpg") return "JPG";
  return "PNG";
}

function createDisclaimer(zone: LegalZone, format: FormatSpec, limit: { min: number; max: number }, headlineSize: number, photo: boolean): FrameNode {
  const pad = photo ? Math.max(2, Math.round(limit.min * 0.6)) : 0;
  const wrap = figma.createFrame();
  wrap.name = "disclaimer";
  wrap.clipsContent = true;
  wrap.fills = photo ? [{ type: "SOLID", color: hexColor(BRAND_COLORS.blueDark), opacity: 0.6 }] : [];
  const text = figma.createText();
  text.name = "disclaimer-text";
  text.fontName = uiFont("Regular");
  text.characters = disclaimerText(format.channel);
  text.fills = [{ type: "SOLID", color: { r: 1, g: 1, b: 1 } }];
  wrap.appendChild(text);
  const innerW = Math.max(4, zone.w - pad * 2);
  const max = Math.max(limit.min, headlineSize > 0 ? Math.min(limit.max, Math.floor(headlineSize * 0.45)) : limit.max);
  const floor = (zone.fixedH ?? zone.minH) - pad * 2;
  let size = fitText(text, innerW, Math.max(4, floor), max, limit.min);
  if (text.height > floor + 0.5 && zone.fixedH == null) {
    size = fitText(text, innerW, Math.max(4, zone.maxH - pad * 2), max, limit.min);
  }
  const bold = uiFont("Bold");
  for (const range of legalBoldRanges(text.characters)) {
    if (range.end > range.start) text.setRangeFontName(range.start, range.end, bold);
  }
  const room = zone.fixedH != null ? zone.fixedH - pad * 2 : Math.max(floor, Math.min(zone.maxH - pad * 2, text.height));
  while (text.height > room + 0.5 && size > limit.min) {
    size = Math.max(limit.min, size - 0.5);
    text.fontSize = size;
  }
  const band = Math.max(zone.fixedH ?? Math.max(zone.minH, Math.min(zone.maxH, text.height + pad * 2)), 4);
  wrap.resize(Math.max(4, zone.w), band);
  text.x = pad;
  text.y = zone.fixedH != null ? Math.max(0, (band - text.height) / 2) : Math.max(0, band - pad - text.height);
  wrap.x = zone.x;
  wrap.y = zone.fixedY ?? zone.bottom - band;
  tag(wrap, "disclaimer", zone.w, band);
  return wrap;
}

function hexColor(hex: string): RGB {
  const value = parseInt(hex.replace("#", ""), 16);
  return { r: ((value >> 16) & 255) / 255, g: ((value >> 8) & 255) / 255, b: (value & 255) / 255 };
}

/** «18+» белым по фону, как логотип. Плашка — только поверх фото от модели. */
function createAgeMark(format: FormatSpec, photo: boolean): FrameNode {
  const short = Math.min(format.widthPx, format.heightPx);
  const row = compositionOf(format.widthPx, format.heightPx) === "row";
  const text = figma.createText();
  text.name = "age-mark";
  text.fontName = uiFont("Bold");
  text.characters = AGE_MARK;
  text.fontSize = Math.max(8, Math.round(row ? format.heightPx * 0.16 : short * 0.03));
  text.fills = [{ type: "SOLID", color: { r: 1, g: 1, b: 1 } }];
  text.textAutoResize = "WIDTH_AND_HEIGHT";
  const pad = photo ? Math.max(3, Math.round(text.fontSize * 0.4)) : 0;
  const badge = figma.createFrame();
  badge.name = "age-mark";
  badge.fills = photo ? [{ type: "SOLID", color: hexColor(BRAND_COLORS.blueDark), opacity: 0.6 }] : [];
  badge.appendChild(text);
  text.x = pad;
  text.y = Math.round(pad / 2);
  badge.resize(Math.max(4, text.width + pad * 2), Math.max(4, text.height + pad));
  badge.setPluginData("slot", "age");
  return badge;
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
