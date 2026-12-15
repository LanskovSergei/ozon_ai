import {
  describeThrown,
  explainGeminiFailure,
  imageHostOf,
  isFatalGeminiFailure,
  isOpenRouterHost,
  OPENROUTER_ROUTE_NOTE,
  filmImageChoice,
  requestsPaidStills,
  resolveImageBaseUrl,
  type AiSettings,
} from "../shared/ai";
import {
  AI_FILM,
  AI_STILL_RATIO,
  PARALLAX_BATCH,
  depthLayers,
  filmStillCacheKey,
  fullPrompt,
  layerPrompt,
  stillReason,
} from "../shared/aiFilm";
import type { PluginToUi } from "../shared/messages";
import type { PlacedLayer } from "./aiStoryboard";
import { fetchGemini } from "./geminiHttp";

const cache = new Map<string, Uint8Array>();

export interface FilmStillRun {
  hashes: Map<number, PlacedLayer[]>;
  needKey: boolean;
  /** Сколько шотов получили хотя бы один слой. */
  ready: number;
  stopped: boolean;
  /**
   * Первая причина, почему слой не пришёл: место, текст Google и что сделать.
   * Пусто только в двух случаях: ключ не задан или все слои всех шотов на месте.
   */
  failure: string;
}

interface Take {
  bytes: Uint8Array | null;
  /** Ошибка повторится на каждом запросе: дальше не спрашиваем. */
  fatal: boolean;
  failure: string;
}

const STOP_ASKING = "AI-ролик: остальные изображения не запрашиваю — эта ошибка повторится на каждом запросе. Что уже пришло, остаётся в кэше до закрытия плагина.";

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
  // Галка выключена — даже сохранённый ключ не уходит в Gemini и OpenRouter.
  if (!settings.filmStills) return { hashes, needKey: false, ready: 0, stopped: false, failure: "" };
  // Seedream, Recraft и Flux рисуют свои пять кадров. Nano Banana в том же прогоне не вызывается.
  if (filmImageChoice(settings)) return { hashes, needKey: false, ready: 0, stopped: false, failure: "" };
  if (!requestsPaidStills(settings)) return { hashes, needKey: true, ready: 0, stopped: false, failure: "" };
  const jobs = AI_FILM.shots.reduce((sum, shot) => {
    const layers = depthLayers(shot);
    return sum + layers.length + (layers.some((layer) => layer.kind === "rgba") ? 1 : 0);
  }, 0);
  log(`AI-ролик: Nano Banana собирает ${jobs} изображений 9:16, не больше ${PARALLAX_BATCH} за раз. Это может занять время.`);
  /** Сколько изображений уже пришло: общие кадры и слои. Отказы сюда не входят. */
  let received = 0;
  const progress = () => {
    const message: PluginToUi = { type: "film-progress", done: received, total: jobs };
    figma.ui.postMessage(message);
  };
  progress();
  /** Ошибка, которая повторится на каждом запросе: дальше Gemini не спрашиваем. */
  let halted = false;
  let stopped = false;
  let failure = "";
  let wanted = 0;
  let placedTotal = 0;
  /** Последнее место, до которого дошла сборка. Нужен, если кадров нет, а причины никто не записал. */
  let stage = "подготовка первого запроса";
  const noteFailure = (where: string, text: string) => {
    if (!failure) failure = stillReason(where, text, explainGeminiFailure(text));
  };
  for (const shot of AI_FILM.shots) {
    const layers = depthLayers(shot);
    wanted += layers.length;
    if (halted || stopped) continue;
    if (cancelled()) {
      stopped = true;
      continue;
    }
    const shotName = `шот ${shot.index} из ${total}`;
    const split = layers.some((layer) => layer.kind === "rgba");
    let reference: Uint8Array | null = null;
    let referenceBase64: string | undefined;
    if (split) {
      stage = `${shotName}, общий кадр`;
      const got = await take(shot.index, "ref", fullPrompt(shot), undefined, settings, log, total);
      if (got.bytes) received += 1;
      progress();
      if (got.failure) noteFailure(stage, got.failure);
      if (got.fatal) halted = true;
      reference = got.bytes;
      if (!reference) continue;
      try {
        referenceBase64 = figma.base64Encode(reference);
      } catch (error) {
        const text = `общий кадр не удалось передать модели: ${describeThrown(error) || "ошибка без текста"}`;
        log(`AI-ролик, ${shotName}: слои не запрошены (${text}).`);
        noteFailure(stage, text);
        halted = true;
        continue;
      }
    }
    const placed: PlacedLayer[] = [];
    const queue = [...layers];
    while (queue.length > 0 && !halted && !stopped) {
      if (cancelled()) {
        stopped = true;
        break;
      }
      const batch = queue.splice(0, PARALLAX_BATCH);
      stage = `${shotName}, слои ${batch.map((layer) => layer.id).join(", ")}`;
      const results = await Promise.all(batch.map(async (layer) => ({
        layer,
        got: await take(shot.index, layer.id, layerPrompt(layer), referenceBase64, settings, log, total),
      })));
      for (const { layer, got } of results) {
        if (got.bytes) received += 1;
        const where = `${shotName}, слой ${layer.id}`;
        if (got.failure) noteFailure(where, got.failure);
        if (got.fatal) halted = true;
        if (!got.bytes) continue;
        const made = placeHash(got.bytes, log, shot.index, total, layer.id);
        if (made.hash) {
          placed.push({ id: layer.id, hash: made.hash });
        } else {
          // Figma не взяла картинку этого формата — следующие будут такими же, платные запросы дальше не нужны.
          noteFailure(where, made.failure);
          halted = true;
          cache.delete(filmStillCacheKey(shot.index, layer.id, layerPrompt(layer), `${settings.model}\n${resolveImageBaseUrl(settings)}`, settings.size, settings.apiMode));
        }
      }
      progress();
    }
    if (placed.length === 0 && reference) {
      const made = placeHash(reference, log, shot.index, total, "общий кадр");
      if (made.hash) {
        placed.push({ id: layers[0]?.id ?? "L1", hash: made.hash });
        log(`AI-ролик, шот ${shot.index} из ${total}: планы не собрались, в кадре целый стилл одним дальним слоем.`);
      } else {
        noteFailure(`${shotName}, общий кадр`, made.failure);
      }
    }
    if (placed.length > 0) {
      hashes.set(shot.index, placed);
      placedTotal += placed.length;
      log(`AI-ролик, шот ${shot.index} из ${total}: готово слоёв ${placed.length} из ${layers.length}.`);
    }
  }
  if (halted) log(STOP_ASKING);
  const ready = hashes.size;
  // Причина отказа Gemini уже стоит в журнале строкой выше. Остановку и страховку журнал получает здесь.
  let unlogged = "";
  if (stopped) {
    const note = `сборку остановили кнопкой «Стоп» на этапе «${stage}»`;
    unlogged = `${note.charAt(0).toUpperCase()}${note.slice(1)}.`;
    failure = failure ? `${failure} Затем ${note}.` : unlogged;
  }
  // Страховка: кадров не хватает, а причину никто не записал. Пустого места в статусе быть не должно.
  if (!failure && (ready < total || placedTotal < wanted)) {
    failure = `Причина не записана: сборка кадров остановилась на этапе «${stage}», шотов со слоями ${ready} из ${total}. Пришлите журнал с вкладки «Макет».`;
    unlogged = failure;
  }
  if (failure) {
    log(`AI-ролик: кадры пришли не все — шотов со слоями ${ready} из ${total}, слоёв ${placedTotal} из ${wanted}.${unlogged ? ` ${unlogged}` : ""}`);
  }
  return { hashes, needKey: false, ready, stopped, failure };
}

