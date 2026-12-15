export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export function outsideSafe(
  box: Box,
  frame: { w: number; h: number },
  inset: number | Insets,
  tolerance = 1,
): boolean {
  const pad = typeof inset === "number"
    ? { top: inset, right: inset, bottom: inset, left: inset }
    : inset;
  return (
    box.x < pad.left - tolerance ||
    box.y < pad.top - tolerance ||
    box.x + box.w > frame.w - pad.right + tolerance ||
    box.y + box.h > frame.h - pad.bottom + tolerance
  );
}

/** Каналы и ассеты, на которые плагин рисует бейдж 18+. На AI и на отдельных ассетах его нет. */
export function expectsAgeMark(spec: { channel: string; ageMark?: boolean }): boolean {
  return spec.ageMark ?? spec.channel !== "ai";
}

export function readingOrderIssues(sizes: { headline?: number; subhead?: number; disclaimer?: number }): string[] {
  const issues: string[] = [];
  const { headline, subhead, disclaimer } = sizes;
  if (headline != null && subhead != null && headline <= subhead) {
    issues.push("Заголовок должен быть крупнее подзаголовка");
  }
  if (subhead != null && disclaimer != null && subhead <= disclaimer) {
    issues.push("Подзаголовок должен быть крупнее дисклеймера");
  }
  if (headline != null && disclaimer != null && headline <= disclaimer) {
    issues.push("Заголовок должен быть крупнее дисклеймера");
  }
  return issues;
}

export function overlapRatio(a: Box, b: Box): number {
  const width = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const height = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const area = a.w * a.h;
  if (area <= 0) return 0;
  return (width * height) / area;
}

const PLACEHOLDER = /lorem|ipsum|\bxxx+\b|todo|placeholder|ваш текст|текст заголовка/i;

export function proofIssues(text: string): string[] {
  const issues: string[] = [];
  if (PLACEHOLDER.test(text)) issues.push("В тексте заглушка");
  if (/[ \t]{2,}/.test(text)) issues.push("В тексте двойной пробел");
  return issues;
}

export function offerMissing(text: string): boolean {
  return !/льгот/i.test(text) && !/140/.test(text);
}

/**
 * Фразы, которые только объясняют ограничение сборки.
 * Они остаются в статусе, но не увеличивают счётчик «Замечания».
 */
const LIMITATION_NOTICE = [
  /шрифта мастера нет/i,
  /ключ gemini не указан/i,
  /коммерческие кадры ролика нужны от gemini/i,
  /ключ nano banana уже указан/i,
  /видеослой в файл не вставлен/i,
  /узкий формат/i,
  /оста[её]тся черновиком/i,
  /таймлайн motion не записался/i,
  /таймлайн motion на кадре/i,
  /^формат вмещает карточку/i,
  /буква тт рядом с ней не помещается/i,
];

export function isLimitationNotice(text: string): boolean {
  return LIMITATION_NOTICE.some((pattern) => pattern.test(text));
}

/** То, что пользователь видит как замечание. Ограничения сборки сюда не входят. */
export function countedRemarks(messages: readonly string[]): string[] {
  return messages.filter((text) => !isLimitationNotice(text));
}

/**
 * Полоса дисклеймера уже держит текст: пустое место не больше одной строки.
 * Больший кегль тогда удлиняет полосу и уменьшает карточку.
 */
export function disclaimerBandPacked(textHeight: number, textY: number, bandHeight: number, fontPx = 0): boolean {
  if (!(textHeight > 0) || !(bandHeight > 0)) return false;
  const slack = Math.max(0, textY) + Math.max(0, bandHeight - (textY + textHeight));
  const line = fontPx > 0 ? fontPx * 1.1 : bandHeight * 0.08;
  return slack <= Math.max(6, line) + 2;
}

/**
 * Широкий кадр, где полоса уже равна тексту, а карточка стоит на потолке этой полосы.
 * Буква ниже ТТ — одна серая справка вместе с потолком, не замечание.
 * Если кегль можно поднять, не уменьшая карточку, остаётся замечание.
 */
