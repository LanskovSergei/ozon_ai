import { pickMaster } from "../shared/adapt";
import { disclaimerMatches, disclaimerText } from "../shared/brand";
import { achievableCard, brandKvCell, compositionOf, kvContained, kvDeadBandIssue, kvShareIssue, kvWindowIssue, legalFontFloor, legalTextHeight, typeLimits, wideStampIssue, type Composition } from "../shared/layout";
import { ageSitsOnLegal, blockingOverlap, disclaimerBandPacked, expectsAgeMark, offerMissing, outsideSafe, proofIssues, readingOrderIssues, wideLetterCeiling, type Insets, type LaidBlock } from "../shared/checks";
import type { QaIssue } from "../shared/messages";
import { ROLE_LABEL, roleFromName, type Role } from "../shared/roles";
import type { Channel, DisclaimerMode } from "../shared/types";
import { PAGE_NAME } from "./generate";
import { loadTreeFonts } from "./fonts";
import { boxOf, nodeIsLive, renderBoxOf } from "./frameTools";
import { textShareOf } from "./measure";

interface StoredSpec {
  id: string;
  channel: Channel;
  title: string;
  widthPx: number;
  heightPx: number;
  safePx: number;
  safeTop?: number;
  safeRight?: number;
  safeBottom?: number;
  safeLeft?: number;
  disclaimer: DisclaimerMode;
  sizeLabel: string;
  maxTextShare?: number;
  ageMark?: boolean;
  legalLetterPx?: number;
  ageDigitPx?: number;
}

const SAFE_SLOTS = new Set(["logo", "headline", "subhead", "cta", "disclaimer"]);

export async function auditPack(): Promise<{ issues: QaIssue[]; frames: number }> {
  const page = figma.root.children.find((node) => node.type === "PAGE" && node.name === PAGE_NAME);
  if (!page) {
    return {
      issues: [{ level: "error", formatId: "", frameName: "", nodeId: "", text: "Нет страницы «Ресайзы». Сначала соберите пакет." }],
      frames: 0,
    };
  }
  await page.loadAsync();
  const frames = page.findAll((node) => node.type === "FRAME" && node.getPluginData("pack") === "frame") as FrameNode[];
  // Шрифты нужны, чтобы измерить высоту буквы дисклеймера и цифры 18+.
  await loadTreeFonts(frames);
  const issues: QaIssue[] = [];
  const seen = new Set<string>();
  for (const frame of frames) {
    const spec = readSpec(frame);
    if (!spec) continue;
    seen.add(spec.id);
    issues.push(...auditFrame(frame, spec));
  }
  let requested: string[] = [];
  try {
    requested = JSON.parse(page.getPluginData("formatIds") || "[]") as string[];
  } catch {
    requested = [];
  }
  for (const id of requested) {
    if (!seen.has(id)) {
      issues.push({ level: "error", formatId: id, frameName: id, nodeId: "", text: "Формат не собран — пакет неполный" });
    }
  }
  issues.sort((a, b) => (a.level === b.level ? 0 : a.level === "error" ? -1 : 1));
  return { issues, frames: frames.length };
}

export async function setGuidesVisible(visible: boolean): Promise<void> {
  const page = figma.root.children.find((node) => node.type === "PAGE" && node.name === PAGE_NAME);
  if (!page) return;
  await page.loadAsync();
  for (const guide of page.findAll((node) => node.name === "_safe")) guide.visible = visible;
}

