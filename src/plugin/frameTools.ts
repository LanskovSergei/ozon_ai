import { skipMissingNode } from "../shared/liveNode";
import { roleFromName } from "../shared/roles";

type Matrix = Transform;

function mul(a: Matrix, b: Matrix): Matrix {
  return [
    [a[0][0] * b[0][0] + a[0][1] * b[1][0], a[0][0] * b[0][1] + a[0][1] * b[1][1], a[0][0] * b[0][2] + a[0][1] * b[1][2] + a[0][2]],
    [a[1][0] * b[0][0] + a[1][1] * b[1][0], a[1][0] * b[0][1] + a[1][1] * b[1][1], a[1][0] * b[0][2] + a[1][1] * b[1][2] + a[1][2]],
  ];
}

function inv(m: Matrix): Matrix {
  const det = m[0][0] * m[1][1] - m[0][1] * m[1][0] || 1;
  const a = m[1][1] / det;
  const b = -m[0][1] / det;
  const c = -m[1][0] / det;
  const d = m[0][0] / det;
  return [
    [a, b, -(a * m[0][2] + b * m[1][2])],
    [c, d, -(c * m[0][2] + d * m[1][2])],
  ];
}

const EMPTY_BOX = { x: 0, y: 0, w: 0, h: 0 };

/** Узел ещё в документе. `removed` читаем первым: остальные поля у снятого id кидают get_rotation. */
export function nodeIsLive(node: BaseNode | null | undefined): node is BaseNode {
  if (!node || node.removed) return false;
  return !skipMissingNode(node.id, { removed: false });
}

/** null — id уже снят, rotation читать нельзя. */
function readRotation(node: SceneNode): number | null {
  if (!nodeIsLive(node)) return null;
  try {
    if (!("rotation" in node)) return 0;
    const value = node.rotation;
    return Number.isFinite(value) ? value : 0;
  } catch {
    return null;
  }
}

/** Сумма поворотов от узла до страницы, в диапазоне −180…180. */
export function canvasRotation(node: SceneNode): number {
  let total = 0;
  let current: BaseNode | null = node;
  while (current && current.type !== "PAGE" && current.type !== "DOCUMENT") {
    if (!nodeIsLive(current)) break;
    if ("rotation" in current) {
      const part = readRotation(current as SceneNode);
      if (part == null) break;
      total += part;
    }
    current = current.parent;
  }
  while (total > 180) total -= 360;
  while (total < -180) total += 360;
  return total;
}

/**
 * Видимые размеры мастера.
 * KV_Trail1 — это фрейм 1920×1080, повёрнутый на −90° (сам или родителем): на холсте он 1080×1920.
 * Чужой выступ ребёнка размер кадра не подменяет.
 */
export function visualSize(node: SceneNode): { width: number; height: number } {
  const rotation = readRotation(node);
  if (rotation == null) return { width: 0, height: 0 };
  try {
    const ownTurned = Math.abs(Math.round(rotation / 90)) % 2 === 1;
    const own = ownTurned ? { width: node.height, height: node.width } : { width: node.width, height: node.height };
    const box = "absoluteBoundingBox" in node ? node.absoluteBoundingBox : null;
    if (box && box.width > 0.5 && box.height > 0.5) {
      const swapped = Math.abs(box.width - node.height) <= 1.5 && Math.abs(box.height - node.width) <= 1.5;
      const same = Math.abs(box.width - node.width) <= 1.5 && Math.abs(box.height - node.height) <= 1.5;
      if (swapped && !same) return { width: box.width, height: box.height };
    }
    return own;
  } catch {
    return { width: 0, height: 0 };
  }
}

/** Рамка слоя в координатах кадра, с учётом поворотов. Снятый слой не измеряем. */
export function boxOf(node: SceneNode, frame: FrameNode): { x: number; y: number; w: number; h: number } {
  if (!nodeIsLive(node) || !nodeIsLive(frame)) return EMPTY_BOX;
  try {
    const box = node.absoluteBoundingBox;
    const origin = frame.absoluteTransform;
    if (!box) return { x: node.x, y: node.y, w: node.width, h: node.height };
    return { x: box.x - origin[0][2], y: box.y - origin[1][2], w: box.width, h: box.height };
  } catch {
    return EMPTY_BOX;
  }
}

/** Рамка того, что реально нарисовано (у текста — по буквам, а не по ширине блока). */
export function renderBoxOf(node: SceneNode, frame: FrameNode): { x: number; y: number; w: number; h: number } {
  if (!nodeIsLive(node) || !nodeIsLive(frame)) return EMPTY_BOX;
  try {
    const box = "absoluteRenderBounds" in node ? node.absoluteRenderBounds : null;
    if (!box) return boxOf(node, frame);
    const origin = frame.absoluteTransform;
    return { x: box.x - origin[0][2], y: box.y - origin[1][2], w: box.width, h: box.height };
  } catch {
    return boxOf(node, frame);
  }
}

