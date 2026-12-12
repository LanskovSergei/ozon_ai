import { BRAND_COLORS } from "../shared/brand";
import {
  AI_FILM,
  shotFrameName,
  shotListText,
  shotSubtitle,
  type AiShot,
} from "../shared/aiFilm";
import { filesFor, layerNameFor } from "../shared/naming";
import type { FormatSpec } from "../shared/types";
import { fitText, uiFont } from "./fonts";

const WHITE: RGB = { r: 1, g: 1, b: 1 };

export function buildAiStoryboard(format: FormatSpec, campaign: string, contractor: string): FrameNode[] {
  const files = filesFor(format, campaign, contractor);
  const delivery = files[0];
  const stem = layerNameFor(files);
  const frames = AI_FILM.shots.map((shot) => drawShot(format, shot, stem, delivery.filename));
  frames.push(drawShotList(stem, delivery.filename));
  return frames;
}

function drawShot(format: FormatSpec, shot: AiShot, stem: string, deliveryFile: string): FrameNode {
  const width = format.widthPx;
  const height = format.heightPx;
  const sx = width / AI_FILM.width;
  const sy = height / AI_FILM.height;
  const scale = Math.min(sx, sy);
  const light = shot.index === 1 || shot.index === 3;
  const frame = figma.createFrame();
  figma.currentPage.appendChild(frame);
  frame.resize(width, height);
  frame.clipsContent = true;
  frame.name = shotFrameName(stem, shot);
  frame.fills = [{ type: "SOLID", color: rgb(background(shot.index)) }];
  frame.exportSettings = [{ format: "PNG", contentsOnly: true, suffix: "" }];
  frame.setPluginData("pack", "frame");
  frame.setPluginData("formatId", format.id);
  frame.setPluginData("mode", "storyboard");
  frame.setPluginData("sourceMaster", "ai-brief");
  frame.setPluginData("hasArt", "1");
  frame.setPluginData("layerName", frame.name);
  frame.setPluginData("deliveryFile", deliveryFile);
  frame.setPluginData("shot", String(shot.index));
  frame.setPluginData("durationSec", String(shot.durationSec));
  frame.setPluginData("angle", shot.angle);
  frame.setPluginData("prompt", shot.prompt);
  frame.setPluginData("spec", JSON.stringify({
    id: format.id,
    channel: format.channel,
    title: format.title,
    widthPx: format.widthPx,
    heightPx: format.heightPx,
    safePx: format.safePx,
    disclaimer: "omit",
    sizeLabel: format.sizeLabel,
  }));

  const ink = light ? rgb(BRAND_COLORS.blueDark) : WHITE;
  paintBeat(frame, shot, sx, sy);
  placeText(frame, "shot-time", `${String(shot.index).padStart(2, "0")} · ${shot.durationSec.toFixed(1)} с · ${shot.angle}`, {
    x: n(72, sx),
    y: n(64, sy),
    width: width - n(144, sx),
    maxHeight: n(72, sy),
    size: n(42, scale),
    min: 16,
    color: ink,
    bold: true,
  });
  placeText(frame, "action", shot.action, {
    x: n(72, sx),
    y: n(160, sy),
    width: width - n(144, sx),
    maxHeight: n(220, sy),
    size: n(40, scale),
    min: 16,
    color: ink,
  });
  placeText(frame, "shot-prompt", `Промпт для видеомодели (+ героиня и стиль из сценария): ${shot.prompt}`, {
    x: n(72, sx),
    y: n(1320, sy),
    width: width - n(144, sx),
    maxHeight: n(200, sy),
    size: n(22, scale),
    min: 12,
    color: light ? rgb(BRAND_COLORS.blue) : rgb(BRAND_COLORS.blueCalm),
  });

  const bar = figma.createRectangle();
  bar.name = "subtitle-bar";
  bar.resize(width - n(96, sx), n(250, sy));
  bar.cornerRadius = n(28, scale);
  bar.fills = [{ type: "SOLID", color: light ? rgb(BRAND_COLORS.blue) : WHITE }];
  frame.appendChild(bar);
  bar.x = n(48, sx);
  bar.y = height - n(310, sy);
  const subtitle = shotSubtitle(shot);
  bar.visible = subtitle.length > 0;
  placeText(frame, "subtitle", subtitle || " ", {
    x: n(80, sx),
    y: height - n(286, sy),
    width: width - n(160, sx),
    maxHeight: n(210, sy),
    size: n(40, scale),
    min: 16,
    color: light ? WHITE : rgb(BRAND_COLORS.blueDark),
    bold: true,
    align: "CENTER",
  });
  return frame;
}