export function wideLetterCeiling(
  ceiling: string | null,
  letterPx: number,
  ttPx: number,
  bandPacked: boolean,
  ttFitsInBand = true,
): { line: string | null; remark: string | null } {
  const letter = Math.round(letterPx);
  const tt = Math.round(ttPx);
  const remark = `Строчная буква дисклеймера ${letter} px, по ТТ не меньше ${tt} px: кегль уменьшен, чтобы карточка осталась крупной`;
  const compromise = `Строчная буква дисклеймера ${letter} px, по ТТ не меньше ${tt} px: кегль уменьшен, карточка осталась крупной, потому что буква ТТ рядом с ней не помещается`;
  const atCeiling = ceiling != null && ceiling.startsWith("Формат вмещает карточку");
  if (bandPacked && atCeiling && ceiling) {
    return { line: `${ceiling}. ${compromise}`, remark: null };
  }
  // Буква ТТ не встаёт в полосу, которая держит карточку крупной: одна серая справка, без жёлтого.
  if (!ttFitsInBand) {
    return { line: atCeiling && ceiling ? `${ceiling}. ${compromise}` : compromise, remark: null };
  }
  return { line: ceiling, remark };
}

export const OVERLAP_SLOTS = ["logo", "headline", "subhead", "cta", "visual", "disclaimer", "age"] as const;

export interface LaidBlock extends Box {
  slot: string;
  name: string;
}

const SLOT_LABEL: Record<string, string> = {
  logo: "Логотип",
  headline: "Заголовок",
  subhead: "Подзаголовок",
  visual: "Визуал",
  cta: "Кнопка",
  disclaimer: "Дисклеймер",
  age: "18+",
};

export function slotLabel(slot: string): string {
  return SLOT_LABEL[slot] ?? slot;
}

/** 18+ и сердечко могут лечь на картинку, если другого места нет. Дисклеймер картинку не закрывает. */
export function overlayAllowed(slot: string, other: string, name: string): boolean {
  if (other !== "visual") return false;
  return slot === "age" || /heart/i.test(name);
}

export function blockingOverlap(a: LaidBlock, b: LaidBlock): boolean {
  if (a.slot === b.slot) return false;
  if (overlayAllowed(a.slot, b.slot, a.name) || overlayAllowed(b.slot, a.slot, b.name)) return false;
  return Math.max(overlapRatio(a, b), overlapRatio(b, a)) > 0.03;
}

function intersects(a: Box, b: Box): boolean {
  return overlapRatio(a, b) > 0 || overlapRatio(b, a) > 0;
}

const ART_BLOCKERS = ["logo", "headline", "subhead", "cta", "disclaimer"];

/** Прямоугольник, куда картинка вписывается целиком: над нижней плашкой или справа от колонки текста. */
function artRoomFor(blocks: readonly LaidBlock[], frameW: number, frameH: number, pad: Insets): Box {
  const safe = safeRegion(frameW, frameH, pad);
  const blockers = blocks.filter((block) => ART_BLOCKERS.includes(block.slot));
  const rightEdge = blockers.reduce((edge, block) => Math.max(edge, block.x + block.w), safe.x);
  const rightW = safe.x + safe.w - rightEdge;
  const bottomBar = blockers.find((block) => block.slot === "disclaimer" && block.w >= safe.w * 0.55 && block.y > safe.y + safe.h * 0.35);
  if (rightW >= safe.w * 0.12 && rightW >= 24) {
    let y = safe.y;
    let bottom = safe.y + safe.h;
    if (bottomBar) bottom = Math.min(bottom, bottomBar.y);
    return { x: rightEdge, y, w: Math.max(1, rightW), h: Math.max(1, bottom - y) };
  }
  const under = blockers
    .filter((block) => block.slot !== "disclaimer")
    .reduce((edge, block) => Math.max(edge, block.y + block.h), safe.y);
  let y = under;
  let bottom = safe.y + safe.h;
  if (bottomBar) bottom = Math.min(bottom, bottomBar.y);
  if (bottom - y < 8) {
    if (bottomBar && bottomBar.y - safe.y >= 8) return { x: safe.x, y: safe.y, w: safe.w, h: Math.max(1, bottomBar.y - safe.y) };
    return safe;
  }
  return { x: safe.x, y, w: safe.w, h: Math.max(1, bottom - y) };
}

