import { buildGeometryReport, type GeomFrame, type GeomNode, type GeometryReport } from "../shared/geometryReport";
import { boxOf, nodeIsLive, renderBoxOf } from "./frameTools";
import { PAGE_NAME } from "./generate";
import { smallestGlyph } from "./qa";

const ROUND = (value: number) => Math.round(value * 10) / 10;

function lineHeightOf(node: TextNode): string {
  const value = node.lineHeight;
  if (value === figma.mixed) return "mixed";
  if (value.unit === "AUTO") return "auto";
  return `${value.value}${value.unit === "PERCENT" ? "%" : "px"}`;
}

function lineCount(node: TextNode): number | undefined {
  const value = node.lineHeight;
  if (value === figma.mixed || node.fontSize === figma.mixed) return undefined;
  const step = value.unit === "PIXELS" ? value.value : node.fontSize * (value.unit === "PERCENT" ? value.value / 100 : 1.2);
  if (step <= 0) return undefined;
  return Math.max(1, Math.round(node.height / step));
}

function fillMode(node: SceneNode): string | undefined {
  if (!("fills" in node) || !Array.isArray(node.fills)) return undefined;
  const image = node.fills.find((fill) => fill.type === "IMAGE" && fill.visible !== false);
  return image && image.type === "IMAGE" ? image.scaleMode : undefined;
}

function walk(node: SceneNode, frame: FrameNode, depth: number): GeomNode {
  if (!nodeIsLive(node) || !nodeIsLive(frame)) {
    return { name: "снят", type: "removed", x: 0, y: 0, w: 0, h: 0 };
  }
  const box = boxOf(node, frame);
  const drawn = renderBoxOf(node, frame);
  const item: GeomNode = {
    name: node.name,
    type: node.type,
    x: ROUND(box.x),
    y: ROUND(box.y),
    w: ROUND(box.w),
    h: ROUND(box.h),
  };
  try {
    if ("rotation" in node && Math.abs(node.rotation) > 0.05) item.rot = ROUND(node.rotation);
  } catch {
    return item;
  }
  if (!nodeIsLive(node)) return item;
  if (!node.visible) item.vis = false;
  if ("clipsContent" in node && node.clipsContent) item.clips = true;
  if (Math.abs(drawn.x - box.x) > 0.5 || Math.abs(drawn.y - box.y) > 0.5 || Math.abs(drawn.w - box.w) > 0.5 || Math.abs(drawn.h - box.h) > 0.5) {
    item.render = [ROUND(drawn.x), ROUND(drawn.y), ROUND(drawn.w), ROUND(drawn.h)];
  }
  const fill = fillMode(node);
  if (fill) item.fill = fill;
  if (node.type === "TEXT") {
    const font = node.fontName === figma.mixed ? null : node.fontName;
    if (font) item.font = `${font.family} ${font.style}`;
    if (node.fontSize !== figma.mixed) item.size = ROUND(node.fontSize);
    item.lh = lineHeightOf(node);
    item.chars = node.characters.length;
    item.textH = ROUND(node.height);
    const lines = lineCount(node);
    if (lines) item.lines = lines;
    const slot = node.getPluginData("slot") || node.name;
    if (slot === "disclaimer" || node.name === "disclaimer-text") item.glyph = ROUND(smallestGlyph(node, "н"));
    if (node.name === "age-mark") item.glyph = ROUND(smallestGlyph(node, "18"));
  }
  if (!nodeIsLive(node)) return item;
  const children = "children" in node ? node.children.filter((child) => nodeIsLive(child)) : [];
  if (depth > 0 && children.length > 0) {
    item.children = children.map((child) => walk(child, frame, depth - 1));
  } else if (children.length > 0) {
    item.children = [{ name: `…${children.length}`, type: "omitted", x: 0, y: 0, w: 0, h: 0 }];
  }
  return item;
}

function frameOf(node: FrameNode, id?: string): GeomFrame {
  if (!nodeIsLive(node)) return { id, name: "снят", w: 0, h: 0, layers: [] };
  let rot: number | undefined;
  try {
    rot = Math.abs(node.rotation) > 0.05 ? ROUND(node.rotation) : undefined;
  } catch {
    rot = undefined;
  }
  return {
    id,
    name: node.name,
    w: ROUND(node.width),
    h: ROUND(node.height),
    rot,
    clips: node.clipsContent,
    layers: node.children.filter((child) => nodeIsLive(child)).map((child) => walk(child, node, 5)),
  };
}

/** Мастера KV_Trail / KV_Trail1 и собранные кадры. Без пикселей и без ключа. */
export async function collectGeometry(): Promise<GeometryReport> {
  const masters: GeomFrame[] = [];
  for (const page of figma.root.children) {
    if (page.type !== "PAGE") continue;
    await page.loadAsync();
    for (const node of page.findAll((child) => child.type === "FRAME" && (child.name === "KV_Trail" || child.name === "KV_Trail1"))) {
      masters.push(frameOf(node as FrameNode));
    }
  }
  const resize = figma.root.children.find((node) => node.type === "PAGE" && node.name === PAGE_NAME);
  const frames: GeomFrame[] = [];
  if (resize && resize.type === "PAGE") {
    await resize.loadAsync();
    const built = resize.findAll((node) => node.type === "FRAME" && node.getPluginData("pack") === "frame") as FrameNode[];
    for (const frame of built) {
      let id = frame.name;
      try {
        id = (JSON.parse(frame.getPluginData("spec")) as { id?: string }).id || frame.name;
      } catch {
        id = frame.name;
      }
      frames.push(frameOf(frame, id));
    }
  }
  return buildGeometryReport({ masters, frames });
}
