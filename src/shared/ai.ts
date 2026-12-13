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
}

export const DEFAULT_AI: AiSettings = {
  enabled: true,
  apiKey: "",
  model: "gemini-nano-banana-2.1",
  size: "2K",
  anchor: "center",
  keep: true,
  extra: "",
  apiMode: "interactions",
  baseUrl: "https://generativelanguage.googleapis.com",
};

export function readAiSettings(raw: unknown): AiSettings {
  const record = raw && typeof raw === "object" ? raw as Partial<AiSettings> : {};
  const size = record.size === "1K" || record.size === "4K" ? record.size : "2K";
  const anchor = record.anchor === "start" || record.anchor === "end" ? record.anchor : "center";
  const apiMode = record.apiMode === "generateContent" ? "generateContent" : "interactions";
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
  };
}

/** Короткий текст ошибки Gemini: код HTTP и сообщение API, без ключа. */
export function formatApiError(status: number, body: string): string {
  let detail = body.replace(/\s+/g, " ").trim();
  try {
    const parsed = JSON.parse(body) as { error?: { message?: unknown } };
    const message = parsed.error && typeof parsed.error.message === "string" ? parsed.error.message.trim() : "";
    if (message) detail = message.replace(/\s+/g, " ");
  } catch {
    // Тело не JSON — остаётся обрезанный ответ.
  }
  return `HTTP ${status}: ${detail}`.slice(0, 240);
}

/** Пустое поле не стирает ключ, который уже лежит в clientStorage. Новый ключ из поля побеждает. */
export function withSavedApiKey(current: AiSettings, saved: AiSettings): AiSettings {
  const live = current.apiKey.trim();
  if (live) return { ...current, apiKey: live };
  const stored = saved.apiKey.trim();
  if (!stored) return { ...current, apiKey: "" };
  return { ...current, apiKey: stored };
}
