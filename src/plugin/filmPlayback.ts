import { BRAND_COLORS } from "../shared/brand";
import {
  AI_WORDMARK,
  afterTimeoutMs,
  filmAnimClips,
  filmById,
  logoClearBox,
  shotOpacityKeys,
  type AnimKey,
  type AnimProperty,
} from "../shared/aiFilm";
import { isFallbackMasterName, isLayoutDiagram, contractorMasterKind } from "../shared/masters";
import { roleFromName } from "../shared/roles";
import { paintShotSubtitle } from "./aiStoryboard";
import { isLogoMark, nodeIsLive } from "./frameTools";
import { skipMissingNode } from "../shared/liveNode";
import { contain, fitText, loadTreeFonts, uiFont } from "./fonts";

const CUT: Transition = { type: "DISSOLVE", easing: { type: "LINEAR" }, duration: 0 };

/**
 * Шоты на одном таймлайне верхнего кадра.
 * Склейка — короткий переход opacity. Слои с ролью `anim` получают сдвиг, масштаб и прозрачность.
 * Последний шот не гаснет. Длительность таймлайна равна сумме шотов.
 */
export function applyFilmMotion(stage: FrameNode, shots: FrameNode[]): string | null {
  const ordered = shots
    .filter((frame) => nodeIsLive(frame) && frame.getPluginData("pack") === "frame" && frame.getPluginData("shot"))
    .sort((a, b) => Number(a.getPluginData("shot")) - Number(b.getPluginData("shot")));
  if (ordered.length === 0) return "нет шотов ролика";
  let cursor = 0;
  const spans = ordered.map((frame, index) => {
    const raw = Number(frame.getPluginData("durationSec"));
    const duration = Number.isFinite(raw) && raw > 0 ? raw : 0;
    const start = Math.round(cursor * 1000) / 1000;
    cursor += duration;
    return { frame, start, duration, last: index === ordered.length - 1 };
  });
  const total = Math.round(cursor * 1000) / 1000;
  if (!(total > 0)) return "длительность ролика не задана";
  try {
    const early = stage.timelines[0];
    if (early) stage.setTimelineDuration(early.id, total);
    else {
      writeOpacity(ordered[0], [{ t: 0, value: 1 }]);
      const created = stage.timelines[0] ?? ordered[0].timelines[0];
      const host = stage.timelines[0] ? stage : ordered[0];
      if (created) host.setTimelineDuration(created.id, total);
    }
    for (const span of spans) {
      const keys = shotOpacityKeys(span.start, span.duration, total, span.last);
      writeOpacity(span.frame, keys);
    }
    const owner = stage.timelines[0] ? stage : ordered[0];
    const timeline = owner.timelines[0];
    if (!timeline) return "у кадра нет таймлайна Motion";
    owner.setTimelineDuration(timeline.id, total);
    writeAnimClips(stage);
    stage.setPluginData("motion", "animatic");
    stage.setPluginData("durationSec", String(total));
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

/** Один кадр DOOH: тот же таймлайн Motion, картинка держится всю длительность ролика. */
export function applyHoldTimeline(frame: FrameNode, durationSec: number): string | null {
  const duration = Math.round(durationSec * 1000) / 1000;
  if (!(duration > 0)) return "длительность ролика не задана";
  try {
    writeOpacity(frame, [{ t: 0, value: 1 }]);
    const timeline = frame.timelines[0];
    if (!timeline) return "у кадра нет таймлайна Motion";
    frame.setTimelineDuration(timeline.id, duration);
    frame.setPluginData("motion", "hold");
    frame.setPluginData("durationSec", String(duration));
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

/** Если ключи Motion не записались, шоты снова становятся соседними кадрами прототипа. */
export function releaseFilmStage(stage: FrameNode, shots: FrameNode[]): void {
  const parent = stage.parent;
  if (!parent || !("appendChild" in parent)) return;
  let x = stage.x;
  const y = stage.y;
  for (const shot of shots) {
    if (shot.removed) continue;
    clearMotionTree(shot);
    paintShotSubtitle(shot);
    parent.appendChild(shot);
    shot.x = x;
    shot.y = y;
    x += shot.width + 80;
  }
  if (!stage.removed) stage.remove();
}

function writeOpacity(node: SceneNode, keys: ReadonlyArray<{ t: number; value: number; ease?: AnimKey["ease"] }>): void {
  writeFloat(node, "OPACITY", keys.map((key) => ({
    t: key.t,
    value: key.value,
    ease: key.ease ?? "HOLD",
  })));
}

function writeAnimClips(stage: FrameNode): void {
  const clips = new Map(filmAnimClips(filmById(stage.getPluginData("film"))).map((clip) => [clip.role, clip]));
  if (!nodeIsLive(stage)) return;
  const tagged = stage.findAll((node) => nodeIsLive(node) && node.getPluginData("anim").length > 0);
  for (const node of tagged) {
    if (!nodeIsLive(node)) continue;
    try {
      const clip = clips.get(node.getPluginData("anim"));
      if (!clip) continue;
      for (const item of clip.tracks) {
        if (!nodeIsLive(node)) break;
        writeFloat(node, item.property, item.keys);
      }
    } catch {
      // Слой ролика уже снят — остальные дорожки остаются.
    }
  }
}

function writeFloat(node: SceneNode, property: AnimProperty, keys: readonly AnimKey[]): void {
  if (!nodeIsLive(node)) return;
  const first = keys[0];
  if (!first) return;
  if (property === "OPACITY" && "opacity" in node) node.opacity = first.value;
  node.applyManualKeyframeTrack(
    { type: "PROPERTY", name: property },
    {
      baseValue: { type: "FLOAT", value: first.value },
      keyframes: keys.map((key) => ({
        timelinePosition: key.t,
        easing: { type: key.ease },
        value: { type: "FLOAT", value: key.value },
      })),
    },
  );
}

const MOTION_PROPS: AnimProperty[] = ["OPACITY", "TRANSLATION_X", "TRANSLATION_Y", "SCALE_X", "SCALE_Y", "ROTATION"];

function clearMotionTree(node: SceneNode): void {
  if (!nodeIsLive(node)) return;
  for (const name of MOTION_PROPS) {
    try {
      node.removeManualKeyframeTrack({ type: "PROPERTY", name });
    } catch {
      // дорожки могло не появиться
    }
  }
  if ("opacity" in node) node.opacity = 1;
  if ("children" in node && nodeIsLive(node)) {
    for (const child of [...node.children]) {
      if (nodeIsLive(child)) clearMotionTree(child);
    }
  }
}

/**
 * Прототип ролика: после паузы, равной длительности шота, кадр сменяется следующим.
 * На последнем кадре реакции нет — показ останавливается.
 * documentAccess dynamic-page: reactions только через setReactionsAsync.
 */
export async function linkFilmPrototype(frames: FrameNode[]): Promise<string | null> {
  const ordered = frames
    .filter((frame) => nodeIsLive(frame) && frame.getPluginData("pack") === "frame" && frame.getPluginData("shot"))
    .sort((a, b) => Number(a.getPluginData("shot")) - Number(b.getPluginData("shot")));
  if (ordered.length === 0) return null;
  try {
    for (let index = 0; index < ordered.length - 1; index += 1) {
      const wait = afterTimeoutMs(Number(ordered[index].getPluginData("durationSec")));
      const jump: Action = {
        type: "NODE",
        destinationId: ordered[index + 1].id,
        navigation: "NAVIGATE",
        transition: CUT,
      };
      await ordered[index].setReactionsAsync([
        { trigger: { type: "AFTER_TIMEOUT", timeout: wait }, action: jump, actions: [jump] },
      ]);
    }
    await ordered[ordered.length - 1].setReactionsAsync([]);
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

/** Первая точка потока на странице — первый шот, чтобы Present без выделения начал ролик. */
export async function markFilmStart(page: PageNode, first: FrameNode): Promise<string | null> {
  try {
    const kept: Array<{ nodeId: string; name: string }> = [];
    for (const point of page.flowStartingPoints) {
      if (point.nodeId === first.id) continue;
      const node = await figma.getNodeByIdAsync(point.nodeId);
      if (skipMissingNode(point.nodeId, node ? { removed: node.removed } : null)) continue;
      kept.push({ nodeId: point.nodeId, name: point.name });
    }
    page.flowStartingPoints = [{ nodeId: first.id, name: "AI-ролик" }, ...kept];
    return null;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

export async function placeClosingLogo(frame: FrameNode): Promise<"image" | "vector" | "wordmark"> {
  const found = await findClosingLogo();
  if (found?.kind === "image") {
    const box = logoClearBox(frame.width, frame.height, found.w / found.h);
    const lockup = makeLockup(frame, box);
    const rect = figma.createRectangle();
    rect.name = "логотип";
    rect.resize(Math.max(1, box.w), Math.max(1, box.h));
    rect.fills = [{ type: "IMAGE", imageHash: found.hash, scaleMode: "FIT" }];
    lockup.appendChild(rect);
    rect.x = 0;
    rect.y = 0;
    frame.setPluginData("logo", "image");
    return "image";
  }
  if (found?.kind === "vector") {
    let copy: SceneNode | null = null;
    let lockup: FrameNode | null = null;
    try {
      await loadTreeFonts([found.node]);
      copy = found.node.type === "COMPONENT" ? found.node.createInstance() : found.node.clone();
      frame.appendChild(copy);
      stripHearts(copy);
      if (copy.width < 1 || copy.height < 1) throw new Error("пустой логотип");
      const box = logoClearBox(frame.width, frame.height, copy.width / Math.max(1, copy.height));
      lockup = makeLockup(frame, box);
      lockup.appendChild(copy);
      contain(copy, { x: 0, y: 0, w: box.w, h: box.h });
      frame.setPluginData("logo", "vector");
      return "vector";
    } catch {
      copy?.remove();
      lockup?.remove();
    }
  }
  const box = logoClearBox(frame.width, frame.height, 4);
  const lockup = makeLockup(frame, box);
  lockup.name = AI_WORDMARK;
  const text = figma.createText();
  text.name = AI_WORDMARK;
  text.fontName = uiFont("Bold");
  text.characters = AI_WORDMARK;
  text.fills = [{ type: "SOLID", color: inkOn(frame) }];
  lockup.appendChild(text);
  text.x = 0;
  text.y = 0;
  fitText(text, Math.max(4, box.w), Math.max(4, box.h), Math.max(24, Math.round(box.h * 0.72)), 24);
  text.textAlignHorizontal = "LEFT";
  text.y = Math.max(0, (lockup.height - text.height) / 2);
  frame.setPluginData("logo", "wordmark");
  return "wordmark";
}

function makeLockup(frame: FrameNode, box: { x: number; y: number; w: number; h: number }): FrameNode {
  const lockup = figma.createFrame();
  lockup.name = "логотип";
  lockup.resize(Math.max(1, box.w), Math.max(1, box.h));
  lockup.fills = [];
  lockup.clipsContent = true;
  frame.appendChild(lockup);
  lockup.x = box.x;
  lockup.y = box.y;
  lockup.setPluginData("anim", "logo");
  tagLogo(lockup);
  return lockup;
}

/** Синее поле — белое слово. Светлое поле — синее слово. Нового знака нет. */
function inkOn(frame: FrameNode): RGB {
  const fills = frame.fills;
  if (fills !== figma.mixed && Array.isArray(fills)) {
    const paint = fills.find((item): item is SolidPaint => item.type === "SOLID" && item.visible !== false);
    if (paint && paint.color.b > 0.8 && paint.color.r < 0.25 && paint.color.g < 0.6) return { r: 1, g: 1, b: 1 };
  }
  return hexColor(BRAND_COLORS.blue);
}

function hexColor(hex: string): RGB {
  const raw = hex.replace("#", "");
  return {
    r: Number.parseInt(raw.slice(0, 2), 16) / 255,
    g: Number.parseInt(raw.slice(2, 4), 16) / 255,
    b: Number.parseInt(raw.slice(4, 6), 16) / 255,
  };
}

function tagLogo(node: SceneNode): void {
  node.setPluginData("slot", "logo");
  node.setPluginData("slotW", String(Math.round(node.width)));
  node.setPluginData("slotH", String(Math.round(node.height)));
}

interface ImageLogo {
  kind: "image";
  hash: string;
  w: number;
  h: number;
}

interface VectorLogo {
  kind: "vector";
  node: SceneNode;
}

/** Картинка знака важнее вектора. Вектор берётся только если он уже есть в файле — новый знак не рисуется. */
async function findClosingLogo(): Promise<ImageLogo | VectorLogo | null> {
  let image: ImageLogo | null = null;
  let imageArea = Infinity;
  let vector: SceneNode | null = null;
  let vectorArea = Infinity;
  for (const page of figma.root.children) {
    if (page.type !== "PAGE") continue;
    await page.loadAsync();
    const named = page.findAll((node) => logoRoot(node));
    for (const node of named) {
      const picture = smallestImage(node);
      if (picture) {
        const area = picture.w * picture.h;
        if (area < imageArea) {
          imageArea = area;
          image = { kind: "image", hash: picture.hash, w: picture.w, h: picture.h };
        }
        continue;
      }
      if (!containsVector(node) || node.width < 1 || node.height < 1) continue;
      const area = node.width * node.height;
      if (area < vectorArea) {
        vectorArea = area;
        vector = node;
      }
    }
  }
  if (image) return image;
  if (vector) return { kind: "vector", node: vector };
  return null;
}

function logoRoot(node: SceneNode): boolean {
  if (isLogoMark(node.name) || contractorMasterKind(node.name)) return false;
  if (blockedContext(node)) return false;
  return roleFromName(node.name) === "logo";
}

/** Свои кадры, схема сетки и черновик — не источник знака. Мастер KV_Trail при этом обыскивается. */
function blockedContext(node: BaseNode): boolean {
  let current: BaseNode | null = node;
  while (current && current.type !== "PAGE" && current.type !== "DOCUMENT") {
    if ("getPluginData" in current && current.getPluginData("pack")) return true;
    if ("name" in current && (isLayoutDiagram(current.name) || isFallbackMasterName(current.name))) return true;
    current = current.parent;
  }
  return false;
}

function directImageHash(node: SceneNode): string | null {
  if (!("fills" in node) || !Array.isArray(node.fills)) return null;
  for (const paint of node.fills) {
    if (paint.type === "IMAGE" && paint.visible !== false && paint.imageHash) return paint.imageHash;
  }
  return null;
}

function smallestImage(node: SceneNode): { hash: string; w: number; h: number } | null {
  let best: { hash: string; w: number; h: number } | null = null;
  const visit = (current: SceneNode, skipHeart: boolean) => {
    if (skipHeart && isLogoMark(current.name)) return;
    const hash = directImageHash(current);
    if (hash && current.width > 1 && current.height > 1) {
      const area = current.width * current.height;
      if (!best || area < best.w * best.h) best = { hash, w: current.width, h: current.height };
    }
    if ("children" in current) {
      for (const child of current.children) visit(child, true);
    }
  };
  visit(node, false);
  return best;
}

function containsVector(node: SceneNode): boolean {
  if (node.type === "VECTOR" || node.type === "BOOLEAN_OPERATION") return true;
  if (!("children" in node)) return false;
  return node.children.some((child) => !isLogoMark(child.name) && containsVector(child));
}

function stripHearts(node: SceneNode): void {
  if (!("children" in node) || node.type === "INSTANCE") return;
  for (const child of [...node.children]) {
    if (isLogoMark(child.name)) child.remove();
    else stripHearts(child);
  }
}
