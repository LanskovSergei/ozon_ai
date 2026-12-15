import {
  buildSeedanceRequest,
  describeThrown,
  explainGeminiFailure,
  formatApiError,
  parseSeedanceJob,
  redactSecret,
  requestsSeedance,
  SEEDANCE_DURATION_SEC,
  SEEDANCE_MODEL,
  SEEDANCE_SENT,
  seedanceApiRoot,
  seedanceDownloadUrl,
  seedancePollUrl,
  withRouteNote,
  OPENROUTER_API_ROOT,
  type AiSettings,
  type SeedanceJob,
} from "../shared/ai";

/** Сроки опроса. Вынесены, чтобы стенд не ждал настоящие 12 секунд. */
export const seedanceLimits = {
  /** Пауза между опросами. В документации OpenRouter — 10–30 с. */
  pollMs: 12000,
  /** Сколько раз опросить после приёма задания. 40 × 12 с — около восьми минут. */
  pollTries: 40,
  submitMs: 90000,
  downloadMs: 120000,
};

/**
 * Один клип Seedance. Запрос идёт из основного потока плагина: у iframe UI origin нулевой.
 * Байты забираются только с openrouter.ai (или регионального хоста из polling_url).
 * Чужое хранилище по редиректу не подставляется: качаем задокументированный /content.
 */
export async function fetchSeedanceVideo(
  settings: AiSettings,
  imageBase64: string,
  note: (text: string) => void,
  cancelled: () => boolean,
): Promise<Uint8Array> {
  if (cancelled()) throw new Error("Сборка остановлена. Запрос в Seedance не отправлен.");
  const request = buildSeedanceRequest(settings, imageBase64);
  if (!request) {
    throw new Error(requestsSeedance(settings)
      ? "Seedance доступен на OpenRouter. Вставьте ключ с openrouter.ai (он начинается с sk-or-) в поле «Ключ Gemini». Запрос не отправлен."
      : "Галка «Собрать ролик в Seedance» выключена. Запрос не отправлен.");
  }
  note(`${SEEDANCE_SENT} Модель ${SEEDANCE_MODEL}, один клип ${SEEDANCE_DURATION_SEC} с, 720p. Это платное видео OpenRouter.`);
  const root = seedanceApiRoot(settings) ?? OPENROUTER_API_ROOT;
  const submitted = await postJson(settings, request);
  let job = parseSeedanceJob(submitted);
  if (!job?.id) throw new Error(shown(settings, "в ответе нет задания Seedance"));
  let tries = 0;
  while (!isTerminal(job.status)) {
    if (tries >= seedanceLimits.pollTries) {
      throw new Error(shown(settings, "Ответ не пришёл за отведённое время. Запрос уже мог быть принят и списан: проверьте Activity на openrouter.ai. Видео в макет не вставлено."));
    }
    tries += 1;
    if (await sleep(seedanceLimits.pollMs, cancelled)) {
      throw new Error(shown(settings, "Сборка остановлена. Запрос уже мог быть принят и списан: проверьте Activity на openrouter.ai. Видео в макет не вставлено."));
    }
    const poll = seedancePollUrl(root, job);
    if (!poll) throw new Error(shown(settings, "адрес опроса задания ведёт не на openrouter.ai. Видео в макет не вставлено."));
    note(`${SEEDANCE_SENT} Статус: ${job.status}.`);
    const next = parseSeedanceJob(await getJson(settings, poll));
    if (!next) throw new Error(shown(settings, "опрос задания вернул не JSON"));
    job = mergeJob(job, next);
  }
  if (job.status !== "completed") {
    throw new Error(shown(settings, job.error || `статус ${job.status}`));
  }
  const download = seedanceDownloadUrl(root, job);
  if (!download) {
    throw new Error(shown(settings, "готовое видео лежит не на openrouter.ai, плагин его не скачивает. Скачайте MP4 в Activity на openrouter.ai. Видео в макет не вставлено."));
  }
  return getVideo(settings, download);
}

function mergeJob(prev: SeedanceJob, next: SeedanceJob): SeedanceJob {
  return {
    id: next.id || prev.id,
    status: next.status || prev.status,
    pollingUrl: next.pollingUrl || prev.pollingUrl,
    unsignedUrls: next.unsignedUrls.length > 0 ? next.unsignedUrls : prev.unsignedUrls,
    error: next.error || prev.error,
  };
}

