import {
  buildFilmImageRequest,
  describeThrown,
  explainGeminiFailure,
  filmImageChoice,
  FILM_IMAGE_MODELS,
  formatApiError,
  readFilmImage,
  redactSecret,
  requestsFilmImages,
  seedanceApiRoot,
  withRouteNote,
  OPENROUTER_API_ROOT,
  type AiSettings,
} from "../shared/ai";

/** Сколько ждать одну картинку. Пять шотов идут по очереди, чтобы не плодить параллельные списания. */
export const filmImageLimits = {
  requestMs: 180000,
};

/**
 * Один кадр Seedream, Recraft или Flux. Запрос идёт из основного потока плагина.
 * Байты берутся из b64_json ответа OpenRouter. Чужое хранилище и редирект с него не качаются.
 */
export async function fetchFilmImage(
  settings: AiSettings,
  prompt: string,
  imageBase64: string,
  note: (text: string) => void,
  cancelled: () => boolean,
): Promise<Uint8Array> {
  if (cancelled()) throw new Error(shown(settings, "Сборка остановлена. Запрос не отправлен."));
  const choice = filmImageChoice(settings);
  const request = buildFilmImageRequest(settings, prompt, imageBase64);
  if (!request || !choice) {
    throw new Error(requestsFilmImages(settings)
      ? shown(settings, "Seedream, Recraft и Flux доступны на OpenRouter. Вставьте ключ с openrouter.ai (он начинается с sk-or-) в поле «Ключ Gemini». Запрос не отправлен.")
      : shown(settings, "Модель картинок не выбрана. Запрос не отправлен."));
  }
  const spec = FILM_IMAGE_MODELS[choice];
  note(`Запрос ушёл в ${spec.label} (${spec.model}).`);
  const payload = await postJson(settings, request);
  const image = readFilmImage(payload);
  if (!image) throw new Error(shown(settings, "в ответе нет картинки"));
  if (image.kind === "foreign") {
    throw new Error(shown(settings, "картинка пришла ссылкой не на openrouter.ai, плагин её не скачивает"));
  }
  if (image.kind === "bytes") return decodeImage(image.data, settings);
  return getImage(settings, image.url);
}

function shown(settings: AiSettings, detail: string): string {
  const choice = filmImageChoice(settings);
  const spec = choice ? FILM_IMAGE_MODELS[choice] : null;
  const head = spec ? `Запрос ушёл в ${spec.label} (${spec.model}).` : "Запрос картинки не отправлен.";
  const root = seedanceApiRoot(settings) ?? OPENROUTER_API_ROOT;
  const clean = withRouteNote(redactSecret(detail, settings.apiKey), root);
  const advice = explainGeminiFailure(clean);
  const text = advice && !`${head} ${clean}`.includes(advice) ? `${head} ${clean} ${advice}` : `${head} ${clean}`;
  return text.replace(/\s+/g, " ").trim().slice(0, 760);
}

async function postJson(settings: AiSettings, request: { url: string; headers: Record<string, string>; body: string }): Promise<unknown> {
  let response: Awaited<ReturnType<typeof fetch>>;
  let text: string;
  try {
    response = await withTimeout(
      fetch(request.url, { method: "POST", headers: request.headers, body: request.body }),
      filmImageLimits.requestMs,
      "таймаут: картинка не пришла",
    );
    text = await withTimeout(response.text(), filmImageLimits.requestMs, "таймаут: ответ с картинкой не дочитался");
  } catch (error) {
    throw new Error(shown(settings, networkText(error)));
  }
  if (!response.ok) throw new Error(shown(settings, formatApiError(response.status, text)));
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(shown(settings, `ответ не JSON (HTTP ${response.status})`));
  }
}

/** Только сам openrouter.ai. Редирект на чужое хранилище не идём. */
async function getImage(settings: AiSettings, url: string): Promise<Uint8Array> {
  let response: Awaited<ReturnType<typeof fetch>>;
  let bytes: Uint8Array;
  try {
    response = await withTimeout(
      fetch(url, {
        method: "GET",
        redirect: "manual",
        headers: { Authorization: `Bearer ${settings.apiKey.trim()}` },
      }),
      filmImageLimits.requestMs,
      "таймаут: картинка с openrouter.ai не скачалась",
    );
    if (response.status >= 300 && response.status < 400) {
      throw new Error("картинка отдаётся редиректом с openrouter.ai, плагин её не скачивает");
    }
    const buffer = await withTimeout(response.arrayBuffer(), filmImageLimits.requestMs, "таймаут: картинка не дочиталась");
    bytes = new Uint8Array(buffer);
  } catch (error) {
    throw new Error(shown(settings, networkText(error)));
  }
  if (!response.ok) throw new Error(shown(settings, formatApiError(response.status, bytesToText(bytes))));
  if (bytes.length < 32) throw new Error(shown(settings, "пустой ответ модели: картинка короче 32 байт"));
  return bytes;
}

function decodeImage(data: string, settings: AiSettings): Uint8Array {
  const clean = /\s/.test(data) ? data.replace(/\s+/g, "") : data;
  let bytes: Uint8Array;
  try {
    bytes = decodeBase64(clean);
  } catch (error) {
    throw new Error(shown(settings, `картинку не удалось прочитать: ${describeThrown(error) || "ошибка без текста"}`));
  }
  if (bytes.length < 32) throw new Error(shown(settings, "пустой ответ модели: картинка короче 32 байт"));
  return bytes;
}

const BASE64_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function decodeBase64(data: string): Uint8Array {
  const host = globalThis as { figma?: { base64Decode?: (value: string) => Uint8Array } };
  if (host.figma?.base64Decode) return host.figma.base64Decode(data);
  const clean = data.replace(/=+$/, "");
  const out: number[] = [];
  for (let index = 0; index < clean.length; index += 4) {
    const a = BASE64_ALPHABET.indexOf(clean[index] ?? "");
    const b = BASE64_ALPHABET.indexOf(clean[index + 1] ?? "");
    const c = BASE64_ALPHABET.indexOf(clean[index + 2] ?? "");
    const d = BASE64_ALPHABET.indexOf(clean[index + 3] ?? "");
    if (a < 0 || b < 0) break;
    const value = (a << 18) | (b << 12) | ((c < 0 ? 0 : c) << 6) | (d < 0 ? 0 : d);
    out.push((value >> 16) & 255);
    if (c >= 0) out.push((value >> 8) & 255);
    if (d >= 0) out.push(value & 255);
  }
  return Uint8Array.from(out);
}

function bytesToText(bytes: Uint8Array): string {
  let text = "";
  const step = 0x8000;
  for (let index = 0; index < bytes.length; index += step) {
    text += String.fromCharCode(...bytes.subarray(index, index + step));
  }
  return text;
}

function networkText(error: unknown): string {
  const raw = describeThrown(error) || "ошибка без текста";
  return raw.includes("таймаут") || raw.includes("не скачивает") || raw.includes("редиректом") ? raw : `сеть: ${raw}`;
}

function withTimeout<T>(work: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(new Error(describeThrown(error) || message));
      },
    );
  });
}