/**
 * Один запрос картинки. Идёт прямо из основного потока: fetch, разбор ответа и base64 — здесь же,
 * без пересылки мегабайтов в iframe UI и обратно. Любой отказ возвращается текстом, пустого текста не бывает.
 */
async function take(
  index: number,
  layerId: string,
  prompt: string,
  referenceBase64: string | undefined,
  settings: AiSettings,
  log: (text: string) => void,
  total: number,
): Promise<Take> {
  const route = resolveImageBaseUrl(settings);
  const key = filmStillCacheKey(index, layerId, prompt, `${settings.model}\n${route}`, settings.size, settings.apiMode);
  const cached = cache.get(key);
  const line = `AI-ролик, шот ${index} из ${total}, ${layerId === "ref" ? "общий кадр" : layerId}`;
  if (cached) {
    log(`${line}: уже есть, повторно не запрашиваю.`);
    return { bytes: cached, fatal: false, failure: "" };
  }
  const via = isOpenRouterHost(imageHostOf(route)) ? ` ${OPENROUTER_ROUTE_NOTE}` : "";
  log(`${line}: Nano Banana рисует…${via}`);
  try {
    const image = await fetchGemini(settings, prompt, AI_STILL_RATIO, referenceBase64, (text) => {
      log(`${line}: ${scrub(text, settings.apiKey)}`);
    });
    const bytes = decodeStill(image.data);
    cache.set(key, bytes);
    return { bytes, fatal: false, failure: "" };
  } catch (error) {
    const text = scrub(describeThrown(error), settings.apiKey) || "ошибка без текста";
    const hint = explainGeminiFailure(text);
    log(`${line}: не собрался (${text}).${hint ? ` ${hint}` : ""}`);
    return { bytes: null, fatal: isFatalGeminiFailure(text), failure: text };
  }
}

/** base64 из ответа Gemini в байты. figma.base64Decode есть в песочнице плагина, atob там нет. */
function decodeStill(data: string): Uint8Array {
  let bytes: Uint8Array;
  try {
    bytes = figma.base64Decode(/\s/.test(data) ? data.replace(/\s+/g, "") : data);
  } catch (error) {
    throw new Error(`Gemini прислал картинку, которую не удалось прочитать: ${describeThrown(error) || "ошибка без текста"}`);
  }
  if (bytes.length < 32) throw new Error("пустой ответ модели: картинка короче 32 байт");
  return bytes;
}

function placeHash(
  bytes: Uint8Array,
  log: (text: string) => void,
  index: number,
  total: number,
  layerName: string,
): { hash: string; failure: "" } | { hash: ""; failure: string } {
  try {
    return { hash: figma.createImage(bytes).hash, failure: "" };
  } catch (error) {
    const failure = `Figma не приняла картинку (${kindOf(bytes)}, ${bytes.length} байт): ${describeThrown(error) || "ошибка без текста"}`;
    log(`AI-ролик, шот ${index} из ${total}, ${layerName}: кадр не встал (${failure}).`);
    return { hash: "", failure };
  }
}

function kindOf(bytes: Uint8Array): string {
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "PNG";
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return "JPEG";
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46) return "GIF";
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) return "WEBP";
  return "неизвестный формат";
}

function scrub(text: string, apiKey: string): string {
  const secret = apiKey.trim();
  const clean = secret ? text.split(secret).join("…") : text;
  return clean.replace(/\s+/g, " ").trim().slice(0, 700);
}
