export type ImageSize = "1K" | "2K" | "4K";

export type OutpaintAnchor = "center" | "start" | "end";

export type GeminiApiMode = "interactions" | "generateContent";

export interface AiSettings {
  enabled: boolean;
  apiKey: string;
  model: string;
  size: ImageSize;
  anchor: OutpaintAnchor;
  keep: boolean;
  extra: string;
  apiMode: GeminiApiMode;
  baseUrl: string;
  /** Версия набора настроек. Старые сохранённые настройки без неё один раз получают новый режим API. */
  rev: number;
}

/**
 * 2 — первым идёт generateContent. Его запрос совпадает с REST-примером Google заголовок в заголовок.
 * У Interactions пример Google шлёт Api-Revision, а этот заголовок из плагина не проходит CORS.
 */
export const AI_SETTINGS_REV = 2;

export const DEFAULT_AI: AiSettings = {
  enabled: true,
  apiKey: "",
  model: "gemini-nano-banana-2.1",
  size: "2K",
  anchor: "center",
  keep: true,
  extra: "",
  apiMode: "generateContent",
  baseUrl: "https://generativelanguage.googleapis.com",
  rev: AI_SETTINGS_REV,
};

export function readAiSettings(raw: unknown): AiSettings {
  const record = raw && typeof raw === "object" ? raw as Partial<AiSettings> : {};
  const size = record.size === "1K" || record.size === "4K" ? record.size : "2K";
  const anchor = record.anchor === "start" || record.anchor === "end" ? record.anchor : "center";
  // «interactions» из настроек до rev 2 — прежнее умолчание, а не выбор человека. Его заменяет новое умолчание.
  const chosen = record.rev === AI_SETTINGS_REV;
  const apiMode: GeminiApiMode = chosen && record.apiMode === "interactions" ? "interactions" : DEFAULT_AI.apiMode;
  const model = typeof record.model === "string" && record.model.trim() ? record.model.trim() : DEFAULT_AI.model;
  const baseUrl = typeof record.baseUrl === "string" && record.baseUrl.trim() ? record.baseUrl.trim() : DEFAULT_AI.baseUrl;
  return {
    enabled: typeof record.enabled === "boolean" ? record.enabled : true,
    apiKey: typeof record.apiKey === "string" ? record.apiKey : "",
    model,
    size,
    anchor,
    keep: typeof record.keep === "boolean" ? record.keep : true,
    extra: typeof record.extra === "string" ? record.extra : "",
    apiMode,
    baseUrl,
    rev: AI_SETTINGS_REV,
  };
}

/** Любое значение из reject песочницы Figma — в строку. У fetch плагина это часто объект, не Error. */
export function describeThrown(error: unknown): string {
  if (typeof error === "string") return error;
  if (error instanceof Error) return error.message || error.name;
  if (error && typeof error === "object") {
    const record = error as Record<string, unknown>;
    for (const key of ["message", "reason", "error"]) {
      const value = record[key];
      if (typeof value === "string" && value.trim()) return value.trim();
    }
    try {
      const json = JSON.stringify(error);
      if (json && json !== "{}") return json;
    } catch {
      // Циклическая ссылка — ниже останется короткий запасной текст.
    }
  }
  const text = String(error);
  return text === "[object Object]" ? "сетевая ошибка" : text;
}

/**
 * Текст ошибки Gemini: код HTTP, код ошибки API и сообщение API. Ключа в теле ответа нет.
 * generateContent отдаёт {error:{code:число, message, status:"RESOURCE_EXHAUSTED"}},
 * Interactions — {error:{code:"quota_exceeded", message}}. Без ключа Google оборачивает то же в массив.
 * Длина 600: у ошибки квоты суть («limit: 0», free tier) стоит в конце длинного сообщения.
 */
