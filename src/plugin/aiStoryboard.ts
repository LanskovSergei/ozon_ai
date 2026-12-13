import { BRAND_COLORS } from "../shared/brand";
import {
  AI_FILM,
  AI_MOTION_FRAME,
  AI_STILL_NEED_KEY,
  AI_SUBTITLE_BAR,
  AI_SUBTITLE_BAR_H,
  depthLayers,
  parallaxFrame,
  playableShotName,
  shotListText,
  shotSubtitle,
  stillRole,
  totalDurationSec,
  type AiShot,
} from "../shared/aiFilm";
import { filesFor, layerNameFor } from "../shared/naming";
import type { FormatSpec } from "../shared/types";
import { fitText, uiFont } from "./fonts";

const WHITE: RGB = { r: 1, g: 1, b: 1 };
/** Тёплый фон, если стилла нет. Картинку ролика плагин не рисует вектором. */
const ROOM = "#F6F1E8";

export interface PlacedLayer {
  id: string;
  hash: string;
}

export function buildAiStoryboard(
  format: FormatSpec,
  campaign: string,
  contractor: string,
  stills: ReadonlyMap<number, readonly PlacedLayer[]> = new Map(),
): FrameNode[] {
  const files = filesFor(format, campaign, contractor);
  const delivery = files[0];
  const stem = layerNameFor(files);
  const shots = AI_FILM.shots.map((shot) => drawShot(format, shot, stem, delivery.filename, stills.get(shot.index) ?? []));
  return [wrapMotionStage(shots), drawShotList(stem, delivery.filename)];
}

/** Шоты лежат в одном верхнем кадре: у него общий таймлайн Motion. Субтитры — поверх, по окнам реплик. */
function wrapMotionStage(shots: FrameNode[]): FrameNode {
  const stage = figma.createFrame();
  figma.currentPage.appendChild(stage);
  const width = shots[0]?.width ?? AI_FILM.width;
  const height = shots[0]?.height ?? AI_FILM.height;
  stage.resize(width, height);
  stage.clipsContent = true;
  stage.name = AI_MOTION_FRAME;
  stage.fills = [{ type: "SOLID", color: rgb(ROOM) }];
  stage.setPluginData("pack", "motion");
  stage.setPluginData("mode", "motion");
  stage.setPluginData("durationSec", String(totalDurationSec()));
  for (const shot of shots) {
    stage.appendChild(shot);
    shot.x = 0;
    shot.y = 0;
    shot.setPluginData("mode", "motion");
  }
  AI_FILM.cues.forEach((cue, index) => {
    makeSubtitleBar(stage, cue.text, `cue-${index + 1}`);
  });
  return stage;
}

function drawShot(format: FormatSpec, shot: AiShot, stem: string, deliveryFile: string, layers: readonly PlacedLayer[]): FrameNode {
  const width = AI_FILM.width;
  const height = AI_FILM.height;
  const subtitle = shotSubtitle(shot);
  const hasStill = layers.length > 0;
  const frame = figma.createFrame();
  figma.currentPage.appendChild(frame);
  frame.resize(width, height);
  frame.clipsContent = true;
  frame.name = playableShotName(stem, shot, subtitle);
  frame.fills = [{ type: "SOLID", color: rgb(background(shot.index, hasStill)) }];
  frame.exportSettings = [{ format: "PNG", contentsOnly: true, suffix: "" }];
  frame.setPluginData("pack", "frame");
  frame.setPluginData("formatId", format.id);
  frame.setPluginData("mode", "motion");
  frame.setPluginData("sourceMaster", "ai-brief");
  frame.setPluginData("hasArt", hasStill ? "1" : "0");
  frame.setPluginData("layerName", frame.name);
  frame.setPluginData("deliveryFile", deliveryFile);
  frame.setPluginData("shot", String(shot.index));
  frame.setPluginData("durationSec", String(shot.durationSec));
  frame.setPluginData("angle", shot.angle);
  frame.setPluginData("prompt", shot.prompt);
  frame.setPluginData("subtitle", subtitle);
  frame.setPluginData("spec", JSON.stringify({
    id: format.id,
    channel: format.channel,
    title: format.title,
    widthPx: width,
    heightPx: height,
    safePx: format.safePx,
    disclaimer: "omit",
    sizeLabel: format.sizeLabel,
    ageMark: false,
  }));
  if (hasStill) placeLayers(frame, layers, shot);
  else paintNeedKey(frame);
  return frame;
}

/** Запасной субтитр на шоте, если таймлайн Motion не записался и кадры стали прототипом. */
export function paintShotSubtitle(frame: FrameNode): void {
  if (frame.children.some((child) => child.name === "subtitle-bar")) return;
  const text = frame.getPluginData("subtitle");
  if (!text) return;
  makeSubtitleBar(frame, text);
}