function auditFrame(frame: FrameNode, spec: StoredSpec): QaIssue[] {
  if (!nodeIsLive(frame)) return [];
  const issues: QaIssue[] = [];
  const fail = (text: string, node: SceneNode = frame) => issues.push(issue("error", spec, node, text));
  const warn = (text: string, node: SceneNode = frame) => issues.push(issue("warn", spec, node, text));

  if (Math.abs(frame.width - spec.widthPx) > 0.5 || Math.abs(frame.height - spec.heightPx) > 0.5) {
    fail(`Размер кадра ${Math.round(frame.width)}×${Math.round(frame.height)} не равен ${spec.widthPx}×${spec.heightPx}`);
  }
  const expectedName = frame.getPluginData("layerName");
  if (expectedName && frame.name !== expectedName) fail("Имя слоя разошлось с правилом названия файлов");

  const pad = insetsOf(spec);
  for (const child of frame.children) {
    if (!nodeIsLive(child)) continue;
    const slot = child.getPluginData("slot");
    if (!SAFE_SLOTS.has(slot)) continue;
    const box = { x: child.x, y: child.y, w: child.width, h: child.height };
    const label = ROLE_LABEL[slot as Role] ?? slot;
    if (slot === "disclaimer") {
      if (box.x < -1 || box.y < -1 || box.x + box.w > frame.width + 1 || box.y + box.h > frame.height + 1) {
        fail("Дисклеймер выходит за край кадра", child);
      }
    } else if (outsideSafe(box, { w: frame.width, h: frame.height }, pad)) {
      fail(`«${label}» выходит за охранное поле`, child);
    }
    const slotH = Number(child.getPluginData("slotH"));
    if (slotH > 0 && child.height > slotH + 1) fail(`«${label}» не помещается в свой блок`, child);
  }

  const legalNodes = frame.findAll((node) => node.visible && roleFromName(node.name) === "disclaimer");
  if (spec.disclaimer === "omit" && legalNodes.length > 0) {
    fail("В этом кадре дисклеймер должен отсутствовать", legalNodes[0]);
  }
  if (spec.disclaimer === "required" && legalNodes.length === 0) fail("Нет обязательного дисклеймера");

  const legalText = findLegalText(frame);
  if (spec.disclaimer === "required" && legalText && !disclaimerMatches(legalText.characters, spec.channel)) {
    fail("Дисклеймер не совпадает с текстом брифа", legalText);
  }
  if (spec.disclaimer === "required") {
    const bar = childBySlot(frame, "disclaimer") ?? legalNodes[0];
    if (bar && bar.width * bar.height < frame.width * frame.height * 0.05 - 1) {
      fail("Дисклеймер занимает меньше 5% площади кадра", bar);
    }
  }
  const compositionNow = ((): Composition => {
    const stored = frame.getPluginData("composition");
    if (stored === "stack" || stored === "split" || stored === "row") return stored;
    return compositionOf(frame.width, frame.height);
  })();
  let shortWideLetter: { letter: number; tt: number; packed: boolean; ttFits: boolean } | null = null;
  if (legalText && spec.legalLetterPx) {
    const letter = smallestGlyph(legalText, "н");
    if (letter > 0 && letter < spec.legalLetterPx - 0.5) {
      if (compositionNow === "split") {
        const bar = childBySlot(frame, "disclaimer") ?? legalNodes[0];
        const fontPx = legalText.fontSize === figma.mixed ? 0 : legalText.fontSize;
        const ttFont = legalFontFloor(spec.legalLetterPx, 0.5);
        const ttNeed = legalTextHeight(disclaimerText(spec.channel).length, ttFont, Math.max(1, bar?.width ?? frame.width));
        shortWideLetter = {
          letter,
          tt: spec.legalLetterPx,
          packed: bar ? disclaimerBandPacked(legalText.height, legalText.y, bar.height, fontPx) : false,
          ttFits: bar ? ttNeed <= bar.height + 1 : false,
        };
      } else {
        fail(`Строчная буква дисклеймера ${Math.round(letter)} px, по ТТ не меньше ${spec.legalLetterPx} px`, legalText);
      }
    }
  }
  const ageTextNode = frame.findOne((node) => node.type === "TEXT" && node.name === "age-mark") as TextNode | null;
  const ageBadge = frame.children.find((child) => child.getPluginData("slot") === "age" || child.name === "age-mark");
  const legalBar = childBySlot(frame, "disclaimer") ?? legalNodes[0];
  if (ageBadge && legalBar && compositionNow === "row") {
    const beside = legalBar.x + legalBar.width + 8 + ageBadge.width <= frame.width - 2;
    if (beside && !ageSitsOnLegal(ageBadge.y, ageBadge.height, legalBar.y)) {
      fail("18+ стоит не на строке дисклеймера", ageBadge);
    }
    if (!beside && ageBadge.x + ageBadge.width < frame.width * 0.75) {
      fail("18+ стоит не справа на верхней строке", ageBadge);
    }
  }
  if (ageBadge && compositionNow !== "row") {
    const logo = childBySlot(frame, "logo");
    const topLimit = logo ? logo.y + logo.height + ageBadge.height : frame.height * 0.22;
    if (ageBadge.y > topLimit) fail("18+ стоит не на верхней строке с логотипом", ageBadge);
    if (ageBadge.x + ageBadge.width < frame.width * 0.75) fail("18+ стоит не справа на верхней строке", ageBadge);
  }
  if (spec.disclaimer === "required" && legalBar) {
    const leftLimit = Math.max(pad.left + 16, frame.width * 0.16);
    const bottomGap = frame.height - (legalBar.y + legalBar.height);
    const bottomLimit = Math.max(pad.bottom + 8, frame.height * 0.16 + 8);
    if (legalBar.x > leftLimit) fail("Дисклеймер стоит не у левого поля", legalBar);
    if (bottomGap > bottomLimit) fail("Дисклеймер стоит не на нижнем крае", legalBar);
    if (legalText && (legalText.textAlignHorizontal === "CENTER" || legalText.textAlignVertical === "CENTER")) {
      fail("Текст дисклеймера выровнен по центру", legalText);
    }
  }
  if (spec.ageDigitPx) {
    const ageText = ageTextNode;
    const digit = ageText ? smallestGlyph(ageText, "18") : 0;
    if (ageText && digit > 0 && digit < spec.ageDigitPx - 0.5) {
      fail(`Цифра 18+ ${Math.round(digit)} px, по ТТ не меньше ${spec.ageDigitPx} px`, ageText);
    }
  }
  if (legalText) {
    const slotH = Number(inherited(legalText, "slotH"));
    if (slotH > 0 && legalText.height > slotH + 1) fail("Дисклеймер не помещается в отведённый блок", legalText);
  }

  const sizes = {
    headline: fontSizeOf(frame, "headline"),
    subhead: fontSizeOf(frame, "subhead"),
    disclaimer: legalText && legalText.fontSize !== figma.mixed ? legalText.fontSize : undefined,
  };
  for (const message of readingOrderIssues(sizes)) warn(message);

  for (const message of overlaps(frame)) warn(message.text, message.node);

  const logo = childBySlot(frame, "logo");
  if (logo && logo.x > Math.max(pad.left, 8) + logo.height * 1.5) {
    fail("Логотип не у левого края: сетка брендбука держит его слева, отступ равен высоте знака", logo);
  }
  const headline = childBySlot(frame, "headline");
  if (headline && headline.x > frame.width * 0.45 && compositionOf(frame.width, frame.height) !== "row") {
    fail("Заголовок не у левого края", headline);
  }
  if (frame.getPluginData("hasArt") === "1") {
    const visual = childBySlot(frame, "visual");
    if (visual) {
      const blocks = frame.children.filter((child) => child !== visual && child.visible).map((child) => ({
        slot: child.getPluginData("slot"),
        x: child.x,
        y: child.y,
        w: child.width,
        h: child.height,
      }));
      const stored = frame.getPluginData("composition");
      const composition: Composition = stored === "stack" || stored === "split" || stored === "row"
        ? stored
        : compositionOf(frame.width, frame.height);
      const cell = brandKvCell(frame.width, frame.height, blocks, composition);
      const storedW = Number(visual.getPluginData("kvW"));
      const storedH = Number(visual.getPluginData("kvH"));
      const content = {
        x: Number(visual.getPluginData("kvX")) || visual.x,
        y: Number(visual.getPluginData("kvY")) || visual.y,
        w: storedW > 0 ? storedW : visual.width,
        h: storedH > 0 ? storedH : visual.height,
      };
      const window = { x: visual.x, y: visual.y, w: visual.width, h: visual.height };
      const clipped = content.x < window.x - 1.5 || content.y < window.y - 1.5
        || content.x + content.w > window.x + window.w + 1.5
        || content.y + content.h > window.y + window.h + 1.5;
      if (clipped) fail("Ключевой визуал обрезан окном кадра", visual);
      const reason = kvContained(content, cell, frame.width, frame.height);
      const insideFrame = content.x >= -1.5 && content.y >= -1.5
        && content.x + content.w <= frame.width + 1.5 && content.y + content.h <= frame.height + 1.5;
      if (reason && !reason.includes("не касается") && !(reason.includes("окном ячейки") && insideFrame)) fail(reason, visual);
      let artBottom = content.y + content.h;
      const layers = "children" in visual ? visual.children : [visual];
      for (const child of layers) {
        if (!nodeIsLive(child) || !child.visible) continue;
        const cut = kvWindowIssue(frame.width, frame.height, boxOf(child, frame), renderBoxOf(child, frame));
        if (cut) fail(cut, child);
        const visible = renderBoxOf(child, frame);
        artBottom = Math.max(artBottom, visible.y + visible.h);
      }
      const legalBar = childBySlot(frame, "disclaimer");
      if (legalBar) {
        const band = kvDeadBandIssue(frame.height, artBottom, legalBar.y);
        if (band) warn(band, visual);
      }
      const age = frame.children.find((child) => child.getPluginData("slot") === "age");
      const master = pickMaster([{ width: 1920, height: 1080 }, { width: 1080, height: 1920 }], frame.width, frame.height);
      const short = Math.min(frame.width, frame.height);
      const storedAspect = Number(frame.getPluginData("logoAspect"));
      const storedStacked = frame.getPluginData("logoStacked");
      const ceiling = achievableCard({
        width: frame.width,
        height: frame.height,
        safePx: spec.safePx,
        logoAspect: storedAspect > 0.2 ? storedAspect : (master.height > master.width ? 0.4 : 6.5),
        stackedLogo: storedStacked === "1" ? true : storedStacked === "0" ? false : master.height > master.width,
        ageW: age?.width ?? Math.round(short * 0.05),
        ageH: age?.height ?? Math.round(short * 0.04),
        legal: spec.disclaimer === "required",
        insets: spec.safeTop != null ? {
          top: spec.safeTop,
          right: spec.safeRight ?? spec.safePx,
          bottom: spec.safeBottom ?? spec.safePx,
          left: spec.safeLeft ?? spec.safePx,
        } : undefined,
        legalFontPx: Math.max(legalFontFloor(spec.legalLetterPx, 0.5), typeLimits(frame.width, frame.height, composition).disclaimer.min),
        legalChars: spec.disclaimer === "required" ? disclaimerText(spec.channel).length : 0,
      });
      const share = kvShareIssue(content, cell, frame.width, frame.height, ceiling);
      if (share && shortWideLetter && share.startsWith("Формат вмещает карточку")) {
        const judged = wideLetterCeiling(share, shortWideLetter.letter, shortWideLetter.tt, shortWideLetter.packed, shortWideLetter.ttFits);
        if (judged.line) warn(judged.line, visual);
        if (judged.remark && legalText) warn(judged.remark, legalText);
        shortWideLetter = null;
      } else if (share) {
        if (share.startsWith("Формат вмещает карточку") || share.includes("не оставляют места")) warn(share, visual);
        else fail(share, visual);
      }
      const ratio = frame.width / Math.max(1, frame.height);
      const cardShare = (content.w * content.h) / Math.max(1, frame.width * frame.height);
      const stamp = wideStampIssue(cardShare, ceiling.share, composition, ratio);
      if (stamp) fail(stamp, visual);
      for (const other of frame.children) {
        if (other === visual || !other.visible) continue;
        const slot = other.getPluginData("slot");
        if (slot !== "logo" && slot !== "headline" && slot !== "subhead" && slot !== "cta" && slot !== "disclaimer" && slot !== "age") continue;
        const overlapW = Math.min(content.x + content.w, other.x + other.width) - Math.max(content.x, other.x);
        const overlapH = Math.min(content.y + content.h, other.y + other.height) - Math.max(content.y, other.y);
        if (overlapW > 1 && overlapH > 1) {
          fail(`Ключевой визуал наезжает на «${slot === "age" ? "18+" : ROLE_LABEL[slot as Role] ?? slot}»`, visual);
        }
      }
    }
  }
  if (shortWideLetter && legalText) {
    const judged = wideLetterCeiling(null, shortWideLetter.letter, shortWideLetter.tt, shortWideLetter.packed, shortWideLetter.ttFits);
    if (judged.remark) warn(judged.remark, legalText);
  }
  if (logo && distorted(logo)) warn("Форма логотипа искажена: масштаб по осям разный", logo);
  if (logo && "effects" in logo && Array.isArray(logo.effects)) {
    const shadow = logo.effects.some((effect) => effect.visible !== false && effect.type === "DROP_SHADOW");
    if (shadow) warn("У логотипа тень — брендбук это запрещает", logo);
  }

  const proof = new Set<string>();
  const offerParts: string[] = [];
  for (const node of frame.findAll((child) => child.type === "TEXT")) {
    const text = node as TextNode;
    if (text.name === "ad-label" || text.name === "age-mark") continue;
    if (inherited(text, "slot") === "disclaimer") continue;
    offerParts.push(text.characters);
    for (const message of proofIssues(text.characters)) proof.add(message);
  }
  for (const message of proof) fail(message);
  if (spec.channel !== "ai" && frame.getPluginData("hasArt") !== "1" && offerParts.length > 0 && offerMissing(offerParts.join("\n"))) {
    warn("В заголовке и подзаголовке нет маркера оффера: «льгот» или «140»");
  }
  const agePresent = frame.findAll((node) => {
    if (!node.visible || node.type !== "TEXT" || node.name !== "age-mark") return false;
    return (node as TextNode).characters.replace(/\s+/g, "") === "18+";
  }).length > 0;
  if (expectsAgeMark(spec) && !agePresent) fail("На кадре нет отметки 18+");
  if (!expectsAgeMark(spec) && agePresent) fail("На этом кадре не должно быть 18+");

  if (spec.maxTextShare && spec.maxTextShare > 0 && textShareOf(frame) > spec.maxTextShare) {
    warn(`Текст занимает больше ${Math.round(spec.maxTextShare * 100)}% площади — лимит VK Ads`);
  }
  return issues;
}

