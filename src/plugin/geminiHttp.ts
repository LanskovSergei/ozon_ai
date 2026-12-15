import {
  apiModeLabel,
  buildGeminiRequest,
  describeNoImage,
  describeThrown,
  findGeminiImage,
  formatApiError,
  imageHostOf,
  redactSecret,
  resolveImageBaseUrl,
  withRouteNote,
  isOpenRouterHost,
  otherApiMode,
  shouldTryOtherApi,
  type AiSettings,
  type GeminiApiMode,
  type GeminiImage,
} from "../shared/ai";

export type { GeminiImage };

/** Сроки одного запроса. Вынесены, чтобы стенд проверял таймаут за секунды, а не за четыре минуты. */
export const geminiLimits = {
  /** Сколько ждать ответа Google на один запрос. */
  requestMs: 240000,
  /** Пауза перед единственным повтором после 429 и 5xx. */
  retryWaitMs: 4000,
  /**
   * Общий срок на всю картинку: повтор и запасной режим укладываются в него.
   * UI и мост ждут ответ 250 с; дольше плагин работать не должен, иначе
   * платный запрос дойдёт уже после того, как кадр помечен ошибкой.
   */
  totalMs: 235000,
};

/** Режим API, который в этой сессии уже отдал картинку для этой модели и адреса. С него начинается следующий запрос. */
const provenMode = new Map<string, GeminiApiMode>();

/**
 * Запрос идёт из основного потока плагина. И у него, и у iframe UI origin нулевой, CORS действует в обоих:
 * Google пропускает только заголовки Content-Type и x-goog-api-key, поэтому других заголовков здесь нет.
 * Сначала режим из настроек. Если он отвечает ошибкой формы запроса, «модель не найдена» или 200 без картинки,
 * тот же запрос уходит во второй режим. Ключ, регион, квота и сеть вторым режимом не лечатся — они возвращаются сразу.
 * note получает строку журнала, когда картинку дал запасной режим.
 */
export async function fetchGemini(
  settings: AiSettings,
  prompt: string,
  ratio: string,
  imageBase64?: string,
  note?: (text: string) => void,
): Promise<GeminiImage> {
  const route = resolveImageBaseUrl(settings);
  const memo = `${route}\n${settings.model}`;
  const first = provenMode.get(memo) ?? settings.apiMode;
  const deadline = Date.now() + geminiLimits.totalMs;
  if (isOpenRouterHost(imageHostOf(route))) {
    return postModel(settings, prompt, ratio, first, deadline, imageBase64);
  }
  let firstFailure: string;
  try {
    const image = await postModel(settings, prompt, ratio, first, deadline, imageBase64);
    provenMode.set(memo, first);
    return image;
  } catch (error) {
    firstFailure = describeThrown(error) || "ошибка без текста";
    if (!shouldTryOtherApi(firstFailure)) throw new Error(firstFailure);
  }
  if (deadline - Date.now() < 5000) throw new Error(firstFailure);
  const second = otherApiMode(first);
  try {
    const image = await postModel(settings, prompt, ratio, second, deadline, imageBase64);
    provenMode.set(memo, second);
    if (note) note(`${apiModeLabel(first)} картинку не дал (${firstFailure.slice(0, 160)}). Картинка получена через ${apiModeLabel(second)}.`);
    return image;
  } catch (error) {
    const secondFailure = describeThrown(error) || "ошибка без текста";
    throw new Error(`${firstFailure.replace(/[.\s]+$/, "")}; запасной режим ${apiModeLabel(second)}: ${secondFailure}`);
  }
}

async function postModel(
  settings: AiSettings,
  prompt: string,
  ratio: string,
  apiMode: AiSettings["apiMode"],
  deadline: number,
  imageBase64?: string,
): Promise<GeminiImage> {
  const request = buildGeminiRequest(settings, prompt, ratio, apiMode, imageBase64);
  const route = resolveImageBaseUrl(settings);
  const shown = (detail: string) => withRouteNote(redactSecret(detail, settings.apiKey), route);
  for (let attempt = 0; ; attempt += 1) {
    let response: Awaited<ReturnType<typeof fetch>>;
    let text: string;
    const left = () => Math.max(1, Math.min(geminiLimits.requestMs, deadline - Date.now()));
    try {
      const waitSec = Math.round(geminiLimits.requestMs / 1000);
      response = await withTimeout(
        fetch(request.url, { method: "POST", headers: request.headers, body: request.body }),
        left(),
        `таймаут: ${apiModeLabel(apiMode)} не ответил за ${waitSec} с`,
      );
      text = await withTimeout(
        response.text(),
        left(),
        `таймаут: ответ ${apiModeLabel(apiMode)} не дочитался за ${waitSec} с`,
      );
    } catch (error) {
      const raw = describeThrown(error) || "ошибка без текста";
      throw new Error(shown(raw.includes("таймаут") ? raw : `сеть: ${raw}`));
    }
    // «limit: 0» — квоты на модель нет совсем, повтор через четыре секунды её не даст.
    const retryable = (response.status === 429 && !/limit:\s*0\b/.test(text)) || response.status >= 500;
    if (retryable && attempt < 1 && deadline - Date.now() > geminiLimits.retryWaitMs + 5000) {
      await new Promise((resolve) => setTimeout(resolve, geminiLimits.retryWaitMs));
      continue;
    }
    if (!response.ok) throw new Error(shown(formatApiError(response.status, text)));
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new Error(shown(`ответ не JSON (HTTP ${response.status}): ${text.replace(/\s+/g, " ").slice(0, 200) || "пустое тело"}`));
    }
    const image = findGeminiImage(parsed);
    if (!image) throw new Error(shown(describeNoImage(parsed, text)));
    return image;
  }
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
        reject(new Error(describeThrown(error)));
      },
    );
  });
}