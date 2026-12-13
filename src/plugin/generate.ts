import { isPlate, outpaintPlan, pickMaster, placeLayer, shouldStretch, type LayerFacts } from "../shared/adapt";
import { AGE_MARK, BRAND_COLORS, disclaimerText, legalBoldRanges } from "../shared/brand";
import { countedRemarks, isLimitationNotice, OVERLAP_SLOTS, settleBlocks, type LaidBlock } from "../shared/checks";
import { ageFontFloor, ageSeat, brandKvCell, compositionOf, DIGIT_HEIGHT_SHARE, disclaimerBarBox, legalFontFloor, legalTextHeight, placeKv, X_HEIGHT_SHARE, fitCluster, growDisclaimerBox, needsReflow, planFrame, safeBounds, safeInsets, typeLimits, type Composition, type LegalZone } from "../shared/layout";
import { boxOf, collapseDoubleSpaces, isLogoMark, moveBoxTo, prepareCopy, visualSize } from "./frameTools";
import type { GenerateRequest } from "../shared/messages";
import { NO_CONTRACTOR_MASTERS } from "../shared/masters";
import { filesFor, layerNameFor } from "../shared/naming";
import { isProtectedVisual, roleFromName, roleOf, type Role } from "../shared/roles";
import type { Channel, DisclaimerMode, FormatSpec } from "../shared/types";
import { AI_FILM, AI_FILM_SECTION, AI_MOTION_FRAME, AI_PROTOTYPE_GESTURE, AI_STILL_NEED_KEY, filmStatus } from "../shared/aiFilm";
import { buildAiStoryboard } from "./aiStoryboard";
import { loadFilmStills } from "./filmStills";
import { applyFilmMotion, applyHoldTimeline, linkFilmPrototype, markFilmStart, placeClosingLogo, releaseFilmStage } from "./filmPlayback";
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
  ai: AI_FILM_SECTION,
};

let cancelled = false;

const glyphShares = new Map<string, number>();

/** Доля кегля, которую занимают знаки по высоте: строчная «н» или цифры «18». */
function glyphShare(font: FontName, chars: string, fallback: number): number {
  const key = `${font.family}|${font.style}|${chars}`;
  const known = glyphShares.get(key);
  if (known != null) return known;
  let share = fallback;
  let probe: TextNode | null = null;
  try {
    probe = figma.createText();
    probe.fontName = font;
    probe.fontSize = 100;
    probe.characters = chars;
    const bounds = probe.absoluteRenderBounds;
    if (bounds && bounds.height > 1) share = bounds.height / 100;
  } catch {
    share = fallback;
  } finally {
    probe?.remove();
  }
  glyphShares.set(key, share);
  return share;
}

/** Кегль дисклеймера, ниже которого строчная буква меньше ТТ. 0 — ТТ без высоты. */
function legalFloorOf(format: FormatSpec): number {
  if (!format.legalLetterPx) return 0;
  return legalFontFloor(format.legalLetterPx, glyphShare(uiFont("Regular"), "н", X_HEIGHT_SHARE));
}

function ageFloorOf(format: FormatSpec): number {
  if (!format.ageDigitPx) return 0;
  return ageFontFloor(format.ageDigitPx, glyphShare(uiFont("Bold"), "18", DIGIT_HEIGHT_SHARE));
}

function withLegalFloor(limit: { min: number; max: number }, format: FormatSpec): { min: number; max: number } {
  const floor = legalFloorOf(format);
  return { min: Math.max(limit.min, floor), max: Math.max(limit.max, floor) };
}

export function cancelGeneration(): void {
  cancelled = true;
}