function drawShotList(stem: string, deliveryFile: string): FrameNode {
  const frame = figma.createFrame();
  figma.currentPage.appendChild(frame);
  frame.resize(840, 1920);
  frame.clipsContent = true;
  frame.name = `${stem}_shotlist`;
  frame.fills = [{ type: "SOLID", color: rgb(BRAND_COLORS.blueCalm) }];
  frame.setPluginData("pack", "shotlist");
  frame.setPluginData("deliveryFile", deliveryFile);
  placeText(frame, "shot-list", shotListText(deliveryFile), {
    x: 48,
    y: 48,
    width: 744,
    maxHeight: 1824,
    size: 28,
    min: 14,
    color: rgb(BRAND_COLORS.blueDark),
  });
  return frame;
}

function paintBeat(frame: FrameNode, shot: AiShot, sx: number, sy: number): void {
  const ox = n(140, sx);
  const oy = n(420, sy);
  if (shot.index === 1) paintHome(frame, ox, oy, sx, sy);
  else if (shot.index === 2) paintWand(frame, ox, oy, sx, sy);
  else if (shot.index === 3) paintDome(frame, ox, oy, sx, sy);
  else if (shot.index === 4) paintShield(frame, ox, oy, sx, sy);
  else paintLockup(frame, shot.lockup ?? "Ozon Банк", sx, sy);
}

function paintHome(frame: FrameNode, ox: number, oy: number, sx: number, sy: number): void {
  rect(frame, "пол", ox, oy + n(520, sy), n(800, sx), n(36, sy), rgb(BRAND_COLORS.blueSoft), n(8, sx));
  figure(frame, ox + n(40, sx), oy, sx, sy);
  cash(frame, ox + n(420, sx), oy + n(340, sy), sx, sy);
}

function paintWand(frame: FrameNode, ox: number, oy: number, sx: number, sy: number): void {
  // Крупный план: рука и палочка, без фигуры.
  rect(frame, "рука", ox + n(120, sx), oy + n(260, sy), n(360, sx), n(170, sy), rgb(BRAND_COLORS.blueLight), n(80, sx));
  const wand = rect(frame, "палочка", ox + n(420, sx), oy + n(40, sy), n(30, sx), n(380, sy), rgb(BRAND_COLORS.magenta), n(12, sx));
  wand.rotation = -38;
  ellipse(frame, "искра", ox + n(620, sx), oy + n(20, sy), n(48, sx), n(48, sy), rgb(BRAND_COLORS.greenLight));
  ellipse(frame, "искра", ox + n(700, sx), oy + n(110, sy), n(30, sx), n(30, sy), rgb(BRAND_COLORS.magentaLight));
}

function paintDome(frame: FrameNode, ox: number, oy: number, sx: number, sy: number): void {
  // Нижний ракурс: купол растёт над героиней и купюрами.
  ring(frame, "купол", ox + n(40, sx), oy + n(20, sy), n(720, sx), n(560, sy), rgb(BRAND_COLORS.blue), n(16, sx));
  figure(frame, ox + n(180, sx), oy + n(120, sy), sx, sy);
  cash(frame, ox + n(460, sx), oy + n(400, sy), sx, sy);
}

function paintShield(frame: FrameNode, ox: number, oy: number, sx: number, sy: number): void {
  ring(frame, "купол", ox + n(80, sx), oy + n(40, sy), n(640, sx), n(500, sy), rgb(BRAND_COLORS.blueLight), n(18, sx));
  figure(frame, ox + n(220, sx), oy + n(100, sy), sx, sy);
  bolt(frame, ox + n(20, sx), oy + n(30, sy), 28, sx, sy);
  bolt(frame, ox + n(620, sx), oy + n(10, sy), -36, sx, sy);
  bubble(frame, ox + n(30, sx), oy + n(280, sy), sx, sy);
  bubble(frame, ox + n(650, sx), oy + n(240, sy), sx, sy);
  bubble(frame, ox + n(600, sx), oy + n(420, sy), sx, sy);
}