export function formatApiError(status: number, body: string): string {
  let detail = body.replace(/\s+/g, " ").trim();
  let code = "";
  try {
    const parsed: unknown = JSON.parse(body);
    const first: unknown = Array.isArray(parsed) ? parsed[0] : parsed;
    const error = first && typeof first === "object" ? (first as Record<string, unknown>).error : undefined;
    if (typeof error === "string" && error.trim()) {
      detail = error.replace(/\s+/g, " ").trim();
    } else if (error && typeof error === "object") {
      const record = error as Record<string, unknown>;
      if (typeof record.message === "string" && record.message.trim()) detail = record.message.replace(/\s+/g, " ").trim();
      if (typeof record.status === "string" && record.status.trim()) code = record.status.trim();
      else if (typeof record.code === "string" && record.code.trim()) code = record.code.trim();
    }
  } catch {
    // Тело не JSON — остаётся обрезанный ответ.
  }
  if (!detail) detail = "ответ без текста ошибки";
  return `HTTP ${status}${code ? ` ${code}` : ""}: ${detail}`.slice(0, 600);
}

export interface GeminiImage {
  data: string;
  mime: string;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function asList(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function mimeOf(record: Record<string, unknown>): string {
  if (typeof record.mime_type === "string") return record.mime_type;
  if (typeof record.mimeType === "string") return record.mimeType;
  return "";
}

/**
 * Готовая картинка из ответа Gemini, как её достают примеры Google:
 * generateContent — первая часть candidates[0].content.parts[] с inlineData без thought:true;
 * Interactions — первый {type:"image"} в content[] шага model_output.
 * Черновые «thought images» пропускаются. Если форма ответа другая, берётся последняя картинка из всего JSON.
 */
export function findGeminiImage(node: unknown): GeminiImage | null {
  const root = asRecord(node);
  if (root) {
    for (const candidate of asList(root.candidates)) {
      const content = asRecord(asRecord(candidate)?.content);
      for (const raw of asList(content?.parts)) {
        const part = asRecord(raw);
        if (!part || part.thought === true) continue;
        const inline = asRecord(part.inlineData) ?? asRecord(part.inline_data);
        if (inline && typeof inline.data === "string" && inline.data.length > 0) {
          return { data: inline.data, mime: mimeOf(inline) || "image/png" };
        }
      }
    }
    for (const raw of asList(root.steps)) {
      const step = asRecord(raw);
      if (!step || step.type !== "model_output") continue;
      for (const rawItem of asList(step.content)) {
        const item = asRecord(rawItem);
        if (item && item.type === "image" && typeof item.data === "string" && item.data.length > 0) {
          return { data: item.data, mime: mimeOf(item) || "image/png" };
        }
      }
    }
  }
  let found: GeminiImage | null = null;
  const walk = (value: unknown) => {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      value.forEach(walk);
      return;
    }
    const record = value as Record<string, unknown>;
    if (record.thought === true || record.type === "thought") return;
    const mime = mimeOf(record);
    if (typeof record.data === "string" && record.data.length > 500 && (record.type === "image" || mime.startsWith("image/"))) {
      found = { data: record.data, mime: mime || "image/png" };
    }
    Object.keys(record).forEach((key) => walk(record[key]));
  };
  walk(node);
  return found;
}

/** Почему в ответе 200 нет картинки: блокировка, причина остановки или текст модели. Пустой строки не бывает. */
export function describeNoImage(parsed: unknown, bodyText = ""): string {
  const bits: string[] = [];
  const texts: string[] = [];
  const root = asRecord(parsed);
  if (root) {
    const feedback = asRecord(root.promptFeedback);
    if (feedback && typeof feedback.blockReason === "string") {
      const why = typeof feedback.blockReasonMessage === "string" ? ` — ${feedback.blockReasonMessage}` : "";
      bits.push(`запрос отклонён, blockReason ${feedback.blockReason}${why}`);
    }
    for (const raw of asList(root.candidates)) {
      const candidate = asRecord(raw);
      if (!candidate) continue;
      if (typeof candidate.finishReason === "string" && candidate.finishReason !== "STOP") {
        const why = typeof candidate.finishMessage === "string" ? ` — ${candidate.finishMessage}` : "";
        bits.push(`finishReason ${candidate.finishReason}${why}`);
      }
      for (const rawPart of asList(asRecord(candidate.content)?.parts)) {
        const part = asRecord(rawPart);
        if (part && part.thought !== true && typeof part.text === "string") texts.push(part.text);
      }
    }
    if (typeof root.status === "string" && root.status !== "completed") bits.push(`status ${root.status}`);
    const error = asRecord(root.error);
    if (error) {
      const code = typeof error.code === "string" || typeof error.code === "number" ? String(error.code) : "";
      const message = typeof error.message === "string" ? error.message : "";
      if (code || message) bits.push(`ошибка ${[code, message].filter(Boolean).join(": ")}`);
    }
    for (const raw of asList(root.steps)) {
      const step = asRecord(raw);
      if (!step || step.type !== "model_output") continue;
      for (const rawItem of asList(step.content)) {
        const item = asRecord(rawItem);
        if (!item) continue;
        if (item.type === "text" && typeof item.text === "string") texts.push(item.text);
        if (item.type === "image" && typeof item.data !== "string") bits.push("картинка пришла ссылкой, а не данными");
      }
    }
  }
  const said = texts.join(" ").replace(/\s+/g, " ").trim();
  if (said) bits.push(`модель ответила текстом: «${said.slice(0, 160)}»`);
  if (bits.length === 0) {
    const raw = bodyText.replace(/\s+/g, " ").trim();
    bits.push(raw ? `ответ: ${raw.slice(0, 200)}` : "ответ пустой");
  }
  return `в ответе нет изображения: ${bits.join("; ")}`.slice(0, 420);
}

/** Другой режим API стоит пробовать, только если ошибка — про форму запроса, модель или пустой ответ. */
export function shouldTryOtherApi(failure: string): boolean {
  if (failure.startsWith("в ответе нет изображения")) {
    return !/SAFETY|PROHIBITED|RECITATION|blockReason|content_blocked|spii|blocklist/i.test(failure);
  }
  const status = /^HTTP (\d{3})\b/.exec(failure);
  if (!status) return false;
  const code = Number(status[1]);
  if (code === 400) return !/location is not supported|API key|api_key|FAILED_PRECONDITION|failed_precondition/i.test(failure);
  return code === 404 || code === 405 || code === 415 || code === 500 || code === 501;
}

/**
 * Ошибка, которая повторится на каждом следующем запросе: сеть, ключ, регион, квота, модель, сервис.
 * Не повторяются только отказы по одной картинке: модель ответила без изображения или прислала не тот формат.
 */
export function isFatalGeminiFailure(failure: string): boolean {
  const text = failure.trim();
  if (!/^(в ответе нет изображения|Gemini прислал|Figma не приняла|пустой ответ модели)/.test(text)) return true;
  // Первый режим ответил без картинки, а запасной упёрся в ключ, квоту или сеть — дальше будет то же самое.
  return /HTTP (401|402|403|429)\b|сеть:|таймаут/.test(text);
}

/** Что сделать человеку. Пусто, если ошибка незнакомая: тогда в статусе остаётся сам текст Google. */
export function explainGeminiFailure(failure: string): string {
  if (/location is not supported|unsupported (user )?(location|country|region)/i.test(failure)) {
    return "Google не обслуживает страну, из которой пришёл запрос. Включите VPN со страной из списка Gemini API так, чтобы через него шла и Figma; ключ менять не нужно.";
  }
  if (/HTTP 429\b|RESOURCE_EXHAUSTED|quota_exceeded|rate_limit_exceeded|too_many_requests/i.test(failure)) {
    if (/limit:\s*0\b|free[_ ]tier/i.test(failure)) {
      return "У проекта этого ключа нет квоты на модель: на бесплатном тарифе Gemini она недоступна. Включите оплату (Billing) проекта в Google AI Studio или возьмите ключ платного проекта.";
    }
    return "Квота Gemini исчерпана. Подождите минуту и соберите ещё раз; если повторится — проверьте лимиты и оплату проекта ключа в Google AI Studio.";
  }
  if (/HTTP 402\b|payment_required/i.test(failure)) {
    return "На счёте проекта ключа закончились средства. Пополните его в Google AI Studio.";
  }
  if (/API key not valid|API_KEY_INVALID|HTTP 401\b|UNAUTHENTICATED|ACCESS_TOKEN_TYPE_UNSUPPORTED|\bauthentication\b/i.test(failure)) {
    return "Google не принял ключ. Скопируйте ключ заново из Google AI Studio (раздел API keys) и проверьте, что он не отозван.";
  }
  if (/HTTP 403\b|PERMISSION_DENIED|permission_denied/i.test(failure)) {
    return "Google запретил этот запрос для ключа. Проверьте в Google AI Studio проект ключа: ограничения ключа, верификацию и оплату.";
  }
  if (/HTTP 404\b|model_not_found|is not found|not supported for/i.test(failure)) {
    return "Google не знает такую модель или не даёт её этому ключу. Проверьте имя модели на вкладке «Макет», «Параметры модели».";
  }
  if (/^сеть:|Failed to fetch|NetworkError|Load failed/i.test(failure)) {
    return "Запрос не дошёл до Google или ответ не вернулся. Проверьте VPN и доступ к generativelanguage.googleapis.com.";
  }
  if (/таймаут/i.test(failure)) {
    return "Google не ответил за отведённое время. Соберите ещё раз: готовые слои повторно не запрашиваются.";
  }
  if (/HTTP 5\d\d\b|UNAVAILABLE|service_unavailable|overloaded/i.test(failure)) {
    return "Сервис Gemini сейчас перегружен или недоступен. Соберите ещё раз через несколько минут.";
  }
  if (/ответ не JSON/i.test(failure)) {
    return "Вместо ответа Gemini пришла чужая страница. Проверьте VPN, прокси и поле «Базовый URL».";
  }
  if (/SAFETY|PROHIBITED|RECITATION|blockReason|content_blocked/i.test(failure)) {
    return "Модель отказалась рисовать этот кадр по правилам контента.";
  }
  if (/в ответе нет изображения/i.test(failure)) {
    return "Модель ответила без картинки. Соберите ещё раз.";
  }
  return "";
}

export function otherApiMode(mode: GeminiApiMode): GeminiApiMode {
  return mode === "interactions" ? "generateContent" : "interactions";
}

export function apiModeLabel(mode: GeminiApiMode): string {
  return mode === "interactions" ? "Interactions API" : "generateContent";
}

/** Тело запроса Gemini. Ключ уходит заголовком x-goog-api-key и на interactions, и на generateContent. */
export function buildGeminiRequest(
  settings: AiSettings,
  prompt: string,
  ratio: string,
  apiMode: GeminiApiMode,
  imageBase64?: string,
): { url: string; headers: Record<string, string>; body: string } {
  const base = settings.baseUrl.replace(/\/+$/, "");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "x-goog-api-key": settings.apiKey,
  };
  let url: string;
  let body: unknown;
  if (apiMode === "generateContent") {
    url = `${base}/v1beta/models/${encodeURIComponent(settings.model)}:generateContent`;
    const parts: unknown[] = [{ text: prompt }];
    if (imageBase64) parts.push({ inlineData: { mimeType: mimeOfBase64(imageBase64), data: imageBase64 } });
    body = {
      contents: [{ parts }],
      generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: ratio, imageSize: settings.size } },
    };
  } else {
    url = `${base}/v1beta/interactions`;
    // No Api-Revision header: Google refuses the CORS preflight that asks for it,
    // and the request dies in the plugin as "Failed to fetch" before any HTTP status.
    const input: unknown[] = [{ type: "text", text: prompt }];
    if (imageBase64) input.push({ type: "image", mime_type: mimeOfBase64(imageBase64), data: imageBase64 });
    body = {
      model: settings.model,
      input,
      response_format: { type: "image", mime_type: "image/png", aspect_ratio: ratio, image_size: settings.size },
    };
  }
  return { url, headers, body: JSON.stringify(body) };
}

function mimeOfBase64(data: string): string {
  if (data.startsWith("/9j/")) return "image/jpeg";
  if (data.startsWith("iVBORw0KGgo")) return "image/png";
  return "image/png";
}

/** Пустое поле не стирает ключ, который уже лежит в clientStorage. Новый ключ из поля побеждает. */
export function withSavedApiKey(current: AiSettings, saved: AiSettings): AiSettings {
  const live = current.apiKey.trim();
  if (live) return { ...current, apiKey: live };
  const stored = saved.apiKey.trim();
  if (!stored) return { ...current, apiKey: "" };
  return { ...current, apiKey: stored };
}