const OVERLAP_SLOTS = ["logo", "headline", "subhead", "cta", "visual", "disclaimer", "age"];
const SLOT_LABEL: Record<string, string> = { ...ROLE_LABEL, age: "18+" };

/** Любые два блока кадра не должны залезать друг на друга: логотип, текст, картинка, дисклеймер, 18+. */
function overlaps(frame: FrameNode): Array<{ text: string; node: SceneNode }> {
  const full = frame.width * frame.height * 0.8;
  const blocks = frame.children.filter((child) => nodeIsLive(child) && child.visible
    && OVERLAP_SLOTS.includes(child.getPluginData("slot"))
    && child.getPluginData("plate") !== "1"
    && child.width * child.height < full);
  const found: Array<{ text: string; node: SceneNode }> = [];
  for (let i = 0; i < blocks.length; i += 1) {
    for (let j = i + 1; j < blocks.length; j += 1) {
      const a = blocks[i];
      const b = blocks[j];
      const slotA = a.getPluginData("slot");
      const slotB = b.getPluginData("slot");
      if (slotA === slotB) continue;
      const laidA: LaidBlock = { x: a.x, y: a.y, w: a.width, h: a.height, slot: slotA, name: a.name };
      const laidB: LaidBlock = { x: b.x, y: b.y, w: b.width, h: b.height, slot: slotB, name: b.name };
      if (!blockingOverlap(laidA, laidB)) continue;
      const front = slotA === "visual" ? b : a;
      found.push({ text: `«${SLOT_LABEL[slotA] ?? slotA}» наезжает на «${SLOT_LABEL[slotB] ?? slotB}»`, node: front });
    }
  }
  return found;
}