/** Планы от дальнего к ближнему. Субтитры и логотип лежат выше: их добавляют после. */
function placeLayers(frame: FrameNode, placed: readonly PlacedLayer[], shot: AiShot): void {
  const box = parallaxFrame(AI_FILM.width, AI_FILM.height);
  const byId = new Map(placed.map((item) => [item.id, item.hash]));
  for (const layer of depthLayers(shot)) {
    const hash = byId.get(layer.id);
    if (!hash) continue;
    const node = figma.createRectangle();
    node.name = `слой ${layer.id} · ${layer.name}`;
    node.resize(box.w, box.h);
    node.fills = [{ type: "IMAGE", imageHash: hash, scaleMode: "FILL" }];
    frame.appendChild(node);
    node.x = box.x;
    node.y = box.y;
    node.setPluginData("anim", stillRole(shot.index, layer.id));
  }
}

function paintNeedKey(frame: FrameNode): void {
  const text = figma.createText();
  text.name = "still-status";
  text.fontName = uiFont("Regular");
  text.characters = AI_STILL_NEED_KEY;
  text.fills = [{ type: "SOLID", color: rgb(BRAND_COLORS.blueDark) }];
  text.textAutoResize = "WIDTH_AND_HEIGHT";
  text.textAlignHorizontal = "CENTER";
  frame.appendChild(text);
  const maxWidth = AI_FILM.width - 120;
  let size = 28;
  text.fontSize = size;
  while (size > 16 && text.width > maxWidth) {
    size -= 1;
    text.fontSize = size;
  }
  text.x = Math.round((frame.width - text.width) / 2);
  text.y = 720;
}

function drawShotList(stem: string, deliveryFile: string): FrameNode {
  const frame = figma.createFrame();
  figma.currentPage.appendChild(frame);
  frame.resize(960, 2680);
  frame.clipsContent = true;
  frame.name = `${stem}_shotlist`;
  frame.fills = [{ type: "SOLID", color: rgb(ROOM) }];
  frame.setPluginData("pack", "shotlist");
  frame.setPluginData("deliveryFile", deliveryFile);
  placeText(frame, "shot-list", shotListText(deliveryFile), {
    x: 48,
    y: 48,
    width: 864,
    maxHeight: 2580,
    size: 24,
    min: 13,
    color: rgb(BRAND_COLORS.blueDark),
  });
  return frame;
}

function makeSubtitleBar(parent: FrameNode, text: string, role?: string): FrameNode {
  const bar = figma.createFrame();
  bar.name = "subtitle-bar";
  bar.resize(AI_FILM.width, AI_SUBTITLE_BAR_H);
  bar.clipsContent = true;
  bar.fills = [{ type: "SOLID", color: rgb(AI_SUBTITLE_BAR) }];
  parent.appendChild(bar);
  bar.x = 0;
  bar.y = AI_FILM.height - AI_SUBTITLE_BAR_H;
  if (role) bar.setPluginData("anim", role);
  placeOneLine(bar, text);
  return bar;
}

function placeText(
  parent: FrameNode,
  name: string,
  characters: string,
  box: {
    x: number;
    y: number;
    width: number;
    maxHeight: number;
    size: number;
    min: number;
    color: RGB;
    bold?: boolean;
    align?: "LEFT" | "CENTER";
  },
): TextNode {
  const text = figma.createText();
  text.name = name;
  text.fontName = uiFont(box.bold ? "Bold" : "Regular");
  text.characters = characters;
  text.fills = [{ type: "SOLID", color: box.color }];
  text.textAlignHorizontal = box.align ?? "LEFT";
  parent.appendChild(text);
  text.x = box.x;
  text.y = box.y;
  const max = Math.max(box.min, Math.round(box.size));
  fitText(text, Math.max(4, box.width), Math.max(4, box.maxHeight), max, Math.min(box.min, max));
  if (box.align) text.textAlignHorizontal = box.align;
  return text;
}

function placeOneLine(bar: FrameNode, characters: string): TextNode {
  const text = figma.createText();
  text.name = "subtitle";
  text.fontName = uiFont("Bold");
  text.characters = characters;
  text.fills = [{ type: "SOLID", color: WHITE }];
  text.textAutoResize = "WIDTH_AND_HEIGHT";
  text.textAlignHorizontal = "CENTER";
  text.lineHeight = { unit: "PERCENT", value: 100 };
  bar.appendChild(text);
  const maxWidth = AI_FILM.width - 80;
  let size = 32;
  text.fontSize = size;
  while (size > 18 && text.width > maxWidth) {
    size -= 1;
    text.fontSize = size;
  }
  text.x = Math.round((bar.width - text.width) / 2);
  text.y = Math.round((bar.height - text.height) / 2);
  return text;
}

/** Комната — тёплый фон. Синее поле последнего кадра включается только вместе со стиллом: на нём белое слово. */
function background(index: number, hasStill: boolean): string {
  if (index === 5 && hasStill) return BRAND_COLORS.blue;
  return ROOM;
}

function rgb(hex: string): RGB {
  const raw = hex.replace("#", "");
  return {
    r: Number.parseInt(raw.slice(0, 2), 16) / 255,
    g: Number.parseInt(raw.slice(2, 4), 16) / 255,
    b: Number.parseInt(raw.slice(4, 6), 16) / 255,
  };
}