/** Сдвигает слой так, чтобы левый верхний угол его рамки встал в (x, y) кадра. */
export function moveBoxTo(node: SceneNode, frame: FrameNode, x: number, y: number): void {
  if (!nodeIsLive(node) || !nodeIsLive(frame)) return;
  try {
    const now = boxOf(node, frame);
    node.x += x - now.x;
    node.y += y - now.y;
  } catch {
    // id уже снят, пока кадр двигался
  }
}

/**
 * Повёрнутый кадр пересобирается в ровный того же вида: размеры по холсту,
 * слои и градиент фона остаются на своих местах. Иначе ширина и высота кадра перепутаны.
 */
export function flattenRotation(frame: FrameNode): FrameNode {
  const rotation = readRotation(frame);
  if (rotation == null || Math.abs(rotation) < 0.01 || !nodeIsLive(frame)) return frame;
  let parent: (BaseNode & ChildrenMixin) | null;
  let bounds: Rect | null;
  let abs: Transform;
  try {
    parent = frame.parent;
    bounds = frame.absoluteBoundingBox;
    abs = frame.absoluteTransform;
  } catch {
    return frame;
  }
  if (!parent || !bounds || !nodeIsLive(frame)) return frame;
  const flat = figma.createFrame();
  parent.appendChild(flat);
  flat.name = frame.name;
  flat.resizeWithoutConstraints(Math.max(1, bounds.width), Math.max(1, bounds.height));
  const parentAbs: Matrix = "absoluteTransform" in parent && nodeIsLive(parent) ? (parent as FrameNode).absoluteTransform : [[1, 0, 0], [0, 1, 0]];
  const local = mul(inv(parentAbs), [[1, 0, bounds.x], [0, 1, bounds.y]]);
  flat.x = local[0][2];
  flat.y = local[1][2];
  flat.clipsContent = frame.clipsContent;
  flat.effects = frame.effects;
  // Новые нормированные координаты → старые нормированные: градиент смотрит туда же, куда на холсте.
  const toOld = mul(
    [[1 / Math.max(1, frame.width), 0, 0], [0, 1 / Math.max(1, frame.height), 0]],
    mul(inv(abs), [[bounds.width, 0, bounds.x], [0, bounds.height, bounds.y]]),
  );
  flat.fills = (frame.fills === figma.mixed ? [] : frame.fills).map((paint) => {
    if (paint.type === "GRADIENT_LINEAR" || paint.type === "GRADIENT_RADIAL" || paint.type === "GRADIENT_ANGULAR" || paint.type === "GRADIENT_DIAMOND") {
      return { ...paint, gradientTransform: mul(paint.gradientTransform, toOld) };
    }
    return paint;
  });
  for (const child of [...frame.children]) {
    if (!nodeIsLive(child)) continue;
    let t: Transform;
    try {
      t = child.absoluteTransform;
    } catch {
      continue;
    }
    if (!nodeIsLive(child)) continue;
    try {
      flat.appendChild(child);
      if (!nodeIsLive(child)) continue;
      child.relativeTransform = [
        [t[0][0], t[0][1], t[0][2] - bounds.x],
        [t[1][0], t[1][1], t[1][2] - bounds.y],
      ];
    } catch {
      // Родитель уже отпустил ребёнка: группу без детей Figma снимает сама.
    }
  }
  if (nodeIsLive(frame)) frame.remove();
  return flat;
}

/** Сердечко из блока логотипа KV_Trail1. Это отдельный знак справа, а не часть логотипа. */
export function isLogoMark(name: string): boolean {
  return /heart/i.test(name);
}

/**
 * Копия мастера готовится к вёрстке:
 * поворот запекается, группа «Logo» с сердечком разбирается на знак и логотип,
 * двойные пробелы в заголовке схлопываются.
 */
export function prepareCopy(frame: FrameNode): FrameNode {
  if (!nodeIsLive(frame)) return frame;
  const flat = flattenRotation(frame);
  if (!nodeIsLive(flat)) return flat;
  for (const child of [...flat.children]) {
    if (!nodeIsLive(child)) continue;
    if (child.type !== "GROUP" || roleFromName(child.name) !== "logo") continue;
    if (!child.children.some((inner) => nodeIsLive(inner) && isLogoMark(inner.name))) continue;
    try {
      figma.ungroup(child);
    } catch {
      // Группа уже снята, пока разбирали логотип.
    }
  }
  collapseDoubleSpaces(flat);
  return flat;
}

/** Двойные пробелы в любом тексте кадра. Вызывать после подмены шрифта: иначе Figma не даёт править символы. */
export function collapseDoubleSpaces(frame: FrameNode): void {
  if (!nodeIsLive(frame)) return;
  const nodes = frame.findAll((node) => node.type === "TEXT") as TextNode[];
  for (const node of nodes) collapseSpaces(node);
}

function collapseSpaces(node: TextNode): void {
  try {
    const text = node.characters;
    for (let index = text.length - 1; index > 0; index -= 1) {
      if (text[index] === " " && text[index - 1] === " ") node.deleteCharacters(index, index + 1);
    }
  } catch {
    // Шрифт мастера не загрузился — оставляем как есть, проверка покажет двойной пробел.
  }
}