function distorted(node: SceneNode): boolean {
  if (!nodeIsLive(node) || !("relativeTransform" in node)) return false;
  try {
    const transform = node.relativeTransform;
    const sx = Math.hypot(transform[0][0], transform[1][0]);
    const sy = Math.hypot(transform[0][1], transform[1][1]);
    if (sx <= 0.001 || sy <= 0.001) return false;
    return Math.abs(sx - sy) / Math.max(sx, sy) > 0.08;
  } catch {
    return false;
  }
}

function findLegalText(frame: FrameNode): TextNode | null {
  const slot = childBySlot(frame, "disclaimer");
  if (!slot) return null;
  return longestText(textsIn(slot));
}

function fontSizeOf(frame: FrameNode, slot: string): number | undefined {
  const node = childBySlot(frame, slot);
  if (!node) return undefined;
  const sizes = textsIn(node)
    .map((text) => text.fontSize)
    .filter((size): size is number => size !== figma.mixed);
  if (sizes.length === 0) return undefined;
  return Math.max(...sizes);
}

function textsIn(node: SceneNode): TextNode[] {
  if (node.type === "TEXT") return [node];
  if ("findAll" in node) return node.findAll((child) => child.type === "TEXT") as TextNode[];
  return [];
}

function longestText(nodes: TextNode[]): TextNode | null {
  if (nodes.length === 0) return null;
  return nodes.reduce((best, text) => (text.characters.length >= best.characters.length ? text : best));
}

