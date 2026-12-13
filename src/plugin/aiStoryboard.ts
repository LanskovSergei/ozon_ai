import { BRAND_COLORS } from "../shared/brand";
import {
  AI_FILM,
  AI_MOTION_FRAME,
  stillFailure,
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
  missingKey = false,
  failure = "",
): FrameNode[] {
  const files = filesFor(format, campaign, contractor);
  const delivery = files[0];
  const stem = layerNameFor(files);
  const shots = AI_FILM.shots.map((shot) => drawShot(format, shot, stem, delivery.filename, stills.get(shot.index) ?? [], missingKey, failure));
  return [wrapMotionStage(shots), drawShotList(stem, delivery.filename, missingKey)];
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

function drawShot(format: FormatSpec, shot: AiShot, stem: string, deliveryFile: string, layers: readonly PlacedLayer[], missingKey: boolean, failure: string): FrameNode {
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
  else paintNeedKey(frame, missingKey, failure);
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

function paintNeedKey(frame: FrameNode, missingKey: boolean, failure: string): void {
  const text = figma.createText();
  text.name = "still-status";
  text.fontName = uiFont("Regular");
  text.characters = missingKey ? AI_STILL_NEED_KEY : stillFailure(failure);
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

function drawShotList(stem: string, deliveryFile: string, missingKey: boolean): FrameNode {
  const frame = figma.createFrame();
  figma.currentPage.appendChild(frame);
  frame.resize(960, 2680);
  frame.clipsContent = true;
  frame.name = `${stem}_shotlist`;
  frame.fills = [{ type: "SOLID", color: rgb(ROOM) }];
  frame.setPluginData("pack", "shotlist");
  frame.setPluginData("deliveryFile", deliveryFile);
  placeText(frame, "shot-list", shotListText(deliveryFile, AI_FILM, missingKey), {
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
  bar.clipsContent = true;
  bar.fills = [{ type: "SOLID", color: rgb(AI_SUBTITLE_BAR) }];
  parent.appendChild(bar);
  const label = placeSubtitle(bar, text);
  const padX = 28;
  const padY = 12;
  bar.resize(Math.max(4, Math.ceil(label.width + padX * 2)), Math.max(4, Math.ceil(label.height + padY * 2)));
  bar.cornerRadius = Math.round(bar.height / 2);
  label.x = Math.round((bar.width - label.width) / 2);
  label.y = Math.round((bar.height - label.height) / 2);
  bar.x = Math.round((AI_FILM.width - bar.width) / 2);
  const bandTop = AI_FILM.height - AI_SUBTITLE_BAR_H;
  bar.y = Math.max(bandTop, Math.min(bandTop + Math.round((AI_SUBTITLE_BAR_H - bar.height) / 2), AI_FILM.height - bar.height - 16));
  if (role) bar.setPluginData("anim", role);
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

/** Две строки, если реплика длинная: плашка обнимает текст, как в референсах, и не растягивается на кадр. */
function subtitleLines(characters: string): string {
  const clean = characters.replace(/\s+/g, " ").trim();
  const words = clean.split(" ");
  if (clean.length <= 32 || words.length < 4) return clean;
  let best = 1;
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i += 1) {
    const diff = Math.abs(words.slice(0, i).join(" ").length - words.slice(i).join(" ").length);
    if (diff < bestDiff) {
      bestDiff = diff;
      best = i;
    }
  }
  return `${words.slice(0, best).join(" ")}\n${words.slice(best).join(" ")}`;
}

function placeSubtitle(bar: FrameNode, characters: string): TextNode {
  const lines = subtitleLines(characters).split("\n");
  const maxWidth = AI_FILM.width - 80 - 56;
  let size = 32;
  const measure = (line: string, fontSize: number) => {
    const probe = figma.createText();
    probe.fontName = uiFont("Bold");
    probe.fontSize = fontSize;
    probe.characters = line || " ";
    probe.textAutoResize = "WIDTH_AND_HEIGHT";
    const width = probe.width;
    probe.remove();
    return width;
  };
  while (size > 20 && lines.some((line) => measure(line, size) > maxWidth)) size -= 1;
  const text = figma.createText();
  text.name = "subtitle";
  text.fontName = uiFont("Bold");
  text.fontSize = size;
  text.characters = lines.join("\n");
  text.fills = [{ type: "SOLID", color: WHITE }];
  text.textAlignHorizontal = "CENTER";
  text.textAutoResize = "WIDTH_AND_HEIGHT";
  text.lineHeight = { unit: "PERCENT", value: 110 };
  bar.appendChild(text);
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
