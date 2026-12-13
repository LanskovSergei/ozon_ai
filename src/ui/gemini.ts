import type { AiSettings } from "../shared/ai";

const PROMPT = [
  "This image is an advertising key visual placed on a larger canvas. The sharp region is the original artwork;",
  "the blurred regions around it are placeholders. Repaint ONLY the blurred placeholder regions so that the background",
  "of the original (gradient, colours, lighting, abstract shapes) continues seamlessly to the canvas edges.",
  "Keep the sharp original region exactly as it is: do not move, resize, redraw or restyle any object, text, digit or logo in it.",
  "Do not add any new text, letters, logos, watermarks, people or objects.",
  "Output a single image that fills the whole canvas, with no borders or frames.",
].join(" ");

interface FoundImage {
  data: string;
  mime: string;
}

export async function outpaintImage(raw: unknown, ratio: string, settings: AiSettings): Promise<Uint8Array> {
  const bytes = asBytes(raw);
  if (!bytes) throw new Error("не удалось прочитать изображение");
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const srcUrl = URL.createObjectURL(new Blob([copy], { type: "image/png" }));
  try {
    const src = await loadImage(srcUrl);
    const parts = ratio.split(":");
    const aspect = Number(parts[0]) / Number(parts[1]);
    const longSide = Math.min(4096, Math.max(2048, Math.round(512 * Math.max(aspect, 1 / aspect))));
    const width = aspect >= 1 ? longSide : Math.round(longSide * aspect);
    const height = aspect >= 1 ? Math.round(longSide / aspect) : longSide;

    const fit = Math.min(width / src.width, height / src.height);
    const fittedW = src.width * fit;
    const fittedH = src.height * fit;
    const anchor = settings.anchor === "start" ? 0 : settings.anchor === "end" ? 1 : 0.5;
    const originX = (width - fittedW) * anchor;
    const originY = (height - fittedH) * anchor;

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("нет холста");
    const cover = Math.max(width / src.width, height / src.height) * 1.15;
    context.filter = `blur(${Math.round(longSide / 40)}px)`;
    context.drawImage(
      src,
      (width - src.width * cover) / 2,
      (height - src.height * cover) / 2,
      src.width * cover,
      src.height * cover,
    );
    context.filter = "none";
    context.drawImage(src, originX, originY, fittedW, fittedH);
    const encoded = canvas.toDataURL("image/jpeg", 0.95).split(",")[1];
    if (!encoded) throw new Error("не удалось подготовить кадр");

    const prompt = PROMPT + (settings.extra ? ` Additional requirement: ${settings.extra}` : "");
    const generated = await callModel(settings, prompt, ratio, encoded);
    const image = await loadImage(`data:${generated.mime};base64,${generated.data}`);
    const scale = Math.min(1, 4096 / Math.max(image.width, image.height));
    const outW = Math.max(1, Math.round(image.width * scale));
    const outH = Math.max(1, Math.round(image.height * scale));
    const result = document.createElement("canvas");
    result.width = outW;
    result.height = outH;
    const out = result.getContext("2d");
    if (!out) throw new Error("нет холста");
    out.drawImage(image, 0, 0, outW, outH);

    if (settings.keep) {
      const pixelX = originX / width * outW;
      const pixelY = originY / height * outH;
      const pixelW = fittedW / width * outW;
      const pixelH = fittedH / height * outH;
      const overlay = document.createElement("canvas");
      overlay.width = Math.max(1, Math.round(pixelW));
      overlay.height = Math.max(1, Math.round(pixelH));
      const paint = overlay.getContext("2d");
      if (!paint) throw new Error("нет холста");
      paint.drawImage(src, 0, 0, overlay.width, overlay.height);
      paint.globalCompositeOperation = "destination-in";
      const edge = 2;
      const fadeX = Math.min(0.2, (outW * 0.03) / overlay.width);
      const fadeY = Math.min(0.2, (outH * 0.03) / overlay.height);
      const horizontal = paint.createLinearGradient(0, 0, overlay.width, 0);
      horizontal.addColorStop(0, pixelX > edge ? "rgba(0,0,0,0)" : "#000");
      horizontal.addColorStop(fadeX, "#000");
      horizontal.addColorStop(1 - fadeX, "#000");
      horizontal.addColorStop(1, pixelX + pixelW < outW - edge ? "rgba(0,0,0,0)" : "#000");
      paint.fillStyle = horizontal;
      paint.fillRect(0, 0, overlay.width, overlay.height);
      const vertical = paint.createLinearGradient(0, 0, 0, overlay.height);
      vertical.addColorStop(0, pixelY > edge ? "rgba(0,0,0,0)" : "#000");
      vertical.addColorStop(fadeY, "#000");
      vertical.addColorStop(1 - fadeY, "#000");
      vertical.addColorStop(1, pixelY + pixelH < outH - edge ? "rgba(0,0,0,0)" : "#000");
      paint.fillStyle = vertical;
      paint.fillRect(0, 0, overlay.width, overlay.height);
      out.drawImage(overlay, pixelX, pixelY, pixelW, pixelH);
    }

    const blob = await new Promise<Blob | null>((resolve) => result.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("не удалось собрать изображение");
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    URL.revokeObjectURL(srcUrl);
  }
}

function asBytes(value: unknown): Uint8Array | null {
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (Array.isArray(value) && value.every((item) => typeof item === "number")) return new Uint8Array(value);
  return null;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("не удалось прочитать изображение"));
    image.src = src;
  });
}