function childBySlot(frame: FrameNode, slot: string): SceneNode | undefined {
  return frame.children.find((child) => child.getPluginData("slot") === slot);
}

function inherited(node: SceneNode, key: string): string {
  let current: BaseNode | null = node;
  while (current && current.type !== "PAGE" && current.type !== "DOCUMENT") {
    if ("getPluginData" in current) {
      const value = current.getPluginData(key);
      if (value) return value;
    }
    current = current.parent;
  }
  return "";
}

function insetsOf(spec: StoredSpec): Insets {
  if (spec.safeTop == null && spec.safeRight == null && spec.safeBottom == null && spec.safeLeft == null) {
    const inset = spec.safePx;
    return { top: inset, right: inset, bottom: inset, left: inset };
  }
  return {
    top: spec.safeTop ?? 0,
    right: spec.safeRight ?? 0,
    bottom: spec.safeBottom ?? 0,
    left: spec.safeLeft ?? 0,
  };
}

/** Высота знаков chars при самом мелком кегле текста, по реальному начертанию. */
export function smallestGlyph(node: TextNode, chars: string): number {
  let size = Infinity;
  let font: FontName | null = null;
  for (let i = 0; i < node.characters.length; i += 1) {
    const value = node.getRangeFontSize(i, i + 1);
    if (typeof value === "number" && value < size) {
      size = value;
      const name = node.getRangeFontName(i, i + 1);
      font = name === figma.mixed ? null : name;
    }
  }
  if (!font || !Number.isFinite(size)) return 0;
  let probe: TextNode | null = null;
  try {
    probe = figma.createText();
    probe.fontName = font;
    probe.fontSize = size;
    probe.characters = chars;
    return probe.absoluteRenderBounds?.height ?? 0;
  } catch {
    return 0;
  } finally {
    probe?.remove();
  }
}

function readSpec(frame: FrameNode): StoredSpec | null {
  try {
    const spec = JSON.parse(frame.getPluginData("spec")) as StoredSpec;
    if (!spec || typeof spec.id !== "string" || typeof spec.widthPx !== "number") return null;
    return spec;
  } catch {
    return null;
  }
}

function issue(level: "error" | "warn", spec: StoredSpec, node: SceneNode, text: string): QaIssue {
  return { level, formatId: spec.id, frameName: spec.title || node.name, nodeId: node.id, text };
}