export async function generatePack(request: GenerateRequest): Promise<{ count: number; warnings: string[]; notes: string[]; painted: number; source: string; playback: string; gesture: string }> {
  cancelled = false;
  const campaign = request.campaign.trim();
  const contractor = request.contractor.trim();
  if (!campaign) throw new Error("Нужно название макета");
  if (request.formats.length === 0) throw new Error("Выберите хотя бы один формат");

  const needsMaster = request.formats.some((format) => format.channel !== "ai");
  const masters: MasterNode[] = [];
  let source = "";
  if (needsMaster) {
    const selected: MasterNode[] = [];
    for (const id of request.masterIds) {
      const node = await figma.getNodeByIdAsync(id);
      if (node && node.type !== "DOCUMENT" && node.type !== "PAGE" && isMasterNode(node)) selected.push(node);
    }
    const resolved = await resolveMasters(selected);
    masters.push(...resolved.masters);
    source = resolved.source;
    if (masters.length === 0) throw new Error(NO_CONTRACTOR_MASTERS);
  }

  if (request.formats.some((format) => format.channel === "digital") && !contractor) {
    throw new Error("Для digital нужно имя подрядчика: оно становится папкой и префиксом файла");
  }

  const named = masters.some((master) => master.children.some((child) => roleFromName(child.name)));
  await loadTreeFonts(masters);
  await loadBrandFonts();

  const page = await ensurePage();
  clearPack(page);
  page.setPluginData("campaign", campaign);
  page.setPluginData("contractor", contractor);

  const warnings: string[] = [];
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
  let notedFilmKey = false;
  let filmMissingKey = false;
  let filmReadyShots = 0;
  let filmFailure = "";
  let playback = "";
  let gesture = "";
  const filmRuns: Array<{ stage: FrameNode; shots: FrameNode[] }> = [];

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
        if (spec.widthPx !== 1080 || spec.heightPx !== 1920) {
          warnings.push(`${label}: в ТЗ кадр 1080×1920. Ролик на странице «Ресайзы» собран в этом размере.`);
        }
      }
      const stillRun = await loadFilmStills(request.ai, postLog, () => cancelled);
      if (stillRun.needKey) filmMissingKey = true;
      if (!filmFailure && stillRun.failure) filmFailure = stillRun.failure;
      if (stillRun.needKey && !notedFilmKey) {
        notedFilmKey = true;
        postLog(AI_STILL_NEED_KEY);
        if (stillRun.ready > 0) warnings.push(AI_STILL_NEED_KEY);
      }
      filmReadyShots = Math.max(filmReadyShots, stillRun.ready);
      const board = buildAiStoryboard(spec, campaign, contractor, stillRun.hashes, stillRun.needKey, stillRun.failure);
      const stage = board.find((node) => node.getPluginData("pack") === "motion");
      const shots = (stage ? stage.children : board).filter(
        (node): node is FrameNode => node.type === "FRAME" && node.getPluginData("pack") === "frame",
      );
      const last = shots[shots.length - 1];
      if (last) {
        try {
          const placed = await placeClosingLogo(last);
          postLog(placed === "wordmark"
            ? "На последнем кадре слово «Ozon Банк» без нового знака: в файле нет картинки логотипа."
            : "На последнем кадре стоит логотип из файла, охранное поле равно высоте знака.");
        } catch (error) {
          warnings.push(`Логотип последнего кадра: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
      if (stage && shots.length > 0) filmRuns.push({ stage, shots });
      const list = grouped.get(spec.channel) ?? [];
      list.push(...board);
      grouped.set(spec.channel, list);
      completed.push(spec.id);
      count += shots.length;
      figma.ui.postMessage({ type: "progress", done: completed.length, total: request.formats.length });
      const stillNote = stillRun.ready > 0 ? `, слои Nano Banana: ${stillRun.ready} из ${AI_FILM.shots.length} шотов` : "";
      postLog(`${label}: ролик на странице «Ресайзы», ${shots.length} шотов в кадре «${AI_MOTION_FRAME}»${stillNote}.`);
      if (stillRun.stopped) {
        warnings.push("Остановлено до конца списка.");
        break;
      }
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

  let playHead: FrameNode | null = null;
  if (filmRuns.length > 0) {
    let motionOk = true;
    for (const run of filmRuns) {
      const motionError = applyFilmMotion(run.stage, run.shots);
      if (!motionError) {
        playHead = run.stage;
        continue;
      }
      motionOk = false;
      warnings.push(`Таймлайн Motion не записался: ${motionError}. Кадры оставлены прототипом.`);
      releaseFilmStage(run.stage, run.shots);
      const linkError = await linkFilmPrototype(run.shots);
      if (linkError) warnings.push(`Связи прототипа не встали: ${linkError}. Кадры на странице «Ресайзы» уже лежат по порядку.`);
      const first = run.shots[0];
      playHead = first ?? null;
      if (!first) continue;
      const startError = await markFilmStart(page, first);
      if (startError) warnings.push(`Стартовая точка Prototype не встала: ${startError}. ${AI_PROTOTYPE_GESTURE}`);
    }
    // Итог по кадрам ролика: причина отказа Gemini доходит до статуса и при полном, и при частичном провале.
    const film = filmStatus({
      missingKey: filmMissingKey,
      ready: filmReadyShots,
      total: AI_FILM.shots.length,
      failure: filmFailure,
      motionOk,
    });
    playback = film.playback;
    gesture = film.gesture;
    if (motionOk) playHead = filmRuns[0].stage;
  }

  const doohFrames = grouped.get("dooh") ?? [];
  let held = 0;
  let holdError = "";
  for (const frame of doohFrames) {
    if (frame.removed) continue;
    const sec = Number(frame.getPluginData("durationSec"));
    if (!(sec > 0)) continue;
    const error = applyHoldTimeline(frame, sec);
    if (error) holdError = error;
    else held += 1;
  }
  if (holdError) warnings.push(`Таймлайн Motion на кадре DOOH не записался: ${holdError}`);
  else if (held > 0) postLog(`DOOH: ${held} кадров на таймлайне Motion. Выделите кадр и нажмите Play — картинка держится всю длительность ролика.`);

  if (made.length > 0) {
    const visible = made.filter((node) => !node.removed);
    const focus = playHead && !playHead.removed ? [playHead] : visible;
    if (focus.length > 0) figma.currentPage.selection = focus;
    if (visible.length > 0) figma.viewport.scrollAndZoomIntoView(visible);
  }
  const notes = warnings.filter((text) => isLimitationNotice(text));
  return { count, warnings: countedRemarks(warnings), notes, painted, source, playback, gesture };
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
    stripProtected(copy);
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
    replaceMissingFonts(frame);
    collapseDoubleSpaces(frame);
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
    const insets = safeInsets(format.widthPx, format.heightPx, format);
    frame.setPluginData("layerName", frame.name);
    if (format.channel === "dooh" && format.durationSec && format.durationSec > 0) {
      frame.setPluginData("durationSec", String(format.durationSec));
    }
    frame.setPluginData("spec", JSON.stringify({
      id: format.id,
      channel: format.channel,
      title: format.title,
      widthPx: format.widthPx,
      heightPx: format.heightPx,
      safePx: format.safePx,
      safeTop: insets.top,
      safeRight: insets.right,
      safeBottom: insets.bottom,
      safeLeft: insets.left,
      disclaimer: format.disclaimer,
      sizeLabel: format.sizeLabel,
      maxTextShare: format.maxTextShare,
      ageMark: drawsAgeMark(format),
      legalLetterPx: format.legalLetterPx,
      ageDigitPx: format.ageDigitPx,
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
    const age = drawsAgeMark(format) ? createAgeMark(format, photo) : null;
    if (reflow) composeFrame(frame, format, pending, age, photo, masterW, masterH, warnings);
    else adaptFrame(frame, format, pending, age, photo, masterW, masterH, warnings);
    if (format.maxTextShare && format.maxTextShare > 0) keepTextShare(frame, format.maxTextShare);
    polishFrame(frame, format);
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
 * Кадр собирается по сетке брендбука, в том числе в тех же пропорциях, что мастер:
 * логотип слева с отступом в его высоту, под ним крупный заголовок слева,
 * KV заполняет свою ячейку (центр оффера в кадре, край срезает рамка).
 * Дисклеймер — по нижнему краю (в полосе — колонкой) и не закрывает оффер.
 */
function composeFrame(
  frame: FrameNode,
  format: FormatSpec,
  pending: Item[],
  age: SceneNode | null,
  photo: boolean,
  masterW: number,
  masterH: number,
  warnings: string[],
): void {
  const W = format.widthPx;
  const H = format.heightPx;
  const logos = pending.filter((item) => item.role === "logo" && !isLogoMark(item.node.name));
  const marks = pending.filter((item) => item.role === "logo" && isLogoMark(item.node.name));
  const logoBlock = logos.length > 0 ? unionBox(logos.map((item) => item.box)) : null;
  const plan = planFrame({
    width: W,
    height: H,
    safePx: format.safePx,
    logoAspect: logoBlock ? logoBlock.w / logoBlock.h : 4,
    stackedLogo: largestIsStacked(logos.map((item) => item.box)),
    ageW: age?.width ?? 0,
    ageH: age?.height ?? 0,
    legal: format.disclaimer === "required",
    textShare: format.maxTextShare,
    insets: customInsets(format),
    legalFontPx: legalFloorOf(format),
    legalChars: disclaimerText(format.channel).length,
  }, format.disclaimerMinPx ?? 0);
  frame.setPluginData("composition", plan.composition);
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
  let cursorRight = W - plan.marginRight;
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
  if (age) {
    frame.appendChild(age);
    if (marks.length > 0) {
      age.x = cursorRight - age.width;
      age.y = lineY - age.height / 2;
    } else if (plan.composition === "split") {
      // Без сердца 18+ стоит в правом нижнем углу, а не над картинкой: иначе он отрезает верх колонки KV.
      age.x = W - plan.marginRight - age.width;
      age.y = H - plan.marginBottom - age.height;
    } else {
      age.x = plan.age.x;
      age.y = plan.composition === "row" ? plan.age.y : Math.max(plan.age.y, lineY - age.height / 2);
    }
  }
  const ageOnTop = age != null && !(plan.composition === "split" && marks.length === 0);
  const legalZone = plan.legal && age && !ageOnTop && plan.legal.w > plan.text.w * 1.5
    ? { ...plan.legal, w: Math.max(4, plan.legal.w - age.width - plan.gap) }
    : plan.legal;

  const text = placeTexts(pending, plan.text, limits, false, settled, format, warnings);

  let legal: FrameNode | null = null;
  if (legalZone) {
    legal = createDisclaimer(legalZone, format, withLegalFloor(limits.disclaimer, format), text.size, photo);
    frame.appendChild(legal);
  }
  if (age && plan.composition === "row" && marks.length === 0 && legal) {
    // В полосе 18+ стоит в правом конце нижней строки дисклеймера, перед карточкой.
    const spot = ageSeat(plan.composition, age.width, age.height, { x: legal.x, y: legal.y, w: legal.width }, W, legal.y, plan.gap, H);
    age.x = spot.x;
    age.y = spot.y;
  } else if (age && marks.length === 0) {
    const spot = ageSeat(
      plan.composition,
      age.width,
      age.height,
      legal ? { x: legal.x, y: legal.y, w: legal.width } : null,
      W,
      plan.text.y,
      plan.gap,
      H,
    );
    age.x = spot.x;
    age.y = spot.y;
  }

  const visuals = pending.filter((item) => item.role === "visual" && !settled.has(item.node));
  if (visuals.length > 0) {
    // Карточка с выступами остаётся целиком. Подложка и спираль не режутся окном внутри кадра:
    // их обрывает только край кадра, как в мастере, либо они уходят под дисклеймер.
    const cell = brandKvCell(W, H, kvBlocks(frame, legal), plan.composition);
    const placed = placeKv(masterW, masterH, cell, W, H);
    const crop = figma.createFrame();
    crop.name = "KV-crop";
    crop.fills = [];
    crop.clipsContent = false;
    frame.insertChild(firstContentIndex(frame), crop);
    markKv(crop, placed.content, { x: 0, y: 0, w: W, h: H });
    crop.setPluginData("kvK", String(placed.k));
    crop.setPluginData("masterW", String(masterW));
    crop.setPluginData("masterH", String(masterH));
    for (const item of visuals) {
      try {
        scaleLayer(item.node, placed.k);
        crop.appendChild(item.node);
        item.node.setPluginData("mx", String(item.box.x));
        item.node.setPluginData("my", String(item.box.y));
        moveBoxTo(item.node, frame, placed.originX + item.box.x * placed.k, placed.originY + item.box.y * placed.k);
        settled.add(item.node);
      } catch (error) {
        fail(item, error);
      }
    }
    tag(crop, "visual", crop.width, crop.height);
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
  if (age) {
    frame.appendChild(age);
    clampNode(age, W, H);
  }
}

/** Слой масштабируется и встаёт рамкой в нужную точку, даже если он повёрнут внутри. */
function placeScaled(item: Item, frame: FrameNode, placed: { k: number; x: number; y: number }): void {
  scaleLayer(item.node, placed.k);
  moveBoxTo(item.node, frame, placed.x, placed.y);
}

function kvBlocks(frame: FrameNode, legal: FrameNode | null): Array<{ slot: string; x: number; y: number; w: number; h: number }> {
  const blocks = frame.children.filter((child) => child.visible && child.name !== "KV-crop").map((child) => ({
    slot: child.getPluginData("slot"),
    x: child.x,
    y: child.y,
    w: child.width,
    h: child.height,
  }));
  if (legal && !blocks.some((block) => block.slot === "disclaimer")) {
    blocks.push({ slot: "disclaimer", x: legal.x, y: legal.y, w: legal.width, h: legal.height });
  }
  return blocks;
}

function markKv(
  crop: FrameNode,
  content: { x: number; y: number; w: number; h: number },
  window: { x: number; y: number; w: number; h: number },
): void {
  crop.x = window.x;
  crop.y = window.y;
  crop.resizeWithoutConstraints(Math.max(1, window.w), Math.max(1, window.h));
  crop.clipsContent = false;
  crop.setPluginData("kvX", String(content.x));
  crop.setPluginData("kvY", String(content.y));
  crop.setPluginData("kvW", String(content.w));
  crop.setPluginData("kvH", String(content.h));
}

/** Первый слой над подложками: окно KV встаёт под тексты, но над фоном. */
function firstContentIndex(frame: FrameNode): number {
  let index = 0;
  frame.children.forEach((child, at) => {
    if (child.getPluginData("plate") === "1" || child.getPluginData("slot") === "bg") index = at + 1;
  });
  return index;
}

function clampNode(node: SceneNode, frameW: number, frameH: number): void {
  if (node.width > frameW || node.height > frameH) {
    const k = Math.min(frameW / Math.max(1, node.width), frameH / Math.max(1, node.height));
    scaleLayer(node, Math.max(0.0001, k));
  }
  node.x = Math.max(0, Math.min(node.x, Math.max(0, frameW - node.width)));
  node.y = Math.max(0, Math.min(node.y, Math.max(0, frameH - node.height)));
}

function stripProtected(node: SceneNode): void {
  if (!("children" in node)) return;
  for (const child of [...node.children]) {
    if (isProtectedVisual(child.name)) child.remove();
    else stripProtected(child);
  }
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

/**
 * Кадр тех же пропорций держит композицию мастера: один коэффициент, без центровки.
 * Дисклеймер ложится снизу. Если оффер заходит на плашку, слои сдвигаются вверх, не к центру.
 */
function adaptFrame(
  frame: FrameNode,
  format: FormatSpec,
  pending: Item[],
  age: SceneNode | null,
  photo: boolean,
  masterW: number,
  masterH: number,
  warnings: string[],
): void {
  const W = format.widthPx;
  const H = format.heightPx;
  const safe = safeBounds(W, H, customInsets(format) ?? format.safePx);
  const legalNeed = legalTextHeight(disclaimerText(format.channel).length, legalFloorOf(format), safe.w);
  const bar = format.disclaimer === "required"
    ? disclaimerBarBox(W, H, safe, Math.max(format.disclaimerMinPx ?? 0, legalNeed))
    : null;
  const cover = Math.min(W / Math.max(1, masterW), H / Math.max(1, masterH));
  const originX = (W - masterW * cover) / 2;
  const originY = (H - masterH * cover) / 2;
  const live = pending.filter((item) => !item.plate && item.role !== "bg");
  const plates = pending.filter((item) => item.plate || item.role === "bg");
  const place = (item: Item, placed: { k: number; x: number; y: number }) => {
    placeScaled(item, frame, placed);
    if (item.plate) item.node.setPluginData("plate", "1");
    const slot = item.role ?? (item.plate ? (hasImage(item.node) ? "visual" : "bg") : null);
    if (slot) tag(item.node, slot, item.node.width, item.node.height);
  };
  for (const item of plates) {
    try {
      place(item, { k: cover, x: originX + item.box.x * cover, y: originY + item.box.y * cover });
    } catch (error) {
      warnings.push(`${format.title}: слой «${item.node.name}» не сдвинулся (${error instanceof Error ? error.message : String(error)})`);
    }
  }
  const placedLive: Item[] = [];
  for (const item of live) {
    try {
      place(item, { k: cover, x: originX + item.box.x * cover, y: originY + item.box.y * cover });
      placedLive.push(item);
    } catch (error) {
      warnings.push(`${format.title}: слой «${item.node.name}» не сдвинулся (${error instanceof Error ? error.message : String(error)})`);
    }
  }
  if (bar && placedLive.length > 0) {
    const boxes = placedLive.map((item) => boxOf(item.node, frame));
    const top = Math.min(...boxes.map((item) => item.y));
    const lowest = Math.max(...boxes.map((item) => item.y + item.h));
    const overlap = lowest - bar.y;
    if (overlap > 1 && top > 0) {
      const dy = Math.min(overlap, top);
      placedLive.forEach((item, index) => {
        moveBoxTo(item.node, frame, boxes[index].x, boxes[index].y - dy);
      });
    }
  }
  if (bar) {
    const limits = typeLimits(W, H);
    const legal = createDisclaimer({
      x: bar.x,
      w: bar.w,
      bottom: bar.y + bar.h,
      minH: bar.h,
      maxH: Math.max(bar.h, safe.h),
      fixedY: bar.y,
      fixedH: bar.h,
    }, format, withLegalFloor(limits.disclaimer, format), headlineSizeOf(pending), photo);
    frame.appendChild(legal);
  }
  if (age) {
    frame.appendChild(age);
    clampNode(age, W, H);
  }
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

/** Шрифта мастера нет в этой Figma: текст набирается фирменным или Inter. Это не замечание к кадру. */
function replaceMissingFonts(frame: FrameNode): void {
  const missing = frame.findAll((node) => node.type === "TEXT" && (node as TextNode).hasMissingFont) as TextNode[];
  for (const node of missing) {
    try {
      node.fontName = uiFont("Bold");
    } catch {
      // Оставляем как есть: двойные пробелы снимутся, если шрифт всё же загрузится.
    }
  }
}

function hideNestedDisclaimer(frame: FrameNode): void {
  for (const node of frame.findAll((child) => roleFromName(child.name) === "disclaimer")) {
    node.visible = false;
  }
}

function drawsAgeMark(format: FormatSpec): boolean {
  return format.channel !== "ai" && format.ageMark !== false;
}

function customInsets(format: FormatSpec) {
  const custom = [format.safeTopPx, format.safeRightPx, format.safeBottomPx, format.safeLeftPx].some((value) => value != null);
  return custom ? safeInsets(format.widthPx, format.heightPx, format) : undefined;
}

function exportKind(format: FormatSpec): "JPG" | "PNG" | "SVG" {
  if (format.fileKind === "svg") return "SVG";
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
  text.textAlignHorizontal = "LEFT";
  text.textAlignVertical = "TOP";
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
  // Ниже кегля из ТТ не уменьшаем: тогда растёт плашка, а не мельчает буква.
  const ttFloor = Math.max(4, legalFloorOf(format));
  while (text.height > room + 0.5 && size > ttFloor) {
    size = Math.max(ttFloor, size - 0.5);
    text.fontSize = size;
  }
  const fitted = zone.fixedH ?? Math.max(zone.minH, Math.min(zone.maxH, text.height + pad * 2));
  const band = Math.max(fitted, text.height + pad * 2, 4);
  wrap.resize(Math.max(4, zone.w), band);
  text.x = pad;
  text.y = pad;
  wrap.x = zone.x;
  wrap.y = Math.max(0, zone.bottom - band);
  tag(wrap, "disclaimer", zone.w, band);
  return wrap;
}

function hexColor(hex: string): RGB {
  const value = parseInt(hex.replace("#", ""), 16);
  return { r: ((value >> 16) & 255) / 255, g: ((value >> 8) & 255) / 255, b: (value & 255) / 255 };
}

/** Доводит кадр до проверок: поле, наезд, 5% дисклеймера, 18+, маркировка, кегль. */
function polishFrame(frame: FrameNode, format: FormatSpec): void {
  polishLegal(frame, format);
  stripLogoShadows(frame);
  uniformLogoScale(frame);
  ensureAge(frame, format);
  if (format.maxTextShare && format.maxTextShare > 0) keepTextShare(frame, format.maxTextShare);
  enforceTypeOrder(frame, format);
  polishLegal(frame, format);
  applySettle(frame, format);
  enforceTypeOrder(frame, format);
  syncSlotBounds(frame);
  addAdLabel(frame, format);
  keepBadgesClear(frame);
  seatAgeOnLegal(frame);
  containCropInCell(frame);
}

/**
 * Как в Master_KK-140day: 18+ справа над строкой дисклеймера.
 * Плашку не сужаем: знак стоит выше текста, ширина остаётся той, в которую уже уложен кегль.
 * Сужение справа растило высоту ради 5% площади и оставляло старый slotH — проверка писала «не помещается».
 */
function storedComposition(frame: FrameNode): Composition {
  const stored = frame.getPluginData("composition");
  if (stored === "stack" || stored === "split" || stored === "row") return stored;
  return compositionOf(frame.width, frame.height);
}

function seatAgeOnLegal(frame: FrameNode): void {
  const age = frame.children.find((child) => child.name === "age-mark");
  const legal = frame.children.find((child) => child.getPluginData("slot") === "disclaimer" && child.type === "FRAME") as FrameNode | undefined;
  if (!age || !legal) return;
  const composition = storedComposition(frame);
  const spot = ageSeat(composition, age.width, age.height, { x: legal.x, y: legal.y, w: legal.width }, frame.width, legal.y, 8, frame.height);
  moveBoxTo(age, frame, spot.x, spot.y);
}

/** После сдвига дисклеймера картинка снова встаёт целиком, без внутреннего окна обрезки. */
function containCropInCell(frame: FrameNode): void {
  const crop = frame.children.find((child) => child.name === "KV-crop" && child.type === "FRAME") as FrameNode | undefined;
  if (!crop || crop.width < 1 || crop.height < 1) return;
  const masterW = Number(crop.getPluginData("masterW"));
  const masterH = Number(crop.getPluginData("masterH"));
  const storedK = Number(crop.getPluginData("kvK"));
  if (!(masterW > 0) || !(masterH > 0) || !(storedK > 0)) return;
  const cell = brandKvCell(frame.width, frame.height, kvBlocks(frame, null), storedComposition(frame));
  const placed = placeKv(masterW, masterH, cell, frame.width, frame.height);
  const scale = placed.k / storedK;
  if (Math.abs(scale - 1) > 0.001) {
    for (const child of [...crop.children]) scaleLayer(child, scale);
  }
  for (const child of [...crop.children]) {
    if (child.getPluginData("mx") === "" && child.getPluginData("my") === "") continue;
    const mx = Number(child.getPluginData("mx"));
    const my = Number(child.getPluginData("my"));
    moveBoxTo(child, frame, placed.originX + mx * placed.k, placed.originY + my * placed.k);
  }
  markKv(crop, placed.content, { x: 0, y: 0, w: frame.width, h: frame.height });
  crop.setPluginData("kvK", String(placed.k));
  tag(crop, "visual", crop.width, crop.height);
}

function polishLegal(frame: FrameNode, format: FormatSpec): void {
  if (format.disclaimer !== "required") return;
  const wrap = frame.children.find((child) => child.getPluginData("slot") === "disclaimer" && child.type === "FRAME") as FrameNode | undefined;
  if (!wrap) return;
  const text = wrap.findOne((node) => node.type === "TEXT") as TextNode | null;
  const pad = text ? Math.max(0, text.x) : 0;
  const ttFloor = Math.max(4, legalFloorOf(format));
  if (text && text.fontSize !== figma.mixed) {
    let size = text.fontSize;
    while (text.height > frame.height * 0.5 && size > ttFloor) {
      size = Math.max(ttFloor, size - 0.5);
      text.fontSize = size;
    }
  }
  const grown = growDisclaimerBox(
    frame.width,
    frame.height,
    { x: wrap.x, y: wrap.y, w: wrap.width, h: wrap.height },
    text ? text.height : 0,
    pad,
  );
  wrap.resize(Math.max(4, grown.w), Math.max(4, grown.h));
  wrap.x = grown.x;
  wrap.y = grown.y;
  if (text && text.fontSize !== figma.mixed) {
    let size = text.fontSize;
    while (text.height > wrap.height - pad + 0.5 && size > ttFloor) {
      size = Math.max(ttFloor, size - 0.5);
      text.fontSize = size;
    }
  }
  if (text && text.height > wrap.height - pad + 0.5) {
    const extra = growDisclaimerBox(frame.width, frame.height, { x: wrap.x, y: wrap.y, w: wrap.width, h: wrap.height }, text.height, pad);
    wrap.resize(Math.max(4, extra.w), Math.max(4, extra.h));
    wrap.x = extra.x;
    wrap.y = extra.y;
  }
  if (text) {
    text.x = pad;
    text.y = Math.max(0, wrap.height - pad - text.height);
    const bold = uiFont("Bold");
    for (const range of legalBoldRanges(text.characters)) {
      if (range.end > range.start) text.setRangeFontName(range.start, range.end, bold);
    }
  }
  tag(wrap, "disclaimer", wrap.width, wrap.height);
}

function stripLogoShadows(frame: FrameNode): void {
  for (const node of frame.children) {
    if (node.getPluginData("slot") !== "logo" || !("effects" in node) || !Array.isArray(node.effects)) continue;
    const next = node.effects.filter((effect) => effect.type !== "DROP_SHADOW");
    if (next.length !== node.effects.length) node.effects = next;
  }
}

function uniformLogoScale(frame: FrameNode): void {
  for (const node of frame.children) {
    if (node.getPluginData("slot") !== "logo" || !("relativeTransform" in node)) continue;
    const transform = node.relativeTransform;
    const sx = Math.hypot(transform[0][0], transform[1][0]);
    const sy = Math.hypot(transform[0][1], transform[1][1]);
    if (sx <= 0.001 || sy <= 0.001) continue;
    if (Math.abs(sx - sy) / Math.max(sx, sy) <= 0.08) continue;
    const k = sy / sx;
    node.relativeTransform = [
      [transform[0][0] * k, transform[0][1], transform[0][2]],
      [transform[1][0] * k, transform[1][1], transform[1][2]],
    ];
  }
}

function ensureAge(frame: FrameNode, format: FormatSpec): void {
  if (!drawsAgeMark(format)) return;
  const present = frame.findAll((node) => node.visible && node.type === "TEXT" && node.name === "age-mark"
    && (node as TextNode).characters.replace(/\s+/g, "") === AGE_MARK);
  if (present.length > 0) return;
  const age = createAgeMark(format, false);
  frame.appendChild(age);
  const pad = safeInsets(format.widthPx, format.heightPx, format);
  age.x = Math.max(pad.left, frame.width - pad.right - age.width);
  age.y = pad.top;
}

function enforceTypeOrder(frame: FrameNode, format: FormatSpec): void {
  const heads = slotTexts(frame, "headline");
  const subs = slotTexts(frame, "subhead");
  const legal = disclaimerTextNode(frame);
  const headSize = maxTextSize(heads);
  const subSize = maxTextSize(subs);
  if (headSize > 0 && subSize >= headSize) setTextSize(subs, headSize - 1);
  const top = headSize > 0 && subSize > 0 ? Math.min(maxTextSize(subs), headSize) : headSize || subSize;
  // Дисклеймер мельче заголовка, но не мельче ТТ: если ТТ требует больше, растёт заголовок.
  if (legal && top > 0 && textSize(legal) >= top) setTextSize([legal], Math.max(legalFloorOf(format), top - 1));
  const legalSize = legal ? textSize(legal) : 0;
  const nextHead = maxTextSize(heads);
  if (nextHead > 0 && legalSize > 0 && nextHead <= legalSize) setTextSize(heads, legalSize + 1);
}

function slotTexts(frame: FrameNode, slot: string): TextNode[] {
  const node = frame.children.find((child) => child.getPluginData("slot") === slot);
  if (!node) return [];
  if (node.type === "TEXT") return [node];
  if ("findAll" in node) return node.findAll((child) => child.type === "TEXT") as TextNode[];
  return [];
}

function disclaimerTextNode(frame: FrameNode): TextNode | null {
  const wrap = frame.children.find((child) => child.getPluginData("slot") === "disclaimer");
  if (!wrap) return null;
  if (wrap.type === "TEXT") return wrap;
  if ("findOne" in wrap) return wrap.findOne((node) => node.type === "TEXT") as TextNode | null;
  return null;
}

function maxTextSize(nodes: TextNode[]): number {
  return nodes.reduce((best, node) => Math.max(best, textSize(node)), 0);
}

function setTextSize(nodes: TextNode[], size: number): void {
  const next = Math.max(4, size);
  for (const node of nodes) node.fontSize = next;
}

function applySettle(frame: FrameNode, format: FormatSpec): void {
  const pad = safeInsets(format.widthPx, format.heightPx, format);
  const entries = frame.children.filter((child) => child.visible && (OVERLAP_SLOTS as readonly string[]).includes(child.getPluginData("slot"))).map((node) => {
    const box = boxOf(node, frame);
    const block: LaidBlock = { ...box, slot: node.getPluginData("slot"), name: node.name };
    return { node, block };
  });
  if (entries.length === 0) return;
  const settled = settleBlocks(entries.map((entry) => entry.block), frame.width, frame.height, pad);
  entries.forEach((entry, index) => applyBlock(frame, entry.node, entry.block, settled[index]));
}

function applyBlock(frame: FrameNode, node: SceneNode, before: LaidBlock, after: LaidBlock): void {
  if (node.name === "kv-crop" || node.name === "KV-crop") return;
  if (Math.abs(before.x - after.x) < 0.5 && Math.abs(before.y - after.y) < 0.5 && Math.abs(before.w - after.w) < 0.5 && Math.abs(before.h - after.h) < 0.5) return;
  const k = Math.min(after.w / Math.max(1, before.w), after.h / Math.max(1, before.h));
  if (k < 0.999) scaleLayer(node, Math.max(0.0001, k));
  moveBoxTo(node, frame, after.x, after.y);
  const slot = node.getPluginData("slot");
  if (slot) tag(node, slot, node.width, node.height);
}

function keepBadgesClear(frame: FrameNode): void {
  const avoid = frame.children.filter((child) => {
    const slot = child.getPluginData("slot");
    return child.visible && (slot === "visual" || slot === "disclaimer" || slot === "logo" || slot === "headline" || slot === "subhead" || slot === "cta");
  }).map((child) => {
    // Окно KV растянуто на весь кадр: обходим саму картинку, а не окно, иначе свободного угла не бывает.
    if (child.name === "KV-crop") {
      const w = Number(child.getPluginData("kvW"));
      const h = Number(child.getPluginData("kvH"));
      if (w > 0 && h > 0) return { x: Number(child.getPluginData("kvX")) || 0, y: Number(child.getPluginData("kvY")) || 0, w, h };
    }
    return boxOf(child, frame);
  });
  for (const node of [...frame.children]) {
    if (node.name !== "age-mark" && node.name !== "ad-label") continue;
    clampNode(node, frame.width, frame.height);
    const box = boxOf(node, frame);
    const hits = (x: number, y: number, w: number, h: number) => avoid.some((item) => {
      const width = Math.min(x + w, item.x + item.w) - Math.max(x, item.x);
      const height = Math.min(y + h, item.y + item.h) - Math.max(y, item.y);
      return width > 0.5 && height > 0.5;
    });
    if (!hits(box.x, box.y, box.w, box.h)) continue;
    const spots = [
      { x: frame.width - box.w, y: 0 },
      { x: 0, y: 0 },
      { x: frame.width - box.w, y: frame.height - box.h },
      { x: 0, y: frame.height - box.h },
    ];
    const free = spots.find((spot) => spot.x >= -0.5 && spot.y >= -0.5 && !hits(spot.x, spot.y, box.w, box.h));
    if (!free) continue;
    moveBoxTo(node, frame, Math.max(0, free.x), Math.max(0, free.y));
    clampNode(node, frame.width, frame.height);
  }
}

function syncSlotBounds(frame: FrameNode): void {
  for (const child of frame.children) {
    const slot = child.getPluginData("slot");
    if (!slot) continue;
    if (slot === "disclaimer" && "findOne" in child) {
      const text = child.findOne((node) => node.type === "TEXT") as TextNode | null;
      const pad = text ? Math.max(0, text.x) : 0;
      if (text && text.height > child.height - pad + 1) continue;
    }
    tag(child, slot, child.width, child.height);
  }
}

/**
 * Маркировка «Реклама. Рекламодатель…» — строкой под дисклеймером, тем же белым кеглем.
 * Без тёмной плашки (брендбук) и не поверх заголовка. Без дисклеймера — внизу слева в поле.
 */
function addAdLabel(frame: FrameNode, format: FormatSpec): void {
  const label = format.adLabel?.trim();
  if (!label || frame.findOne((node) => node.name === "ad-label")) return;
  const pad = safeInsets(format.widthPx, format.heightPx, format);
  const text = figma.createText();
  text.name = "ad-label";
  text.fontName = uiFont("Regular");
  text.characters = label;
  text.fills = [{ type: "SOLID", color: { r: 1, g: 1, b: 1 } }];
  text.textAlignHorizontal = "LEFT";
  text.lineHeight = { unit: "PERCENT", value: 110 };
  const wrap = frame.children.find((child) => child.getPluginData("slot") === "disclaimer" && child.type === "FRAME") as FrameNode | undefined;
  const legal = wrap ? (wrap.findOne((node) => node.type === "TEXT" && node.name === "disclaimer-text") as TextNode | null) : null;
  if (wrap && legal) {
    const size = legal.fontSize === figma.mixed ? textSize(legal) : legal.fontSize;
    wrap.appendChild(text);
    text.fontSize = size;
    text.textAutoResize = "HEIGHT";
    text.resize(Math.max(4, legal.width), Math.max(1, text.height));
    const gap = Math.round(size * 0.3);
    const bottom = wrap.y + wrap.height;
    const padBottom = Math.max(0, wrap.height - legal.y - legal.height);
    const padTop = legal.x;
    const need = padTop + legal.height + gap + text.height + padBottom;
    if (need > wrap.height) {
      wrap.resize(wrap.width, Math.ceil(need));
      wrap.y = bottom - wrap.height;
    }
    text.x = legal.x;
    text.y = wrap.height - padBottom - text.height;
    legal.y = text.y - gap - legal.height;
    tag(wrap, "disclaimer", wrap.width, wrap.height);
    return;
  }
  frame.appendChild(text);
  const limits = typeLimits(format.widthPx, format.heightPx).disclaimer;
  const maxW = Math.max(8, frame.width - pad.left - pad.right);
  fitText(text, maxW, Math.max(4, frame.height * 0.12), Math.min(limits.max, 14), 4);
  hugText(text, maxW);
  text.x = Math.max(2, pad.left);
  text.y = Math.max(2, frame.height - pad.bottom - text.height - 2);
}

/** «18+» белым по фону, как логотип. Плашка — только поверх фото от модели. */
function createAgeMark(format: FormatSpec, photo: boolean): FrameNode {
  const short = Math.min(format.widthPx, format.heightPx);
  const row = compositionOf(format.widthPx, format.heightPx) === "row";
  const text = figma.createText();
  text.name = "age-mark";
  text.fontName = uiFont("Bold");
  text.characters = AGE_MARK;
  text.fontSize = Math.max(8, Math.round(row ? format.heightPx * 0.16 : short * 0.03), ageFloorOf(format));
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

function tag(node: SceneNode, role: string, slotW: number, slotH: number): void {
  node.setPluginData("slot", role);
  node.setPluginData("slotW", String(Math.round(slotW)));
  node.setPluginData("slotH", String(Math.round(slotH)));
}

function addGuide(frame: FrameNode, format: FormatSpec): void {
  const pad = safeInsets(format.widthPx, format.heightPx, format);
  if (pad.top <= 0 && pad.right <= 0 && pad.bottom <= 0 && pad.left <= 0) return;
  const safe = safeBounds(format.widthPx, format.heightPx, pad);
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