/** Текстовый кадр 9:16. reference — плоский оригинал, с которого модель снимает один план. */
export async function generateStill(
  prompt: string,
  ratio: string,
  settings: AiSettings,
  reference?: Uint8Array,
): Promise<Uint8Array> {
  const encoded = reference ? bytesToBase64(reference) : undefined;
  const generated = await callModel(settings, prompt, ratio, encoded);
  if (generated.mime === "image/png" || generated.mime === "image/jpeg") return decodeBase64(generated.data);
  return rasterize(generated);
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x2000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

async function rasterize(image: FoundImage): Promise<Uint8Array> {
  const loaded = await loadImage(`data:${image.mime};base64,${image.data}`);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, loaded.width);
  canvas.height = Math.max(1, loaded.height);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("нет холста");
  context.drawImage(loaded, 0, 0);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("не удалось собрать изображение");
  return new Uint8Array(await blob.arrayBuffer());
}

function decodeBase64(data: string): Uint8Array {
  const clean = data.replace(/\s+/g, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  if (bytes.length < 32) throw new Error("пустой ответ модели");
  return bytes;
}

const waiting = new Map<number, { resolve: (image: FoundImage) => void; reject: (error: Error) => void }>();
let fetchSeq = 0;

/** Ответ основного потока. Ключ в этот текст не попадает: его вырезает code.ts до отправки. */
export function settleGeminiFetch(id: number, error?: string, data?: string, mime?: string): void {
  const pending = waiting.get(id);
  if (!pending) return;
  waiting.delete(id);
  if (error || !data) pending.reject(new Error(error || "пустой ответ модели"));
  else pending.resolve({ data, mime: mime || "image/png" });
}

function callModel(settings: AiSettings, prompt: string, ratio: string, imageBase64?: string): Promise<FoundImage> {
  const id = ++fetchSeq;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      waiting.delete(id);
      reject(new Error("таймаут запроса"));
    }, 250000);
    waiting.set(id, {
      resolve: (image) => {
        clearTimeout(timer);
        resolve(image);
      },
      reject: (error) => {
        clearTimeout(timer);
        reject(error);
      },
    });
    parent.postMessage({ pluginMessage: { type: "gemini-fetch", id, prompt, ratio, settings, imageBase64 } }, "*");
  });
}
