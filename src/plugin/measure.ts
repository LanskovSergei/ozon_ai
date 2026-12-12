/** Доля кадра под текстом без дисклеймера и 18+. Рамка текста — по отрисованным буквам, не по ширине блока. */
export function textShareOf(frame: FrameNode): number {
  let area = 0;
  for (const node of frame.findAll((child) => child.type === "TEXT" && child.visible)) {
    const text = node as TextNode;
    if (text.name === "age-mark" || text.name === "disclaimer-text") continue;
    if (insideLegal(text)) continue;
    const bounds = text.absoluteRenderBounds;
    area += bounds ? bounds.width * bounds.height : Math.max(0, text.width) * Math.max(0, text.height);
  }
  return area / Math.max(1, frame.width * frame.height);
}

function insideLegal(node: SceneNode): boolean {
  let current: BaseNode | null = node;
  while (current && current.type !== "PAGE" && current.type !== "DOCUMENT") {
    if ("getPluginData" in current && current.getPluginData("slot") === "disclaimer") return true;
    current = current.parent;
  }
  return false;
}