function isTerminal(status: string): boolean {
  return status === "completed" || status === "failed" || status === "cancelled" || status === "expired";
}

function shown(settings: AiSettings, detail: string): string {
  const root = seedanceApiRoot(settings) ?? OPENROUTER_API_ROOT;
  const clean = withRouteNote(redactSecret(detail, settings.apiKey), root);
  const advice = explainGeminiFailure(clean);
  const head = clean.startsWith(SEEDANCE_SENT) ? clean : `${SEEDANCE_SENT} ${clean}`;
  const text = advice && !head.includes(advice) ? `${head} ${advice}` : head;
  return text.replace(/\s+/g, " ").trim().slice(0, 760);
}

async function postJson(settings: AiSettings, request: { url: string; headers: Record<string, string>; body: string }): Promise<unknown> {
  let response: Awaited<ReturnType<typeof fetch>>;
  let text: string;
  try {
    response = await withTimeout(
      fetch(request.url, { method: "POST", headers: request.headers, body: request.body }),
      seedanceLimits.submitMs,
      "таймаут: Seedance не принял задание",
    );
    text = await withTimeout(response.text(), seedanceLimits.submitMs, "таймаут: ответ Seedance не дочитался");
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

async function getJson(settings: AiSettings, url: string): Promise<unknown> {
  let response: Awaited<ReturnType<typeof fetch>>;
  let text: string;
  try {
    response = await withTimeout(
      fetch(url, { method: "GET", headers: { Authorization: `Bearer ${settings.apiKey.trim()}` } }),
      seedanceLimits.submitMs,
      "таймаут: опрос Seedance не ответил",
    );
    text = await withTimeout(response.text(), seedanceLimits.submitMs, "таймаут: опрос Seedance не дочитался");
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

async function getVideo(settings: AiSettings, url: string): Promise<Uint8Array> {
  let response: Awaited<ReturnType<typeof fetch>>;
  let bytes: Uint8Array;
  try {
    response = await withTimeout(
      fetch(url, { method: "GET", headers: { Authorization: `Bearer ${settings.apiKey.trim()}` } }),
      seedanceLimits.downloadMs,
      "таймаут: видео Seedance не скачалось",
    );
    const buffer = await withTimeout(response.arrayBuffer(), seedanceLimits.downloadMs, "таймаут: видео Seedance не дочиталось");
    bytes = new Uint8Array(buffer);
  } catch (error) {
    throw new Error(shown(settings, networkText(error)));
  }
  const type = contentType(response);
  if (!response.ok || type.includes("json") || type.startsWith("text/")) {
    const text = bytesToText(bytes);
    throw new Error(shown(settings, response.ok ? `ответ без видео: ${text.slice(0, 240)}` : formatApiError(response.status, text)));
  }
  if (!type.startsWith("video/") && !isMp4(bytes)) {
    throw new Error(shown(settings, "ответ без видео"));
  }
  return bytes;
}

function contentType(response: Awaited<ReturnType<typeof fetch>>): string {
  const bag = response as {
    headersObject?: { [name: string]: string };
    headers?: { get?: (name: string) => string | null };
  };
  const listed = bag.headersObject ?? {};
  const key = Object.keys(listed).find((name) => name.toLowerCase() === "content-type");
  if (key && listed[key]) return listed[key].toLowerCase();
  if (bag.headers && typeof bag.headers.get === "function") return (bag.headers.get("content-type") ?? "").toLowerCase();
  return "";
}

function bytesToText(bytes: Uint8Array): string {
  let text = "";
  const count = Math.min(bytes.length, 600);
  for (let i = 0; i < count; i += 1) text += String.fromCharCode(bytes[i]);
  return text;
}

function isMp4(bytes: Uint8Array): boolean {
  return bytes.length >= 12 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70;
}

function networkText(error: unknown): string {
  const raw = describeThrown(error) || "ошибка без текста";
  return raw.includes("таймаут") ? raw : `сеть: ${raw}`;
}

function sleep(ms: number, cancelled: () => boolean): Promise<boolean> {
  if (cancelled()) return Promise.resolve(true);
  if (ms <= 0) return Promise.resolve(cancelled());
  return new Promise((resolve) => {
    const step = 250;
    let left = ms;
    const tick = () => {
      if (cancelled()) {
        resolve(true);
        return;
      }
      if (left <= 0) {
        resolve(false);
        return;
      }
      const slice = Math.min(step, left);
      left -= slice;
      setTimeout(tick, slice);
    };
    tick();
  });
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