/** Крупнейшая область кадра рядом с препятствием. Картинка уменьшается в неё целиком, без среза. */
function clearRoom(obstacle: LaidBlock, frameW: number, frameH: number): Box {
  const options: Box[] = [];
  if (obstacle.y > 1) options.push({ x: 0, y: 0, w: frameW, h: obstacle.y });
  const below = obstacle.y + obstacle.h;
  if (below < frameH - 1) options.push({ x: 0, y: below, w: frameW, h: frameH - below });
  if (obstacle.x > 1) options.push({ x: 0, y: 0, w: obstacle.x, h: frameH });
  const right = obstacle.x + obstacle.w;
  if (right < frameW - 1) options.push({ x: right, y: 0, w: frameW - right, h: frameH });
  const pool = options.filter((option) => option.w >= 4 && option.h >= 4);
  if (pool.length === 0) return frameBox(frameW, frameH);
  return pool.reduce((best, option) => (option.w * option.h > best.w * best.h ? option : best));
}

function frameBox(frameW: number, frameH: number): Box {
  return { x: 0, y: 0, w: Math.max(1, frameW), h: Math.max(1, frameH) };
}

function safeRegion(frameW: number, frameH: number, pad: Insets): Box {
  return {
    x: pad.left,
    y: pad.top,
    w: Math.max(1, frameW - pad.left - pad.right),
    h: Math.max(1, frameH - pad.top - pad.bottom),
  };
}

function regionFor(block: LaidBlock, frameW: number, frameH: number, pad: Insets): Box {
  if (block.slot === "visual" || block.slot === "disclaimer" || block.slot === "age") return frameBox(frameW, frameH);
  return safeRegion(frameW, frameH, pad);
}

function fitInside(block: LaidBlock, region: Box): LaidBlock {
  let w = block.w;
  let h = block.h;
  if (w > region.w) {
    const k = region.w / Math.max(1, w);
    w = region.w;
    h *= k;
  }
  if (h > region.h) {
    const k = region.h / Math.max(1, h);
    h *= k;
    w *= k;
  }
  w = Math.max(1, w);
  h = Math.max(1, h);
  const x = Math.min(Math.max(region.x, block.x), region.x + region.w - w);
  const y = Math.min(Math.max(region.y, block.y), region.y + region.h - h);
  return { ...block, x, y, w, h };
}

function pushOut(mover: LaidBlock, obstacle: LaidBlock, frameW: number, frameH: number): LaidBlock {
  const next = { ...mover };
  const overlapW = Math.min(mover.x + mover.w, obstacle.x + obstacle.w) - Math.max(mover.x, obstacle.x);
  const overlapH = Math.min(mover.y + mover.h, obstacle.y + obstacle.h) - Math.max(mover.y, obstacle.y);
  if (overlapH <= overlapW) {
    if (mover.y + mover.h / 2 <= obstacle.y + obstacle.h / 2) next.y = obstacle.y - mover.h;
    else next.y = obstacle.y + obstacle.h;
  } else if (mover.x + mover.w / 2 <= obstacle.x + obstacle.w / 2) next.x = obstacle.x - mover.w;
  else next.x = obstacle.x + obstacle.w;
  next.x = Math.min(Math.max(0, next.x), Math.max(0, frameW - next.w));
  next.y = Math.min(Math.max(0, next.y), Math.max(0, frameH - next.h));
  return next;
}

const MOVE_RANK: Record<string, number> = {
  logo: 0,
  disclaimer: 1,
  headline: 2,
  subhead: 3,
  cta: 4,
  age: 5,
  visual: 6,
};