function paintLockup(frame: FrameNode, lockup: string, sx: number, sy: number): void {
  ellipse(frame, "лицо", n(390, sx), n(460, sy), n(300, sx), n(300, sy), rgb(BRAND_COLORS.blueLight));
  ellipse(frame, "глаз", n(470, sx), n(560, sy), n(36, sx), n(36, sy), WHITE);
  ellipse(frame, "глаз", n(580, sx), n(560, sy), n(36, sx), n(36, sy), WHITE);
  const smile = figma.createEllipse();
  smile.name = "улыбка";
  smile.resize(n(120, sx), n(70, sy));
  smile.fills = [];
  smile.strokes = [{ type: "SOLID", color: WHITE }];
  smile.strokeWeight = Math.max(4, n(10, sx));
  smile.strokeAlign = "CENTER";
  frame.appendChild(smile);
  smile.x = n(480, sx);
  smile.y = n(620, sy);
  // Место логотипа: белый, по левому краю (брендбук). В ролике это файл логотипа, не генерация.
  placeText(frame, "lockup", `${lockup} — логотип файлом`, {
    x: n(96, sx),
    y: n(860, sy),
    width: frame.width - n(192, sx),
    maxHeight: n(220, sy),
    size: n(72, Math.min(sx, sy)),
    min: 24,
    color: WHITE,
    bold: true,
    align: "LEFT",
  });
}

function figure(frame: FrameNode, x: number, y: number, sx: number, sy: number): void {
  ellipse(frame, "голова", x + n(70, sx), y, n(180, sx), n(180, sy), rgb(BRAND_COLORS.blue));
  rect(frame, "фигура", x + n(40, sx), y + n(160, sy), n(240, sx), n(340, sy), rgb(BRAND_COLORS.blue), n(80, sx));
}

function cash(frame: FrameNode, x: number, y: number, sx: number, sy: number): void {
  for (let index = 0; index < 5; index += 1) {
    rect(
      frame,
      "купюра",
      x,
      y - n(index * 26, sy),
      n(250, sx),
      n(64, sy),
      rgb(index % 2 === 0 ? BRAND_COLORS.green : BRAND_COLORS.greenLight),
      n(8, sx),
    );
  }
}

function bolt(frame: FrameNode, x: number, y: number, rotation: number, sx: number, sy: number): void {
  const node = rect(frame, "молния", x, y, n(28, sx), n(180, sy), rgb(BRAND_COLORS.greenLight), n(8, sx));
  node.rotation = rotation;
}

function bubble(frame: FrameNode, x: number, y: number, sx: number, sy: number): void {
  rect(frame, "сообщение", x, y, n(150, sx), n(84, sy), rgb(BRAND_COLORS.magenta), n(24, sx));
}

function rect(
  parent: FrameNode,
  name: string,
  x: number,
  y: number,
  width: number,
  height: number,
  color: RGB,
  radius: number,
): RectangleNode {
  const node = figma.createRectangle();
  node.name = name;
  node.resize(Math.max(1, width), Math.max(1, height));
  node.cornerRadius = radius;
  node.fills = [{ type: "SOLID", color }];
  parent.appendChild(node);
  node.x = x;
  node.y = y;
  return node;
}

function ellipse(
  parent: FrameNode,
  name: string,
  x: number,
  y: number,
  width: number,
  height: number,
  color: RGB,
): EllipseNode {
  const node = figma.createEllipse();
  node.name = name;
  node.resize(Math.max(1, width), Math.max(1, height));
  node.fills = [{ type: "SOLID", color }];
  parent.appendChild(node);
  node.x = x;
  node.y = y;
  return node;
}

function ring(
  parent: FrameNode,
  name: string,
  x: number,
  y: number,
  width: number,
  height: number,
  color: RGB,
  weight: number,
): EllipseNode {
  const node = figma.createEllipse();
  node.name = name;
  node.resize(Math.max(1, width), Math.max(1, height));
  node.fills = [];
  node.strokes = [{ type: "SOLID", color }];
  node.strokeWeight = Math.max(2, weight);
  node.strokeAlign = "CENTER";
  parent.appendChild(node);
  node.x = x;
  node.y = y;
  return node;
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

/** Брендбук: без тёмных и неоновых кадров. Светлый дом, фирменный синий снаружи купола и в пэкшоте. */
function background(index: number): string {
  if (index === 1 || index === 3) return BRAND_COLORS.blueCalm;
  if (index === 4) return BRAND_COLORS.blueLight;
  return BRAND_COLORS.blue;
}

function rgb(hex: string): RGB {
  const raw = hex.replace("#", "");
  return {
    r: Number.parseInt(raw.slice(0, 2), 16) / 255,
    g: Number.parseInt(raw.slice(2, 4), 16) / 255,
    b: Number.parseInt(raw.slice(4, 6), 16) / 255,
  };
}

function n(value: number, scale: number): number {
  return Math.round(value * scale);
}
