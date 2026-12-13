import type { AiSettings } from "../shared/ai";
import {
  AI_FILM,
  AI_STILL_RATIO,
  PARALLAX_BATCH,
  depthLayers,
  filmStillCacheKey,
  fullPrompt,
  layerPrompt,
} from "../shared/aiFilm";
import type { PlacedLayer } from "./aiStoryboard";
import { requestStill } from "./bridge";

const cache = new Map<string, Uint8Array>();

export interface FilmStillRun {
  hashes: Map<number, PlacedLayer[]>;
  needKey: boolean;
  ready: number;
  stopped: boolean;
  /** Первая причина, почему слой не пришёл. Пусто, если кадры есть или ключ не задан. */
  failure: string;
}

interface Take {
  bytes: Uint8Array | null;
  quota: boolean;
  failure: string;
}

/**
 * Слои 2.5D на сессию. Сначала общий кадр, затем планы пачками не больше трёх.
 * Повторный клик с тем же промптом берёт уже полученный PNG и в Gemini не ходит.
 */
export async function loadFilmStills(
  settings: AiSettings,
  log: (text: string) => void,
  cancelled: () => boolean,
): Promise<FilmStillRun> {
  const hashes = new Map<number, PlacedLayer[]>();
  const total = AI_FILM.shots.length;
  if (!settings.apiKey.trim()) return { hashes, needKey: true, ready: 0, stopped: false, failure: "" };
  const jobs = AI_FILM.shots.reduce((sum, shot) => {
    const layers = depthLayers(shot);
    return sum + layers.length + (layers.some((layer) => layer.kind === "rgba") ? 1 : 0);
  }, 0);
  log(`AI-ролик: Nano Banana собирает ${jobs} изображений 9:16, не больше ${PARALLAX_BATCH} за раз. Это может занять время.`);
  let quota = false;
  let failure = "";
  const noteFailure = (text: string) => {
    if (!failure && text.trim()) failure = text.trim();
  };
  for (const shot of AI_FILM.shots) {
    if (cancelled()) return { hashes, needKey: false, ready: hashes.size, stopped: true, failure };
    const layers = depthLayers(shot);
    const split = layers.some((layer) => layer.kind === "rgba");
    let reference: Uint8Array | null = null;
    if (split) {
      const got = await take(shot.index, "ref", fullPrompt(shot), null, settings, log, shot.index, total);
      if (got.quota) {
        quota = true;
        log("Квота Gemini: остальные слои не запрашиваю. Что уже есть — остаётся в кэше.");
        break;
      }
      reference = got.bytes;
      if (got.failure) noteFailure(got.failure);
      if (!reference) continue;
    }
    const placed: PlacedLayer[] = [];
    const queue = [...layers];
    while (queue.length > 0 && !quota) {
      if (cancelled()) return { hashes, needKey: false, ready: hashes.size, stopped: true, failure };
      const batch = queue.splice(0, PARALLAX_BATCH);
      const results = await Promise.all(batch.map(async (layer) => {
        const got = await take(shot.index, layer.id, layerPrompt(layer), reference, settings, log, shot.index, total);
        if (got.failure) noteFailure(got.failure);
        return { layer, got };
      }));
      for (const { layer, got } of results) {
        if (got.quota) quota = true;
        if (!got.bytes) continue;
        const hash = placeHash(got.bytes, log, shot.index, total, layer.id);
        if (hash) placed.push({ id: layer.id, hash });
        else cache.delete(filmStillCacheKey(shot.index, layer.id, layerPrompt(layer), settings.model, settings.size, settings.apiMode));
      }
    }
    if (placed.length === 0 && reference && !quota) {
      const hash = placeHash(reference, log, shot.index, total, "L1");
      if (hash) {
        placed.push({ id: layers[0]?.id ?? "L1", hash });
        log(`AI-ролик, шот ${shot.index} из ${total}: планы не собрались, в кадре целый стилл одним дальним слоем.`);
      }
    }
    if (placed.length > 0) {
      hashes.set(shot.index, placed);
      log(`AI-ролик, шот ${shot.index} из ${total}: готово слоёв ${placed.length}.`);
    }
    if (quota) {
      log("Квота Gemini: остальные слои не запрашиваю. Что уже есть — остаётся в кэше.");
      break;
    }
    if (cancelled()) return { hashes, needKey: false, ready: hashes.size, stopped: true, failure };
  }
  return { hashes, needKey: false, ready: hashes.size, stopped: false, failure };
}

async function take(
  index: number,
  layerId: string,
  prompt: string,
  reference: Uint8Array | null,
  settings: AiSettings,
  log: (text: string) => void,
  shotIndex: number,
  total: number,
): Promise<Take> {
  const key = filmStillCacheKey(index, layerId, prompt, settings.model, settings.size, settings.apiMode);
  const cached = cache.get(key);
  const name = layerId === "ref" ? "общий кадр" : layerId;
  if (cached) {
    log(`AI-ролик, шот ${shotIndex} из ${total}, ${name}: уже есть, повторно не запрашиваю.`);
    return { bytes: cached, quota: false, failure: "" };
  }
  log(`AI-ролик, шот ${shotIndex} из ${total}, ${name}: Nano Banana рисует…`);
  try {
    const bytes = copyBytes(await requestStill({
      prompt,
      ratio: AI_STILL_RATIO,
      settings,
      reference: reference ?? undefined,
    }));
    cache.set(key, bytes);
    return { bytes, quota: false, failure: "" };
  } catch (error) {
    const text = scrub(error instanceof Error ? error.message : String(error), settings.apiKey);
    log(`AI-ролик, шот ${shotIndex} из ${total}, ${layerId === "ref" ? "общий кадр" : layerId}: не собрался (${text}).`);
    return { bytes: null, quota: /HTTP 429\b|HTTP 503\b|RESOURCE_EXHAUSTED/.test(text), failure: text };
  }
}

function placeHash(bytes: Uint8Array, log: (text: string) => void, index: number, total: number, layerId: string): string | null {
  try {
    return figma.createImage(bytes).hash;
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    log(`AI-ролик, шот ${index} из ${total}, ${layerId}: кадр не собрался (${text}).`);
    return null;
  }
}

function copyBytes(bytes: Uint8Array): Uint8Array {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy;
}

function scrub(text: string, apiKey: string): string {
  const secret = apiKey.trim();
  const clean = secret ? text.split(secret).join("…") : text;
  return clean.replace(/\s+/g, " ").slice(0, 180);
}
