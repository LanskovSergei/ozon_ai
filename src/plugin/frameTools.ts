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

/** Видимые размеры мастера. KV_Trail1 — это фрейм 1920×1080, повёрнутый на −90°: на холсте он 1080×1920. */
export function visualSize(node: SceneNode): { width: number; height: number } {
  const turned = Math.abs(Math.round((("rotation" in node ? node.rotation : 0) || 0) / 90)) % 2 === 1;
  return turned ? { width: node.height, height: node.width } : { width: node.width, height: node.height };
}

/** Рамка слоя в координатах кадра, с учётом поворотов. */
export function boxOf(node: SceneNode, frame: FrameNode): { x: number; y: number; w: number; h: number } {
  const box = node.absoluteBoundingBox;
  const origin = frame.absoluteTransform;
  if (!box) return { x: node.x, y: node.y, w: node.width, h: node.height };
  return { x: box.x - origin[0][2], y: box.y - origin[1][2], w: box.width, h: box.height };
}

/** Рамка того, что реально нарисовано (у текста — по буквам, а не по ширине блока). */
export function renderBoxOf(node: SceneNode, frame: FrameNode): { x: number; y: number; w: number; h: number } {
  const box = "absoluteRenderBounds" in node ? node.absoluteRenderBounds : null;
  if (!box) return boxOf(node, frame);
  const origin = frame.absoluteTransform;
  return { x: box.x - origin[0][2], y: box.y - origin[1][2], w: box.width, h: box.height };
}

/** Сдвигает слой так, чтобы левый верхний угол его рамки встал в (x, y) кадра. */
export function moveBoxTo(node: SceneNode, frame: FrameNode, x: number, y: number): void {
  const now = boxOf(node, frame);
  node.x += x - now.x;
  node.y += y - now.y;
}

/**
 * Повёрнутый кадр пересобирается в ровный того же вида: размеры по холсту,
 * слои и градиент фона остаются на своих местах. Иначе ширина и высота кадра перепутаны.
 */
export function flattenRotation(frame: FrameNode): FrameNode {
  if (Math.abs(frame.rotation) < 0.01) return frame;
  const parent = frame.parent;
  const bounds = frame.absoluteBoundingBox;
  if (!parent || !bounds) return frame;
  const abs = frame.absoluteTransform;
  const flat = figma.createFrame();
  parent.appendChild(flat);
  flat.name = frame.name;
  flat.resizeWithoutConstraints(Math.max(1, bounds.width), Math.max(1, bounds.height));
  const parentAbs: Matrix = "absoluteTransform" in parent ? (parent as FrameNode).absoluteTransform : [[1, 0, 0], [0, 1, 0]];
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
    const t = child.absoluteTransform;
    flat.appendChild(child);
    child.relativeTransform = [
      [t[0][0], t[0][1], t[0][2] - bounds.x],
      [t[1][0], t[1][1], t[1][2] - bounds.y],
    ];
  }
  frame.remove();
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
  const flat = flattenRotation(frame);
  for (const child of [...flat.children]) {
    if (child.type !== "GROUP" || roleFromName(child.name) !== "logo") continue;
    if (!child.children.some((inner) => isLogoMark(inner.name))) continue;
    figma.ungroup(child);
  }
  collapseDoubleSpaces(flat);
  return flat;
}

/** Двойные пробелы в любом тексте кадра. Вызывать после подмены шрифта: иначе Figma не даёт править символы. */
export function collapseDoubleSpaces(frame: FrameNode): void {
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