function separatePair(
  a: LaidBlock,
  b: LaidBlock,
  frameW: number,
  frameH: number,
  pad: Insets,
): { a: LaidBlock; b: LaidBlock } | null {
  if (!blockingOverlap(a, b)) return null;
  if (a.slot === "visual" || b.slot === "visual") {
    const visualIsA = a.slot === "visual";
    const visual = visualIsA ? a : b;
    const other = visualIsA ? b : a;
    let fitted = fitInside(visual, clearRoom(other, frameW, frameH));
    if (blockingOverlap(fitted, other)) {
      fitted = fitInside({ ...fitted, w: Math.max(4, fitted.w * 0.85), h: Math.max(4, fitted.h * 0.85) }, clearRoom(other, frameW, frameH));
    }
    return visualIsA ? { a: fitted, b: other } : { a: other, b: fitted };
  }
  const moveA = (MOVE_RANK[a.slot] ?? 4) >= (MOVE_RANK[b.slot] ?? 4);
  const mover = moveA ? a : b;
  const obstacle = moveA ? b : a;
  let pushed = fitInside(pushOut(mover, obstacle, frameW, frameH), regionFor(mover, frameW, frameH, pad));
  if (blockingOverlap(pushed, obstacle)) {
    const shrunk = {
      ...pushed,
      w: Math.max(4, pushed.w * 0.85),
      h: Math.max(4, pushed.h * 0.85),
    };
    pushed = fitInside(pushOut(shrunk, obstacle, frameW, frameH), regionFor(shrunk, frameW, frameH, pad));
  }
  return moveA ? { a: pushed, b } : { a, b: pushed };
}

/**
 * «18+» справа на строке дисклеймера, как в Master_KK-140day.
 * Нижний край знака на 4 px выше плашки: строки не пересекаются, и знак не уезжает в верхний угол.
 * Проверка считает знак на строке, пока зазор не больше 8 px.
 */
export function ageBesideLegal(ageW: number, ageH: number, legalY: number, frameW: number): { x: number; y: number } {
  const margin = Math.max(8, Math.round(frameW * 0.02));
  return {
    x: Math.max(0, frameW - margin - ageW),
    y: Math.max(0, legalY - ageH - 4),
  };
}

export function ageSitsOnLegal(ageY: number, ageH: number, legalY: number): boolean {
  return ageY + ageH >= legalY - 8;
}

function legalRowSpot(block: LaidBlock, legal: LaidBlock, frameW: number): LaidBlock {
  const spot = ageBesideLegal(block.w, block.h, legal.y, frameW);
  return { ...block, x: spot.x, y: spot.y };
}

function isStripFrame(frameW: number, frameH: number): boolean {
  const ratio = frameW / Math.max(1, frameH);
  return frameH <= 120 || (frameH <= 250 && ratio >= 4);
}

function placeBadge(block: LaidBlock, obstacles: readonly LaidBlock[], frameW: number, frameH: number): LaidBlock {
  const fitted = fitInside(block, frameBox(frameW, frameH));
  const legal = obstacles.find((item) => item.slot === "disclaimer");
  const art = obstacles.filter((item) => item.slot === "visual" || item.slot === "logo" || item.slot === "headline");
  if (!isStripFrame(frameW, frameH)) {
    const margin = Math.max(8, Math.round(frameW * 0.03));
    const top = {
      ...fitted,
      x: Math.max(0, frameW - margin - fitted.w),
      y: Math.max(8, Math.round(frameH * 0.045)),
    };
    const inside = top.x >= -0.5 && top.y >= -0.5 && top.x + top.w <= frameW + 0.5 && top.y + top.h <= frameH + 0.5;
    if (inside && art.every((item) => !intersects(top, item))) return top;
  }
  if (legal) {
    const beside = legalRowSpot(fitted, legal, frameW);
    const inside = beside.x >= -0.5 && beside.y >= -0.5 && beside.x + beside.w <= frameW + 0.5 && beside.y + beside.h <= frameH + 0.5;
    if (inside && art.every((item) => !intersects(beside, item))) return beside;
  }
  const spots = [
    { ...fitted, x: Math.max(0, frameW - fitted.w), y: 0 },
    { ...fitted, x: Math.max(0, frameW - fitted.w), y: Math.max(0, frameH - fitted.h) },
    fitted,
    { ...fitted, x: 0, y: 0 },
    { ...fitted, x: 0, y: Math.max(0, frameH - fitted.h) },
  ];
  const inside = spots.filter((spot) => spot.x >= -0.5 && spot.y >= -0.5 && spot.x + spot.w <= frameW + 0.5 && spot.y + spot.h <= frameH + 0.5);
  const free = inside.find((spot) => obstacles.every((item) => !intersects(spot, item)));
  if (free) return free;
  const offArt = inside.find((spot) => art.every((item) => !intersects(spot, item)));
  return offArt ?? fitted;
}

