export type ImageSize = "1K" | "2K" | "4K";

export type OutpaintAnchor = "center" | "start" | "end";

export type GeminiApiMode = "interactions" | "generateContent";

/** Список «Генерация ролика». Незнакомое значение читается как off и сеть не вызывает. */
export type FilmGenerator = "off" | "seedance" | "seedream" | "recraft" | "flux";

export type FilmImageChoice = Exclude<FilmGenerator, "off" | "seedance">;

export interface AiSettings {
  enabled: boolean;
  /**
   * Платные стиллы ролика (Nano Banana). Ложь по умолчанию, в том числе у старых
   * сохранённых настроек, где поля не было: ключ в клиенте сам по себе ничего не рисует.
   */
  filmStills: boolean;
  /**
   * Один платный клип Seedance на OpenRouter. Ложь по умолчанию, в том числе у старых
   * сохранённых настроек: ключ сам по себе ролик не заказывает.
   * Если выбран Seedream, Recraft или Flux, это поле ложь: видео и картинки вместе не заказываются.
   */
  seedance: boolean;
  /**
   * Чем собирать AI-ролик. «off» — ничего не заказывать.
   * Нет поля или незнакомое значение — тоже «off», кроме старой галки Seedance.
   */
  generator: FilmGenerator;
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
  filmStills: false,
  seedance: false,
  generator: "off",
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
  const baseUrl = typeof record.baseUrl === "string" ? record.baseUrl.trim() : "";
  const generator = readFilmGenerator(record.generator, record.seedance === true);
  return {
    enabled: typeof record.enabled === "boolean" ? record.enabled : true,
    filmStills: record.filmStills === true,
    seedance: generator === "seedance",
    generator,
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

/** off, seedance, seedream, recraft, flux. Пустое поле при старой галке Seedance остаётся видео. Иное слово — off. */
export function readFilmGenerator(value: unknown, legacySeedance = false): FilmGenerator {
  if (value === "off" || value === "seedance" || value === "seedream" || value === "recraft" || value === "flux") return value;
  if (value == null || value === "") return legacySeedance ? "seedance" : "off";
  return "off";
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
      const meta = record.metadata;
      if (meta && typeof meta === "object" && !Array.isArray(meta)) {
        const source = (meta as Record<string, unknown>).limit_source;
        if (typeof source === "string" && source.trim() && !detail.includes(source.trim())) {
          detail = `${detail} (${source.trim()})`;
        }
      }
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
  if (typeof record.media_type === "string") return record.media_type;
  return "";
}

/** Ключ из текста ошибки. Пустой секрет ничего не меняет. */
export function redactSecret(text: string, secret: string): string {
  const key = secret.trim();
  return key ? text.split(key).join("…") : text;
}

/** b64_json в доке — сырой base64. Если пришла data-ссылка, наружу уходят только байты. */
function inlineBytes(raw: string): { data: string; mime: string } {
  const match = /^data:([^;,]+);base64,([\s\S]+)$/i.exec(raw.trim());
  if (!match) return { data: raw, mime: "" };
  return { data: match[2].replace(/\s+/g, ""), mime: match[1].toLowerCase() };
}

/** Хост из поля «Базовый URL». Пустая строка, если адрес разобрать нельзя. */
export function imageHostOf(baseUrl: string): string {
  const trimmed = baseUrl.trim();
  if (!trimmed) return "";
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const afterScheme = withScheme.replace(/^[a-z][a-z0-9+.-]*:\/\//i, "");
  const hostPort = (afterScheme.split("/")[0] ?? "").split("@").pop() ?? "";
  const host = hostPort.includes(":") ? hostPort.slice(0, hostPort.lastIndexOf(":")) : hostPort;
  return host.toLowerCase();
}

export function isOpenRouterHost(host: string): boolean {
  return host === "openrouter.ai" || host.endsWith(".openrouter.ai");
}

/** Ключи OpenRouter. Префикс проверяется у сохранённого ключа, не у адреса. */
export function isOpenRouterKey(apiKey: string): boolean {
  return apiKey.trim().startsWith("sk-or-");
}

export const OPENROUTER_API_ROOT = "https://openrouter.ai/api/v1";

/** Эту фразу видят статус и журнал, когда картинка запрашивается у OpenRouter. Ключа в ней нет. */
export const OPENROUTER_ROUTE_NOTE = "Запрос ушёл в OpenRouter.";

function sameBase(left: string, right: string): boolean {
  return left.trim().replace(/\/+$/, "").toLowerCase() === right.trim().replace(/\/+$/, "").toLowerCase();
}

/**
 * Куда слать картинку.
 * Пустой адрес с ключом sk-or- — OpenRouter. Вписанный адрес, в том числе адрес Google, остаётся как есть.
 * Пустой адрес с любым другим ключом, включая AQ., остаётся на generativelanguage.googleapis.com.
 */
export function resolveImageBaseUrl(settings: Pick<AiSettings, "apiKey" | "baseUrl">): string {
  if (!settings.baseUrl.trim() && isOpenRouterKey(settings.apiKey)) return OPENROUTER_API_ROOT;
  return absoluteBase(settings.baseUrl);
}

/** В поле адреса адрес Google по умолчанию показываем пустым: его подставлял сам плагин, когда поле оставляли пустым. */
export function baseUrlFieldValue(baseUrl: string): string {
  const typed = baseUrl.trim();
  if (!typed || sameBase(typed, DEFAULT_AI.baseUrl)) return "";
  return typed;
}

export function withRouteNote(detail: string, baseUrl: string): string {
  const text = detail.replace(/\s+/g, " ").trim();
  if (!isOpenRouterHost(imageHostOf(baseUrl))) return text;
  if (text.startsWith(OPENROUTER_ROUTE_NOTE)) return text;
  return `${OPENROUTER_ROUTE_NOTE} ${text}`;
}

/** OpenRouter принимает google/gemini-nano-banana-2.1; короткое имя из поля «Модель» дополняется. */
export function openRouterModelId(model: string): string {
  const id = model.trim();
  return id.includes("/") ? id : `google/${id}`;
}

function absoluteBase(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed) return DEFAULT_AI.baseUrl;
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function openRouterApiRoot(baseUrl: string): string {
  const trimmed = absoluteBase(baseUrl).replace(/\/+$/, "").replace(/\/images$/i, "");
  if (/\/api\/v1$/i.test(trimmed)) return trimmed;
  return `${trimmed}/api/v1`;
}

/**
 * Готовая картинка из ответа:
 * generateContent — первая часть candidates[0].content.parts[] с inlineData без thought:true;
 * Interactions — первый {type:"image"} в content[] шага model_output;
 * OpenRouter Images API — data[0].b64_json.
 * Черновые «thought images» пропускаются. Если форма ответа другая, берётся последняя картинка из всего JSON.
 */
export function findGeminiImage(node: unknown): GeminiImage | null {
  const root = asRecord(node);
  if (root) {
    for (const raw of asList(root.data)) {
      const item = asRecord(raw);
      if (item && typeof item.b64_json === "string" && item.b64_json.length > 0) {
        const packed = inlineBytes(item.b64_json);
        if (packed.data.length > 0) return { data: packed.data, mime: mimeOf(item) || packed.mime || "image/png" };
      }
    }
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
    for (const raw of asList(root.data)) {
      const item = asRecord(raw);
      if (item && typeof item.url === "string" && item.url.trim() && typeof item.b64_json !== "string") {
        bits.push("картинка пришла ссылкой, а не данными");
      }
    }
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
  const text = failure.trim().startsWith(OPENROUTER_ROUTE_NOTE)
    ? failure.trim().slice(OPENROUTER_ROUTE_NOTE.length).trim()
    : failure.trim();
  if (!/^(в ответе нет изображения|Gemini прислал|Figma не приняла|пустой ответ модели)/.test(text)) return true;
  // Первый режим ответил без картинки, а запасной упёрся в ключ, квоту или сеть — дальше будет то же самое.
  return /HTTP (401|402|403|429)\b|сеть:|таймаут/.test(text);
}

/** Подсказка OpenRouter. Пустая строка оставляет в статусе код HTTP и текст провайдера. */
function explainOpenRouterFailure(failure: string): string {
  if (/insufficient credits/i.test(failure)) {
    return "На счёте OpenRouter не хватает кредитов. Пополните Credits на openrouter.ai: карта или USDC, это не оплата Google.";
  }
  if (/User not found|No cookie auth|Missing Authentication header|No API key in the Authorization header|Malformed authentication credential|not an OpenRouter API key|API key expired|Invalid API key/i.test(failure)) {
    return "OpenRouter не принял ключ. Вставьте ключ с openrouter.ai в «Ключ Gemini».";
  }
  if (/openrouter_key_limit|spend limit reached/i.test(failure)) {
    return "OpenRouter запретил запрос: исчерпан лимит ключа или доступ закрыт. Поднимите лимит ключа или пополните Credits.";
  }
  if (/HTTP 404\b|model_not_found|is not found|not supported for/i.test(failure)) {
    return "Сервис не знает такую модель или не даёт её этому ключу. Проверьте имя модели на вкладке «Макет», «Параметры модели».";
  }
  return "";
}

/** Что сделать человеку. Пусто, если ошибка незнакомая: тогда в статусе остаётся сам текст провайдера. */
export function explainGeminiFailure(failure: string): string {
  if (failure.includes(OPENROUTER_ROUTE_NOTE)) return explainOpenRouterFailure(failure);
  if (/location is not supported|unsupported (user )?(location|country|region)/i.test(failure)) {
    return "Google не обслуживает страну, из которой пришёл запрос. Включите VPN со страной из списка Gemini API так, чтобы через него шла и Figma; ключ менять не нужно.";
  }
  if (/HTTP 429\b|RESOURCE_EXHAUSTED|quota_exceeded|rate_limit_exceeded|too_many_requests/i.test(failure)) {
    if (/limit:\s*0\b|free[_ ]tier/i.test(failure)) {
      return "У проекта этого ключа нет квоты на модель: на бесплатном тарифе Gemini она недоступна. Включите оплату (Billing) проекта в Google AI Studio или возьмите ключ платного проекта.";
    }
    return "Квота Gemini исчерпана. Подождите минуту и соберите ещё раз; если повторится — проверьте лимиты и оплату проекта ключа в Google AI Studio.";
  }
  if (/insufficient credits/i.test(failure)) {
    return "На счёте OpenRouter не хватает кредитов. Пополните Credits на openrouter.ai: карта или USDC, это не оплата Google.";
  }
  if (/HTTP 402\b|payment_required/i.test(failure)) {
    return "На счёте проекта ключа закончились средства. Пополните его в Google AI Studio.";
  }
  if (/User not found|No cookie auth|Missing Authentication header|No API key in the Authorization header|Malformed authentication credential|not an OpenRouter API key|API key expired|Invalid API key/i.test(failure)) {
    return "OpenRouter не принял ключ. Вставьте ключ с openrouter.ai в «Ключ Gemini».";
  }
  if (/API key not valid|API_KEY_INVALID|HTTP 401\b|UNAUTHENTICATED|ACCESS_TOKEN_TYPE_UNSUPPORTED|\bauthentication\b/i.test(failure)) {
    return "Google не принял ключ. Скопируйте ключ заново из Google AI Studio (раздел API keys) и проверьте, что он не отозван.";
  }
  if (/openrouter_key_limit|spend limit reached/i.test(failure)) {
    return "OpenRouter запретил запрос: исчерпан лимит ключа или доступ закрыт. Поднимите лимит ключа или пополните Credits.";
  }
  if (/HTTP 403\b|PERMISSION_DENIED|permission_denied/i.test(failure)) {
    return "Google запретил этот запрос для ключа. Проверьте в Google AI Studio проект ключа: ограничения ключа, верификацию и оплату.";
  }
  if (/HTTP 404\b|model_not_found|is not found|not supported for/i.test(failure)) {
    return "Сервис не знает такую модель или не даёт её этому ключу. Проверьте имя модели на вкладке «Макет», «Параметры модели».";
  }
  if (/^сеть:|Failed to fetch|NetworkError|Load failed/i.test(failure)) {
    return "Запрос не дошёл до сервиса картинок или ответ не вернулся. Проверьте VPN и поле «Базовый URL».";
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

/** Тело запроса картинки. Google — x-goog-api-key и generateContent; OpenRouter — Bearer и POST /api/v1/images. */
export function buildGeminiRequest(
  settings: AiSettings,
  prompt: string,
  ratio: string,
  apiMode: GeminiApiMode,
  imageBase64?: string,
): { url: string; headers: Record<string, string>; body: string } {
  const baseUrl = resolveImageBaseUrl(settings);
  if (isOpenRouterHost(imageHostOf(baseUrl))) {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${settings.apiKey}`,
    };
    const body: Record<string, unknown> = {
      model: openRouterModelId(settings.model),
      prompt,
      aspect_ratio: ratio,
      resolution: settings.size,
      response_format: "b64_json",
    };
    if (imageBase64) {
      body.input_references = [{
        type: "image_url",
        image_url: { url: `data:${mimeOfBase64(imageBase64)};base64,${imageBase64}` },
      }];
    }
    return { url: `${openRouterApiRoot(baseUrl)}/images`, headers, body: JSON.stringify(body) };
  }
  const base = baseUrl.replace(/\/+$/, "");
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

/**
 * Сборка ролика просит картинки у Gemini или OpenRouter только с включённой галкой и непустым ключом.
 * Сохранённый ключ при выключенной галке сюда не попадает.
 */
export function requestsPaidStills(settings: Pick<AiSettings, "filmStills" | "apiKey">): boolean {
  return settings.filmStills === true && settings.apiKey.trim().length > 0;
}

/**
 * Модель и поля — из документации OpenRouter для bytedance/seedance-2.5 (декабрь 2026):
 * POST /api/v1/videos, Bearer, frame_images[].frame_type = first_frame, duration 5.
 * 720p задан явно: без resolution провайдер может посчитать более дорогой размер.
 */
export const SEEDANCE_MODEL = "bytedance/seedance-2.5";
export const SEEDANCE_DURATION_SEC = 5;
export const SEEDANCE_ASPECT = "9:16";
export const SEEDANCE_RESOLUTION = "720p";
export const SEEDANCE_PROMPT =
  "A short vertical commercial. Start from this key visual and keep its layout, logo, colors, and lettering. Slow gentle camera drift, soft light, no new objects, no extra text, no watermark.";

/** Эту фразу видят статус и журнал, когда ролик запрашивается у Seedance. Ключа в ней нет. */
export const SEEDANCE_SENT = "Запрос ушёл в Seedance.";

/**
 * Сборка ролика зовёт Seedance только когда выбран именно он и ключ не пустой.
 * Seedream, Recraft и Flux этот запрос гасят, даже если рядом осталась старая галка.
 * generator «off» старую галку не гасит: так сохранённый seedance: true по-прежнему собирает клип.
 */
export function requestsSeedance(settings: Pick<AiSettings, "seedance" | "apiKey"> & { generator?: FilmGenerator }): boolean {
  if (settings.generator === "seedream" || settings.generator === "recraft" || settings.generator === "flux") return false;
  if (settings.generator === "seedance") return settings.apiKey.trim().length > 0;
  return settings.seedance === true && settings.apiKey.trim().length > 0;
}

/**
 * Куда слать видео. Только OpenRouter: у Google такого метода нет.
 * Ключ sk-or- идёт на openrouter.ai, даже если в поле адреса остался адрес Google.
 * Вписанный адрес OpenRouter, в том числе региональный, сохраняется.
 */
export function seedanceApiRoot(settings: Pick<AiSettings, "apiKey" | "baseUrl">): string | null {
  const resolved = resolveImageBaseUrl(settings);
  if (isOpenRouterHost(imageHostOf(resolved))) return openRouterApiRoot(resolved);
  if (isOpenRouterKey(settings.apiKey)) return openRouterApiRoot(OPENROUTER_API_ROOT);
  return null;
}

/**
 * Тело одного клипа. null — галка выключена, ключ пустой, адрес не OpenRouter или нет картинки мастера.
 * Картинка — data URL, как в описании frame_images: https или base64.
 */
export function buildSeedanceRequest(
  settings: Pick<AiSettings, "seedance" | "apiKey" | "baseUrl"> & { generator?: FilmGenerator },
  imageBase64: string,
): { url: string; headers: Record<string, string>; body: string } | null {
  if (!requestsSeedance(settings)) return null;
  const root = seedanceApiRoot(settings);
  const image = imageBase64.trim();
  if (!root || !image) return null;
  const body = {
    model: SEEDANCE_MODEL,
    prompt: SEEDANCE_PROMPT,
    duration: SEEDANCE_DURATION_SEC,
    aspect_ratio: SEEDANCE_ASPECT,
    resolution: SEEDANCE_RESOLUTION,
    frame_images: [{
      type: "image_url",
      image_url: { url: `data:${mimeOfBase64(image)};base64,${image}` },
      frame_type: "first_frame",
    }],
  };
  return {
    url: `${root}/videos`,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${settings.apiKey.trim()}`,
    },
    body: JSON.stringify(body),
  };
}

export interface SeedanceJob {
  id: string;
  status: string;
  pollingUrl: string;
  unsignedUrls: string[];
  error: string;
}

/** Разбор задания из ответа POST /videos или GET /videos/{id}. Чужой адрес в ссылках здесь ещё не отбрасывается. */
export function parseSeedanceJob(node: unknown): SeedanceJob | null {
  const root = node && typeof node === "object" && !Array.isArray(node) ? node as Record<string, unknown> : null;
  if (!root) return null;
  const id = typeof root.id === "string" ? root.id.trim() : "";
  const status = typeof root.status === "string" && root.status.trim() ? root.status.trim() : "pending";
  const pollingUrl = typeof root.polling_url === "string" ? root.polling_url.trim() : "";
  const unsignedUrls = Array.isArray(root.unsigned_urls)
    ? root.unsigned_urls.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : [];
  let error = "";
  if (typeof root.error === "string") error = root.error.trim();
  else if (root.error && typeof root.error === "object") {
    const message = (root.error as Record<string, unknown>).message;
    if (typeof message === "string") error = message.trim();
  }
  if (!id && !pollingUrl && unsignedUrls.length === 0) return null;
  return { id, status, pollingUrl, unsignedUrls, error };
}

/**
 * Ссылка на openrouter.ai или его региональный хост и только на /api/v1/videos/.
 * Относительный путь из примера документации собирается на https://openrouter.ai.
 * Чужой хост, в том числе хранилище с байтами ролика, сюда не проходит.
 */
export function allowedOpenRouterVideoUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed || /[\s\\]/.test(trimmed)) return null;
  if (trimmed.startsWith("/")) {
    if (!trimmed.startsWith("/api/v1/videos/")) return null;
    return `https://openrouter.ai${trimmed}`;
  }
  const match = /^https:\/\/([^/?#@]+)(\/[^?#]*)?(\?[^#]*)?$/i.exec(trimmed);
  if (!match) return null;
  const host = match[1].toLowerCase().replace(/:\d+$/, "");
  if (!isOpenRouterHost(host)) return null;
  const path = match[2] ?? "/";
  if (!path.startsWith("/api/v1/videos/")) return null;
  return trimmed;
}

/** Опрос задания. Абсолютный polling_url на OpenRouter берётся как есть; иначе GET {root}/videos/{id}. */
export function seedancePollUrl(root: string, job: SeedanceJob): string | null {
  const given = allowedOpenRouterVideoUrl(job.pollingUrl);
  if (given) return given;
  if (!job.id) return null;
  return `${root.replace(/\/+$/, "")}/videos/${encodeURIComponent(job.id)}`;
}

/**
 * Скачивание байтов. Сначала unsigned_urls, если это сам OpenRouter.
 * Иначе GET /content на том же хосте, что и опрос: документация отдаёт video/mp4 оттуда.
 * Ссылка на чужое хранилище не возвращается.
 */
export function seedanceDownloadUrl(root: string, job: SeedanceJob): string | null {
  for (const raw of job.unsignedUrls) {
    const safe = allowedOpenRouterVideoUrl(raw);
    if (safe) return safe;
  }
  const poll = seedancePollUrl(root, job);
  if (!poll) return null;
  const path = poll.split("?")[0].replace(/\/+$/, "");
  return path.endsWith("/content") ? path : `${path}/content`;
}

/** Видео реально поставлено заливкой. Это не файл MP4 на диске. */
export function seedancePlacedStatus(): string {
  return `${SEEDANCE_SENT} Видео стоит слоем «Seedance» в кадре «AI-ролик · Motion»: это заливка Video в файле Figma, не файл MP4 на диске. Смотреть клип: выделите слой «Seedance». Таймлайн Motion по-прежнему крутит макет KV под этим слоем. Nano Banana не вызывалась.`;
}

/** Байты могли прийти, но в макет видео не попало. Не писать, что MP4 вставлен. */
export function seedanceNotInsertedStatus(reason: string): string {
  const why = reason.replace(/\s+/g, " ").trim();
  return `${SEEDANCE_SENT} Figma не вставила MP4 в кадр${why ? `: ${why}` : ""}. Файл MP4 в макет не вставлен. Скачайте ролик в Activity на openrouter.ai. Плагин MP4 на диск не пишет.`.slice(0, 760);
}

/**
 * Картинки ролика на OpenRouter, декабрь 2026. Один словарь на все три модели.
 * Страницы моделей: bytedance-seed/seedream-5-5, recraft/recraft-v4.1, black-forest-labs/flux-3-1-image.
 * Все три — POST /api/v1/images и принимают input_references (референс KV).
 * Поля тела только из этих страниц: model, prompt, aspect_ratio 9:16, n 1, response_format b64_json, input_references.
 * b64_json — байты в ответе OpenRouter, без скачивания с чужого хранилища.
 */
export const FILM_IMAGE_MODELS: Record<FilmImageChoice, { model: string; label: string; reference: boolean }> = {
  seedream: { model: "bytedance-seed/seedream-5-5", label: "Seedream", reference: true },
  recraft: { model: "recraft/recraft-v4.1", label: "Recraft", reference: true },
  flux: { model: "black-forest-labs/flux-3-1-image", label: "Flux", reference: true },
};

export function filmImageChoice(settings: { generator?: FilmGenerator }): FilmImageChoice | null {
  if (settings.generator === "seedream" || settings.generator === "recraft" || settings.generator === "flux") return settings.generator;
  return null;
}

/** Картинки заказываются только у выбранной модели и только с непустым ключом. */
export function requestsFilmImages(settings: Pick<AiSettings, "apiKey"> & { generator?: FilmGenerator }): boolean {
  return filmImageChoice(settings) !== null && settings.apiKey.trim().length > 0;
}

/**
 * Один кадр. null — модель не выбрана, ключ пустой, это не ключ OpenRouter или промпт пустой.
 * Референс добавляется, только если страница модели принимает input_references и картинка есть.
 */
export function buildFilmImageRequest(
  settings: Pick<AiSettings, "apiKey" | "baseUrl"> & { generator?: FilmGenerator },
  prompt: string,
  imageBase64 = "",
): { url: string; headers: Record<string, string>; body: string } | null {
  const choice = filmImageChoice(settings);
  if (!choice || !requestsFilmImages(settings)) return null;
  const root = seedanceApiRoot(settings);
  const text = prompt.trim();
  if (!root || !text) return null;
  const spec = FILM_IMAGE_MODELS[choice];
  const body: Record<string, unknown> = {
    model: spec.model,
    prompt: text,
    aspect_ratio: "9:16",
    n: 1,
    response_format: "b64_json",
  };
  const image = imageBase64.trim();
  if (image && spec.reference) {
    body.input_references = [{
      type: "image_url",
      image_url: { url: `data:${mimeOfBase64(image)};base64,${image}` },
    }];
  }
  return {
    url: `${root}/images`,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${settings.apiKey.trim()}`,
    },
    body: JSON.stringify(body),
  };
}

/** Статус перед платными кадрами. Ключа в строке нет. */
export function filmImageSentStatus(choice: FilmImageChoice, referenced: boolean): string {
  const spec = FILM_IMAGE_MODELS[choice];
  const ref = spec.reference
    ? (referenced ? "Референс — картинка мастера KV." : "Референс мастера не приложен: ушёл только промпт шота.")
    : "У этой модели на OpenRouter нет входа картинки: ушёл только промпт шота.";
  return `Запрос ушёл в ${spec.label} (${spec.model}). ${ref} Каждый кадр списывает кредиты OpenRouter.`;
}

/** Картинка из POST /api/v1/images. Чужой URL не возвращается: его нельзя качать. */
export function readFilmImage(payload: unknown): { kind: "bytes"; data: string } | { kind: "remote"; url: string } | { kind: "foreign" } | null {
  const root = asRecord(payload);
  const item = asRecord(root ? asList(root.data)[0] : undefined);
  if (!item) return null;
  if (typeof item.b64_json === "string" && item.b64_json.trim()) {
    return { kind: "bytes", data: inlineBytes(item.b64_json).data };
  }
  if (typeof item.url === "string" && item.url.trim()) {
    const url = item.url.trim();
    return isOpenRouterHost(imageHostOf(url)) ? { kind: "remote", url } : { kind: "foreign" };
  }
  return null;
}

/** Пустое поле не стирает ключ, который уже лежит в clientStorage. Новый ключ из поля побеждает. */
export function withSavedApiKey(current: AiSettings, saved: AiSettings): AiSettings {
  const live = current.apiKey.trim();
  if (live) return { ...current, apiKey: live };
  const stored = saved.apiKey.trim();
  if (!stored) return { ...current, apiKey: "" };
  return { ...current, apiKey: stored };
}
