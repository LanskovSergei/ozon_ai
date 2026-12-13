import type { AiSettings } from "../shared/ai";
import { AI_FILM, AI_STILL_RATIO, filmStillCacheKey, fullPrompt } from "../shared/aiFilm";
import { requestStill } from "./bridge";

const cache = new Map<string, Uint8Array>();

export interface FilmStillRun {
  hashes: Map<number, string>;
  needKey: boolean;
  ready: number;
  stopped: boolean;
}

/** Пять стиллов на сессию. Повторный клик с тем же шотом берёт уже полученный кадр. */
export async function loadFilmStills(
  settings: AiSettings,
  log: (text: string) => void,
  cancelled: () => boolean,
): Promise<FilmStillRun> {
  const hashes = new Map<number, string>();
  const total = AI_FILM.shots.length;
  if (!settings.apiKey.trim()) return { hashes, needKey: true, ready: 0, stopped: false };
  log(`AI-ролик: Nano Banana собирает ${total} кадров 9:16. Это может занять время.`);
  let needKey = false;
  for (const shot of AI_FILM.shots) {
    if (cancelled()) return { hashes, needKey, ready: hashes.size, stopped: true };
    const prompt = fullPrompt(shot);
    const key = filmStillCacheKey(shot.index, prompt, settings.model, settings.size, settings.apiMode);
    const cached = cache.get(key);
    if (cached) {
      log(`AI-ролик, шот ${shot.index} из ${total}: кадр уже есть, повторно не запрашиваю.`);
      const hash = placeHash(cached, log, shot.index, total);
      if (hash) hashes.set(shot.index, hash);
      else {
        cache.delete(key);
        needKey = true;
      }
      continue;
    }
    log(`AI-ролик, шот ${shot.index} из ${total}: Nano Banana рисует кадр…`);
    try {
      const bytes = copyBytes(await requestStill({ prompt, ratio: AI_STILL_RATIO, settings }));
      cache.set(key, bytes);
      const hash = placeHash(bytes, log, shot.index, total);
      if (hash) {
        hashes.set(shot.index, hash);
        log(`AI-ролик, шот ${shot.index} из ${total}: кадр готов.`);
      } else {
        cache.delete(key);
        needKey = true;
      }
    } catch (error) {
      needKey = true;
      const text = scrub(error instanceof Error ? error.message : String(error), settings.apiKey);
      log(`AI-ролик, шот ${shot.index} из ${total}: кадр не собрался (${text}).`);
    }
    if (cancelled()) return { hashes, needKey, ready: hashes.size, stopped: true };
  }
  return { hashes, needKey, ready: hashes.size, stopped: false };
}

function placeHash(bytes: Uint8Array, log: (text: string) => void, index: number, total: number): string | null {
  try {
    return figma.createImage(bytes).hash;
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    log(`AI-ролик, шот ${index} из ${total}: кадр не собрался (${text}).`);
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