/**
 * Сдвигает текст и 18+ и уменьшает картинку целиком, пока блоки не перестанут наезжать
 * и логотип с текстом не окажутся в охранном поле. Картинка не срезается окном.
 */
export function settleBlocks(blocks: readonly LaidBlock[], frameW: number, frameH: number, pad: Insets): LaidBlock[] {
  const room = artRoomFor(blocks, frameW, frameH, pad);
  const next = blocks.map((block) => (
    block.slot === "visual"
      ? fitInside({ ...block }, room)
      : fitInside({ ...block }, regionFor(block, frameW, frameH, pad))
  ));
  for (let pass = 0; pass < 16; pass += 1) {
    let moved = false;
    for (let i = 0; i < next.length; i += 1) {
      for (let j = i + 1; j < next.length; j += 1) {
        const pair = separatePair(next[i], next[j], frameW, frameH, pad);
        if (!pair) continue;
        if (pair.a !== next[i] || pair.b !== next[j]) moved = true;
        next[i] = pair.a;
        next[j] = pair.b;
      }
    }
    if (!moved) break;
  }
  const obstacles = next.filter((block) => block.slot === "visual" || block.slot === "disclaimer" || block.slot === "logo" || block.slot === "headline");
  for (let index = 0; index < next.length; index += 1) {
    if (next[index].slot !== "age") continue;
    next[index] = placeBadge(next[index], obstacles, frameW, frameH);
  }
  return next;
}

const SAFE_CONTENT = new Set(["logo", "headline", "subhead", "cta"]);

/** Тексты замечаний, которые проверка поставила бы на эти блоки. Пустой список — кадр чистый. */
export function geometryRemarks(
  blocks: readonly LaidBlock[],
  frameW: number,
  frameH: number,
  pad: Insets,
  disclaimerRequired: boolean,
): string[] {
  const issues: string[] = [];
  for (const block of blocks) {
    if (block.slot === "disclaimer") {
      if (block.x < -1 || block.y < -1 || block.x + block.w > frameW + 1 || block.y + block.h > frameH + 1) {
        issues.push("Дисклеймер выходит за край кадра");
      }
    } else if ((block.slot === "visual" || block.slot === "age") && (block.x < -1 || block.y < -1 || block.x + block.w > frameW + 1 || block.y + block.h > frameH + 1)) {
      issues.push(`«${slotLabel(block.slot)}» выходит за край кадра`);
    } else if (SAFE_CONTENT.has(block.slot) && outsideSafe(block, { w: frameW, h: frameH }, pad)) {
      issues.push(`«${slotLabel(block.slot)}» выходит за охранное поле`);
    }
  }
  if (disclaimerRequired) {
    const bar = blocks.find((block) => block.slot === "disclaimer");
    if (!bar) issues.push("Нет обязательного дисклеймера");
    else if (bar.w * bar.h < frameW * frameH * 0.05 - 1) issues.push("Дисклеймер занимает меньше 5% площади кадра");
  }
  for (let i = 0; i < blocks.length; i += 1) {
    for (let j = i + 1; j < blocks.length; j += 1) {
      if (!blockingOverlap(blocks[i], blocks[j])) continue;
      issues.push(`«${slotLabel(blocks[i].slot)}» наезжает на «${slotLabel(blocks[j].slot)}»`);
    }
  }
  return issues;
}
