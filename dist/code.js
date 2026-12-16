"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __objRest = (source, exclude) => {
    var target = {};
    for (var prop in source)
      if (__hasOwnProp.call(source, prop) && exclude.indexOf(prop) < 0)
        target[prop] = source[prop];
    if (source != null && __getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(source)) {
        if (exclude.indexOf(prop) < 0 && __propIsEnum.call(source, prop))
          target[prop] = source[prop];
      }
    return target;
  };

  // src/shared/ai.ts
  var AI_SETTINGS_REV = 2;
  var DEFAULT_AI = {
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
    rev: AI_SETTINGS_REV
  };
  function readAiSettings(raw) {
    const record = raw && typeof raw === "object" ? raw : {};
    const size = record.size === "1K" || record.size === "4K" ? record.size : "2K";
    const anchor = record.anchor === "start" || record.anchor === "end" ? record.anchor : "center";
    const chosen = record.rev === AI_SETTINGS_REV;
    const apiMode = chosen && record.apiMode === "interactions" ? "interactions" : DEFAULT_AI.apiMode;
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
      rev: AI_SETTINGS_REV
    };
  }
  function readFilmGenerator(value, legacySeedance = false) {
    if (value === "off" || value === "seedance" || value === "seedream" || value === "recraft" || value === "flux") return value;
    if (value == null || value === "") return legacySeedance ? "seedance" : "off";
    return "off";
  }
  function describeThrown(error) {
    if (typeof error === "string") return error;
    if (error instanceof Error) return error.message || error.name;
    if (error && typeof error === "object") {
      const record = error;
      for (const key of ["message", "reason", "error"]) {
        const value = record[key];
        if (typeof value === "string" && value.trim()) return value.trim();
      }
      try {
        const json = JSON.stringify(error);
        if (json && json !== "{}") return json;
      } catch (e) {
      }
    }
    const text = String(error);
    return text === "[object Object]" ? "\u0441\u0435\u0442\u0435\u0432\u0430\u044F \u043E\u0448\u0438\u0431\u043A\u0430" : text;
  }
  function formatApiError(status, body) {
    let detail = body.replace(/\s+/g, " ").trim();
    let code = "";
    try {
      const parsed = JSON.parse(body);
      const first = Array.isArray(parsed) ? parsed[0] : parsed;
      const error = first && typeof first === "object" ? first.error : void 0;
      if (typeof error === "string" && error.trim()) {
        detail = error.replace(/\s+/g, " ").trim();
      } else if (error && typeof error === "object") {
        const record = error;
        if (typeof record.message === "string" && record.message.trim()) detail = record.message.replace(/\s+/g, " ").trim();
        const meta = record.metadata;
        if (meta && typeof meta === "object" && !Array.isArray(meta)) {
          const source = meta.limit_source;
          if (typeof source === "string" && source.trim() && !detail.includes(source.trim())) {
            detail = `${detail} (${source.trim()})`;
          }
        }
        if (typeof record.status === "string" && record.status.trim()) code = record.status.trim();
        else if (typeof record.code === "string" && record.code.trim()) code = record.code.trim();
      }
    } catch (e) {
    }
    if (!detail) detail = "\u043E\u0442\u0432\u0435\u0442 \u0431\u0435\u0437 \u0442\u0435\u043A\u0441\u0442\u0430 \u043E\u0448\u0438\u0431\u043A\u0438";
    return `HTTP ${status}${code ? ` ${code}` : ""}: ${detail}`.slice(0, 600);
  }
  function asRecord(value) {
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  }
  function asList(value) {
    return Array.isArray(value) ? value : [];
  }
  function mimeOf(record) {
    if (typeof record.mime_type === "string") return record.mime_type;
    if (typeof record.mimeType === "string") return record.mimeType;
    if (typeof record.media_type === "string") return record.media_type;
    return "";
  }
  function redactSecret(text, secret) {
    const key = secret.trim();
    return key ? text.split(key).join("\u2026") : text;
  }
  function inlineBytes(raw) {
    const match = /^data:([^;,]+);base64,([\s\S]+)$/i.exec(raw.trim());
    if (!match) return { data: raw, mime: "" };
    return { data: match[2].replace(/\s+/g, ""), mime: match[1].toLowerCase() };
  }
  function imageHostOf(baseUrl) {
    var _a, _b;
    const trimmed = baseUrl.trim();
    if (!trimmed) return "";
    const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const afterScheme = withScheme.replace(/^[a-z][a-z0-9+.-]*:\/\//i, "");
    const hostPort = (_b = ((_a = afterScheme.split("/")[0]) != null ? _a : "").split("@").pop()) != null ? _b : "";
    const host = hostPort.includes(":") ? hostPort.slice(0, hostPort.lastIndexOf(":")) : hostPort;
    return host.toLowerCase();
  }
  function isOpenRouterHost(host) {
    return host === "openrouter.ai" || host.endsWith(".openrouter.ai");
  }
  function isOpenRouterKey(apiKey) {
    return apiKey.trim().startsWith("sk-or-");
  }
  var OPENROUTER_API_ROOT = "https://openrouter.ai/api/v1";
  var OPENROUTER_ROUTE_NOTE = "\u0417\u0430\u043F\u0440\u043E\u0441 \u0443\u0448\u0451\u043B \u0432 OpenRouter.";
  function resolveImageBaseUrl(settings) {
    if (!settings.baseUrl.trim() && isOpenRouterKey(settings.apiKey)) return OPENROUTER_API_ROOT;
    return absoluteBase(settings.baseUrl);
  }
  function withRouteNote(detail, baseUrl) {
    const text = detail.replace(/\s+/g, " ").trim();
    if (!isOpenRouterHost(imageHostOf(baseUrl))) return text;
    if (text.startsWith(OPENROUTER_ROUTE_NOTE)) return text;
    return `${OPENROUTER_ROUTE_NOTE} ${text}`;
  }
  function openRouterModelId(model) {
    const id = model.trim();
    return id.includes("/") ? id : `google/${id}`;
  }
  function absoluteBase(raw) {
    const trimmed = raw.trim().replace(/\/+$/, "");
    if (!trimmed) return DEFAULT_AI.baseUrl;
    return /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  }
  function openRouterApiRoot(baseUrl) {
    const trimmed = absoluteBase(baseUrl).replace(/\/+$/, "").replace(/\/images$/i, "");
    if (/\/api\/v1$/i.test(trimmed)) return trimmed;
    return `${trimmed}/api/v1`;
  }
  function findGeminiImage(node) {
    var _a, _b;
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
        const content = asRecord((_a = asRecord(candidate)) == null ? void 0 : _a.content);
        for (const raw of asList(content == null ? void 0 : content.parts)) {
          const part = asRecord(raw);
          if (!part || part.thought === true) continue;
          const inline = (_b = asRecord(part.inlineData)) != null ? _b : asRecord(part.inline_data);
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
    let found = null;
    const walk2 = (value) => {
      if (!value || typeof value !== "object") return;
      if (Array.isArray(value)) {
        value.forEach(walk2);
        return;
      }
      const record = value;
      if (record.thought === true || record.type === "thought") return;
      const mime = mimeOf(record);
      if (typeof record.data === "string" && record.data.length > 500 && (record.type === "image" || mime.startsWith("image/"))) {
        found = { data: record.data, mime: mime || "image/png" };
      }
      Object.keys(record).forEach((key) => walk2(record[key]));
    };
    walk2(node);
    return found;
  }
  function describeNoImage(parsed, bodyText = "") {
    var _a;
    const bits = [];
    const texts = [];
    const root = asRecord(parsed);
    if (root) {
      for (const raw of asList(root.data)) {
        const item = asRecord(raw);
        if (item && typeof item.url === "string" && item.url.trim() && typeof item.b64_json !== "string") {
          bits.push("\u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0430 \u043F\u0440\u0438\u0448\u043B\u0430 \u0441\u0441\u044B\u043B\u043A\u043E\u0439, \u0430 \u043D\u0435 \u0434\u0430\u043D\u043D\u044B\u043C\u0438");
        }
      }
      const feedback = asRecord(root.promptFeedback);
      if (feedback && typeof feedback.blockReason === "string") {
        const why = typeof feedback.blockReasonMessage === "string" ? ` \u2014 ${feedback.blockReasonMessage}` : "";
        bits.push(`\u0437\u0430\u043F\u0440\u043E\u0441 \u043E\u0442\u043A\u043B\u043E\u043D\u0451\u043D, blockReason ${feedback.blockReason}${why}`);
      }
      for (const raw of asList(root.candidates)) {
        const candidate = asRecord(raw);
        if (!candidate) continue;
        if (typeof candidate.finishReason === "string" && candidate.finishReason !== "STOP") {
          const why = typeof candidate.finishMessage === "string" ? ` \u2014 ${candidate.finishMessage}` : "";
          bits.push(`finishReason ${candidate.finishReason}${why}`);
        }
        for (const rawPart of asList((_a = asRecord(candidate.content)) == null ? void 0 : _a.parts)) {
          const part = asRecord(rawPart);
          if (part && part.thought !== true && typeof part.text === "string") texts.push(part.text);
        }
      }
      if (typeof root.status === "string" && root.status !== "completed") bits.push(`status ${root.status}`);
      const error = asRecord(root.error);
      if (error) {
        const code = typeof error.code === "string" || typeof error.code === "number" ? String(error.code) : "";
        const message = typeof error.message === "string" ? error.message : "";
        if (code || message) bits.push(`\u043E\u0448\u0438\u0431\u043A\u0430 ${[code, message].filter(Boolean).join(": ")}`);
      }
      for (const raw of asList(root.steps)) {
        const step = asRecord(raw);
        if (!step || step.type !== "model_output") continue;
        for (const rawItem of asList(step.content)) {
          const item = asRecord(rawItem);
          if (!item) continue;
          if (item.type === "text" && typeof item.text === "string") texts.push(item.text);
          if (item.type === "image" && typeof item.data !== "string") bits.push("\u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0430 \u043F\u0440\u0438\u0448\u043B\u0430 \u0441\u0441\u044B\u043B\u043A\u043E\u0439, \u0430 \u043D\u0435 \u0434\u0430\u043D\u043D\u044B\u043C\u0438");
        }
      }
    }
    const said = texts.join(" ").replace(/\s+/g, " ").trim();
    if (said) bits.push(`\u043C\u043E\u0434\u0435\u043B\u044C \u043E\u0442\u0432\u0435\u0442\u0438\u043B\u0430 \u0442\u0435\u043A\u0441\u0442\u043E\u043C: \xAB${said.slice(0, 160)}\xBB`);
    if (bits.length === 0) {
      const raw = bodyText.replace(/\s+/g, " ").trim();
      bits.push(raw ? `\u043E\u0442\u0432\u0435\u0442: ${raw.slice(0, 200)}` : "\u043E\u0442\u0432\u0435\u0442 \u043F\u0443\u0441\u0442\u043E\u0439");
    }
    return `\u0432 \u043E\u0442\u0432\u0435\u0442\u0435 \u043D\u0435\u0442 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F: ${bits.join("; ")}`.slice(0, 420);
  }
  function shouldTryOtherApi(failure) {
    if (failure.startsWith("\u0432 \u043E\u0442\u0432\u0435\u0442\u0435 \u043D\u0435\u0442 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F")) {
      return !/SAFETY|PROHIBITED|RECITATION|blockReason|content_blocked|spii|blocklist/i.test(failure);
    }
    const status = /^HTTP (\d{3})\b/.exec(failure);
    if (!status) return false;
    const code = Number(status[1]);
    if (code === 400) return !/location is not supported|API key|api_key|FAILED_PRECONDITION|failed_precondition/i.test(failure);
    return code === 404 || code === 405 || code === 415 || code === 500 || code === 501;
  }
  function isFatalGeminiFailure(failure) {
    const text = failure.trim().startsWith(OPENROUTER_ROUTE_NOTE) ? failure.trim().slice(OPENROUTER_ROUTE_NOTE.length).trim() : failure.trim();
    if (!/^(в ответе нет изображения|Gemini прислал|Figma не приняла|пустой ответ модели)/.test(text)) return true;
    return /HTTP (401|402|403|429)\b|сеть:|таймаут/.test(text);
  }
  function explainOpenRouterFailure(failure) {
    if (/insufficient credits/i.test(failure)) {
      return "\u041D\u0430 \u0441\u0447\u0451\u0442\u0435 OpenRouter \u043D\u0435 \u0445\u0432\u0430\u0442\u0430\u0435\u0442 \u043A\u0440\u0435\u0434\u0438\u0442\u043E\u0432. \u041F\u043E\u043F\u043E\u043B\u043D\u0438\u0442\u0435 Credits \u043D\u0430 openrouter.ai: \u043A\u0430\u0440\u0442\u0430 \u0438\u043B\u0438 USDC, \u044D\u0442\u043E \u043D\u0435 \u043E\u043F\u043B\u0430\u0442\u0430 Google.";
    }
    if (/User not found|No cookie auth|Missing Authentication header|No API key in the Authorization header|Malformed authentication credential|not an OpenRouter API key|API key expired|Invalid API key/i.test(failure)) {
      return "OpenRouter \u043D\u0435 \u043F\u0440\u0438\u043D\u044F\u043B \u043A\u043B\u044E\u0447. \u0412\u0441\u0442\u0430\u0432\u044C\u0442\u0435 \u043A\u043B\u044E\u0447 \u0441 openrouter.ai \u0432 \xAB\u041A\u043B\u044E\u0447 Gemini\xBB.";
    }
    if (/openrouter_key_limit|spend limit reached/i.test(failure)) {
      return "OpenRouter \u0437\u0430\u043F\u0440\u0435\u0442\u0438\u043B \u0437\u0430\u043F\u0440\u043E\u0441: \u0438\u0441\u0447\u0435\u0440\u043F\u0430\u043D \u043B\u0438\u043C\u0438\u0442 \u043A\u043B\u044E\u0447\u0430 \u0438\u043B\u0438 \u0434\u043E\u0441\u0442\u0443\u043F \u0437\u0430\u043A\u0440\u044B\u0442. \u041F\u043E\u0434\u043D\u0438\u043C\u0438\u0442\u0435 \u043B\u0438\u043C\u0438\u0442 \u043A\u043B\u044E\u0447\u0430 \u0438\u043B\u0438 \u043F\u043E\u043F\u043E\u043B\u043D\u0438\u0442\u0435 Credits.";
    }
    if (/HTTP 404\b|model_not_found|is not found|not supported for/i.test(failure)) {
      return "\u0421\u0435\u0440\u0432\u0438\u0441 \u043D\u0435 \u0437\u043D\u0430\u0435\u0442 \u0442\u0430\u043A\u0443\u044E \u043C\u043E\u0434\u0435\u043B\u044C \u0438\u043B\u0438 \u043D\u0435 \u0434\u0430\u0451\u0442 \u0435\u0451 \u044D\u0442\u043E\u043C\u0443 \u043A\u043B\u044E\u0447\u0443. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0438\u043C\u044F \u043C\u043E\u0434\u0435\u043B\u0438 \u043D\u0430 \u0432\u043A\u043B\u0430\u0434\u043A\u0435 \xAB\u041C\u0430\u043A\u0435\u0442\xBB, \xAB\u041F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u044B \u043C\u043E\u0434\u0435\u043B\u0438\xBB.";
    }
    return "";
  }
  function explainGeminiFailure(failure) {
    if (failure.includes(OPENROUTER_ROUTE_NOTE)) return explainOpenRouterFailure(failure);
    if (/location is not supported|unsupported (user )?(location|country|region)/i.test(failure)) {
      return "Google \u043D\u0435 \u043E\u0431\u0441\u043B\u0443\u0436\u0438\u0432\u0430\u0435\u0442 \u0441\u0442\u0440\u0430\u043D\u0443, \u0438\u0437 \u043A\u043E\u0442\u043E\u0440\u043E\u0439 \u043F\u0440\u0438\u0448\u0451\u043B \u0437\u0430\u043F\u0440\u043E\u0441. \u0412\u043A\u043B\u044E\u0447\u0438\u0442\u0435 VPN \u0441\u043E \u0441\u0442\u0440\u0430\u043D\u043E\u0439 \u0438\u0437 \u0441\u043F\u0438\u0441\u043A\u0430 Gemini API \u0442\u0430\u043A, \u0447\u0442\u043E\u0431\u044B \u0447\u0435\u0440\u0435\u0437 \u043D\u0435\u0433\u043E \u0448\u043B\u0430 \u0438 Figma; \u043A\u043B\u044E\u0447 \u043C\u0435\u043D\u044F\u0442\u044C \u043D\u0435 \u043D\u0443\u0436\u043D\u043E.";
    }
    if (/HTTP 429\b|RESOURCE_EXHAUSTED|quota_exceeded|rate_limit_exceeded|too_many_requests/i.test(failure)) {
      if (/limit:\s*0\b|free[_ ]tier/i.test(failure)) {
        return "\u0423 \u043F\u0440\u043E\u0435\u043A\u0442\u0430 \u044D\u0442\u043E\u0433\u043E \u043A\u043B\u044E\u0447\u0430 \u043D\u0435\u0442 \u043A\u0432\u043E\u0442\u044B \u043D\u0430 \u043C\u043E\u0434\u0435\u043B\u044C: \u043D\u0430 \u0431\u0435\u0441\u043F\u043B\u0430\u0442\u043D\u043E\u043C \u0442\u0430\u0440\u0438\u0444\u0435 Gemini \u043E\u043D\u0430 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430. \u0412\u043A\u043B\u044E\u0447\u0438\u0442\u0435 \u043E\u043F\u043B\u0430\u0442\u0443 (Billing) \u043F\u0440\u043E\u0435\u043A\u0442\u0430 \u0432 Google AI Studio \u0438\u043B\u0438 \u0432\u043E\u0437\u044C\u043C\u0438\u0442\u0435 \u043A\u043B\u044E\u0447 \u043F\u043B\u0430\u0442\u043D\u043E\u0433\u043E \u043F\u0440\u043E\u0435\u043A\u0442\u0430.";
      }
      return "\u041A\u0432\u043E\u0442\u0430 Gemini \u0438\u0441\u0447\u0435\u0440\u043F\u0430\u043D\u0430. \u041F\u043E\u0434\u043E\u0436\u0434\u0438\u0442\u0435 \u043C\u0438\u043D\u0443\u0442\u0443 \u0438 \u0441\u043E\u0431\u0435\u0440\u0438\u0442\u0435 \u0435\u0449\u0451 \u0440\u0430\u0437; \u0435\u0441\u043B\u0438 \u043F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0441\u044F \u2014 \u043F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u043B\u0438\u043C\u0438\u0442\u044B \u0438 \u043E\u043F\u043B\u0430\u0442\u0443 \u043F\u0440\u043E\u0435\u043A\u0442\u0430 \u043A\u043B\u044E\u0447\u0430 \u0432 Google AI Studio.";
    }
    if (/insufficient credits/i.test(failure)) {
      return "\u041D\u0430 \u0441\u0447\u0451\u0442\u0435 OpenRouter \u043D\u0435 \u0445\u0432\u0430\u0442\u0430\u0435\u0442 \u043A\u0440\u0435\u0434\u0438\u0442\u043E\u0432. \u041F\u043E\u043F\u043E\u043B\u043D\u0438\u0442\u0435 Credits \u043D\u0430 openrouter.ai: \u043A\u0430\u0440\u0442\u0430 \u0438\u043B\u0438 USDC, \u044D\u0442\u043E \u043D\u0435 \u043E\u043F\u043B\u0430\u0442\u0430 Google.";
    }
    if (/HTTP 402\b|payment_required/i.test(failure)) {
      return "\u041D\u0430 \u0441\u0447\u0451\u0442\u0435 \u043F\u0440\u043E\u0435\u043A\u0442\u0430 \u043A\u043B\u044E\u0447\u0430 \u0437\u0430\u043A\u043E\u043D\u0447\u0438\u043B\u0438\u0441\u044C \u0441\u0440\u0435\u0434\u0441\u0442\u0432\u0430. \u041F\u043E\u043F\u043E\u043B\u043D\u0438\u0442\u0435 \u0435\u0433\u043E \u0432 Google AI Studio.";
    }
    if (/User not found|No cookie auth|Missing Authentication header|No API key in the Authorization header|Malformed authentication credential|not an OpenRouter API key|API key expired|Invalid API key/i.test(failure)) {
      return "OpenRouter \u043D\u0435 \u043F\u0440\u0438\u043D\u044F\u043B \u043A\u043B\u044E\u0447. \u0412\u0441\u0442\u0430\u0432\u044C\u0442\u0435 \u043A\u043B\u044E\u0447 \u0441 openrouter.ai \u0432 \xAB\u041A\u043B\u044E\u0447 Gemini\xBB.";
    }
    if (/API key not valid|API_KEY_INVALID|HTTP 401\b|UNAUTHENTICATED|ACCESS_TOKEN_TYPE_UNSUPPORTED|\bauthentication\b/i.test(failure)) {
      return "Google \u043D\u0435 \u043F\u0440\u0438\u043D\u044F\u043B \u043A\u043B\u044E\u0447. \u0421\u043A\u043E\u043F\u0438\u0440\u0443\u0439\u0442\u0435 \u043A\u043B\u044E\u0447 \u0437\u0430\u043D\u043E\u0432\u043E \u0438\u0437 Google AI Studio (\u0440\u0430\u0437\u0434\u0435\u043B API keys) \u0438 \u043F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435, \u0447\u0442\u043E \u043E\u043D \u043D\u0435 \u043E\u0442\u043E\u0437\u0432\u0430\u043D.";
    }
    if (/openrouter_key_limit|spend limit reached/i.test(failure)) {
      return "OpenRouter \u0437\u0430\u043F\u0440\u0435\u0442\u0438\u043B \u0437\u0430\u043F\u0440\u043E\u0441: \u0438\u0441\u0447\u0435\u0440\u043F\u0430\u043D \u043B\u0438\u043C\u0438\u0442 \u043A\u043B\u044E\u0447\u0430 \u0438\u043B\u0438 \u0434\u043E\u0441\u0442\u0443\u043F \u0437\u0430\u043A\u0440\u044B\u0442. \u041F\u043E\u0434\u043D\u0438\u043C\u0438\u0442\u0435 \u043B\u0438\u043C\u0438\u0442 \u043A\u043B\u044E\u0447\u0430 \u0438\u043B\u0438 \u043F\u043E\u043F\u043E\u043B\u043D\u0438\u0442\u0435 Credits.";
    }
    if (/HTTP 403\b|PERMISSION_DENIED|permission_denied/i.test(failure)) {
      return "Google \u0437\u0430\u043F\u0440\u0435\u0442\u0438\u043B \u044D\u0442\u043E\u0442 \u0437\u0430\u043F\u0440\u043E\u0441 \u0434\u043B\u044F \u043A\u043B\u044E\u0447\u0430. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0432 Google AI Studio \u043F\u0440\u043E\u0435\u043A\u0442 \u043A\u043B\u044E\u0447\u0430: \u043E\u0433\u0440\u0430\u043D\u0438\u0447\u0435\u043D\u0438\u044F \u043A\u043B\u044E\u0447\u0430, \u0432\u0435\u0440\u0438\u0444\u0438\u043A\u0430\u0446\u0438\u044E \u0438 \u043E\u043F\u043B\u0430\u0442\u0443.";
    }
    if (/HTTP 404\b|model_not_found|is not found|not supported for/i.test(failure)) {
      return "\u0421\u0435\u0440\u0432\u0438\u0441 \u043D\u0435 \u0437\u043D\u0430\u0435\u0442 \u0442\u0430\u043A\u0443\u044E \u043C\u043E\u0434\u0435\u043B\u044C \u0438\u043B\u0438 \u043D\u0435 \u0434\u0430\u0451\u0442 \u0435\u0451 \u044D\u0442\u043E\u043C\u0443 \u043A\u043B\u044E\u0447\u0443. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 \u0438\u043C\u044F \u043C\u043E\u0434\u0435\u043B\u0438 \u043D\u0430 \u0432\u043A\u043B\u0430\u0434\u043A\u0435 \xAB\u041C\u0430\u043A\u0435\u0442\xBB, \xAB\u041F\u0430\u0440\u0430\u043C\u0435\u0442\u0440\u044B \u043C\u043E\u0434\u0435\u043B\u0438\xBB.";
    }
    if (/^сеть:|Failed to fetch|NetworkError|Load failed/i.test(failure)) {
      return "\u0417\u0430\u043F\u0440\u043E\u0441 \u043D\u0435 \u0434\u043E\u0448\u0451\u043B \u0434\u043E \u0441\u0435\u0440\u0432\u0438\u0441\u0430 \u043A\u0430\u0440\u0442\u0438\u043D\u043E\u043A \u0438\u043B\u0438 \u043E\u0442\u0432\u0435\u0442 \u043D\u0435 \u0432\u0435\u0440\u043D\u0443\u043B\u0441\u044F. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 VPN \u0438 \u043F\u043E\u043B\u0435 \xAB\u0411\u0430\u0437\u043E\u0432\u044B\u0439 URL\xBB.";
    }
    if (/таймаут/i.test(failure)) {
      return "Google \u043D\u0435 \u043E\u0442\u0432\u0435\u0442\u0438\u043B \u0437\u0430 \u043E\u0442\u0432\u0435\u0434\u0451\u043D\u043D\u043E\u0435 \u0432\u0440\u0435\u043C\u044F. \u0421\u043E\u0431\u0435\u0440\u0438\u0442\u0435 \u0435\u0449\u0451 \u0440\u0430\u0437: \u0433\u043E\u0442\u043E\u0432\u044B\u0435 \u0441\u043B\u043E\u0438 \u043F\u043E\u0432\u0442\u043E\u0440\u043D\u043E \u043D\u0435 \u0437\u0430\u043F\u0440\u0430\u0448\u0438\u0432\u0430\u044E\u0442\u0441\u044F.";
    }
    if (/HTTP 5\d\d\b|UNAVAILABLE|service_unavailable|overloaded/i.test(failure)) {
      return "\u0421\u0435\u0440\u0432\u0438\u0441 Gemini \u0441\u0435\u0439\u0447\u0430\u0441 \u043F\u0435\u0440\u0435\u0433\u0440\u0443\u0436\u0435\u043D \u0438\u043B\u0438 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D. \u0421\u043E\u0431\u0435\u0440\u0438\u0442\u0435 \u0435\u0449\u0451 \u0440\u0430\u0437 \u0447\u0435\u0440\u0435\u0437 \u043D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u043E \u043C\u0438\u043D\u0443\u0442.";
    }
    if (/ответ не JSON/i.test(failure)) {
      return "\u0412\u043C\u0435\u0441\u0442\u043E \u043E\u0442\u0432\u0435\u0442\u0430 Gemini \u043F\u0440\u0438\u0448\u043B\u0430 \u0447\u0443\u0436\u0430\u044F \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0430. \u041F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 VPN, \u043F\u0440\u043E\u043A\u0441\u0438 \u0438 \u043F\u043E\u043B\u0435 \xAB\u0411\u0430\u0437\u043E\u0432\u044B\u0439 URL\xBB.";
    }
    if (/SAFETY|PROHIBITED|RECITATION|blockReason|content_blocked/i.test(failure)) {
      return "\u041C\u043E\u0434\u0435\u043B\u044C \u043E\u0442\u043A\u0430\u0437\u0430\u043B\u0430\u0441\u044C \u0440\u0438\u0441\u043E\u0432\u0430\u0442\u044C \u044D\u0442\u043E\u0442 \u043A\u0430\u0434\u0440 \u043F\u043E \u043F\u0440\u0430\u0432\u0438\u043B\u0430\u043C \u043A\u043E\u043D\u0442\u0435\u043D\u0442\u0430.";
    }
    if (/в ответе нет изображения/i.test(failure)) {
      return "\u041C\u043E\u0434\u0435\u043B\u044C \u043E\u0442\u0432\u0435\u0442\u0438\u043B\u0430 \u0431\u0435\u0437 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0438. \u0421\u043E\u0431\u0435\u0440\u0438\u0442\u0435 \u0435\u0449\u0451 \u0440\u0430\u0437.";
    }
    return "";
  }
  function otherApiMode(mode) {
    return mode === "interactions" ? "generateContent" : "interactions";
  }
  function apiModeLabel(mode) {
    return mode === "interactions" ? "Interactions API" : "generateContent";
  }
  function buildGeminiRequest(settings, prompt, ratio, apiMode, imageBase64) {
    const baseUrl = resolveImageBaseUrl(settings);
    if (isOpenRouterHost(imageHostOf(baseUrl))) {
      const headers2 = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${settings.apiKey}`
      };
      const body2 = {
        model: openRouterModelId(settings.model),
        prompt,
        aspect_ratio: ratio,
        resolution: settings.size,
        response_format: "b64_json"
      };
      if (imageBase64) {
        body2.input_references = [{
          type: "image_url",
          image_url: { url: `data:${mimeOfBase64(imageBase64)};base64,${imageBase64}` }
        }];
      }
      return { url: `${openRouterApiRoot(baseUrl)}/images`, headers: headers2, body: JSON.stringify(body2) };
    }
    const base = baseUrl.replace(/\/+$/, "");
    const headers = {
      "Content-Type": "application/json",
      "x-goog-api-key": settings.apiKey
    };
    let url;
    let body;
    if (apiMode === "generateContent") {
      url = `${base}/v1beta/models/${encodeURIComponent(settings.model)}:generateContent`;
      const parts = [{ text: prompt }];
      if (imageBase64) parts.push({ inlineData: { mimeType: mimeOfBase64(imageBase64), data: imageBase64 } });
      body = {
        contents: [{ parts }],
        generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: ratio, imageSize: settings.size } }
      };
    } else {
      url = `${base}/v1beta/interactions`;
      const input = [{ type: "text", text: prompt }];
      if (imageBase64) input.push({ type: "image", mime_type: mimeOfBase64(imageBase64), data: imageBase64 });
      body = {
        model: settings.model,
        input,
        response_format: { type: "image", mime_type: "image/png", aspect_ratio: ratio, image_size: settings.size }
      };
    }
    return { url, headers, body: JSON.stringify(body) };
  }
  function mimeOfBase64(data) {
    if (data.startsWith("/9j/")) return "image/jpeg";
    if (data.startsWith("iVBORw0KGgo")) return "image/png";
    return "image/png";
  }
  function requestsPaidStills(settings) {
    return settings.filmStills === true && settings.apiKey.trim().length > 0;
  }
  var SEEDANCE_MODEL = "bytedance/seedance-2.5";
  var SEEDANCE_DURATION_SEC = 5;
  var SEEDANCE_ASPECT = "9:16";
  var SEEDANCE_RESOLUTION = "720p";
  var SEEDANCE_PROMPT = "A short vertical commercial. Start from this key visual and keep its layout, logo, colors, and lettering. Slow gentle camera drift, soft light, no new objects, no extra text, no watermark.";
  var SEEDANCE_SENT = "\u0417\u0430\u043F\u0440\u043E\u0441 \u0443\u0448\u0451\u043B \u0432 Seedance.";
  function requestsSeedance(settings) {
    if (settings.generator === "seedream" || settings.generator === "recraft" || settings.generator === "flux") return false;
    if (settings.generator === "seedance") return settings.apiKey.trim().length > 0;
    return settings.seedance === true && settings.apiKey.trim().length > 0;
  }
  function seedanceApiRoot(settings) {
    const resolved = resolveImageBaseUrl(settings);
    if (isOpenRouterHost(imageHostOf(resolved))) return openRouterApiRoot(resolved);
    if (isOpenRouterKey(settings.apiKey)) return openRouterApiRoot(OPENROUTER_API_ROOT);
    return null;
  }
  function buildSeedanceRequest(settings, imageBase64) {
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
        frame_type: "first_frame"
      }]
    };
    return {
      url: `${root}/videos`,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${settings.apiKey.trim()}`
      },
      body: JSON.stringify(body)
    };
  }
  function parseSeedanceJob(node) {
    const root = node && typeof node === "object" && !Array.isArray(node) ? node : null;
    if (!root) return null;
    const id = typeof root.id === "string" ? root.id.trim() : "";
    const status = typeof root.status === "string" && root.status.trim() ? root.status.trim() : "pending";
    const pollingUrl = typeof root.polling_url === "string" ? root.polling_url.trim() : "";
    const unsignedUrls = Array.isArray(root.unsigned_urls) ? root.unsigned_urls.filter((item) => typeof item === "string" && item.trim().length > 0) : [];
    let error = "";
    if (typeof root.error === "string") error = root.error.trim();
    else if (root.error && typeof root.error === "object") {
      const message = root.error.message;
      if (typeof message === "string") error = message.trim();
    }
    if (!id && !pollingUrl && unsignedUrls.length === 0) return null;
    return { id, status, pollingUrl, unsignedUrls, error };
  }
  function allowedOpenRouterVideoUrl(raw) {
    var _a;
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
    const path = (_a = match[2]) != null ? _a : "/";
    if (!path.startsWith("/api/v1/videos/")) return null;
    return trimmed;
  }
  function seedancePollUrl(root, job) {
    const given = allowedOpenRouterVideoUrl(job.pollingUrl);
    if (given) return given;
    if (!job.id) return null;
    return `${root.replace(/\/+$/, "")}/videos/${encodeURIComponent(job.id)}`;
  }
  function seedanceDownloadUrl(root, job) {
    for (const raw of job.unsignedUrls) {
      const safe = allowedOpenRouterVideoUrl(raw);
      if (safe) return safe;
    }
    const poll = seedancePollUrl(root, job);
    if (!poll) return null;
    const path = poll.split("?")[0].replace(/\/+$/, "");
    return path.endsWith("/content") ? path : `${path}/content`;
  }
  function seedancePlacedStatus() {
    return `${SEEDANCE_SENT} \u0412\u0438\u0434\u0435\u043E \u0441\u0442\u043E\u0438\u0442 \u0441\u043B\u043E\u0435\u043C \xABSeedance\xBB \u0432 \u043A\u0430\u0434\u0440\u0435 \xABAI-\u0440\u043E\u043B\u0438\u043A \xB7 Motion\xBB: \u044D\u0442\u043E \u0437\u0430\u043B\u0438\u0432\u043A\u0430 Video \u0432 \u0444\u0430\u0439\u043B\u0435 Figma, \u043D\u0435 \u0444\u0430\u0439\u043B MP4 \u043D\u0430 \u0434\u0438\u0441\u043A\u0435. \u0421\u043C\u043E\u0442\u0440\u0435\u0442\u044C \u043A\u043B\u0438\u043F: \u0432\u044B\u0434\u0435\u043B\u0438\u0442\u0435 \u0441\u043B\u043E\u0439 \xABSeedance\xBB. \u0422\u0430\u0439\u043C\u043B\u0430\u0439\u043D Motion \u043F\u043E-\u043F\u0440\u0435\u0436\u043D\u0435\u043C\u0443 \u043A\u0440\u0443\u0442\u0438\u0442 \u043C\u0430\u043A\u0435\u0442 KV \u043F\u043E\u0434 \u044D\u0442\u0438\u043C \u0441\u043B\u043E\u0435\u043C. Nano Banana \u043D\u0435 \u0432\u044B\u0437\u044B\u0432\u0430\u043B\u0430\u0441\u044C.`;
  }
  function seedanceNotInsertedStatus(reason) {
    const why = reason.replace(/\s+/g, " ").trim();
    return `${SEEDANCE_SENT} Figma \u043D\u0435 \u0432\u0441\u0442\u0430\u0432\u0438\u043B\u0430 MP4 \u0432 \u043A\u0430\u0434\u0440${why ? `: ${why}` : ""}. \u0424\u0430\u0439\u043B MP4 \u0432 \u043C\u0430\u043A\u0435\u0442 \u043D\u0435 \u0432\u0441\u0442\u0430\u0432\u043B\u0435\u043D. \u0421\u043A\u0430\u0447\u0430\u0439\u0442\u0435 \u0440\u043E\u043B\u0438\u043A \u0432 Activity \u043D\u0430 openrouter.ai. \u041F\u043B\u0430\u0433\u0438\u043D MP4 \u043D\u0430 \u0434\u0438\u0441\u043A \u043D\u0435 \u043F\u0438\u0448\u0435\u0442.`.slice(0, 760);
  }
  var FILM_IMAGE_MODELS = {
    seedream: { model: "bytedance-seed/seedream-5-5", label: "Seedream", reference: true },
    recraft: { model: "recraft/recraft-v4.1", label: "Recraft", reference: true },
    flux: { model: "black-forest-labs/flux-3-1-image", label: "Flux", reference: true }
  };
  function filmImageChoice(settings) {
    if (settings.generator === "seedream" || settings.generator === "recraft" || settings.generator === "flux") return settings.generator;
    return null;
  }
  function requestsFilmImages(settings) {
    return filmImageChoice(settings) !== null && settings.apiKey.trim().length > 0;
  }
  function buildFilmImageRequest(settings, prompt, imageBase64 = "") {
    const choice = filmImageChoice(settings);
    if (!choice || !requestsFilmImages(settings)) return null;
    const root = seedanceApiRoot(settings);
    const text = prompt.trim();
    if (!root || !text) return null;
    const spec = FILM_IMAGE_MODELS[choice];
    const body = {
      model: spec.model,
      prompt: text,
      aspect_ratio: "9:16",
      n: 1,
      response_format: "b64_json"
    };
    const image = imageBase64.trim();
    if (image && spec.reference) {
      body.input_references = [{
        type: "image_url",
        image_url: { url: `data:${mimeOfBase64(image)};base64,${image}` }
      }];
    }
    return {
      url: `${root}/images`,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${settings.apiKey.trim()}`
      },
      body: JSON.stringify(body)
    };
  }
  function filmImageSentStatus(choice, referenced) {
    const spec = FILM_IMAGE_MODELS[choice];
    const ref = spec.reference ? referenced ? "\u0420\u0435\u0444\u0435\u0440\u0435\u043D\u0441 \u2014 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0430 \u043C\u0430\u0441\u0442\u0435\u0440\u0430 KV." : "\u0420\u0435\u0444\u0435\u0440\u0435\u043D\u0441 \u043C\u0430\u0441\u0442\u0435\u0440\u0430 \u043D\u0435 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D: \u0443\u0448\u0451\u043B \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u0440\u043E\u043C\u043F\u0442 \u0448\u043E\u0442\u0430." : "\u0423 \u044D\u0442\u043E\u0439 \u043C\u043E\u0434\u0435\u043B\u0438 \u043D\u0430 OpenRouter \u043D\u0435\u0442 \u0432\u0445\u043E\u0434\u0430 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0438: \u0443\u0448\u0451\u043B \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u0440\u043E\u043C\u043F\u0442 \u0448\u043E\u0442\u0430.";
    return `\u0417\u0430\u043F\u0440\u043E\u0441 \u0443\u0448\u0451\u043B \u0432 ${spec.label} (${spec.model}). ${ref} \u041A\u0430\u0436\u0434\u044B\u0439 \u043A\u0430\u0434\u0440 \u0441\u043F\u0438\u0441\u044B\u0432\u0430\u0435\u0442 \u043A\u0440\u0435\u0434\u0438\u0442\u044B OpenRouter.`;
  }
  function readFilmImage(payload) {
    const root = asRecord(payload);
    const item = asRecord(root ? asList(root.data)[0] : void 0);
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
  function withSavedApiKey(current, saved) {
    const live = current.apiKey.trim();
    if (live) return __spreadProps(__spreadValues({}, current), { apiKey: live });
    const stored = saved.apiKey.trim();
    if (!stored) return __spreadProps(__spreadValues({}, current), { apiKey: "" });
    return __spreadProps(__spreadValues({}, current), { apiKey: stored });
  }

  // src/shared/liveNode.ts
  function skipMissingNode(id, found) {
    if (id == null || id.trim() === "") return true;
    if (found == null) return true;
    if (found.removed === true) return true;
    if (found.packed === true) return true;
    return false;
  }
  function keepLiveIds(ids, resolved) {
    var _a;
    const kept = [];
    for (const id of ids) {
      if (skipMissingNode(id, (_a = resolved.get(id)) != null ? _a : null)) continue;
      kept.push(id);
    }
    return kept;
  }

  // src/plugin/geminiHttp.ts
  var geminiLimits = {
    /** Сколько ждать ответа Google на один запрос. */
    requestMs: 24e4,
    /** Пауза перед единственным повтором после 429 и 5xx. */
    retryWaitMs: 4e3,
    /**
     * Общий срок на всю картинку: повтор и запасной режим укладываются в него.
     * UI и мост ждут ответ 250 с; дольше плагин работать не должен, иначе
     * платный запрос дойдёт уже после того, как кадр помечен ошибкой.
     */
    totalMs: 235e3
  };
  var provenMode = /* @__PURE__ */ new Map();
  async function fetchGemini(settings, prompt, ratio, imageBase64, note) {
    var _a;
    const route = resolveImageBaseUrl(settings);
    const memo = `${route}
${settings.model}`;
    const first = (_a = provenMode.get(memo)) != null ? _a : settings.apiMode;
    const deadline = Date.now() + geminiLimits.totalMs;
    if (isOpenRouterHost(imageHostOf(route))) {
      return postModel(settings, prompt, ratio, first, deadline, imageBase64);
    }
    let firstFailure;
    try {
      const image = await postModel(settings, prompt, ratio, first, deadline, imageBase64);
      provenMode.set(memo, first);
      return image;
    } catch (error) {
      firstFailure = describeThrown(error) || "\u043E\u0448\u0438\u0431\u043A\u0430 \u0431\u0435\u0437 \u0442\u0435\u043A\u0441\u0442\u0430";
      if (!shouldTryOtherApi(firstFailure)) throw new Error(firstFailure);
    }
    if (deadline - Date.now() < 5e3) throw new Error(firstFailure);
    const second = otherApiMode(first);
    try {
      const image = await postModel(settings, prompt, ratio, second, deadline, imageBase64);
      provenMode.set(memo, second);
      if (note) note(`${apiModeLabel(first)} \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0443 \u043D\u0435 \u0434\u0430\u043B (${firstFailure.slice(0, 160)}). \u041A\u0430\u0440\u0442\u0438\u043D\u043A\u0430 \u043F\u043E\u043B\u0443\u0447\u0435\u043D\u0430 \u0447\u0435\u0440\u0435\u0437 ${apiModeLabel(second)}.`);
      return image;
    } catch (error) {
      const secondFailure = describeThrown(error) || "\u043E\u0448\u0438\u0431\u043A\u0430 \u0431\u0435\u0437 \u0442\u0435\u043A\u0441\u0442\u0430";
      throw new Error(`${firstFailure.replace(/[.\s]+$/, "")}; \u0437\u0430\u043F\u0430\u0441\u043D\u043E\u0439 \u0440\u0435\u0436\u0438\u043C ${apiModeLabel(second)}: ${secondFailure}`);
    }
  }
  async function postModel(settings, prompt, ratio, apiMode, deadline, imageBase64) {
    const request = buildGeminiRequest(settings, prompt, ratio, apiMode, imageBase64);
    const route = resolveImageBaseUrl(settings);
    const shown3 = (detail) => withRouteNote(redactSecret(detail, settings.apiKey), route);
    for (let attempt = 0; ; attempt += 1) {
      let response;
      let text;
      const left = () => Math.max(1, Math.min(geminiLimits.requestMs, deadline - Date.now()));
      try {
        const waitSec = Math.round(geminiLimits.requestMs / 1e3);
        response = await withTimeout(
          fetch(request.url, { method: "POST", headers: request.headers, body: request.body }),
          left(),
          `\u0442\u0430\u0439\u043C\u0430\u0443\u0442: ${apiModeLabel(apiMode)} \u043D\u0435 \u043E\u0442\u0432\u0435\u0442\u0438\u043B \u0437\u0430 ${waitSec} \u0441`
        );
        text = await withTimeout(
          response.text(),
          left(),
          `\u0442\u0430\u0439\u043C\u0430\u0443\u0442: \u043E\u0442\u0432\u0435\u0442 ${apiModeLabel(apiMode)} \u043D\u0435 \u0434\u043E\u0447\u0438\u0442\u0430\u043B\u0441\u044F \u0437\u0430 ${waitSec} \u0441`
        );
      } catch (error) {
        const raw = describeThrown(error) || "\u043E\u0448\u0438\u0431\u043A\u0430 \u0431\u0435\u0437 \u0442\u0435\u043A\u0441\u0442\u0430";
        throw new Error(shown3(raw.includes("\u0442\u0430\u0439\u043C\u0430\u0443\u0442") ? raw : `\u0441\u0435\u0442\u044C: ${raw}`));
      }
      const retryable = response.status === 429 && !/limit:\s*0\b/.test(text) || response.status >= 500;
      if (retryable && attempt < 1 && deadline - Date.now() > geminiLimits.retryWaitMs + 5e3) {
        await new Promise((resolve) => setTimeout(resolve, geminiLimits.retryWaitMs));
        continue;
      }
      if (!response.ok) throw new Error(shown3(formatApiError(response.status, text)));
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch (e) {
        throw new Error(shown3(`\u043E\u0442\u0432\u0435\u0442 \u043D\u0435 JSON (HTTP ${response.status}): ${text.replace(/\s+/g, " ").slice(0, 200) || "\u043F\u0443\u0441\u0442\u043E\u0435 \u0442\u0435\u043B\u043E"}`));
      }
      const image = findGeminiImage(parsed);
      if (!image) throw new Error(shown3(describeNoImage(parsed, text)));
      return image;
    }
  }
  function withTimeout(work, ms, message) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(message)), ms);
      work.then(
        (value) => {
          clearTimeout(timer);
          resolve(value);
        },
        (error) => {
          clearTimeout(timer);
          reject(new Error(describeThrown(error)));
        }
      );
    });
  }

  // src/shared/roles.ts
  var ROLES = [
    "bg",
    "logo",
    "headline",
    "subhead",
    "visual",
    "cta",
    "disclaimer"
  ];
  var ROLE_LABEL = {
    bg: "\u0424\u043E\u043D",
    logo: "\u041B\u043E\u0433\u043E\u0442\u0438\u043F",
    headline: "\u0417\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A",
    subhead: "\u041F\u043E\u0434\u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A",
    visual: "\u0412\u0438\u0437\u0443\u0430\u043B",
    cta: "\u041A\u043D\u043E\u043F\u043A\u0430",
    disclaimer: "\u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440"
  };
  var ALIASES = {
    bg: ["bg", "background", "\u0444\u043E\u043D", "\u0437\u0430\u0434\u043D\u0438\u043A"],
    logo: ["logo", "\u043B\u043E\u0433\u043E", "\u043B\u043E\u0433\u043E\u0442\u0438\u043F"],
    headline: ["headline", "title", "\u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A", "h1"],
    subhead: ["subhead", "subtitle", "\u043F\u043E\u0434\u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A", "\u043E\u0444\u0444\u0435\u0440", "offer", "\u043F\u043E\u0434\u0437\u0430\u0433"],
    visual: ["visual", "keyvisual", "kv", "\u0432\u0438\u0437\u0443\u0430\u043B", "\u043F\u0440\u043E\u0434\u0443\u043A\u0442", "product", "\u0438\u043B\u043B\u044E\u0441\u0442\u0440\u0430\u0446\u0438\u044F"],
    cta: ["cta", "button", "\u043A\u043D\u043E\u043F\u043A\u0430", "btn"],
    disclaimer: ["disclaimer", "legal", "\u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440", "\u0434\u0438\u0441\u043A\u043B", "\u044E\u0440\u0438\u0434\u0438\u0447\u0435\u0441\u043A\u0438\u0439"]
  };
  var PHRASES = [
    ["headline", "\u043A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430"],
    ["logo", "ozon_bank_line"],
    ["logo", "ozon bank line"],
    ["logo", "ic_m_multicolor_heart_filled"]
  ];
  function normalize(name) {
    return name.trim().toLowerCase().replace(/ё/g, "\u0435").replace(/\s+/g, " ");
  }
  function isProtectedVisual(name) {
    const normalized = normalize(name);
    if (normalized === "kv" || /^kv[\s._-]/.test(normalized)) return true;
    return /^140[\s._-]*1(?:\.[a-z0-9]+)?$/.test(normalized);
  }
  function roleFromName(name) {
    var _a;
    const normalized = normalize(name);
    if (!normalized) return null;
    if (isProtectedVisual(normalized)) return "visual";
    for (const [role, phrase] of PHRASES) {
      if (normalized === phrase || normalized.startsWith(`${phrase} `) || normalized.startsWith(`${phrase}_`)) {
        return role;
      }
    }
    const token = (_a = normalized.split(/[\s/_|#.:-]+/)[0]) != null ? _a : normalized;
    for (const role of ROLES) {
      if (ALIASES[role].some((alias) => alias === normalized || alias === token)) return role;
    }
    return null;
  }
  function roleOf(name, box, frame, type, hasImage2) {
    const named = roleFromName(name);
    if (named) return named;
    if (!box || !frame || frame.w <= 0 || frame.h <= 0) return null;
    if (type === "TEXT" || hasImage2) return null;
    const full = box.x <= frame.w * 0.03 && box.y <= frame.h * 0.03 && box.x + box.w >= frame.w * 0.97 && box.y + box.h >= frame.h * 0.97;
    return full ? "bg" : null;
  }
  var CONTENT_ROLES = ["logo", "headline", "subhead", "visual", "cta"];

  // src/shared/adapt.ts
  var AI_ASPECT_GAP = 0.15;
  var AI_RATIO_GAP = 0.05;
  var RATIOS_BASE = ["1:1", "2:3", "3:2", "3:4", "4:3", "4:5", "5:4", "9:16", "16:9", "21:9"];
  var RATIOS_EXT = ["1:4", "4:1", "1:8", "8:1"];
  function ratiosFor(model) {
    return /nano-banana-2|3\.1-flash-image/.test(model) ? RATIOS_BASE.concat(RATIOS_EXT) : RATIOS_BASE.slice();
  }
  function ratioValue(ratio) {
    const [width, height] = ratio.split(":");
    return Number(width) / Number(height);
  }
  function logDist(left, right) {
    return Math.abs(Math.log(left / right));
  }
  function nearestRatio(aspect, list) {
    let best = list[0];
    for (let index = 1; index < list.length; index += 1) {
      if (logDist(ratioValue(list[index]), aspect) < logDist(ratioValue(best), aspect)) best = list[index];
    }
    return best;
  }
  function outpaintPlan(masterW, masterH, targetW, targetH, model) {
    if (masterW <= 0 || masterH <= 0 || targetW <= 0 || targetH <= 0) return { needed: false, ratio: "1:1" };
    const masterAspect = masterW / masterH;
    const targetAspect = targetW / targetH;
    const ratio = nearestRatio(targetAspect, ratiosFor(model));
    const needed = logDist(targetAspect, masterAspect) > AI_ASPECT_GAP && logDist(ratioValue(ratio), masterAspect) > AI_RATIO_GAP;
    return { needed, ratio };
  }
  function pickMaster(masters, width, height) {
    if (masters.length === 0) throw new Error("\u041D\u0435\u0442 \u043C\u0430\u0441\u0442\u0435\u0440\u0430");
    let best = masters[0];
    let bestDistance = Infinity;
    for (const master of masters) {
      const distance = logDist(master.width / master.height, width / height);
      const preferPortrait = Math.abs(distance - bestDistance) <= 1e-6 && master.height > master.width && best.height <= best.width;
      if (distance < bestDistance - 1e-6 || preferPortrait) {
        best = master;
        bestDistance = distance;
      }
    }
    return best;
  }
  function axisPos(pos, size, masterSize, targetSize, nextSize, scale, clamp, inset) {
    const lead = pos;
    const trail = masterSize - (pos + size);
    const center = masterSize === 0 ? 0.5 : (pos + size / 2) / masterSize;
    let placed;
    if (center > 0.6 && trail < lead) placed = targetSize - trail * scale - nextSize;
    else if (center >= 0.4 && center <= 0.6 && lead > masterSize * 0.15 && Math.abs(lead - trail) < Math.max(lead, trail) * 0.2) placed = center * targetSize - nextSize / 2;
    else placed = lead * scale;
    if (!clamp) return placed;
    const proportional = Math.min(Math.min(lead, trail) * scale, targetSize * 0.08);
    const margin = Math.max(inset, proportional);
    if (nextSize + 2 * margin <= targetSize) {
      return Math.min(Math.max(placed, margin), targetSize - nextSize - margin);
    }
    if (nextSize + 2 * inset <= targetSize) {
      return Math.min(Math.max(placed, inset), targetSize - nextSize - inset);
    }
    return (targetSize - nextSize) / 2;
  }
  function placeLayer(box, masterW, masterH, width, height, clamp, inset) {
    if (box.w <= 0 || box.h <= 0 || masterW <= 0 || masterH <= 0) return { k: 1, x: box.x, y: box.y };
    const insetX = typeof inset === "number" ? inset : inset.x;
    const insetY = typeof inset === "number" ? inset : inset.y;
    const scale = Math.sqrt(width * height / (masterW * masterH));
    let factor = scale > 0 ? scale : 1;
    if (clamp) {
      const roomW = Math.max(1, width - insetX * 2);
      const roomH = Math.max(1, height - insetY * 2);
      factor = Math.min(factor, roomW / box.w, roomH / box.h);
    }
    if (!(factor > 0)) factor = 1;
    const nextW = box.w * factor;
    const nextH = box.h * factor;
    return {
      k: factor,
      x: axisPos(box.x, box.w, masterW, width, nextW, factor, clamp, insetX),
      y: axisPos(box.y, box.h, masterH, height, nextH, factor, clamp, insetY)
    };
  }
  function isFullBleed(box, masterW, masterH) {
    return box.x <= masterW * 0.03 && box.y <= masterH * 0.03 && box.x + box.w >= masterW * 0.97 && box.y + box.h >= masterH * 0.97 && box.w <= masterW * 1.1 && box.h <= masterH * 1.1;
  }
  function isPlate(layer) {
    const name = layer.name || "";
    if (name.includes("#bg")) return true;
    if (name.includes("#fix")) return false;
    if (isProtectedVisual(name)) return false;
    const role = roleFromName(name);
    if (role === "bg") return true;
    if (role === "visual") return true;
    if (role === "logo" || role === "headline" || role === "subhead" || role === "cta" || role === "disclaimer") return false;
    if (layer.type === "TEXT") return false;
    if (!layer.hasImage && isFullBleed(bleedBox(layer), layer.masterW, layer.masterH)) return true;
    if (layer.hasImage) return layer.w * layer.h >= layer.masterW * layer.masterH * 0.2;
    return layer.w * layer.h >= layer.masterW * layer.masterH * 0.6;
  }
  function shouldStretch(layer) {
    if (isProtectedVisual(layer.name)) return false;
    if (layer.type === "TEXT") return false;
    if (roleFromName(layer.name) === "logo") return false;
    return isFullBleed(bleedBox(layer), layer.masterW, layer.masterH);
  }
  function bleedBox(layer) {
    var _a, _b;
    return { x: (_a = layer.x) != null ? _a : 0, y: (_b = layer.y) != null ? _b : 0, w: layer.w, h: layer.h };
  }

  // src/shared/brand.ts
  var DISCLAIMER_ENTITY = "\u041E\u041E\u041E \xAB\u041E\u0417\u041E\u041D \u0411\u0410\u041D\u041A\xBB";
  var DISCLAIMER_WARNING = "\u041E\u0426\u0415\u041D\u0418\u0412\u0410\u0419\u0422\u0415 \u0421\u0412\u041E\u0418 \u0424\u0418\u041D\u0410\u041D\u0421\u041E\u0412\u042B\u0415 \u0412\u041E\u0417\u041C\u041E\u0416\u041D\u041E\u0421\u0422\u0418 \u0418 \u0420\u0418\u0421\u041A\u0418.";
  var DISCLAIMER_BODY = "\u041B\u044C\u0433\u043E\u0442\u043D\u044B\u0439 \u043F\u0435\u0440\u0438\u043E\u0434 \u0434\u043E 140 \u0434\u043D\u0435\u0439 \u043F\u0440\u0435\u0434\u043E\u0441\u0442\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u0417\u0430\u0435\u043C\u0449\u0438\u043A\u0443 \u043D\u0430 \u043F\u043E\u043A\u0443\u043F\u043A\u0438 \u0442\u043E\u0432\u0430\u0440\u043E\u0432 \u043D\u0430 Ozon \u043F\u0440\u0438 \u043D\u0430\u043B\u0438\u0447\u0438\u0438 \u0441\u043E\u043E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0443\u044E\u0449\u0435\u0439 \u0438\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u043E\u043D\u043D\u043E\u0439 \u043F\u043B\u0430\u0448\u043A\u0438 \u0438 \u043F\u0440\u0438 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u0438 \u0417\u0430\u0435\u043C\u0449\u0438\u043A\u043E\u043C \u0443\u0441\u043B\u043E\u0432\u0438\u0439, \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u043D\u044B\u0445 \u0432 \u041E\u0431\u0449\u0438\u0445 \u0443\u0441\u043B\u043E\u0432\u0438\u044F\u0445 \u043F\u043E\u0442\u0440\u0435\u0431\u0438\u0442\u0435\u043B\u044C\u0441\u043A\u043E\u0433\u043E \u043A\u0440\u0435\u0434\u0438\u0442\u0430 \xAB\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F Ozon \u041A\u0430\u0440\u0442\u0430\xBB. \u041F\u043E\u0442\u0440\u0435\u0431\u0438\u0442\u0435\u043B\u044C\u0441\u043A\u0438\u0439 \u043A\u0440\u0435\u0434\u0438\u0442 \xAB\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F Ozon \u041A\u0430\u0440\u0442\u0430\xBB \u043F\u0440\u0435\u0434\u043E\u0441\u0442\u0430\u0432\u043B\u044F\u0435\u0442 \u041E\u041E\u041E \xAB\u041E\u0417\u041E\u041D \u0411\u0430\u043D\u043A\xBB. \u0418\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u044F \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0442\u0435\u043B\u044C\u043D\u0430 \u043D\u0430 01.08.2026 \u0438 \u043C\u043E\u0436\u0435\u0442 \u0431\u044B\u0442\u044C \u0438\u0437\u043C\u0435\u043D\u0435\u043D.";
  var DISCLAIMER = [DISCLAIMER_ENTITY, DISCLAIMER_WARNING, DISCLAIMER_BODY].join("\n");
  var DISCLAIMER_MIN_AREA = 0.05;
  var AGE_MARK = "18+";
  var LEGAL_INK = "#FFFFFF";
  var BRAND_FONT_FAMILY = "GT Eesti Pro Display";
  var BRAND_COLORS = {
    blueDark: "#001EBE",
    blue: "#005AFF",
    blueLight: "#3C82FF",
    blueSoft: "#8CB4FF",
    blueCalm: "#D7E6FF",
    magentaDark: "#CD0064",
    magenta: "#FF0078",
    magentaLight: "#FF4696",
    magentaSoft: "#FF7DB4",
    magentaCalm: "#FFBED7",
    greenDark: "#64D200",
    green: "#9BF050",
    greenLight: "#AFFA6D",
    greenSoft: "#C3FF7D",
    greenCalm: "#D7FFAF"
  };
  var BOLD_PHRASES = [
    "\u041E\u041E\u041E \xAB\u041E\u0417\u041E\u041D \u0411\u0410\u041D\u041A\xBB",
    "\u041E\u041E\u041E \xAB\u041E\u0417\u041E\u041D \u0411\u0430\u043D\u043A\xBB",
    "140 \u0434\u043D\u0435\u0439",
    "01.08.2026",
    "Ozon"
  ];
  function disclaimerText(channel) {
    if (channel === "digital") return [DISCLAIMER_WARNING, DISCLAIMER_BODY].join("\n");
    return DISCLAIMER;
  }
  function normalizeLegal(value) {
    return value.replace(/\r\n/g, "\n").split("\n").map((line) => line.replace(/[ \t]+/g, " ").trim()).join("\n").trim();
  }
  function disclaimerMatches(actual, channel) {
    const expected = channel === "digital" ? disclaimerText("digital") : DISCLAIMER;
    return normalizeLegal(actual) === normalizeLegal(expected);
  }
  function legalBoldRanges(text) {
    const ranges = [];
    for (const phrase of BOLD_PHRASES) {
      let from = 0;
      while (from < text.length) {
        const index = text.indexOf(phrase, from);
        if (index < 0) break;
        ranges.push({ start: index, end: index + phrase.length });
        from = index + phrase.length;
      }
    }
    ranges.sort((left, right) => left.start - right.start || right.end - left.end);
    const merged = [];
    for (const range of ranges) {
      const last = merged[merged.length - 1];
      if (last && range.start <= last.end) last.end = Math.max(last.end, range.end);
      else merged.push({ start: range.start, end: range.end });
    }
    return merged;
  }

  // src/shared/layout.ts
  function aspectOf(width, height) {
    const ratio = width / height;
    if (height <= 250 && ratio >= 4 || height <= 120 && ratio >= 2.5) return "strip";
    if (ratio <= 0.45) return "skyscraper";
    if (ratio >= 1.2) return "landscape";
    if (ratio <= 0.85) return "portrait";
    return "square";
  }
  function needsReflow(masterW, masterH, targetW, targetH) {
    return masterW > 0 && masterH > 0 && targetW > 0 && targetH > 0;
  }
  function fitCluster(items, zone, anchor) {
    if (items.length === 0 || zone.w <= 0 || zone.h <= 0) {
      return items.map((item) => ({ k: 1, x: item.x, y: item.y }));
    }
    const minX = Math.min(...items.map((item) => item.x));
    const minY = Math.min(...items.map((item) => item.y));
    const maxX = Math.max(...items.map((item) => item.x + item.w));
    const maxY = Math.max(...items.map((item) => item.y + item.h));
    const blockW = Math.max(1, maxX - minX);
    const blockH = Math.max(1, maxY - minY);
    const fitted = Math.min(zone.w / blockW, zone.h / blockH);
    const k = fitted > 0 ? fitted : 1;
    const usedW = blockW * k;
    const usedH = blockH * k;
    const originX = anchor === "center" ? zone.x + (zone.w - usedW) / 2 : zone.x;
    const originY = anchor === "center" ? zone.y + (zone.h - usedH) / 2 : zone.y;
    return items.map((item) => ({
      k,
      x: originX + (item.x - minX) * k,
      y: originY + (item.y - minY) * k
    }));
  }
  function logoLeftInset(markH, stacked, frameW, markW) {
    const inset = edgeMarginPx(markH, stacked);
    const max = Math.max(0, frameW - Math.max(1, markW));
    return Math.max(0, Math.min(inset, max));
  }
  function placeLogoCluster(items, zone, frameW) {
    const fitted = fitCluster(items, zone, "start");
    if (fitted.length === 0 || items.length === 0) return fitted;
    const k = fitted[0].k;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (let index = 0; index < items.length; index += 1) {
      const x = fitted[index].x;
      const y = fitted[index].y;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x + items[index].w * k);
      maxY = Math.max(maxY, y + items[index].h * k);
    }
    const markW = Math.max(1, maxX - minX);
    const markH = Math.max(1, maxY - minY);
    const inset = logoLeftInset(markH, markH > markW, frameW, markW);
    const anchor = zone.x > Math.max(inset + markH, frameW * 0.15) ? zone.x : inset;
    const dx = anchor - minX;
    return fitted.map((item) => ({ k: item.k, x: item.x + dx, y: item.y }));
  }
  function edgeMarginPx(logoHeight, stacked) {
    if (!(logoHeight > 0)) return 0;
    return Math.round(logoHeight * (stacked ? 1 / 3 : 1));
  }
  function disclaimerBandPx(width, height, safeH, statedPx = 0) {
    const areaFloor = Math.ceil(Math.max(0, height) * DISCLAIMER_MIN_AREA);
    const aspect = aspectOf(width, height);
    const ratio = aspect === "strip" ? 0.36 : aspect === "skyscraper" ? 0.2 : 0.16;
    const designed = Math.max(20, Math.round(Math.max(0, height) * ratio));
    const room = Math.max(4, Math.round(Math.max(0, safeH)));
    const band = Math.max(areaFloor, statedPx, Math.min(designed, Math.round(room * 0.42)));
    return Math.max(4, Math.min(band, room));
  }
  function uniformInset(width, height, inset) {
    const safe = Math.max(0, Math.min(inset, Math.floor(width / 4), Math.floor(height / 4)));
    return { top: safe, right: safe, bottom: safe, left: safe };
  }
  function safeInsets(width, height, format) {
    var _a, _b, _c, _d;
    const custom = [format.safeTopPx, format.safeRightPx, format.safeBottomPx, format.safeLeftPx].some((value) => value != null);
    if (!custom) return uniformInset(width, height, format.safePx);
    return {
      top: Math.max(0, (_a = format.safeTopPx) != null ? _a : 0),
      right: Math.max(0, (_b = format.safeRightPx) != null ? _b : 0),
      bottom: Math.max(0, (_c = format.safeBottomPx) != null ? _c : 0),
      left: Math.max(0, (_d = format.safeLeftPx) != null ? _d : 0)
    };
  }
  function safeBounds(width, height, inset) {
    const pad = typeof inset === "number" ? uniformInset(width, height, inset) : inset;
    return {
      x: pad.left,
      y: pad.top,
      w: Math.max(1, width - pad.left - pad.right),
      h: Math.max(1, height - pad.top - pad.bottom)
    };
  }
  function disclaimerBarBox(frameW, frameH, safe, statedPx = 0) {
    const minArea = Math.max(0, frameW) * Math.max(0, frameH) * DISCLAIMER_MIN_AREA;
    const designed = disclaimerBandPx(frameW, frameH, safe.h, statedPx);
    const width = Math.max(1, Math.round(Math.min(frameW, safe.w)));
    const room = Math.max(1, Math.round(Math.min(safe.h, frameH)));
    const needed = Math.ceil(minArea / width);
    if (needed <= room) {
      const height2 = Math.min(room, Math.max(designed, needed, 4));
      const y = Math.round(safe.y + safe.h - height2);
      return {
        x: Math.round(safe.x),
        y: Math.max(0, Math.min(y, frameH - height2)),
        w: width,
        h: height2
      };
    }
    const fullW = Math.max(1, Math.round(frameW));
    const height = Math.min(frameH, Math.max(4, designed, Math.ceil(minArea / fullW)));
    return { x: 0, y: Math.max(0, frameH - height), w: fullW, h: height };
  }
  function growDisclaimerBox(frameW, frameH, band, textH, pad) {
    const minArea = Math.max(0, frameW) * Math.max(0, frameH) * DISCLAIMER_MIN_AREA;
    let w = Math.max(1, band.w);
    let h = Math.max(4, textH + pad * 2);
    let x = band.x;
    let y = band.y + band.h - h;
    if (w * h < minArea) {
      const taller = Math.ceil(minArea / w);
      if (taller <= frameH) {
        y -= taller - h;
        h = taller;
      } else {
        x = 0;
        w = Math.max(1, frameW);
        h = Math.min(frameH, Math.max(h, Math.ceil(minArea / w)));
        y = frameH - h;
      }
    }
    if (y < 0) {
      h += y;
      y = 0;
    }
    if (y + h > frameH) h = frameH - y;
    if (x < 0) x = 0;
    if (x + w > frameW) w = frameW - x;
    return { x, y, w: Math.max(1, w), h: Math.max(4, h) };
  }
  var DISCLAIMER_TEXT_ALIGN = "BOTTOM";
  var SPLIT_RATIO = 1.15;
  var ROW_RATIO = 2.2;
  function compositionOf(width, height) {
    const ratio = width / Math.max(1, height);
    if (aspectOf(width, height) === "strip" || ratio >= ROW_RATIO) return "row";
    if (ratio > SPLIT_RATIO) return "split";
    return "stack";
  }
  function ageSeat(composition, ageW, ageH, _legal, frameW, _rowY, gap, frameH = 0, seat) {
    const logo = seat && "w" in seat && seat.w > 0 ? seat : void 0;
    const edges = seat && "right" in seat ? seat : void 0;
    if (logo && logo.w > 0) {
      const wideStrip = composition === "row" && frameH > 0 && frameW / frameH >= 6;
      const beside = logo.x + logo.w + gap;
      const centered = logo.y + Math.max(0, (logo.h - ageH) / 2);
      if (!wideStrip && beside + ageW <= frameW - 2) return { x: beside, y: centered };
      return {
        x: logo.x,
        y: Math.min(logo.y + logo.h + Math.max(2, Math.round(gap * 0.4)), Math.max(0, frameH - ageH))
      };
    }
    if (edges) return { x: Math.max(0, frameW - edges.right - ageW), y: Math.max(0, edges.top) };
    const margin = Math.max(8, Math.round(frameW * 0.03));
    const y = frameH > ageH + 8 ? Math.max(8, Math.round(frameH * 0.045)) : 0;
    return { x: Math.max(0, frameW - margin - ageW), y };
  }
  var X_HEIGHT_SHARE = 0.5;
  var DIGIT_HEIGHT_SHARE = 0.7;
  var AGE_TO_LEGAL = 1.75;
  function legalFontFloor(letterPx, xShare = X_HEIGHT_SHARE) {
    if (!letterPx || letterPx <= 0) return 0;
    return Math.ceil(letterPx / Math.max(0.2, xShare));
  }
  function ageFontFloor(digitPx, digitShare = DIGIT_HEIGHT_SHARE) {
    if (!digitPx || digitPx <= 0) return 0;
    return Math.ceil(digitPx / Math.max(0.3, digitShare));
  }
  function legalTextHeight(chars, fontPx, width) {
    if (chars <= 0 || fontPx <= 0) return 0;
    const lines = Math.ceil(chars * fontPx * 0.6 / Math.max(1, width)) + 2;
    return Math.ceil(lines * fontPx * 1.1);
  }
  function headlineBlock(width, height, composition, fixed) {
    if (fixed && fixed > 0) return fixed;
    const cap = typeLimits(width, height, composition).headline.max;
    if (composition === "row") return Math.max(cap, height * 0.5);
    if (composition === "split") return Math.min(height * 0.28, cap * 2.2);
    return Math.min(height * 0.2, cap * 2.35);
  }
  var HEADLINE_CHAR_EM = 0.6;
  function headlineColumnFont(text, width, minPx, maxPx) {
    const words = text.trim().split(/\s+/).filter(Boolean);
    const longest = words.reduce((best, word) => Math.max(best, word.length), 1);
    const fit = Math.floor((Math.max(0, width) + 0.5) / Math.max(0.1, longest * HEADLINE_CHAR_EM));
    return Math.max(1, minPx, Math.min(maxPx, fit));
  }
  function layoutPlan(input, statedLegalPx, composition) {
    var _a, _b, _c;
    const W = Math.max(1, input.width);
    const H = Math.max(1, input.height);
    const aspect = Math.max(0.3, Math.min(12, input.logoAspect > 0 ? input.logoAspect : 4));
    const marginShare = input.stackedLogo ? 1 / 3 : 1;
    const safe = Math.max(0, input.safePx);
    let logoH;
    if (composition === "row") {
      logoH = Math.min(H * 0.28, W * 0.26 / aspect);
    } else if (input.stackedLogo) {
      logoH = Math.min(W * 0.22 / aspect, H * 0.12);
    } else {
      logoH = Math.min(W, H) * 0.073;
      logoH = Math.min(logoH, W * 0.55 / aspect);
    }
    if (composition !== "row") logoH = Math.min(logoH, W / (aspect + 2 * marginShare));
    if (composition === "split" && W / H < 1.7) logoH = Math.min(logoH, W * 0.3 / aspect);
    logoH = Math.max(4, logoH);
    const logoW = logoH * aspect;
    const short = Math.min(W, H);
    const brandCap = Math.min(logoH * marginShare, short * 0.14);
    const pad = (_a = input.insets) != null ? _a : { top: safe, right: safe, bottom: safe, left: safe };
    const marginL = Math.round(Math.max(pad.left, brandCap));
    const marginR = Math.round(Math.max(pad.right, brandCap));
    const marginT = Math.round(Math.max(pad.top, brandCap));
    const marginB = Math.round(Math.max(pad.bottom, brandCap));
    const margin = marginL;
    const gap = Math.max(4, Math.round(composition === "row" ? logoH * 0.5 : Math.max(margin * 0.5, logoH * 0.5)));
    const marginV = composition === "row" ? Math.round(Math.max(pad.top, H * 0.08, 2)) : marginT;
    const logo = {
      x: marginL,
      y: composition === "row" ? Math.max(marginV, (H - logoH) / 2) : marginT,
      w: logoW,
      h: logoH
    };
    const age = ageSeat(composition, input.ageW, input.ageH, null, W, logo.y, gap, H, logo);
    const floor = (zoneW) => Math.max(
      Math.ceil(W * H * DISCLAIMER_MIN_AREA / Math.max(1, zoneW)),
      Math.round(statedLegalPx)
    );
    const need = (zoneW) => {
      var _a2, _b2;
      return legalTextHeight((_a2 = input.legalChars) != null ? _a2 : 0, (_b2 = input.legalFontPx) != null ? _b2 : 0, zoneW);
    };
    if (composition === "row") {
      const edge = Math.round(pad.bottom);
      const rowEdge = Math.max(edge, Math.round(Math.min(8, H * 0.04)));
      const rowType = typeLimits(W, H, "row");
      const readable = input.legalFontPx && input.legalFontPx > 0 ? input.legalFontPx : ((_b = input.legalChars) != null ? _b : 0) > 0 ? rowType.disclaimer.min : 0;
      const fullW = Math.max(8, W - rowEdge * 2);
      const measure = (zoneW, font) => {
        var _a2;
        return legalTextHeight((_a2 = input.legalChars) != null ? _a2 : 0, font, zoneW);
      };
      const textNeed = input.legal ? measure(fullW, readable || rowType.disclaimer.min) : 0;
      const areaH = input.legal ? floor(fullW) : 0;
      const roomH = Math.max(4, H - edge);
      const bandTarget = Math.round(H * 0.33);
      let legalH = input.legal ? Math.min(Math.round(roomH * 0.55), Math.max(4, areaH, textNeed, Math.min(bandTarget, roomH - 16))) : 0;
      if (input.legal && textNeed > legalH) legalH = Math.min(Math.round(roomH * 0.55), Math.max(legalH, textNeed));
      let legalY = H - edge - legalH;
      if (legalY < 0) {
        legalH = Math.max(4, H - edge);
        legalY = 0;
      }
      const topY = Math.max(rowEdge, Math.round(H * 0.07));
      const topLimit = input.legal ? legalY - 2 : H - edge;
      const master = pickMaster([{ width: 1920, height: 1080 }, { width: 1080, height: 1920 }], W, H);
      const source = masterCardBox(master.width, master.height);
      const cardAspect = source.w / Math.max(1, source.h);
      const cardH = Math.max(4, H - topY - rowEdge);
      const wideStrip = W / H >= 6;
      const cardW = Math.min(cardH * cardAspect, W * (wideStrip ? 0.22 : 0.46));
      const logoX = rowEdge + cardW + gap;
      let fittedLogoH = Math.max(4, Math.min(logoH, topLimit - topY));
      let fittedLogoW = fittedLogoH * aspect;
      const minHead = 36;
      if (logoX + fittedLogoW + gap + minHead > W - rowEdge) {
        fittedLogoW = Math.max(8, W - rowEdge - logoX - gap - minHead);
        fittedLogoH = Math.max(4, fittedLogoW / aspect);
      }
      const rowLogo = { x: logoX, y: topY, w: fittedLogoW, h: fittedLogoH };
      const rowAge = ageSeat(composition, input.ageW, input.ageH, null, W, topY, gap, H, rowLogo);
      const headBeside = wideStrip;
      const headX = headBeside ? logoX + fittedLogoW + gap : logoX;
      const headY = headBeside ? topY : Math.max(topY, rowAge.y + input.ageH + 2);
      const headW = Math.max(8, W - rowEdge - headX);
      const headH = Math.max(4, topLimit - headY);
      return {
        composition,
        margin: rowEdge,
        marginRight: rowEdge,
        marginBottom: edge,
        gap,
        logo: rowLogo,
        age: rowAge,
        text: { x: headX, y: headY, w: headW, h: headH },
        legal: input.legal ? {
          x: rowEdge,
          w: fullW,
          bottom: H - edge,
          minH: legalH,
          maxH: legalH,
          fixedY: legalY,
          fixedH: legalH
        } : null
      };
    }
    if (composition === "split") {
      const colShare = input.columnShare && input.columnShare > 0.2 && input.columnShare < 0.7 ? input.columnShare : 0.42;
      const colW = (W - marginL - marginR - gap) * colShare;
      const textY2 = logo.y + logo.h + gap;
      const fullW = Math.max(8, W - marginL - marginR);
      const areaH = input.legal ? floor(fullW) : 0;
      const capH = Math.max(areaH, Math.round(H * 0.22));
      const stated = input.legalFontPx && input.legalFontPx > 0 ? input.legalFontPx : Math.max(8, Math.round(Math.min(W, H) * 0.02));
      const textNeed = input.legal ? legalTextHeight((_c = input.legalChars) != null ? _c : 0, stated, fullW) : 0;
      const legalH = input.legal ? Math.max(areaH, Math.min(Math.max(textNeed, areaH), capH)) : 0;
      const edge = marginB;
      const room = Math.max(1, H - edge - legalH - gap - textY2);
      const wanted = Math.max(headlineBlock(W, H, composition, input.headlineH), Math.round(H * 0.28));
      const beside = W / H < 1.7;
      const textH = Math.max(1, beside ? room : Math.min(room, wanted));
      let headX = marginL;
      let headY = textY2;
      let headW = Math.max(8, colW);
      let headH = textH;
      if (input.ageW > 0 && input.ageH > 0) {
        const ageBox = { x: age.x, y: age.y, w: input.ageW, h: input.ageH };
        const hitsAge = headX < ageBox.x + ageBox.w - 1 && headX + headW > ageBox.x + 1 && headY < ageBox.y + ageBox.h - 1 && headY + headH > ageBox.y + 1;
        if (hitsAge) {
          const before = ageBox.x - gap - headX;
          const below = ageBox.y + ageBox.h + Math.max(2, Math.round(gap * 0.5));
          if (before >= 72) headW = before;
          else if (below < headY + headH - 4) {
            headH = Math.max(8, headY + headH - below);
            headY = below;
          }
        }
      }
      return {
        composition,
        margin,
        marginRight: marginR,
        marginBottom: marginB,
        gap,
        logo,
        age,
        text: { x: headX, y: headY, w: headW, h: headH },
        legal: input.legal ? {
          x: marginL,
          w: fullW,
          bottom: H - edge,
          minH: legalH,
          maxH: legalH,
          fixedY: H - edge - legalH,
          fixedH: legalH
        } : null
      };
    }
    const textY = logo.y + logo.h + gap;
    const textW = W - marginL - marginR;
    return {
      composition,
      margin,
      marginRight: marginR,
      marginBottom: marginB,
      gap,
      logo,
      age,
      text: { x: marginL, y: textY, w: textW, h: headlineBlock(W, H, composition, input.headlineH) },
      legal: input.legal ? { x: marginL, w: textW, bottom: H - marginB, minH: Math.max(floor(textW), need(textW)), maxH: Math.max(H * 0.3, need(textW)) } : null
    };
  }
  function cardMetrics(plan, input) {
    var _a, _b;
    const W = Math.max(1, input.width);
    const H = Math.max(1, input.height);
    const legalH = plan.legal ? (_a = plan.legal.fixedH) != null ? _a : plan.legal.minH : 0;
    const legalY = plan.legal ? (_b = plan.legal.fixedY) != null ? _b : Math.max(0, plan.legal.bottom - legalH) : H;
    const legalBox = plan.legal ? { x: plan.legal.x, y: legalY, w: plan.legal.w, h: Math.max(4, Math.min(legalH, H - legalY)) } : null;
    const age = plan.age;
    const blocks = [
      { slot: "logo", x: plan.logo.x, y: plan.logo.y, w: plan.logo.w, h: plan.logo.h },
      { slot: "headline", x: plan.text.x, y: plan.text.y, w: plan.text.w, h: plan.text.h },
      ...legalBox ? [{ slot: "disclaimer", x: legalBox.x, y: legalBox.y, w: legalBox.w, h: legalBox.h }] : [],
      ...input.ageW > 0 ? [{ slot: "age", x: age.x, y: age.y, w: input.ageW, h: input.ageH }] : []
    ];
    const cell = brandKvCell(W, H, blocks, plan.composition);
    const master = pickMaster([{ width: 1920, height: 1080 }, { width: 1080, height: 1920 }], W, H);
    const card = placeKv(master.width, master.height, cell, W, H).content;
    const frame = W * H;
    return {
      share: card.w * card.h / frame,
      legalShare: legalBox ? legalBox.w * legalBox.h / frame : 0
    };
  }
  function largerPlan(input, statedLegalPx, modes, tight) {
    let best = layoutPlan(input, statedLegalPx, modes[0]);
    let bestShare = cardMetrics(best, input).share;
    const W = Math.max(1, input.width);
    const H = Math.max(1, input.height);
    for (const mode of modes) {
      const limits = typeLimits(W, H, mode);
      const heights = tight ? [void 0, limits.headline.min * 1.25, Math.min(H * 0.2, limits.headline.min * 2.35)] : [void 0];
      const columns = tight && mode === "split" ? [void 0, 0.34] : [void 0];
      for (const headlineH of heights) {
        for (const columnShare of columns) {
          const plan = layoutPlan(__spreadProps(__spreadValues({}, input), { headlineH, columnShare }), statedLegalPx, mode);
          const share = cardMetrics(plan, input).share;
          if (share > bestShare + 1e-3) {
            best = plan;
            bestShare = share;
          }
        }
      }
    }
    return best;
  }
  function planFrame(input, statedLegalPx = 0) {
    const W = Math.max(1, input.width);
    const H = Math.max(1, input.height);
    const ratio = W / H;
    if (aspectOf(W, H) === "strip" || ratio >= ROW_RATIO) return layoutPlan(input, statedLegalPx, "row");
    if (ratio > SPLIT_RATIO) return largerPlan(input, statedLegalPx, ["split"], true);
    const design = largerPlan(input, statedLegalPx, ["stack", "split"], false);
    if (H > W * 1.05 && cardMetrics(design, input).share >= 0.3) return design;
    return largerPlan(input, statedLegalPx, ["stack", "split"], true);
  }
  function achievableCard(input, statedLegalPx = 0) {
    const modes = compositionOf(input.width, input.height) === "stack" ? ["stack", "split"] : [compositionOf(input.width, input.height)];
    const plan = largerPlan(input, statedLegalPx, modes, aspectOf(input.width, input.height) !== "strip");
    const metrics = cardMetrics(plan, input);
    return __spreadProps(__spreadValues({}, metrics), { composition: plan.composition });
  }
  var MASTER_CARD_SHARE = 0.33;
  function masterCardBox(masterW, masterH) {
    const portrait = masterH > masterW;
    const box = portrait ? { x: 0.02, y: 0.32, w: 0.98, h: 0.43 } : { x: 0.42, y: 0.02, w: 0.58, h: 0.73 };
    return { x: box.x * masterW, y: box.y * masterH, w: box.w * masterW, h: box.h * masterH };
  }
  function placeCard(source, cell) {
    const fitted = containBox(source, cell);
    return {
      x: cell.x + Math.max(0, cell.w - fitted.w),
      y: cell.y,
      w: fitted.w,
      h: fitted.h
    };
  }
  function masterKvFractions(masterW, masterH) {
    if (masterH > masterW) {
      return {
        content: { x: 0.037, y: 0.3, w: 0.9, h: 0.46 },
        art: { x: 0, y: 0.25, w: 1, h: 0.65 }
      };
    }
    return {
      content: { x: 0.42, y: 0.02, w: 0.57, h: 0.73 },
      art: { x: 0.42, y: 0, w: 0.58, h: 1 }
    };
  }
  function placeKv(masterW, masterH, cell, frameW, frameH) {
    const frac = masterKvFractions(masterW, masterH);
    const contentSrc = {
      x: frac.content.x * masterW,
      y: frac.content.y * masterH,
      w: Math.max(1, frac.content.w * masterW),
      h: Math.max(1, frac.content.h * masterH)
    };
    const artSrc = {
      x: frac.art.x * masterW,
      y: frac.art.y * masterH,
      w: Math.max(1, frac.art.w * masterW),
      h: Math.max(1, frac.art.h * masterH)
    };
    const fitted = containBox(contentSrc, cell);
    const k = fitted.w / contentSrc.w;
    const bleedsRight = frac.art.x + frac.art.w >= 0.999;
    let originX = cell.x + cell.w - (contentSrc.x + contentSrc.w) * k;
    let originY = cell.y - contentSrc.y * k;
    if (bleedsRight) {
      const artRight = originX + (artSrc.x + artSrc.w) * k;
      const need = frameW - artRight;
      if (need > 0.5) {
        const contentRight = originX + (contentSrc.x + contentSrc.w) * k;
        const roomRight = cell.x + cell.w - contentRight;
        originX += Math.min(need, Math.max(0, roomRight));
      }
    }
    const artBottom = () => originY + (artSrc.y + artSrc.h) * k;
    const contentBottom = () => originY + (contentSrc.y + contentSrc.h) * k;
    const legalTop = Math.min(frameH, cell.y + cell.h);
    const needDown = legalTop - artBottom();
    if (needDown > 0.5) {
      const room = legalTop - contentBottom();
      originY += Math.min(needDown, Math.max(0, room));
    }
    return {
      k,
      originX,
      originY,
      content: {
        x: originX + contentSrc.x * k,
        y: originY + contentSrc.y * k,
        w: contentSrc.w * k,
        h: contentSrc.h * k
      },
      art: {
        x: originX + artSrc.x * k,
        y: originY + artSrc.y * k,
        w: artSrc.w * k,
        h: artSrc.h * k
      }
    };
  }
  function kvWindowIssue(frameW, frameH, full, visible) {
    const tol = 2;
    const cutsLeft = full.x < visible.x - tol && visible.x > tol;
    const cutsTop = full.y < visible.y - tol && visible.y > tol;
    const cutsRight = full.x + full.w > visible.x + visible.w + tol && visible.x + visible.w < frameW - tol;
    const cutsBottom = full.y + full.h > visible.y + visible.h + tol && visible.y + visible.h < frameH - tol;
    if (cutsLeft || cutsTop) return "\u041A\u043B\u044E\u0447\u0435\u0432\u043E\u0439 \u0432\u0438\u0437\u0443\u0430\u043B \u043E\u0431\u0440\u0435\u0437\u0430\u043D: \u0432\u044B\u0441\u0442\u0443\u043F\u0430\u044E\u0449\u0430\u044F \u0447\u0430\u0441\u0442\u044C \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0438 \u0441\u0440\u0435\u0437\u0430\u043D\u0430";
    if (cutsRight || cutsBottom) return "\u041A\u043B\u044E\u0447\u0435\u0432\u043E\u0439 \u0432\u0438\u0437\u0443\u0430\u043B \u043E\u0431\u0440\u0435\u0437\u0430\u043D \u043F\u043E \u043F\u0440\u044F\u043C\u043E\u0439 \u0432\u043D\u0443\u0442\u0440\u0438 \u043A\u0430\u0434\u0440\u0430";
    return null;
  }
  function kvDeadBandIssue(frameH, artBottom, legalTop) {
    const gap = legalTop - artBottom;
    const limit = Math.max(8, frameH * 0.08);
    if (gap > limit) return `\u041C\u0435\u0436\u0434\u0443 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u043E\u0439 \u0438 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u043E\u043C \u043F\u0443\u0441\u0442\u0430\u044F \u043F\u043E\u043B\u043E\u0441\u0430 ${Math.round(gap)} px`;
    return null;
  }
  function cardMissesRoom(share, ceiling) {
    if (!(ceiling > 0.01)) return false;
    if (share + 8e-3 >= MASTER_CARD_SHARE * 0.85) return false;
    return share + 8e-3 < ceiling * 0.87;
  }
  function wideStampIssue(share, ceilingShare, composition, ratio) {
    if (composition !== "split" || ratio < 1.7 || ratio > 2.4 || !(share < 0.14)) return null;
    if (ceilingShare > 0.01 && !cardMissesRoom(share, ceilingShare)) return null;
    return `\u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0437\u0430\u043D\u0438\u043C\u0430\u0435\u0442 ${Math.round(share * 100)}% \u043A\u0430\u0434\u0440\u0430: \u043D\u0430 \u0448\u0438\u0440\u043E\u043A\u043E\u043C \u043A\u0430\u0434\u0440\u0435 \u043E\u043D\u0430 \u0434\u043E\u043B\u0436\u043D\u0430 \u0431\u044B\u0442\u044C \u043A\u0440\u0443\u043F\u043D\u043E\u0439, \u0430 \u043D\u0435 \u043C\u0430\u0440\u043A\u043E\u0439`;
  }
  function kvShareIssue(content, cell, frameW, frameH, ceiling) {
    const frame = Math.max(1, frameW * frameH);
    const share = content.w * content.h / frame;
    const pct = Math.round(share * 100);
    if (ceiling && ceiling.share > 0.01) {
      const capPct = Math.max(1, Math.round(ceiling.share * 100));
      const legalPct = Math.round(Math.max(0, ceiling.legalShare) * 100);
      if (share + 8e-3 >= MASTER_CARD_SHARE * 0.85) return null;
      if (share + 8e-3 >= ceiling.share * 0.87) {
        if (ceiling.share < MASTER_CARD_SHARE * 0.85) {
          return legalPct >= 15 ? `\u0424\u043E\u0440\u043C\u0430\u0442 \u0432\u043C\u0435\u0449\u0430\u0435\u0442 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443 \u043D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 ${capPct}% \u043A\u0430\u0434\u0440\u0430: \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u043F\u043E \u0422\u0422 \u0437\u0430\u043D\u0438\u043C\u0430\u0435\u0442 ${legalPct}%` : `\u0424\u043E\u0440\u043C\u0430\u0442 \u0432\u043C\u0435\u0449\u0430\u0435\u0442 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443 \u043D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 ${capPct}% \u043A\u0430\u0434\u0440\u0430`;
        }
        return null;
      }
      return `\u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0437\u0430\u043D\u0438\u043C\u0430\u0435\u0442 ${pct}% \u043A\u0430\u0434\u0440\u0430 \u043F\u0440\u0438 ${capPct}%, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u0444\u043E\u0440\u043C\u0430\u0442 \u0432\u043C\u0435\u0449\u0430\u0435\u0442: \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A, \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u0438 \u043F\u043E\u043B\u044F \u043D\u0435 \u043E\u0441\u0442\u0430\u0432\u043B\u044F\u044E\u0442 \u043C\u0435\u0441\u0442\u0430`;
    }
    const floor = MASTER_CARD_SHARE * 0.72;
    if (share >= floor - 5e-3) return null;
    const room = placeCard(content, cell).w * placeCard(content, cell).h / frame;
    const master = Math.round(MASTER_CARD_SHARE * 100);
    if (room < floor) {
      return `\u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0437\u0430\u043D\u0438\u043C\u0430\u0435\u0442 ${pct}% \u043A\u0430\u0434\u0440\u0430 \u043F\u0440\u0438 ${master}% \u0432 \u043C\u0430\u0441\u0442\u0435\u0440\u0435: \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A, \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u0438 \u043F\u043E\u043B\u044F \u043D\u0435 \u043E\u0441\u0442\u0430\u0432\u043B\u044F\u044E\u0442 \u043C\u0435\u0441\u0442\u0430`;
    }
    return `\u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0437\u0430\u043D\u0438\u043C\u0430\u0435\u0442 ${pct}% \u043A\u0430\u0434\u0440\u0430, \u0432 \u043C\u0430\u0441\u0442\u0435\u0440\u0435 ${master}%`;
  }
  function containBox(source, cell) {
    const sw = Math.max(1, source.w);
    const sh = Math.max(1, source.h);
    const k = Math.min(Math.max(1, cell.w) / sw, Math.max(1, cell.h) / sh);
    const w = sw * k;
    const h = sh * k;
    return {
      x: cell.x + (Math.max(1, cell.w) - w) / 2,
      y: cell.y + (Math.max(1, cell.h) - h) / 2,
      w,
      h
    };
  }
  function kvContained(content, cell, frameW, frameH) {
    const tol = 1.5;
    const sticksOut = (box, host) => box.x < host.x - tol || box.y < host.y - tol || box.x + box.w > host.x + host.w + tol || box.y + box.h > host.y + host.h + tol;
    const window = { x: 0, y: 0, w: frameW, h: frameH };
    if (sticksOut(content, window)) return "\u041A\u043B\u044E\u0447\u0435\u0432\u043E\u0439 \u0432\u0438\u0437\u0443\u0430\u043B \u043E\u0431\u0440\u0435\u0437\u0430\u043D \u043A\u0440\u0430\u0435\u043C \u043A\u0430\u0434\u0440\u0430";
    if (sticksOut(content, cell)) return "\u041A\u043B\u044E\u0447\u0435\u0432\u043E\u0439 \u0432\u0438\u0437\u0443\u0430\u043B \u043E\u0431\u0440\u0435\u0437\u0430\u043D \u043E\u043A\u043D\u043E\u043C \u044F\u0447\u0435\u0439\u043A\u0438";
    if (content.w < cell.w - tol && content.h < cell.h - tol) return "\u041A\u043B\u044E\u0447\u0435\u0432\u043E\u0439 \u0432\u0438\u0437\u0443\u0430\u043B \u043F\u043E\u0441\u043B\u0435 \u0432\u043F\u0438\u0441\u044B\u0432\u0430\u043D\u0438\u044F \u043D\u0435 \u043A\u0430\u0441\u0430\u0435\u0442\u0441\u044F \u043A\u0440\u0430\u044F \u0441\u0432\u043E\u0435\u0439 \u044F\u0447\u0435\u0439\u043A\u0438";
    return null;
  }
  function boxesOverlap(a, b) {
    return a.x < b.x + b.w - 1 && a.x + a.w > b.x + 1 && a.y < b.y + b.h - 1 && a.y + a.h > b.y + 1;
  }
  function largestClearRect(width, height, obstacles) {
    const xs = [0, width];
    const ys = [0, height];
    for (const block of obstacles) {
      xs.push(Math.max(0, block.x), Math.min(width, block.x + block.w));
      ys.push(Math.max(0, block.y), Math.min(height, block.y + block.h));
    }
    const X = [...new Set(xs)].sort((a, b) => a - b);
    const Y = [...new Set(ys)].sort((a, b) => a - b);
    let best = { x: 0, y: 0, w: 1, h: 1 };
    let area = 0;
    for (let i = 0; i < X.length; i += 1) {
      for (let j = i + 1; j < X.length; j += 1) {
        for (let k = 0; k < Y.length; k += 1) {
          for (let l = k + 1; l < Y.length; l += 1) {
            const rect = { x: X[i], y: Y[k], w: X[j] - X[i], h: Y[l] - Y[k] };
            if (rect.w < 4 || rect.h < 4) continue;
            if (obstacles.some((block) => boxesOverlap(rect, block))) continue;
            if (rect.w * rect.h > area) {
              best = rect;
              area = rect.w * rect.h;
            }
          }
        }
      }
    }
    return best;
  }
  function brandKvCell(width, height, blocks, composition = compositionOf(width, height)) {
    const logo = blocks.find((block) => block.slot === "logo");
    const texts = blocks.filter((block) => block.slot === "headline" || block.slot === "subhead" || block.slot === "cta");
    const head = texts.length > 0 ? (() => {
      const x = Math.min(...texts.map((block) => block.x));
      const y = Math.min(...texts.map((block) => block.y));
      return {
        x,
        y,
        w: Math.max(...texts.map((block) => block.x + block.w)) - x,
        h: Math.max(...texts.map((block) => block.y + block.h)) - y
      };
    })() : void 0;
    const legal = blocks.find((block) => block.slot === "disclaimer");
    const age = blocks.find((block) => block.slot === "age");
    const gap = 8;
    const obstacles = blocks.filter((block) => block.slot === "logo" || block.slot === "headline" || block.slot === "subhead" || block.slot === "cta" || block.slot === "disclaimer" || block.slot === "age");
    let cell;
    if (composition === "row") {
      const inset = Math.max(4, Math.round(Math.min(8, height * 0.07)));
      const right = Math.min(logo ? logo.x : width, head ? head.x : width);
      const x = inset;
      const bottom = height - Math.min(inset, 4);
      cell = { x, y: inset, w: Math.max(1, right - inset - x), h: Math.max(1, bottom - inset) };
    } else if (composition === "split") {
      const column = Math.max(logo ? logo.x + logo.w : 0, head ? head.x + head.w : 0);
      const x = column + gap;
      const wide = width / Math.max(1, height) >= 1.7;
      let y = wide && logo ? logo.y + logo.h + gap : gap;
      if (!wide && logo && logo.x + logo.w > x - 1) y = Math.max(y, logo.y + logo.h + gap);
      if (age && age.y < height * 0.35 && age.x + age.w > x) y = Math.max(y, age.y + age.h + gap);
      let bottom = height;
      if (legal && legal.x + legal.w > x) bottom = Math.min(bottom, legal.y);
      cell = { x, y, w: Math.max(1, width - x), h: Math.max(1, bottom - y) };
    } else {
      const inset = Math.max(gap, logo ? logo.x : gap);
      const y = Math.max(logo ? logo.y + logo.h : 0, head ? head.y + head.h : 0) + gap;
      let bottom = height - inset;
      if (legal && legal.x < width - inset && legal.x + legal.w > inset) bottom = Math.min(bottom, legal.y - gap);
      if (age && age.y > height * 0.4 && age.x < width - inset && age.x + age.w > inset) bottom = Math.min(bottom, age.y - gap);
      cell = { x: inset, y, w: Math.max(1, width - inset * 2), h: Math.max(1, bottom - y) };
    }
    if (cell.w >= 8 && cell.h >= 8 && !obstacles.some((block) => boxesOverlap(cell, block))) return cell;
    return largestClearRect(width, height, obstacles);
  }
  function typeLimits(width, height, composition = compositionOf(width, height)) {
    const short = Math.min(width, height);
    const clamp = (value, min) => Math.max(min, Math.round(value));
    if (composition === "row") {
      return {
        headline: { max: clamp(height * 0.36, 12), min: clamp(height * 0.16, 9) },
        subhead: { max: clamp(height * 0.2, 9), min: clamp(height * 0.11, 7) },
        cta: { max: clamp(height * 0.18, 9), min: clamp(height * 0.1, 7) },
        disclaimer: { max: clamp(height * 0.09, 6), min: 6 }
      };
    }
    if (composition === "split") {
      return {
        headline: { max: clamp(height * 0.125, 18), min: clamp(height * 0.05, 14) },
        subhead: { max: clamp(short * 0.055, 11), min: clamp(short * 0.026, 8) },
        cta: { max: clamp(short * 0.045, 11), min: clamp(short * 0.024, 9) },
        disclaimer: { max: clamp(short * 0.02, 7), min: clamp(short * 0.011, 6) }
      };
    }
    return {
      headline: { max: clamp(height * 0.078, 18), min: clamp(height * 0.04, 14) },
      subhead: { max: clamp(short * 0.055, 11), min: clamp(short * 0.026, 8) },
      cta: { max: clamp(short * 0.045, 11), min: clamp(short * 0.024, 9) },
      disclaimer: { max: clamp(short * 0.02, 7), min: clamp(short * 0.011, 6) }
    };
  }

  // src/shared/units.ts
  function mmToPx(mm, dpi) {
    return Math.round(mm / 25.4 * dpi);
  }

  // src/shared/formats.ts
  var AD_LABEL = "\u0420\u0435\u043A\u043B\u0430\u043C\u0430. \u0420\u0435\u043A\u043B\u0430\u043C\u043E\u0434\u0430\u0442\u0435\u043B\u044C: \u041E\u041E\u041E \xAB\u041E\u0417\u041E\u041D \u0411\u0430\u043D\u043A\xBB, \u0418\u041D\u041D 9703077050";
  function printFormat(args) {
    var _a;
    const widthPx = mmToPx(args.printW, args.dpi);
    const heightPx = mmToPx(args.printH, args.dpi);
    const insetX = Math.max(0, Math.round((widthPx - mmToPx(args.infoW, args.dpi)) / 2));
    const insetY = Math.max(0, Math.round((heightPx - mmToPx(args.infoH, args.dpi)) / 2));
    const stated = args.disclaimerMm ? mmToPx(args.disclaimerMm, args.dpi) : 0;
    const area = args.areaDisclaimer ? Math.ceil(heightPx * 0.05) : 0;
    const disclaimerMinPx = Math.max(stated, area);
    return {
      id: args.id,
      channel: "ooh",
      title: args.title,
      sizeLabel: args.sizeLabel,
      widthPx,
      heightPx,
      safePx: Math.max(insetX, insetY),
      safeTopPx: insetY,
      safeRightPx: insetX,
      safeBottomPx: insetY,
      safeLeftPx: insetX,
      fileKind: "tiff",
      disclaimer: "required",
      defaultOn: (_a = args.defaultOn) != null ? _a : false,
      hint: args.hint,
      widthMm: args.printW,
      heightMm: args.printH,
      dpi: args.dpi,
      disclaimerMinPx: disclaimerMinPx || void 0,
      legalLetterPx: stated || void 0,
      ageDigitPx: args.ageMm ? mmToPx(args.ageMm, args.dpi) : stated ? Math.round(stated * AGE_TO_LEGAL) : void 0
    };
  }
  function motion(args) {
    var _a, _b, _c, _d, _e;
    const area = args.disclaimer === "required" ? Math.ceil(args.height * 0.05) : 0;
    const stated = (_a = args.disclaimerPx) != null ? _a : 0;
    const disclaimerMinPx = args.disclaimer === "required" ? Math.max(stated, area) : void 0;
    return {
      id: args.id,
      channel: args.channel,
      title: args.title,
      sizeLabel: (_b = args.sizeLabel) != null ? _b : `${args.width}x${args.height}`,
      widthPx: args.width,
      heightPx: args.height,
      safePx: (_c = args.safePx) != null ? _c : stated > 0 ? stated : area,
      safeTopPx: args.safeTopPx,
      safeRightPx: args.safeRightPx,
      safeBottomPx: args.safeBottomPx,
      safeLeftPx: args.safeLeftPx,
      fileKind: "mp4",
      disclaimer: args.disclaimer,
      defaultOn: (_d = args.defaultOn) != null ? _d : false,
      hint: args.hint,
      durationSec: args.durationSec,
      maxKb: args.maxKb,
      disclaimerMinPx,
      legalLetterPx: args.disclaimer === "required" && stated > 0 ? stated : void 0,
      ageDigitPx: args.agePx === null ? void 0 : (_e = args.agePx) != null ? _e : stated > 0 ? Math.round(stated * AGE_TO_LEGAL) : void 0
    };
  }
  var DIGITAL_CONTRACTORS = {
    vk: "VK",
    avito: "Avito",
    prg: "Programmatic",
    bankiros: "\u0411\u0430\u043D\u043A\u0438\u0440\u043E\u0441",
    fm: "Formats_Media",
    gnezdo: "Gnezdo",
    rent: "Native_Rent",
    scan: "Scanners"
  };
  function digitalContractorOf(id) {
    var _a;
    const key = (_a = /^dig-([a-z]+)-/.exec(id)) == null ? void 0 : _a[1];
    return key ? DIGITAL_CONTRACTORS[key] : void 0;
  }
  function banner(args) {
    var _a, _b, _c, _d, _e;
    return {
      id: args.id,
      channel: "digital",
      title: args.title,
      contractor: digitalContractorOf(args.id),
      sizeLabel: (_a = args.sizeLabel) != null ? _a : `${args.width}x${args.height}`,
      widthPx: args.width,
      heightPx: args.height,
      safePx: (_b = args.safePx) != null ? _b : 0,
      safeTopPx: args.safeTopPx,
      safeRightPx: args.safeRightPx,
      safeBottomPx: args.safeBottomPx,
      safeLeftPx: args.safeLeftPx,
      fileKind: (_c = args.fileKind) != null ? _c : "jpg",
      disclaimer: (_d = args.disclaimer) != null ? _d : "required",
      defaultOn: (_e = args.defaultOn) != null ? _e : false,
      hint: args.hint,
      maxKb: args.maxKb,
      maxTextShare: args.maxTextShare,
      adLabel: args.adLabel,
      ageMark: args.ageMark
    };
  }
  var OOH = [
    printFormat({
      id: "ooh-cf-1200x1760",
      title: "CF 1,2\xD71,8",
      printW: 1200,
      printH: 1760,
      infoW: 1070,
      infoH: 1660,
      dpi: 72,
      areaDisclaimer: true,
      sizeLabel: "1200x1760",
      defaultOn: true,
      hint: "\u0417\u0430\u043F\u0435\u0447\u0430\u0442\u043A\u0430 1200\xD71760 \u043C\u043C, \u0438\u043D\u0444\u043E\u043F\u043E\u043B\u0435 1070\xD71660 \u043C\u043C, 72 dpi, TIFF. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u043D\u0435 \u043C\u0435\u043D\u044C\u0448\u0435 5% \u043F\u043B\u043E\u0449\u0430\u0434\u0438."
    }),
    printFormat({
      id: "ooh-bb-5700x2900-60",
      title: "BB 6\xD73 5700\xD72900",
      printW: 5700,
      printH: 2900,
      infoW: 5600,
      infoH: 2800,
      dpi: 60,
      disclaimerMm: 35,
      ageMm: 105,
      sizeLabel: "5700x2900",
      hint: "\u0417\u0430\u043F\u0435\u0447\u0430\u0442\u043A\u0430 5700\xD72900 \u043C\u043C, \u0438\u043D\u0444\u043E\u043F\u043E\u043B\u0435 5600\xD72800 \u043C\u043C, \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 35 \u043C\u043C (\u0432\u044B\u0441\u043E\u0442\u0430 \u0441\u0442\u0440\u043E\u0447\u043D\u043E\u0439 \u0431\u0443\u043A\u0432\u044B), 18+ 105 \u043C\u043C (\u0432\u044B\u0441\u043E\u0442\u0430 \u0446\u0438\u0444\u0440\u044B, \u0422\u0422-135 Russ), 60 dpi, TIFF."
    }),
    printFormat({
      id: "ooh-bb-6000x3000-60-29",
      title: "BB 6\xD73 6000\xD73000 \xB7 60 dpi \xB7 29 \u043C\u043C",
      printW: 6e3,
      printH: 3e3,
      infoW: 5800,
      infoH: 2800,
      dpi: 60,
      disclaimerMm: 29,
      sizeLabel: "6000x3000_60dpi_29mm",
      hint: "\u0417\u0430\u043F\u0435\u0447\u0430\u0442\u043A\u0430 6000\xD73000 \u043C\u043C, \u0438\u043D\u0444\u043E\u043F\u043E\u043B\u0435 5800\xD72800 \u043C\u043C, \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 29 \u043C\u043C, 60 dpi, TIFF."
    }),
    printFormat({
      id: "ooh-bb-6000x3000-40-35",
      title: "BB 6\xD73 6000\xD73000 \xB7 40 dpi \xB7 35 \u043C\u043C",
      printW: 6e3,
      printH: 3e3,
      infoW: 5800,
      infoH: 2800,
      dpi: 40,
      disclaimerMm: 35,
      sizeLabel: "6000x3000_40dpi_35mm",
      hint: "\u0417\u0430\u043F\u0435\u0447\u0430\u0442\u043A\u0430 6000\xD73000 \u043C\u043C, \u0438\u043D\u0444\u043E\u043F\u043E\u043B\u0435 5800\xD72800 \u043C\u043C, \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 35 \u043C\u043C, 40 dpi, TIFF."
    }),
    printFormat({
      id: "ooh-bb-6000x3000-60-35",
      title: "BB 6\xD73 6000\xD73000 \xB7 60 dpi \xB7 35 \u043C\u043C",
      printW: 6e3,
      printH: 3e3,
      infoW: 5800,
      infoH: 2800,
      dpi: 60,
      disclaimerMm: 35,
      sizeLabel: "6000x3000_60dpi_35mm",
      hint: "\u0417\u0430\u043F\u0435\u0447\u0430\u0442\u043A\u0430 6000\xD73000 \u043C\u043C, \u0438\u043D\u0444\u043E\u043F\u043E\u043B\u0435 5800\xD72800 \u043C\u043C, \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 35 \u043C\u043C, 60 dpi, TIF."
    }),
    printFormat({
      id: "ooh-bb-6100x3050-60",
      title: "BB 6\xD73 6100\xD73050",
      printW: 6100,
      printH: 3050,
      infoW: 5800,
      infoH: 2800,
      dpi: 60,
      disclaimerMm: 29,
      sizeLabel: "6100x3050",
      hint: "\u0417\u0430\u043F\u0435\u0447\u0430\u0442\u043A\u0430 6100\xD73050 \u043C\u043C, \u0438\u043D\u0444\u043E\u043F\u043E\u043B\u0435 5800\xD72800 \u043C\u043C, \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 29 \u043C\u043C, 60 dpi, TIFF."
    }),
    printFormat({
      id: "ooh-bb-6100x3100-60",
      title: "BB 6\xD73 6100\xD73100",
      printW: 6100,
      printH: 3100,
      infoW: 5800,
      infoH: 2800,
      dpi: 60,
      disclaimerMm: 29,
      sizeLabel: "6100x3100",
      hint: "\u0417\u0430\u043F\u0435\u0447\u0430\u0442\u043A\u0430 6100\xD73100 \u043C\u043C, \u0438\u043D\u0444\u043E\u043F\u043E\u043B\u0435 5800\xD72800 \u043C\u043C, \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 29 \u043C\u043C, 60 dpi, TIFF."
    }),
    printFormat({
      id: "ooh-bb-6150x3000-60",
      title: "BB 6\xD73 6150\xD73000",
      printW: 6150,
      printH: 3e3,
      infoW: 5800,
      infoH: 2800,
      dpi: 60,
      disclaimerMm: 29,
      sizeLabel: "6150x3000",
      hint: "\u0417\u0430\u043F\u0435\u0447\u0430\u0442\u043A\u0430 6150\xD73000 \u043C\u043C, \u0438\u043D\u0444\u043E\u043F\u043E\u043B\u0435 5800\xD72800 \u043C\u043C, \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 29 \u043C\u043C, 60 dpi, TIF."
    }),
    printFormat({
      id: "ooh-prism-5800x3000",
      title: "BB 6\xD73 \u043F\u0440\u0438\u0437\u043C\u0430 5800\xD73000",
      printW: 5800,
      printH: 3e3,
      infoW: 5600,
      infoH: 2800,
      dpi: 60,
      areaDisclaimer: true,
      sizeLabel: "5800x3000",
      hint: "\u041F\u0440\u0438\u0437\u043C\u0430\u0442\u0440\u043E\u043D 5,8\xD73,0 \u043C, \u0437\u043D\u0430\u0447\u0438\u043C\u043E\u0435 \u043D\u0435 \u0431\u043B\u0438\u0436\u0435 10 \u0441\u043C \u043E\u0442 \u043A\u0440\u0430\u044F. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u043D\u0435 \u043C\u0435\u043D\u044C\u0448\u0435 5% \u043F\u043B\u043E\u0449\u0430\u0434\u0438. \u0412 \u0422\u0422 \u043D\u0435\u0442 dpi \u2014 \u0432\u0437\u044F\u0442\u043E 60, \u043A\u0430\u043A \u0443 \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0445 BB, \u0443\u0442\u043E\u0447\u043D\u0438\u0442\u0435 \u0443 \u043E\u043F\u0435\u0440\u0430\u0442\u043E\u0440\u0430. TIFF."
    }),
    printFormat({
      id: "ooh-bb-6000x3000-nodpi",
      title: "BB 6\xD73 6000\xD73000 \xB7 \u0431\u0435\u0437 dpi",
      printW: 6e3,
      printH: 3e3,
      infoW: 5800,
      infoH: 2800,
      dpi: 60,
      areaDisclaimer: true,
      sizeLabel: "6000x3000",
      hint: "\u0417\u0430\u043F\u0435\u0447\u0430\u0442\u043A\u0430 6000\xD73000 \u043C\u043C, \u0438\u043D\u0444\u043E\u043F\u043E\u043B\u0435 5800\xD72800 \u043C\u043C, TIFF. \u0412 \u0422\u0422 \u043D\u0435\u0442 dpi \u0438 \u0432\u044B\u0441\u043E\u0442\u044B \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430 \u2014 \u0432\u0437\u044F\u0442\u043E 60 dpi \u0438 5% \u043F\u043B\u043E\u0449\u0430\u0434\u0438, \u0443\u0442\u043E\u0447\u043D\u0438\u0442\u0435 \u0443 \u043E\u043F\u0435\u0440\u0430\u0442\u043E\u0440\u0430."
    }),
    printFormat({
      id: "ooh-prism-6000x2800",
      title: "BB 6\xD73 \u043F\u0440\u0438\u0437\u043C\u0430 6000\xD72800",
      printW: 6e3,
      printH: 2800,
      infoW: 5800,
      infoH: 2600,
      dpi: 60,
      areaDisclaimer: true,
      sizeLabel: "6000x2800",
      hint: "\u041F\u0440\u0438\u0437\u043C\u0430\u0442\u0440\u043E\u043D 6\xD72,8 \u043C (\u0440\u0430\u0437\u043C\u0435\u0440 \u0438\u0437 \u0422\u0422 \u043F\u043E \u0441\u0441\u044B\u043B\u043A\u0435, \u0432 \u0442\u0430\u0431\u043B\u0438\u0446\u0435 \u0441\u0442\u0440\u043E\u043A\u0430 \u043F\u0443\u0441\u0442\u0430\u044F), \u0437\u043D\u0430\u0447\u0438\u043C\u043E\u0435 \u043D\u0435 \u0431\u043B\u0438\u0436\u0435 10 \u0441\u043C \u043E\u0442 \u043A\u0440\u0430\u044F. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u043D\u0435 \u043C\u0435\u043D\u044C\u0448\u0435 5% \u043F\u043B\u043E\u0449\u0430\u0434\u0438. \u0412 \u0422\u0422 \u043D\u0435\u0442 dpi \u2014 \u0432\u0437\u044F\u0442\u043E 60. TIFF."
    })
  ];
  var DOOH = [
    motion({ channel: "dooh", id: "dooh-dbs-2160x3840", title: "DBS 0,81\xD71,44", width: 2160, height: 3840, durationSec: 5, disclaimer: "required", disclaimerPx: 25, defaultOn: true, hint: "2160\xD73840, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 25 px." }),
    motion({ channel: "dooh", id: "dooh-dcf-416x572", title: "DCF 1,2\xD71,8 416\xD7572", width: 416, height: 572, durationSec: 5, disclaimer: "required", disclaimerPx: 10, hint: "416\xD7572, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 10 px." }),
    motion({ channel: "dooh", id: "dooh-dcf-512x704", title: "DCF 1,2\xD71,8 512\xD7704", width: 512, height: 704, durationSec: 5, disclaimer: "required", disclaimerPx: 8, hint: "512\xD7704, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 8 px." }),
    motion({ channel: "dooh", id: "dooh-dss-1248x416", title: "DSS 15\xD75 1248\xD7416", width: 1248, height: 416, durationSec: 5, disclaimer: "required", disclaimerPx: 10, agePx: 27, hint: "1248\xD7416, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 10 px \u043F\u043E \u0441\u0442\u0440\u043E\u0447\u043D\u043E\u0439 \u0431\u0443\u043A\u0432\u0435, 18+ 27 px \u043F\u043E \u0446\u0438\u0444\u0440\u0435 (\u0422\u0422-10 Russ)." }),
    motion({ channel: "dooh", id: "dooh-dss-900x300", title: "DSS 15\xD75 900\xD7300", width: 900, height: 300, durationSec: 5, disclaimer: "required", hint: "900\xD7300, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u043D\u0435 \u043C\u0435\u043D\u044C\u0448\u0435 5% \u043F\u043B\u043E\u0449\u0430\u0434\u0438." }),
    motion({ channel: "dooh", id: "dooh-dcb-440x320", title: "DCB 3,7\xD72,7 440\xD7320", width: 440, height: 320, durationSec: 5, disclaimer: "required", disclaimerPx: 7, hint: "440\xD7320, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 7 px." }),
    motion({ channel: "dooh", id: "dooh-dcb-770x562", title: "DCB 3,7\xD72,7 770\xD7562", width: 770, height: 562, durationSec: 5, disclaimer: "required", disclaimerPx: 9, hint: "770\xD7562, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 9 px." }),
    motion({ channel: "dooh", id: "dooh-dcb-960x720", title: "DCB 3,7\xD72,7 960\xD7720", width: 960, height: 720, durationSec: 5, disclaimer: "required", disclaimerPx: 9, hint: "960\xD7720, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 9 px." }),
    motion({ channel: "dooh", id: "dooh-dcb-768x544", title: "DCB 4\xD73 768\xD7544", width: 768, height: 544, durationSec: 5, disclaimer: "required", disclaimerPx: 8, hint: "768\xD7544, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 8 px." }),
    motion({ channel: "dooh", id: "dooh-dbb-1152x576", title: "DBB 6\xD73 1152\xD7576", width: 1152, height: 576, durationSec: 5, disclaimer: "required", hint: "1152\xD7576, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u043D\u0435 \u043C\u0435\u043D\u044C\u0448\u0435 5% \u043F\u043B\u043E\u0449\u0430\u0434\u0438." }),
    motion({ channel: "dooh", id: "dooh-dbb-1440x720-5", title: "DBB 6\xD73 1440\xD7720 \xB7 5 \u0441", width: 1440, height: 720, durationSec: 5, disclaimer: "required", disclaimerPx: 20, agePx: 35, sizeLabel: "1440x720_5s", defaultOn: true, hint: "1440\xD7720, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 20 px \u043F\u043E \u0441\u0442\u0440\u043E\u0447\u043D\u043E\u0439 \u0431\u0443\u043A\u0432\u0435, 18+ 35 px \u043F\u043E \u0446\u0438\u0444\u0440\u0435, \u043F\u043E\u043B\u0443\u0436\u0438\u0440\u043D\u044B\u0439 (\u0422\u0422-1 Russ)." }),
    motion({ channel: "dooh", id: "dooh-dbb-540x270", title: "DBB 6\xD73 540\xD7270", width: 540, height: 270, durationSec: 5, disclaimer: "required", disclaimerPx: 7, hint: "540\xD7270, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 7 px." }),
    motion({ channel: "dooh", id: "dooh-dbb-592x304", title: "DBB 6\xD73 592\xD7304", width: 592, height: 304, durationSec: 5, disclaimer: "required", disclaimerPx: 9, hint: "592\xD7304, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 9 px." }),
    motion({ channel: "dooh", id: "dooh-dbb-720x360-5", title: "DBB 6\xD73 720\xD7360 \xB7 5 \u0441", width: 720, height: 360, durationSec: 5, disclaimer: "required", disclaimerPx: 30, agePx: null, sizeLabel: "720x360_5s", hint: "720\xD7360, 5 \u0441. \u0412 \u0422\u0422_\u0426\u0438\u0444\u0440\u0430 \u043A\u043E\u043B\u043E\u043D\u043A\u0430 \xAB\u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\xBB \u2014 30 px, \u0432\u044B\u0441\u043E\u0442\u044B \u0446\u0438\u0444\u0440\u044B 18+ \u0432 \u0441\u0442\u0440\u043E\u043A\u0435 \u043D\u0435\u0442. \u0412 \u0422\u0422 \u0442\u0430\u043A\u0436\u0435 AVI." }),
    motion({
      channel: "dooh",
      id: "dooh-dbb-1000x500",
      title: "DBB 6\xD73 1000\xD7500",
      width: 1e3,
      height: 500,
      durationSec: 10,
      disclaimer: "required",
      disclaimerPx: 12,
      safePx: 0,
      safeTopPx: 50,
      safeBottomPx: 50,
      safeLeftPx: 100,
      safeRightPx: 100,
      hint: "1000\xD7500, \u0437\u043D\u0430\u0447\u0438\u043C\u043E\u0435 \u043F\u043E\u043B\u0435 800\xD7400 \u043F\u043E \u0446\u0435\u043D\u0442\u0440\u0443: 100 px \u0441\u043B\u0435\u0432\u0430 \u0438 \u0441\u043F\u0440\u0430\u0432\u0430, 50 px \u0441\u0432\u0435\u0440\u0445\u0443 \u0438 \u0441\u043D\u0438\u0437\u0443. 10 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 12 px."
    }),
    motion({ channel: "dooh", id: "dooh-dbb-1440x720-10", title: "DBB 6\xD73 1440\xD7720 \xB7 10 \u0441", width: 1440, height: 720, durationSec: 10, disclaimer: "required", disclaimerPx: 20, sizeLabel: "1440x720_10s", hint: "1440\xD7720, 10 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 20 px." }),
    motion({ channel: "dooh", id: "dooh-dbb-576x288", title: "DBB 6\xD73 576\xD7288", width: 576, height: 288, durationSec: 10, disclaimer: "required", disclaimerPx: 30, agePx: null, hint: "576\xD7288, 10 \u0441. \u0412 \u0422\u0422_\u0426\u0438\u0444\u0440\u0430 \u043A\u043E\u043B\u043E\u043D\u043A\u0430 \xAB\u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\xBB \u2014 30 px, \u0432\u044B\u0441\u043E\u0442\u044B \u0446\u0438\u0444\u0440\u044B 18+ \u0432 \u0441\u0442\u0440\u043E\u043A\u0435 \u043D\u0435\u0442. \u0421\u0442\u0440\u043E\u043A\u0430 \u043F\u043E\u043C\u0435\u0447\u0435\u043D\u0430 \xAB\u043C\u043E\u0436\u043D\u043E \u043F\u0440\u043E\u043F\u0443\u0441\u0442\u0438\u0442\u044C\xBB." }),
    motion({ channel: "dooh", id: "dooh-dbb-720x360-10", title: "DBB 6\xD73 720\xD7360 \xB7 10 \u0441", width: 720, height: 360, durationSec: 10, disclaimer: "required", disclaimerPx: 30, agePx: null, sizeLabel: "720x360_10s", hint: "720\xD7360, 10 \u0441. \u0412 \u0422\u0422_\u0426\u0438\u0444\u0440\u0430 \u043A\u043E\u043B\u043E\u043D\u043A\u0430 \xAB\u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\xBB \u2014 30 px, \u0432\u044B\u0441\u043E\u0442\u044B \u0446\u0438\u0444\u0440\u044B 18+ \u0432 \u0441\u0442\u0440\u043E\u043A\u0435 \u043D\u0435\u0442. \u0412 \u0422\u0422 \u0442\u0430\u043A\u0436\u0435 AVI." })
  ];
  var PROGRAMMATIC = [
    [240, 400],
    [300, 250, true],
    [300, 600, true],
    [160, 600],
    [300, 300],
    [970, 250],
    [336, 280],
    [320, 480],
    [480, 320],
    [320, 100],
    [250, 250],
    [720, 1280, true],
    [1280, 720, true],
    [300, 100],
    [240, 600],
    [1e3, 120],
    [200, 200],
    [120, 600],
    [300, 500]
  ];
  var DIGITAL = [
    banner({ id: "dig-vk-600x600", title: "VK 1:1", width: 600, height: 600, maxKb: 1024, defaultOn: true, maxTextShare: 0.2, hint: "JPG \u0438\u043B\u0438 PNG. \u041D\u0443\u0436\u043D\u0430 \u0432\u043E\u0437\u0440\u0430\u0441\u0442\u043D\u0430\u044F \u043C\u0430\u0440\u043A\u0438\u0440\u043E\u0432\u043A\u0430. \u0422\u0435\u043A\u0441\u0442 \u043D\u0430 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0438 \u043D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 20%." }),
    banner({ id: "dig-vk-1080x1350", title: "VK 4:5", width: 1080, height: 1350, maxKb: 1024, defaultOn: true, maxTextShare: 0.2, hint: "JPG \u0438\u043B\u0438 PNG. \u041D\u0443\u0436\u043D\u0430 \u0432\u043E\u0437\u0440\u0430\u0441\u0442\u043D\u0430\u044F \u043C\u0430\u0440\u043A\u0438\u0440\u043E\u0432\u043A\u0430. \u0422\u0435\u043A\u0441\u0442 \u043D\u0430 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0438 \u043D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 20%." }),
    banner({ id: "dig-vk-1080x607", title: "VK 16:9", width: 1080, height: 607, maxKb: 1024, maxTextShare: 0.2, hint: "JPG \u0438\u043B\u0438 PNG. \u041D\u0443\u0436\u043D\u0430 \u0432\u043E\u0437\u0440\u0430\u0441\u0442\u043D\u0430\u044F \u043C\u0430\u0440\u043A\u0438\u0440\u043E\u0432\u043A\u0430. \u0422\u0435\u043A\u0441\u0442 \u043D\u0430 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0438 \u043D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 20%." }),
    banner({ id: "dig-vk-256x256", title: "VK \u0438\u043A\u043E\u043D\u043A\u0430", width: 256, height: 256, maxKb: 1024, disclaimer: "omit", ageMark: false, hint: "\u0418\u043A\u043E\u043D\u043A\u0430 256\xD7256, \u043D\u0435 \u0431\u0430\u043D\u043D\u0435\u0440. JPG \u0438\u043B\u0438 PNG. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u043E\u0444\u0444\u0435\u0440\u0430 \u0438 18+ \u043D\u0435 \u0441\u0442\u0430\u0432\u044F\u0442\u0441\u044F." }),
    banner({ id: "dig-avito-n-600x1200", title: "Avito \u043D\u0430\u0442\u0438\u0432 1:2", width: 600, height: 1200, maxKb: 2048, hint: "\u041D\u0430\u0442\u0438\u0432\u043D\u044B\u0439 \u0431\u0430\u043D\u043D\u0435\u0440. JPG \u0438\u043B\u0438 PNG." }),
    banner({ id: "dig-avito-n-472x628", title: "Avito \u043D\u0430\u0442\u0438\u0432 3:4", width: 472, height: 628, maxKb: 2048, hint: "\u041D\u0430\u0442\u0438\u0432\u043D\u044B\u0439 \u0431\u0430\u043D\u043D\u0435\u0440. JPG \u0438\u043B\u0438 PNG." }),
    banner({ id: "dig-avito-n-720x240", title: "Avito \u043D\u0430\u0442\u0438\u0432 3:1", width: 720, height: 240, maxKb: 2048, hint: "\u041D\u0430\u0442\u0438\u0432\u043D\u044B\u0439 \u0431\u0430\u043D\u043D\u0435\u0440. JPG \u0438\u043B\u0438 PNG." }),
    banner({ id: "dig-avito-logo-50x50", title: "Avito \u043B\u043E\u0433\u043E\u0442\u0438\u043F", width: 50, height: 50, maxKb: 250, disclaimer: "omit", ageMark: false, hint: "\u041B\u043E\u0433\u043E\u0442\u0438\u043F \u043F\u043B\u043E\u0449\u0430\u0434\u043A\u0438 50\xD750, \u043D\u0435 \u0431\u0430\u043D\u043D\u0435\u0440. JPEG \u0438\u043B\u0438 PNG, \u0434\u043E 250 \u041A\u0411. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u043E\u0444\u0444\u0435\u0440\u0430 \u0438 18+ \u043D\u0435 \u0441\u0442\u0430\u0432\u044F\u0442\u0441\u044F." }),
    ...PROGRAMMATIC.map(([width, height, on]) => banner({
      id: `dig-prg-${width}x${height}`,
      title: `Programmatic ${width}\xD7${height}`,
      width,
      height,
      maxKb: 150,
      defaultOn: on === true,
      hint: "JPG, PNG \u0438\u043B\u0438 GIF.",
      adLabel: AD_LABEL
    })),
    banner({ id: "dig-bankiros-1200x120", title: "\u0411\u0430\u043D\u043A\u0438\u0440\u043E\u0441 desk 1200\xD7120", width: 1200, height: 120, fileKind: "gif", maxKb: 150, hint: "\u041F\u0435\u0440\u0435\u0442\u044F\u0436\u043A\u0430, \u043F\u0435\u0440\u0432\u044B\u0439 \u0440\u0435\u0441\u0430\u0439\u0437, desk. GIF.", adLabel: AD_LABEL }),
    banner({ id: "dig-bankiros-740x370", title: "\u0411\u0430\u043D\u043A\u0438\u0440\u043E\u0441 mob 740\xD7370", width: 740, height: 370, fileKind: "gif", maxKb: 150, hint: "\u041F\u0435\u0440\u0435\u0442\u044F\u0436\u043A\u0430, \u043F\u0435\u0440\u0432\u044B\u0439 \u0440\u0435\u0441\u0430\u0439\u0437, mob. GIF.", adLabel: AD_LABEL }),
    banner({ id: "dig-bankiros-1200x240", title: "\u0411\u0430\u043D\u043A\u0438\u0440\u043E\u0441 desk 1200\xD7240", width: 1200, height: 240, fileKind: "gif", maxKb: 150, hint: "\u041F\u0435\u0440\u0435\u0442\u044F\u0436\u043A\u0430, \u0432\u0442\u043E\u0440\u043E\u0439 \u0440\u0435\u0441\u0430\u0439\u0437, desk. GIF.", adLabel: AD_LABEL }),
    banner({ id: "dig-bankiros-495x360", title: "\u0411\u0430\u043D\u043A\u0438\u0440\u043E\u0441 mob 495\xD7360", width: 495, height: 360, fileKind: "gif", maxKb: 150, hint: "\u041F\u0435\u0440\u0435\u0442\u044F\u0436\u043A\u0430, mob. \u0412\u043E \u0432\u0442\u043E\u0440\u043E\u043C \u0438 \u0442\u0440\u0435\u0442\u044C\u0435\u043C \u0440\u0435\u0441\u0430\u0439\u0437\u0435 \u0440\u0430\u0437\u043C\u0435\u0440 \u043E\u0434\u0438\u043D \u0438 \u0442\u043E\u0442 \u0436\u0435. GIF.", adLabel: AD_LABEL }),
    banner({ id: "dig-bankiros-1200x500", title: "\u0411\u0430\u043D\u043A\u0438\u0440\u043E\u0441 desk 1200\xD7500", width: 1200, height: 500, fileKind: "gif", maxKb: 150, hint: "\u041F\u0435\u0440\u0435\u0442\u044F\u0436\u043A\u0430, \u0442\u0440\u0435\u0442\u0438\u0439 \u0440\u0435\u0441\u0430\u0439\u0437, desk. GIF.", adLabel: AD_LABEL }),
    banner({ id: "dig-avito-m-600x750", title: "Avito \u043C\u0435\u0434\u0438\u0430 600\xD7750", width: 600, height: 750, maxKb: 2048, hint: "\u041C\u0435\u0434\u0438\u0439\u043D\u044B\u0439 \u0431\u0430\u043D\u043D\u0435\u0440. JPG \u0438\u043B\u0438 PNG." }),
    banner({ id: "dig-avito-m-720x540", title: "Avito \u043C\u0435\u0434\u0438\u0430 720\xD7540", width: 720, height: 540, maxKb: 2048, hint: "\u041C\u0435\u0434\u0438\u0439\u043D\u044B\u0439 \u0431\u0430\u043D\u043D\u0435\u0440. JPG \u0438\u043B\u0438 PNG." }),
    banner({ id: "dig-avito-m-472x472", title: "Avito \u043C\u0435\u0434\u0438\u0430 472\xD7472", width: 472, height: 472, maxKb: 2048, hint: "\u041C\u0435\u0434\u0438\u0439\u043D\u044B\u0439 \u0431\u0430\u043D\u043D\u0435\u0440. JPG \u0438\u043B\u0438 PNG." }),
    banner({ id: "dig-avito-m-1372x512", title: "Avito \u043C\u0435\u0434\u0438\u0430 1372\xD7512", width: 1372, height: 512, maxKb: 2048, hint: "\u041C\u0435\u0434\u0438\u0439\u043D\u044B\u0439 \u0431\u0430\u043D\u043D\u0435\u0440. JPG \u0438\u043B\u0438 PNG." }),
    banner({ id: "dig-fm-1000x750", title: "Formats Media \u0422\u0413\u0411", width: 1e3, height: 750, maxKb: 1024, hint: "\u0422\u0413\u0411 4:3, 1000\xD7750. JPG \u0438\u043B\u0438 PNG.", adLabel: AD_LABEL }),
    banner({ id: "dig-gnezdo-400x400", title: "Gnezdo \u0422\u0413\u0411", width: 400, height: 400, fileKind: "webp", maxKb: 200, hint: "\u041D\u0435 \u043C\u0435\u043D\u044C\u0448\u0435 400\xD7400. \u0421\u0434\u0430\u0447\u0430 \u2014 WEBP \u0434\u043E 200 \u041A\u0411. \u041F\u043B\u0430\u0433\u0438\u043D \u043E\u0442\u0434\u0430\u0451\u0442 PNG, \u043D\u0430\u0441\u0442\u043E\u044F\u0449\u0438\u0439 WEBP \u0441\u043E\u0431\u0438\u0440\u0430\u0435\u0442 scripts/convert-delivery.mjs.", adLabel: AD_LABEL }),
    banner({
      id: "dig-rent-400x300",
      title: "Native Rent 4:3",
      width: 400,
      height: 300,
      maxKb: 400,
      disclaimer: "omit",
      safePx: 0,
      safeTopPx: 30,
      safeBottomPx: 30,
      safeLeftPx: 0,
      safeRightPx: 0,
      hint: "\u041D\u0435 \u043C\u0435\u043D\u044C\u0448\u0435 400\xD7300, \u0433\u043E\u0440\u0438\u0437\u043E\u043D\u0442\u0430\u043B\u044C. \u0412 \u0422\u0422 \u0443 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430 \u043F\u0440\u043E\u0447\u0435\u0440\u043A. \u0417\u043D\u0430\u0447\u0438\u043C\u043E\u0435 \u0432 \u0446\u0435\u043D\u0442\u0440\u0435: \u0441\u0432\u0435\u0440\u0445\u0443 \u0438 \u0441\u043D\u0438\u0437\u0443 \u043C\u043E\u0436\u0435\u0442 \u0441\u0440\u0435\u0437\u0430\u0442\u044C\u0441\u044F \u0434\u043E 10%, \u043F\u043E \u0431\u043E\u043A\u0430\u043C \u043D\u0435\u0442.",
      adLabel: AD_LABEL
    }),
    banner({ id: "dig-scan-240x400", title: "Scanners 240\xD7400", width: 240, height: 400, fileKind: "svg", maxKb: 300, hint: "PNG, GIF, JPG \u0438\u043B\u0438 SVG. \u041F\u043B\u0430\u0433\u0438\u043D \u044D\u043A\u0441\u043F\u043E\u0440\u0442\u0438\u0440\u0443\u0435\u0442 SVG.", adLabel: AD_LABEL }),
    banner({ id: "dig-scan-300x250", title: "Scanners 300\xD7250", width: 300, height: 250, fileKind: "svg", maxKb: 300, hint: "PNG, GIF, JPG \u0438\u043B\u0438 SVG. \u041F\u043B\u0430\u0433\u0438\u043D \u044D\u043A\u0441\u043F\u043E\u0440\u0442\u0438\u0440\u0443\u0435\u0442 SVG.", adLabel: AD_LABEL }),
    banner({ id: "dig-scan-250x250", title: "Scanners 250\xD7250", width: 250, height: 250, fileKind: "svg", maxKb: 300, hint: "PNG, GIF, JPG \u0438\u043B\u0438 SVG. \u041F\u043B\u0430\u0433\u0438\u043D \u044D\u043A\u0441\u043F\u043E\u0440\u0442\u0438\u0440\u0443\u0435\u0442 SVG.", adLabel: AD_LABEL }),
    banner({ id: "dig-scan-120x600", title: "Scanners 120\xD7600", width: 120, height: 600, fileKind: "svg", maxKb: 300, hint: "PNG, GIF, JPG \u0438\u043B\u0438 SVG. \u041F\u043B\u0430\u0433\u0438\u043D \u044D\u043A\u0441\u043F\u043E\u0440\u0442\u0438\u0440\u0443\u0435\u0442 SVG.", adLabel: AD_LABEL }),
    banner({ id: "dig-scan-728x90", title: "Scanners 728\xD790", width: 728, height: 90, fileKind: "svg", maxKb: 300, defaultOn: true, hint: "PNG, GIF, JPG \u0438\u043B\u0438 SVG. \u041F\u043B\u0430\u0433\u0438\u043D \u044D\u043A\u0441\u043F\u043E\u0440\u0442\u0438\u0440\u0443\u0435\u0442 SVG. \u0422\u0422 Scanners, \u0441\u0442\u0440. 8: \u0440\u0430\u0437\u043C\u0435\u0440\u0430 \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043A\u0430 \u0438 \u0432\u044B\u0441\u043E\u0442\u044B \u0431\u0443\u043A\u0432\u044B \u043D\u0435\u0442. \u041F\u0440\u0435\u0434\u0443\u043F\u0440\u0435\u0436\u0434\u0430\u044E\u0449\u0430\u044F \u043D\u0430\u0431\u0438\u0432\u043A\u0430 \u2014 \u043D\u0435 \u043C\u0435\u043D\u044C\u0448\u0435 5% \u043F\u043B\u043E\u0449\u0430\u0434\u0438 \u043A\u0430\u0434\u0440\u0430 (\u0432\u043A\u043B\u0430\u0434\u043A\u0430 \xAB\u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\xBB).", adLabel: AD_LABEL })
  ];
  var AI = [
    motion({
      channel: "ai",
      id: "ai-9x16",
      title: "AI-\u0440\u043E\u043B\u0438\u043A 9:16",
      width: 1080,
      height: 1920,
      durationSec: 5,
      maxKb: 51200,
      disclaimer: "omit",
      defaultOn: true,
      hint: "1080\xD71920, \u043C\u0430\u0441\u0442\u0435\u0440 Master_KK-140day \u2014 5 \u0441 (\u0432 \u0422\u0422 \u0434\u043E 10 \u0441 \u0438 50 \u041C\u0411). \u0420\u043E\u043B\u0438\u043A \u0438\u0437 \u0442\u0440\u0451\u0445 \u0448\u043E\u0442\u043E\u0432 \u043D\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435 \xAB\u0420\u0435\u0441\u0430\u0439\u0437\u044B\xBB: \u043B\u043E\u0433\u043E\u0442\u0438\u043F \u0443\u0436\u0435 \u0432 \u043A\u0430\u0434\u0440\u0435, \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A \xAB\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430\xBB, \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0446\u0435\u043B\u0438\u043A\u043E\u043C \u0441 \xAB\u0434\u043E 140 \u0434\u043D\u0435\u0439\xBB, \u0434\u0430\u043B\u044C\u0448\u0435 \u0443\u0434\u0435\u0440\u0436\u0430\u043D\u0438\u0435. \u041A\u0430\u0440\u0442\u0438\u043D\u043A\u0430 \u2014 \u0441\u043B\u043E\u0438 KV_Trail / KV_Trail1, \u043E\u043D\u0438 \u043C\u0435\u043D\u044F\u044E\u0442 \u043C\u0435\u0441\u0442\u043E \u0438 \u043C\u0430\u0441\u0448\u0442\u0430\u0431. Nano Banana \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u0430. \u0412\u044B\u0434\u0435\u043B\u0438\u0442\u0435 \u043A\u0430\u0434\u0440 \xABAI-\u0440\u043E\u043B\u0438\u043A \xB7 Motion\xBB \u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 Play \u043D\u0430 \u0442\u0430\u0439\u043C\u043B\u0430\u0439\u043D\u0435 Motion. \u041E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0439 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u043D\u0435 \u0441\u0442\u0430\u0432\u0438\u0442\u0441\u044F."
    })
  ];
  var STARTER_FORMATS = [...OOH, ...DOOH, ...DIGITAL, ...AI];
  var CHANNELS = ["ooh", "dooh", "digital", "ai"];
  var KINDS = ["jpg", "png", "gif", "html", "tiff", "mp4", "svg", "webp"];
  var MODES = ["required", "omit"];
  var CHANNEL_ALIASES = {
    ooh: "ooh",
    print: "ooh",
    \u0441\u0442\u0430\u0442\u0438\u043A\u0430: "ooh",
    \u043F\u0435\u0447\u0430\u0442\u044C: "ooh",
    dooh: "dooh",
    \u0446\u0438\u0444\u0440\u0430: "dooh",
    digital: "digital",
    \u0434\u0438\u0434\u0436\u0438\u0442\u0430\u043B: "digital",
    \u0431\u0430\u043D\u043D\u0435\u0440: "digital",
    ai: "ai",
    \u0430\u0438: "ai",
    "ai-\u0440\u043E\u043B\u0438\u043A": "ai"
  };
  var KIND_ALIASES = {
    jpg: "jpg",
    jpeg: "jpg",
    png: "png",
    gif: "gif",
    html: "html",
    htm: "html",
    tiff: "tiff",
    tif: "tiff",
    mp4: "mp4",
    svg: "svg",
    webp: "webp"
  };
  function parseFormats(raw) {
    const rows = asRows(raw);
    if (rows.length === 0) throw new Error("\u0412 \u0441\u043F\u0438\u0441\u043A\u0435 \u043D\u0435\u0442 \u0444\u043E\u0440\u043C\u0430\u0442\u043E\u0432");
    if (rows.length > 200) throw new Error("\u0421\u043B\u0438\u0448\u043A\u043E\u043C \u043C\u043D\u043E\u0433\u043E \u0444\u043E\u0440\u043C\u0430\u0442\u043E\u0432, \u043C\u0430\u043A\u0441\u0438\u043C\u0443\u043C 200");
    const formats = rows.map((row, index) => parseRow(row, index + 1));
    const ids = /* @__PURE__ */ new Set();
    for (const format of formats) {
      if (ids.has(format.id)) throw new Error(`\u041F\u043E\u0432\u0442\u043E\u0440\u044F\u0435\u0442\u0441\u044F id \xAB${format.id}\xBB`);
      ids.add(format.id);
    }
    return formats;
  }
  function asRows(raw) {
    if (Array.isArray(raw)) return raw;
    if (typeof raw === "string") return rowsFromText(raw);
    throw new Error("\u041D\u0443\u0436\u0435\u043D JSON-\u043C\u0430\u0441\u0441\u0438\u0432 \u0438\u043B\u0438 \u0442\u0430\u0431\u043B\u0438\u0446\u0430");
  }
  function rowsFromText(text) {
    const trimmed = text.trim();
    if (!trimmed) throw new Error("\u041F\u0443\u0441\u0442\u043E\u0439 \u0441\u043F\u0438\u0441\u043E\u043A");
    if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
      let parsed;
      try {
        parsed = JSON.parse(trimmed);
      } catch (e) {
        throw new Error("JSON \u043D\u0435 \u0440\u0430\u0437\u0431\u0438\u0440\u0430\u0435\u0442\u0441\u044F");
      }
      if (Array.isArray(parsed)) return parsed;
      throw new Error("JSON \u0434\u043E\u043B\u0436\u0435\u043D \u0431\u044B\u0442\u044C \u043C\u0430\u0441\u0441\u0438\u0432\u043E\u043C");
    }
    const lines = trimmed.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const delimiter = lines[0].includes(";") ? ";" : lines[0].includes("	") ? "	" : ",";
    let start = 0;
    const header = splitCells(lines[0], delimiter).map((cell) => cell.toLowerCase());
    if (header[0] === "channel" || header[0] === "\u043A\u0430\u043D\u0430\u043B") start = 1;
    return lines.slice(start).map((line) => cellsToRow(splitCells(line, delimiter)));
  }
  function splitCells(line, delimiter) {
    if (!line.includes('"')) return line.split(delimiter).map((cell) => cell.trim());
    const cells = [];
    let current = "";
    let quoted = false;
    for (let i = 0; i < line.length; i += 1) {
      const char = line[i];
      if (char === '"') {
        if (quoted && line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          quoted = !quoted;
        }
      } else if (char === delimiter && !quoted) {
        cells.push(current.trim());
        current = "";
      } else {
        current += char;
      }
    }
    cells.push(current.trim());
    return cells;
  }
  function cellsToRow(cells) {
    const [channel, title, width, height, safe, fileKind, disclaimer, sizeLabel, defaultOn] = cells;
    return {
      channel: channel != null ? channel : "",
      title: title != null ? title : "",
      widthPx: width != null ? width : "",
      heightPx: height != null ? height : "",
      safePx: safe != null ? safe : "",
      fileKind: fileKind != null ? fileKind : "",
      disclaimer: disclaimer != null ? disclaimer : "",
      sizeLabel: sizeLabel != null ? sizeLabel : "",
      defaultOn: defaultOn != null ? defaultOn : ""
    };
  }
  function parseRow(row, line) {
    var _a, _b, _c, _d, _e, _f, _g;
    if (!row || typeof row !== "object") throw new Error(`\u0421\u0442\u0440\u043E\u043A\u0430 ${line}: \u043D\u0443\u0436\u0435\u043D \u043E\u0431\u044A\u0435\u043A\u0442`);
    const record = row;
    const channel = readChannel(record.channel, line);
    const widthPx = readPositive((_a = record.widthPx) != null ? _a : record.width, line, "\u0448\u0438\u0440\u0438\u043D\u0430");
    const heightPx = readPositive((_b = record.heightPx) != null ? _b : record.height, line, "\u0432\u044B\u0441\u043E\u0442\u0430");
    const safePx = readNonNegative((_d = (_c = record.safePx) != null ? _c : record.safe) != null ? _d : 0, line);
    const fileKind = readKind(blank(record.fileKind) ? blank(record.kind) ? defaultKind(channel) : record.kind : record.fileKind, line);
    const disclaimer = readMode(
      blank(record.disclaimer) ? channel === "ai" ? "omit" : "required" : record.disclaimer,
      line
    );
    const title = String((_e = record.title) != null ? _e : `${widthPx}x${heightPx}`).trim();
    if (!title) throw new Error(`\u0421\u0442\u0440\u043E\u043A\u0430 ${line}: \u043D\u0435\u0442 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u044F`);
    const sizeLabel = String((_f = record.sizeLabel) != null ? _f : `${widthPx}x${heightPx}`).trim() || `${widthPx}x${heightPx}`;
    const id = String((_g = record.id) != null ? _g : `${channel}-${sizeLabel}-${line}`).trim();
    const defaultOn = blank(record.defaultOn) ? true : truthy(record.defaultOn);
    const hint = blank(record.hint) ? void 0 : String(record.hint);
    const contractor = blank(record.contractor) ? void 0 : String(record.contractor).trim();
    return __spreadProps(__spreadValues({
      id,
      channel,
      title,
      sizeLabel
    }, channel === "digital" && contractor ? { contractor } : {}), {
      widthPx,
      heightPx,
      safePx,
      fileKind,
      disclaimer,
      defaultOn,
      hint
    });
  }
  function readChannel(value, line) {
    const key = String(value != null ? value : "").trim().toLowerCase().replace(/ё/g, "\u0435");
    const channel = CHANNEL_ALIASES[key];
    if (!channel || !CHANNELS.includes(channel)) {
      throw new Error(`\u0421\u0442\u0440\u043E\u043A\u0430 ${line}: \u043A\u0430\u043D\u0430\u043B \xAB${value}\xBB \u2014 \u043D\u0443\u0436\u0435\u043D ooh, dooh, digital \u0438\u043B\u0438 ai`);
    }
    return channel;
  }
  function readKind(value, line) {
    const key = String(value != null ? value : "").trim().toLowerCase();
    const kind = KIND_ALIASES[key];
    if (!kind || !KINDS.includes(kind)) throw new Error(`\u0421\u0442\u0440\u043E\u043A\u0430 ${line}: \u0444\u043E\u0440\u043C\u0430\u0442 \u0444\u0430\u0439\u043B\u0430 \xAB${value}\xBB \u043D\u0435 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u0442\u0441\u044F`);
    return kind;
  }
  function readMode(value, line) {
    const key = String(value != null ? value : "").trim().toLowerCase();
    if (key === "omit" || key === "\u043D\u0435\u0442" || key === "\u0431\u0435\u0437") return "omit";
    if (key === "required" || key === "\u0434\u0430" || key === "") return "required";
    if (!MODES.includes(key)) {
      throw new Error(`\u0421\u0442\u0440\u043E\u043A\u0430 ${line}: \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \xAB${value}\xBB \u2014 required \u0438\u043B\u0438 omit`);
    }
    return key;
  }
  function readPositive(value, line, label) {
    const number = Number(String(value != null ? value : "").replace(",", "."));
    if (!Number.isFinite(number) || number <= 0 || Math.round(number) !== number) {
      throw new Error(`\u0421\u0442\u0440\u043E\u043A\u0430 ${line}: ${label} \u0434\u043E\u043B\u0436\u043D\u0430 \u0431\u044B\u0442\u044C \u0446\u0435\u043B\u044B\u043C \u0447\u0438\u0441\u043B\u043E\u043C \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0443\u043B\u044F`);
    }
    return number;
  }
  function readNonNegative(value, line) {
    const number = Number(String(value != null ? value : "").replace(",", "."));
    if (!Number.isFinite(number) || number < 0 || Math.round(number) !== number) {
      throw new Error(`\u0421\u0442\u0440\u043E\u043A\u0430 ${line}: \u043E\u0445\u0440\u0430\u043D\u043D\u043E\u0435 \u043F\u043E\u043B\u0435 \u0434\u043E\u043B\u0436\u043D\u043E \u0431\u044B\u0442\u044C \u0446\u0435\u043B\u044B\u043C \u0447\u0438\u0441\u043B\u043E\u043C \u043E\u0442 \u043D\u0443\u043B\u044F`);
    }
    return number;
  }
  function defaultKind(channel) {
    if (channel === "ooh") return "tiff";
    if (channel === "dooh" || channel === "ai") return "mp4";
    return "jpg";
  }
  function blank(value) {
    return value == null || String(value).trim() === "";
  }
  function truthy(value) {
    const key = String(value).trim().toLowerCase();
    return key === "1" || key === "true" || key === "\u0434\u0430" || key === "yes";
  }

  // src/shared/masters.ts
  var NO_CONTRACTOR_MASTERS = "\u0412 \u044D\u0442\u043E\u043C \u0444\u0430\u0439\u043B\u0435 \u043D\u0435\u0442 KV_Trail \u0438 KV_Trail1. \u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u0444\u0430\u0439\u043B \xAB\u0418\u0441\u0445\u043E\u0434\u043D\u0438\u043A\u0438 \u0434\u043B\u044F \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A\u043E\u0432\xBB \u0438 \u0437\u0430\u043F\u0443\u0441\u0442\u0438\u0442\u0435 \u043F\u043B\u0430\u0433\u0438\u043D \u0442\u0430\u043C. \u041F\u0443\u0441\u0442\u043E\u0439 \u0445\u043E\u043B\u0441\u0442 \u044D\u0442\u0438 \u043C\u0430\u0441\u0442\u0435\u0440\u0430 \u043D\u0435 \u0441\u043E\u0437\u0434\u0430\u0451\u0442.";
  var DOCUMENT_MASTER_SOURCE = "\u0421\u0431\u043E\u0440\u043A\u0430 \u0438\u0434\u0451\u0442 \u0441 KV_Trail \u0438 KV_Trail1 \u0438\u0437 \u044D\u0442\u043E\u0433\u043E \u0444\u0430\u0439\u043B\u0430.";
  var FALLBACK_NAMES = /* @__PURE__ */ new Set([
    "\u043C\u0430\u0441\u0442\u0435\u0440 \u2014 \u043A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430",
    "\u0447\u0435\u0440\u043D\u043E\u0432\u0438\u043A \u2014 \u043D\u0435 kv_trail"
  ]);
  function normalize2(name) {
    return name.trim().toLowerCase().replace(/ё/g, "\u0435").replace(/\s+/g, " ");
  }
  function isLayoutDiagram(name) {
    return normalize2(name).startsWith("slide 16:9");
  }
  function diagramRefusal(name) {
    return `\xAB${name}\xBB \u2014 \u044D\u0442\u043E \u0441\u0445\u0435\u043C\u0430 \u0441\u0435\u0442\u043A\u0438, \u0430 \u043D\u0435 \u043C\u0430\u0441\u0442\u0435\u0440. \u0412\u044B\u0434\u0435\u043B\u0438\u0442\u0435 KV_Trail \u0438\u043B\u0438 KV_Trail1.`;
  }
  function masterPageNote(masters, currentPage) {
    var _a, _b;
    const away = masters.filter((master) => master.page && master.page !== currentPage);
    if (away.length === 0) return null;
    const groups = /* @__PURE__ */ new Map();
    for (const master of away) {
      const page = (_a = master.page) != null ? _a : "";
      const names = (_b = groups.get(page)) != null ? _b : [];
      names.push(master.name);
      groups.set(page, names);
    }
    const parts = [];
    groups.forEach((names, page) => {
      const verb = names.length > 1 ? "\u0432\u0437\u044F\u0442\u044B" : "\u0432\u0437\u044F\u0442";
      parts.push(`${names.join(" \u0438 ")} ${verb} \u0441\u043E \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B \xAB${page}\xBB`);
    });
    const pronoun = away.length > 1 ? "\u0438\u0445" : "\u0435\u0433\u043E";
    return `${parts.join("; ")}. \u0412\u044B\u0434\u0435\u043B\u044F\u0442\u044C ${pronoun} \u043D\u0435 \u043D\u0443\u0436\u043D\u043E.`;
  }
  function contractorMasterKind(name) {
    const normalized = normalize2(name);
    if (normalized === "kv_trail1" || normalized.startsWith("kv_trail1 ") || normalized.startsWith("kv_trail1_")) {
      return "vertical";
    }
    if (normalized === "kv_trail" || normalized.startsWith("kv_trail ") || normalized.startsWith("kv_trail_")) {
      return "horizontal";
    }
    return null;
  }
  function isFallbackMasterName(name) {
    return FALLBACK_NAMES.has(normalize2(name));
  }
  function masterScore(node) {
    const kind = contractorMasterKind(node.name);
    const exact = kind === "vertical" ? "kv_trail1" : "kv_trail";
    const bonus = normalize2(node.name) === exact ? 1e12 : 0;
    return bonus + Math.max(0, node.width) * Math.max(0, node.height);
  }
  function chooseContractorMasters(nodes, preferred) {
    const best = /* @__PURE__ */ new Map();
    for (const node of nodes) {
      const kind = contractorMasterKind(node.name);
      if (!kind) continue;
      const current = best.get(kind);
      if (!current || preferMaster(node, current, preferred)) best.set(kind, node);
    }
    const ordered = [];
    const horizontal = best.get("horizontal");
    const vertical = best.get("vertical");
    if (horizontal) ordered.push(horizontal);
    if (vertical) ordered.push(vertical);
    return ordered;
  }
  function preferMaster(candidate, current, preferred) {
    const candidatePick = (preferred == null ? void 0 : preferred.has(candidate)) ? 1 : 0;
    const currentPick = (preferred == null ? void 0 : preferred.has(current)) ? 1 : 0;
    if (candidatePick !== currentPick) return candidatePick > currentPick;
    return masterScore(candidate) > masterScore(current);
  }

  // src/plugin/bridge.ts
  var pending = /* @__PURE__ */ new Map();
  var sequence = 0;
  function requestImage(payload) {
    return enqueue("gen", payload, "\u0442\u0430\u0439\u043C\u0430\u0443\u0442 \u0434\u043E\u0440\u0438\u0441\u043E\u0432\u043A\u0438");
  }
  function enqueue(type, payload, timeoutMessage) {
    const id = sequence + 1;
    sequence = id;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (!pending.has(id)) return;
        pending.delete(id);
        reject(new Error(timeoutMessage));
      }, 25e4);
      pending.set(id, {
        resolve: (bytes) => {
          clearTimeout(timer);
          resolve(bytes);
        },
        reject: (error) => {
          clearTimeout(timer);
          reject(error);
        }
      });
      figma.ui.postMessage(__spreadValues({ type, id }, payload));
    });
  }
  function settleImage(id, error, bytes) {
    const item = pending.get(id);
    if (!item) return;
    pending.delete(id);
    if (error) {
      item.reject(new Error(error));
      return;
    }
    const data = asBytes(bytes);
    if (!data) {
      item.reject(new Error("\u043F\u0443\u0441\u0442\u043E\u0439 \u043E\u0442\u0432\u0435\u0442 \u043C\u043E\u0434\u0435\u043B\u0438"));
      return;
    }
    item.resolve(data);
  }
  function asBytes(value) {
    if (value instanceof Uint8Array) return value;
    if (value instanceof ArrayBuffer) return new Uint8Array(value);
    if (Array.isArray(value) && value.every((item) => typeof item === "number")) return new Uint8Array(value);
    return null;
  }

  // src/shared/checks.ts
  function outsideSafe(box, frame, inset, tolerance = 1) {
    const pad = typeof inset === "number" ? { top: inset, right: inset, bottom: inset, left: inset } : inset;
    return box.x < pad.left - tolerance || box.y < pad.top - tolerance || box.x + box.w > frame.w - pad.right + tolerance || box.y + box.h > frame.h - pad.bottom + tolerance;
  }
  function expectsAgeMark(spec) {
    var _a;
    return (_a = spec.ageMark) != null ? _a : spec.channel !== "ai";
  }
  function readingOrderIssues(sizes) {
    const issues = [];
    const { headline, subhead, disclaimer } = sizes;
    if (headline != null && subhead != null && headline <= subhead) {
      issues.push("\u0417\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A \u0434\u043E\u043B\u0436\u0435\u043D \u0431\u044B\u0442\u044C \u043A\u0440\u0443\u043F\u043D\u0435\u0435 \u043F\u043E\u0434\u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043A\u0430");
    }
    if (subhead != null && disclaimer != null && subhead <= disclaimer) {
      issues.push("\u041F\u043E\u0434\u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A \u0434\u043E\u043B\u0436\u0435\u043D \u0431\u044B\u0442\u044C \u043A\u0440\u0443\u043F\u043D\u0435\u0435 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430");
    }
    if (headline != null && disclaimer != null && headline <= disclaimer) {
      issues.push("\u0417\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A \u0434\u043E\u043B\u0436\u0435\u043D \u0431\u044B\u0442\u044C \u043A\u0440\u0443\u043F\u043D\u0435\u0435 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430");
    }
    return issues;
  }
  function overlapRatio(a, b) {
    const width = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
    const height = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
    const area = a.w * a.h;
    if (area <= 0) return 0;
    return width * height / area;
  }
  var PLACEHOLDER = /lorem|ipsum|\bxxx+\b|todo|placeholder|ваш текст|текст заголовка/i;
  function proofIssues(text) {
    const issues = [];
    if (PLACEHOLDER.test(text)) issues.push("\u0412 \u0442\u0435\u043A\u0441\u0442\u0435 \u0437\u0430\u0433\u043B\u0443\u0448\u043A\u0430");
    if (/[ \t]{2,}/.test(text)) issues.push("\u0412 \u0442\u0435\u043A\u0441\u0442\u0435 \u0434\u0432\u043E\u0439\u043D\u043E\u0439 \u043F\u0440\u043E\u0431\u0435\u043B");
    return issues;
  }
  function offerMissing(text) {
    return !/льгот/i.test(text) && !/140/.test(text);
  }
  var LIMITATION_NOTICE = [
    /шрифта мастера нет/i,
    /ключ gemini не указан/i,
    /коммерческие кадры ролика нужны от gemini/i,
    /ключ nano banana уже указан/i,
    /видеослой в файл не вставлен/i,
    /узкий формат/i,
    /оста[её]тся черновиком/i,
    /таймлайн motion не записался/i,
    /таймлайн motion на кадре/i,
    /^формат вмещает карточку/i,
    /буква тт рядом с ней не помещается/i
  ];
  function isLimitationNotice(text) {
    return LIMITATION_NOTICE.some((pattern) => pattern.test(text));
  }
  function countedRemarks(messages) {
    return messages.filter((text) => !isLimitationNotice(text));
  }
  function disclaimerBandPacked(textHeight, textY, bandHeight, fontPx = 0) {
    if (!(textHeight > 0) || !(bandHeight > 0)) return false;
    const slack = Math.max(0, textY) + Math.max(0, bandHeight - (textY + textHeight));
    const line = fontPx > 0 ? fontPx * 1.1 : bandHeight * 0.08;
    return slack <= Math.max(6, line) + 2;
  }
  function wideLetterCeiling(ceiling, letterPx, ttPx, bandPacked, ttFitsInBand = true) {
    const letter = Math.round(letterPx);
    const tt = Math.round(ttPx);
    const remark = `\u0421\u0442\u0440\u043E\u0447\u043D\u0430\u044F \u0431\u0443\u043A\u0432\u0430 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430 ${letter} px, \u043F\u043E \u0422\u0422 \u043D\u0435 \u043C\u0435\u043D\u044C\u0448\u0435 ${tt} px: \u043A\u0435\u0433\u043B\u044C \u0443\u043C\u0435\u043D\u044C\u0448\u0435\u043D, \u0447\u0442\u043E\u0431\u044B \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u043E\u0441\u0442\u0430\u043B\u0430\u0441\u044C \u043A\u0440\u0443\u043F\u043D\u043E\u0439`;
    const compromise = `\u0421\u0442\u0440\u043E\u0447\u043D\u0430\u044F \u0431\u0443\u043A\u0432\u0430 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430 ${letter} px, \u043F\u043E \u0422\u0422 \u043D\u0435 \u043C\u0435\u043D\u044C\u0448\u0435 ${tt} px: \u043A\u0435\u0433\u043B\u044C \u0443\u043C\u0435\u043D\u044C\u0448\u0435\u043D, \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u043E\u0441\u0442\u0430\u043B\u0430\u0441\u044C \u043A\u0440\u0443\u043F\u043D\u043E\u0439, \u043F\u043E\u0442\u043E\u043C\u0443 \u0447\u0442\u043E \u0431\u0443\u043A\u0432\u0430 \u0422\u0422 \u0440\u044F\u0434\u043E\u043C \u0441 \u043D\u0435\u0439 \u043D\u0435 \u043F\u043E\u043C\u0435\u0449\u0430\u0435\u0442\u0441\u044F`;
    const atCeiling = ceiling != null && ceiling.startsWith("\u0424\u043E\u0440\u043C\u0430\u0442 \u0432\u043C\u0435\u0449\u0430\u0435\u0442 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443");
    if (bandPacked && atCeiling && ceiling) {
      return { line: `${ceiling}. ${compromise}`, remark: null };
    }
    if (!ttFitsInBand) {
      return { line: atCeiling && ceiling ? `${ceiling}. ${compromise}` : compromise, remark: null };
    }
    return { line: ceiling, remark };
  }
  var OVERLAP_SLOTS = ["logo", "headline", "subhead", "cta", "visual", "disclaimer", "age"];
  function overlayAllowed(slot, other, name) {
    if (other !== "visual") return false;
    return slot === "age" || /heart/i.test(name);
  }
  function blockingOverlap(a, b) {
    if (a.slot === b.slot) return false;
    if (overlayAllowed(a.slot, b.slot, a.name) || overlayAllowed(b.slot, a.slot, b.name)) return false;
    return Math.max(overlapRatio(a, b), overlapRatio(b, a)) > 0.03;
  }
  function intersects(a, b) {
    return overlapRatio(a, b) > 0 || overlapRatio(b, a) > 0;
  }
  var ART_BLOCKERS = ["logo", "headline", "subhead", "cta", "disclaimer"];
  function artRoomFor(blocks, frameW, frameH, pad) {
    const safe = safeRegion(frameW, frameH, pad);
    if (isStripFrame(frameW, frameH) || frameW / Math.max(1, frameH) >= 2.2) {
      const logo = blocks.find((block) => block.slot === "logo");
      const head = blocks.find((block) => block.slot === "headline");
      const inset = Math.max(4, Math.round(Math.min(8, frameH * 0.07)));
      const right = Math.min(logo ? logo.x : frameW, head ? head.x : frameW);
      return { x: inset, y: inset, w: Math.max(1, right - inset), h: Math.max(1, frameH - inset) };
    }
    const blockers = blocks.filter((block) => ART_BLOCKERS.includes(block.slot));
    const rightEdge = blockers.reduce((edge, block) => Math.max(edge, block.x + block.w), safe.x);
    const rightW = safe.x + safe.w - rightEdge;
    const bottomBar = blockers.find((block) => block.slot === "disclaimer" && block.w >= safe.w * 0.55 && block.y > safe.y + safe.h * 0.35);
    if (rightW >= safe.w * 0.12 && rightW >= 24) {
      let y2 = safe.y;
      let bottom2 = safe.y + safe.h;
      if (bottomBar) bottom2 = Math.min(bottom2, bottomBar.y);
      return { x: rightEdge, y: y2, w: Math.max(1, rightW), h: Math.max(1, bottom2 - y2) };
    }
    const under = blockers.filter((block) => block.slot !== "disclaimer").reduce((edge, block) => Math.max(edge, block.y + block.h), safe.y);
    let y = under;
    let bottom = safe.y + safe.h;
    if (bottomBar) bottom = Math.min(bottom, bottomBar.y);
    if (bottom - y < 8) {
      if (bottomBar && bottomBar.y - safe.y >= 8) return { x: safe.x, y: safe.y, w: safe.w, h: Math.max(1, bottomBar.y - safe.y) };
      return safe;
    }
    return { x: safe.x, y, w: safe.w, h: Math.max(1, bottom - y) };
  }
  function clearRoom(obstacle, frameW, frameH) {
    const options = [];
    if (obstacle.y > 1) options.push({ x: 0, y: 0, w: frameW, h: obstacle.y });
    const below = obstacle.y + obstacle.h;
    if (below < frameH - 1) options.push({ x: 0, y: below, w: frameW, h: frameH - below });
    if (obstacle.x > 1) options.push({ x: 0, y: 0, w: obstacle.x, h: frameH });
    const right = obstacle.x + obstacle.w;
    if (right < frameW - 1) options.push({ x: right, y: 0, w: frameW - right, h: frameH });
    const pool = options.filter((option) => option.w >= 4 && option.h >= 4);
    if (pool.length === 0) return frameBox(frameW, frameH);
    return pool.reduce((best, option) => option.w * option.h > best.w * best.h ? option : best);
  }
  function frameBox(frameW, frameH) {
    return { x: 0, y: 0, w: Math.max(1, frameW), h: Math.max(1, frameH) };
  }
  function safeRegion(frameW, frameH, pad) {
    return {
      x: pad.left,
      y: pad.top,
      w: Math.max(1, frameW - pad.left - pad.right),
      h: Math.max(1, frameH - pad.top - pad.bottom)
    };
  }
  function regionFor(block, frameW, frameH, pad) {
    if (block.slot === "visual" || block.slot === "disclaimer" || block.slot === "age") return frameBox(frameW, frameH);
    return safeRegion(frameW, frameH, pad);
  }
  function fitInside(block, region) {
    let w = block.w;
    let h = block.h;
    if (w > region.w) {
      const k = region.w / Math.max(1, w);
      w = region.w;
      h *= k;
    }
    if (h > region.h) {
      const k = region.h / Math.max(1, h);
      h *= k;
      w *= k;
    }
    w = Math.max(1, w);
    h = Math.max(1, h);
    const x = Math.min(Math.max(region.x, block.x), region.x + region.w - w);
    const y = Math.min(Math.max(region.y, block.y), region.y + region.h - h);
    return __spreadProps(__spreadValues({}, block), { x, y, w, h });
  }
  function pushOut(mover, obstacle, frameW, frameH) {
    const next = __spreadValues({}, mover);
    const overlapW = Math.min(mover.x + mover.w, obstacle.x + obstacle.w) - Math.max(mover.x, obstacle.x);
    const overlapH = Math.min(mover.y + mover.h, obstacle.y + obstacle.h) - Math.max(mover.y, obstacle.y);
    if (overlapH <= overlapW) {
      if (mover.y + mover.h / 2 <= obstacle.y + obstacle.h / 2) next.y = obstacle.y - mover.h;
      else next.y = obstacle.y + obstacle.h;
    } else if (mover.x + mover.w / 2 <= obstacle.x + obstacle.w / 2) next.x = obstacle.x - mover.w;
    else next.x = obstacle.x + obstacle.w;
    next.x = Math.min(Math.max(0, next.x), Math.max(0, frameW - next.w));
    next.y = Math.min(Math.max(0, next.y), Math.max(0, frameH - next.h));
    return next;
  }
  var MOVE_RANK = {
    logo: 0,
    disclaimer: 1,
    headline: 2,
    subhead: 3,
    cta: 4,
    age: 5,
    visual: 6
  };
  function separatePair(a, b, frameW, frameH, pad) {
    var _a, _b;
    if (!blockingOverlap(a, b)) return null;
    if (a.slot === "visual" && b.slot === "disclaimer" || a.slot === "disclaimer" && b.slot === "visual") {
      if (isStripFrame(frameW, frameH) || frameW / Math.max(1, frameH) >= 2.2) return null;
    }
    if (a.slot === "visual" || b.slot === "visual") {
      const visualIsA = a.slot === "visual";
      const visual = visualIsA ? a : b;
      const other = visualIsA ? b : a;
      let fitted = fitInside(visual, clearRoom(other, frameW, frameH));
      if (blockingOverlap(fitted, other)) {
        fitted = fitInside(__spreadProps(__spreadValues({}, fitted), { w: Math.max(4, fitted.w * 0.85), h: Math.max(4, fitted.h * 0.85) }), clearRoom(other, frameW, frameH));
      }
      return visualIsA ? { a: fitted, b: other } : { a: other, b: fitted };
    }
    const moveA = ((_a = MOVE_RANK[a.slot]) != null ? _a : 4) >= ((_b = MOVE_RANK[b.slot]) != null ? _b : 4);
    const mover = moveA ? a : b;
    const obstacle = moveA ? b : a;
    let pushed = fitInside(pushOut(mover, obstacle, frameW, frameH), regionFor(mover, frameW, frameH, pad));
    if (blockingOverlap(pushed, obstacle)) {
      const shrunk = __spreadProps(__spreadValues({}, pushed), {
        w: Math.max(4, pushed.w * 0.85),
        h: Math.max(4, pushed.h * 0.85)
      });
      pushed = fitInside(pushOut(shrunk, obstacle, frameW, frameH), regionFor(shrunk, frameW, frameH, pad));
    }
    return moveA ? { a: pushed, b } : { a, b: pushed };
  }
  function isStripFrame(frameW, frameH) {
    const ratio = frameW / Math.max(1, frameH);
    return frameH <= 120 || frameH <= 250 && ratio >= 4;
  }
  function placeBadge(block, obstacles, frameW, frameH) {
    var _a;
    const logo = obstacles.find((item) => item.slot === "logo");
    const legal = obstacles.find((item) => item.slot === "disclaimer");
    const art = obstacles.filter((item) => item.slot === "visual" || item.slot === "headline");
    const gap = Math.max(4, Math.round(((_a = logo == null ? void 0 : logo.h) != null ? _a : 8) * 0.35));
    const fits = (spot) => spot.x >= -0.5 && spot.y >= -0.5 && spot.x + spot.w <= frameW + 0.5 && spot.y + spot.h <= frameH + 0.5 && art.every((item) => !intersects(spot, item)) && (!legal || !intersects(spot, legal)) && (!logo || !intersects(spot, logo));
    if (logo) {
      const wideStrip = isStripFrame(frameW, frameH) && frameW / Math.max(1, frameH) >= 6;
      const beside = __spreadProps(__spreadValues({}, block), {
        x: logo.x + logo.w + gap,
        y: logo.y + Math.max(0, (logo.h - block.h) / 2)
      });
      const under = __spreadProps(__spreadValues({}, block), {
        x: logo.x,
        y: logo.y + logo.h + Math.max(2, Math.round(gap * 0.4))
      });
      if (!wideStrip && fits(beside)) return beside;
      if (fits(under)) return under;
      if (fits(beside)) return beside;
    }
    return fitInside(block, frameBox(frameW, frameH));
  }
  function settleBlocks(blocks, frameW, frameH, pad) {
    const room = artRoomFor(blocks, frameW, frameH, pad);
    const next = blocks.map((block) => block.slot === "visual" ? fitInside(__spreadValues({}, block), room) : fitInside(__spreadValues({}, block), regionFor(block, frameW, frameH, pad)));
    for (let pass = 0; pass < 16; pass += 1) {
      let moved = false;
      for (let i = 0; i < next.length; i += 1) {
        for (let j = i + 1; j < next.length; j += 1) {
          const pair = separatePair(next[i], next[j], frameW, frameH, pad);
          if (!pair) continue;
          if (pair.a !== next[i] || pair.b !== next[j]) moved = true;
          next[i] = pair.a;
          next[j] = pair.b;
        }
      }
      if (!moved) break;
    }
    const obstacles = next.filter((block) => block.slot === "visual" || block.slot === "disclaimer" || block.slot === "logo" || block.slot === "headline");
    for (let index = 0; index < next.length; index += 1) {
      if (next[index].slot !== "age") continue;
      next[index] = placeBadge(next[index], obstacles, frameW, frameH);
    }
    return next;
  }

  // src/plugin/frameTools.ts
  function mul(a, b) {
    return [
      [a[0][0] * b[0][0] + a[0][1] * b[1][0], a[0][0] * b[0][1] + a[0][1] * b[1][1], a[0][0] * b[0][2] + a[0][1] * b[1][2] + a[0][2]],
      [a[1][0] * b[0][0] + a[1][1] * b[1][0], a[1][0] * b[0][1] + a[1][1] * b[1][1], a[1][0] * b[0][2] + a[1][1] * b[1][2] + a[1][2]]
    ];
  }
  function inv(m) {
    const det = m[0][0] * m[1][1] - m[0][1] * m[1][0] || 1;
    const a = m[1][1] / det;
    const b = -m[0][1] / det;
    const c = -m[1][0] / det;
    const d = m[0][0] / det;
    return [
      [a, b, -(a * m[0][2] + b * m[1][2])],
      [c, d, -(c * m[0][2] + d * m[1][2])]
    ];
  }
  var EMPTY_BOX = { x: 0, y: 0, w: 0, h: 0 };
  function nodeIsLive(node) {
    if (!node || node.removed) return false;
    return !skipMissingNode(node.id, { removed: false });
  }
  function readRotation(node) {
    if (!nodeIsLive(node)) return null;
    try {
      if (!("rotation" in node)) return 0;
      const value = node.rotation;
      return Number.isFinite(value) ? value : 0;
    } catch (e) {
      return null;
    }
  }
  function canvasRotation(node) {
    let total = 0;
    let current = node;
    while (current && current.type !== "PAGE" && current.type !== "DOCUMENT") {
      if (!nodeIsLive(current)) break;
      if ("rotation" in current) {
        const part = readRotation(current);
        if (part == null) break;
        total += part;
      }
      current = current.parent;
    }
    while (total > 180) total -= 360;
    while (total < -180) total += 360;
    return total;
  }
  function visualSize(node) {
    const rotation = readRotation(node);
    if (rotation == null) return { width: 0, height: 0 };
    try {
      const ownTurned = Math.abs(Math.round(rotation / 90)) % 2 === 1;
      const own = ownTurned ? { width: node.height, height: node.width } : { width: node.width, height: node.height };
      const box = "absoluteBoundingBox" in node ? node.absoluteBoundingBox : null;
      if (box && box.width > 0.5 && box.height > 0.5) {
        const swapped = Math.abs(box.width - node.height) <= 1.5 && Math.abs(box.height - node.width) <= 1.5;
        const same = Math.abs(box.width - node.width) <= 1.5 && Math.abs(box.height - node.height) <= 1.5;
        if (swapped && !same) return { width: box.width, height: box.height };
      }
      return own;
    } catch (e) {
      return { width: 0, height: 0 };
    }
  }
  function boxOf(node, frame) {
    if (!nodeIsLive(node) || !nodeIsLive(frame)) return EMPTY_BOX;
    try {
      const box = node.absoluteBoundingBox;
      const origin = frame.absoluteTransform;
      if (!box) return { x: node.x, y: node.y, w: node.width, h: node.height };
      return { x: box.x - origin[0][2], y: box.y - origin[1][2], w: box.width, h: box.height };
    } catch (e) {
      return EMPTY_BOX;
    }
  }
  function renderBoxOf(node, frame) {
    if (!nodeIsLive(node) || !nodeIsLive(frame)) return EMPTY_BOX;
    try {
      const box = "absoluteRenderBounds" in node ? node.absoluteRenderBounds : null;
      if (!box) return boxOf(node, frame);
      const origin = frame.absoluteTransform;
      return { x: box.x - origin[0][2], y: box.y - origin[1][2], w: box.width, h: box.height };
    } catch (e) {
      return boxOf(node, frame);
    }
  }
  function moveBoxTo(node, frame, x, y) {
    if (!nodeIsLive(node) || !nodeIsLive(frame)) return;
    try {
      const now = boxOf(node, frame);
      node.x += x - now.x;
      node.y += y - now.y;
    } catch (e) {
    }
  }
  function flattenRotation(frame) {
    const rotation = readRotation(frame);
    if (rotation == null || Math.abs(rotation) < 0.01 || !nodeIsLive(frame)) return frame;
    let parent;
    let bounds;
    let abs;
    try {
      parent = frame.parent;
      bounds = frame.absoluteBoundingBox;
      abs = frame.absoluteTransform;
    } catch (e) {
      return frame;
    }
    if (!parent || !bounds || !nodeIsLive(frame)) return frame;
    const flat = figma.createFrame();
    parent.appendChild(flat);
    flat.name = frame.name;
    flat.resizeWithoutConstraints(Math.max(1, bounds.width), Math.max(1, bounds.height));
    const parentAbs = "absoluteTransform" in parent && nodeIsLive(parent) ? parent.absoluteTransform : [[1, 0, 0], [0, 1, 0]];
    const local = mul(inv(parentAbs), [[1, 0, bounds.x], [0, 1, bounds.y]]);
    flat.x = local[0][2];
    flat.y = local[1][2];
    flat.clipsContent = frame.clipsContent;
    flat.effects = frame.effects;
    const toOld = mul(
      [[1 / Math.max(1, frame.width), 0, 0], [0, 1 / Math.max(1, frame.height), 0]],
      mul(inv(abs), [[bounds.width, 0, bounds.x], [0, bounds.height, bounds.y]])
    );
    flat.fills = (frame.fills === figma.mixed ? [] : frame.fills).map((paint) => {
      if (paint.type === "GRADIENT_LINEAR" || paint.type === "GRADIENT_RADIAL" || paint.type === "GRADIENT_ANGULAR" || paint.type === "GRADIENT_DIAMOND") {
        return __spreadProps(__spreadValues({}, paint), { gradientTransform: mul(paint.gradientTransform, toOld) });
      }
      return paint;
    });
    for (const child of [...frame.children]) {
      if (!nodeIsLive(child)) continue;
      let t;
      try {
        t = child.absoluteTransform;
      } catch (e) {
        continue;
      }
      if (!nodeIsLive(child)) continue;
      try {
        flat.appendChild(child);
        if (!nodeIsLive(child)) continue;
        child.relativeTransform = [
          [t[0][0], t[0][1], t[0][2] - bounds.x],
          [t[1][0], t[1][1], t[1][2] - bounds.y]
        ];
      } catch (e) {
      }
    }
    if (nodeIsLive(frame)) frame.remove();
    return flat;
  }
  function isLogoMark(name) {
    return /heart/i.test(name);
  }
  function prepareCopy(frame) {
    if (!nodeIsLive(frame)) return frame;
    const flat = flattenRotation(frame);
    if (!nodeIsLive(flat)) return flat;
    for (const child of [...flat.children]) {
      if (!nodeIsLive(child)) continue;
      if (child.type !== "GROUP" || roleFromName(child.name) !== "logo") continue;
      if (!child.children.some((inner) => nodeIsLive(inner) && isLogoMark(inner.name))) continue;
      try {
        figma.ungroup(child);
      } catch (e) {
      }
    }
    collapseDoubleSpaces(flat);
    return flat;
  }
  function collapseDoubleSpaces(frame) {
    if (!nodeIsLive(frame)) return;
    const nodes = frame.findAll((node) => node.type === "TEXT");
    for (const node of nodes) collapseSpaces(node);
  }
  function collapseSpaces(node) {
    try {
      const text = node.characters;
      for (let index = text.length - 1; index > 0; index -= 1) {
        if (text[index] === " " && text[index - 1] === " ") node.deleteCharacters(index, index + 1);
      }
    } catch (e) {
    }
  }

  // src/shared/naming.ts
  function sanitizeFilePart(input) {
    const cleaned = input.trim().replace(/\s+/g, "_").replace(/[\\/:*?"<>|]/g, "").replace(/_+/g, "_").replace(/^_|_$/g, "");
    return cleaned || "maket";
  }
  function sourceNote(format) {
    if (format.fileKind === "gif") {
      return "\u041F\u043B\u0430\u0433\u0438\u043D \u043E\u0442\u0434\u0430\u0451\u0442 PNG. \u041D\u0430\u0441\u0442\u043E\u044F\u0449\u0438\u0439 GIF \u0441 \u043B\u0438\u043C\u0438\u0442\u043E\u043C \u0432\u0435\u0441\u0430 \u0441\u043E\u0431\u0438\u0440\u0430\u0435\u0442 node scripts/convert-delivery.mjs. \u0412 \u0438\u043C\u0435\u043D\u0438 \u0440\u0430\u0437\u043C\u0435\u0440, \u043D\u0435 \u0432\u0435\u0441.";
    }
    if (format.fileKind === "webp") {
      return "\u041F\u043B\u0430\u0433\u0438\u043D \u043E\u0442\u0434\u0430\u0451\u0442 PNG. \u041D\u0430\u0441\u0442\u043E\u044F\u0449\u0438\u0439 WEBP \u0441 \u043B\u0438\u043C\u0438\u0442\u043E\u043C \u0432\u0435\u0441\u0430 \u0441\u043E\u0431\u0438\u0440\u0430\u0435\u0442 node scripts/convert-delivery.mjs.";
    }
    if (format.fileKind === "svg") return "Figma \u044D\u043A\u0441\u043F\u043E\u0440\u0442\u0438\u0440\u0443\u0435\u0442 SVG.";
    if (format.fileKind === "html") return "\u041A\u0430\u0434\u0440 \u2014 \u0438\u0441\u0445\u043E\u0434\u043D\u0438\u043A. HTML \u0441\u043E\u0431\u0438\u0440\u0430\u0435\u0442\u0441\u044F \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E, \u0432 \u0438\u043C\u0435\u043D\u0438 \u0440\u0430\u0437\u043C\u0435\u0440, \u043D\u0435 \u0432\u0435\u0441.";
    return "";
  }
  function weightLabel(maxKb) {
    return maxKb % 1024 === 0 ? `${maxKb / 1024} \u041C\u0411` : `${maxKb} \u041A\u0411`;
  }
  function deliveryNote(format, base) {
    const parts = [base];
    if (format.durationSec) parts.push(`\u0425\u0440\u043E\u043D\u043E ${format.durationSec} \u0441.`);
    if (format.maxKb) parts.push(`\u0412\u0435\u0441 \u0434\u043E ${weightLabel(format.maxKb)}.`);
    if (format.adLabel) parts.push(format.adLabel);
    return parts.join(" ");
  }
  function pixelSize(format) {
    return `${format.widthPx}x${format.heightPx}`;
  }
  function filesFor(format, campaign, contractor) {
    const name = sanitizeFilePart(campaign);
    if (format.channel === "ooh") {
      const size2 = sanitizeFilePart(format.sizeLabel);
      return [
        {
          folder: size2,
          filename: `${size2}_${name}_jpg`,
          kind: "preview-jpg",
          note: "Preview. Figma \u043E\u0442\u0434\u0430\u0451\u0442 \u044D\u0442\u043E\u0442 \u043A\u0430\u0434\u0440 \u043A\u0430\u043A JPG. \u041F\u043B\u0430\u0433\u0438\u043D \u0444\u0430\u0439\u043B \u043D\u0430 \u0434\u0438\u0441\u043A \u043D\u0435 \u043F\u0438\u0448\u0435\u0442."
        },
        {
          folder: size2,
          filename: `${size2}_${name}_tiff`,
          kind: "print-tiff",
          note: "\u0418\u043C\u044F \u0434\u043B\u044F TIFF, \u043A\u043E\u0442\u043E\u0440\u044B\u0439 \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u044E\u0442 \u0438\u0437 Figma \u0441 \u044D\u0442\u043E\u0433\u043E \u0436\u0435 \u043A\u0430\u0434\u0440\u0430. \u041F\u043B\u0430\u0433\u0438\u043D \u0431\u0430\u0439\u0442\u044B TIFF \u043D\u0435 \u043F\u0438\u0448\u0435\u0442. \u0418\u0437 JPG \u0435\u0433\u043E \u0441\u043E\u0431\u0438\u0440\u0430\u0435\u0442 node scripts/convert-delivery.mjs."
        }
      ];
    }
    if (format.channel === "dooh") {
      const size2 = pixelSize(format);
      return [
        {
          folder: size2,
          filename: `${size2}_${name}_mp4`,
          kind: "dooh-mp4",
          note: deliveryNote(
            format,
            "\u041A\u0430\u0434\u0440 \u0437\u0430\u0434\u0430\u0451\u0442 \u0440\u0430\u0437\u043C\u0435\u0440 \u0440\u043E\u043B\u0438\u043A\u0430. \u041F\u043B\u0430\u0433\u0438\u043D \u043D\u0435 \u044D\u043A\u0441\u043F\u043E\u0440\u0442\u0438\u0440\u0443\u0435\u0442 MP4: \u0440\u043E\u043B\u0438\u043A \u0441\u043E\u0431\u0438\u0440\u0430\u0435\u0442\u0441\u044F \u0438\u0437 Master_KK-140day_1920\u04451080 \u0438\u043B\u0438 Master_KK-140day_1080\u04451920, \u043F\u0440\u043E\u0435\u043A\u0442 After Effects \xAB\u0424\u0420\u041A \u0430\u0432\u0433\u0443\u0441\u0442\xBB. \u042D\u0442\u0438 \u0444\u0430\u0439\u043B\u044B \u0432 \u0440\u0435\u043F\u043E\u0437\u0438\u0442\u043E\u0440\u0438\u0439 \u043D\u0435 \u043A\u043B\u0430\u0434\u0443\u0442\u0441\u044F."
          )
        }
      ];
    }
    if (format.channel === "ai") {
      const size2 = pixelSize(format);
      return [
        {
          folder: size2,
          filename: `${size2}_${name}_mp4.mp4`,
          kind: "ai-mp4",
          note: deliveryNote(
            format,
            "\u0411\u0435\u0437 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430 \u0438 \u043C\u0430\u0440\u043A\u0438\u0440\u043E\u0432\u043A\u0438. \u041D\u0430 \u044D\u043A\u0440\u0430\u043D\u0435 \xAB\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430\xBB \u0438 \xAB\u0434\u043E 140 \u0434\u043D\u0435\u0439\xBB, \u043A\u0430\u043A \u0432 Master_KK-140day, 5 \u0441. \u041A\u0430\u0440\u0442\u0438\u043D\u043A\u0430 \u2014 \u0441\u043B\u043E\u0438 \u043C\u0430\u0441\u0442\u0435\u0440\u0430 KV_Trail / KV_Trail1, \u043E\u043D\u0438 \u0434\u0432\u0438\u0433\u0430\u044E\u0442\u0441\u044F \u043C\u0435\u0436\u0434\u0443 \u0448\u043E\u0442\u0430\u043C\u0438, \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u043D\u0435 \u043E\u0431\u0440\u0435\u0437\u0430\u0435\u0442\u0441\u044F. Nano Banana \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u0430, \u043F\u043E\u043A\u0430 \u043D\u0435 \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u0430 \u0433\u0430\u043B\u043A\u0430. \u0420\u043E\u043B\u0438\u043A \u043D\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435 \xAB\u0420\u0435\u0441\u0430\u0439\u0437\u044B\xBB: \u0432\u044B\u0434\u0435\u043B\u0438\u0442\u0435 \u043A\u0430\u0434\u0440 \xABAI-\u0440\u043E\u043B\u0438\u043A \xB7 Motion\xBB \u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 Play \u043D\u0430 \u0442\u0430\u0439\u043C\u043B\u0430\u0439\u043D\u0435 Motion."
          )
        }
      ];
    }
    const owner = sanitizeFilePart(format.contractor || contractor);
    const size = pixelSize(format);
    const base = sourceNote(format);
    const note = deliveryNote(format, base).trim();
    return [
      {
        folder: owner,
        filename: `${owner}_${size}`,
        kind: "digital",
        note: note || void 0
      }
    ];
  }
  function layerNameFor(files) {
    var _a;
    const primary = (_a = files.find((file) => file.kind !== "print-tiff")) != null ? _a : files[0];
    return primary.filename.replace(/\.(jpg|jpeg|png|tif|tiff|mp4|svg|webp|gif|html)$/i, "");
  }

  // src/shared/aiFilm.ts
  var AI_FILM_SECTION = "AI-\u0440\u043E\u043B\u0438\u043A \xB7 \u0438\u0433\u0440\u0430\u0442\u044C";
  var AI_MOTION_FRAME = "AI-\u0440\u043E\u043B\u0438\u043A \xB7 Motion";
  var AI_PLAY_GESTURE = "\u0412\u044B\u0434\u0435\u043B\u0438\u0442\u0435 \u043A\u0430\u0434\u0440 \xABAI-\u0440\u043E\u043B\u0438\u043A \xB7 Motion\xBB \u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 Play \u043D\u0430 \u0442\u0430\u0439\u043C\u043B\u0430\u0439\u043D\u0435 Motion.";
  var AI_PROTOTYPE_GESTURE = "\u0421\u043D\u0438\u043C\u0438\u0442\u0435 \u0432\u044B\u0434\u0435\u043B\u0435\u043D\u0438\u0435 \u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 Prototype \u2192 Present: \u044D\u0442\u043E \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u044F \u043F\u0440\u043E\u0442\u043E\u0442\u0438\u043F\u0430, \u0437\u0430\u043F\u0438\u0441\u044C \u043D\u0430 \u0442\u0430\u0439\u043C\u043B\u0430\u0439\u043D Motion \u043D\u0435 \u0432\u0441\u0442\u0430\u043B\u0430.";
  var AI_SUBTITLE_BAR = "#005AFF";
  var AI_SUBTITLE_BAR_H = 120;
  var AI_WORDMARK = "Ozon \u0411\u0430\u043D\u043A";
  var AI_STILL_RATIO = "9:16";
  var PARALLAX = {
    focalLength: 1400,
    baseZoom: 1.14,
    ampX: 44,
    ampY: 14,
    dollyZ: 68,
    yawDeg: -1.55,
    pitchDeg: 0.55,
    loopSec: 8,
    farZ: 2400,
    midZ: 1500,
    heroZ: 960,
    nearZ: 620
  };
  var PARALLAX_EDGE = 1.08;
  var PARALLAX_LOCK = "Preserve the exact original framing, perspective, lighting, brushwork, and exact pixel coordinates\u2014do not crop, zoom, pan, add borders, or shift any element.";
  var PARALLAX_ALPHA = "Output a PNG with a 100% true transparent alpha background (no solid color fill, no white background, no black background, no checkerboard pattern).";
  var PARALLAX_BATCH = 3;
  var AI_STILL_NEED_KEY = "\u041A\u043E\u043C\u043C\u0435\u0440\u0447\u0435\u0441\u043A\u0438\u0435 \u043A\u0430\u0434\u0440\u044B \u0440\u043E\u043B\u0438\u043A\u0430 \u043D\u0443\u0436\u043D\u044B \u043E\u0442 Gemini: \u0443\u043A\u0430\u0436\u0438\u0442\u0435 \u043A\u043B\u044E\u0447 Nano Banana.";
  var AI_STILL_FAILED = "\u041A\u043E\u043C\u043C\u0435\u0440\u0447\u0435\u0441\u043A\u0438\u0435 \u043A\u0430\u0434\u0440\u044B \u043E\u0442 Gemini \u043D\u0435 \u043F\u0440\u0438\u0448\u043B\u0438. \u041A\u043B\u044E\u0447 Nano Banana \u0443\u0436\u0435 \u0443\u043A\u0430\u0437\u0430\u043D.";
  var AI_STILL_NO_REASON = "\u041F\u0440\u0438\u0447\u0438\u043D\u0430 \u043D\u0435 \u0437\u0430\u043F\u0438\u0441\u0430\u043D\u0430: \u043F\u043B\u0430\u0433\u0438\u043D \u043D\u0435 \u043F\u043E\u043B\u0443\u0447\u0438\u043B \u043E\u0442 Gemini \u043D\u0438 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0438, \u043D\u0438 \u0442\u0435\u043A\u0441\u0442\u0430 \u043E\u0448\u0438\u0431\u043A\u0438. \u041F\u0440\u0438\u0448\u043B\u0438\u0442\u0435 \u0436\u0443\u0440\u043D\u0430\u043B \u0441 \u0432\u043A\u043B\u0430\u0434\u043A\u0438 \xAB\u041C\u0430\u043A\u0435\u0442\xBB.";
  function sentence(text) {
    const clean = text.replace(/\s+/g, " ").trim();
    if (!clean) return "";
    const head = `${clean.charAt(0).toUpperCase()}${clean.slice(1)}`;
    return /[.!?…»)]$/.test(head) ? head : `${head}.`;
  }
  function stillReason(where, detail, hint = "") {
    const place = where.replace(/\s+/g, " ").trim();
    const raw = detail.replace(/\s+/g, " ").trim();
    const cut = raw.slice(0, 239);
    const space = cut.lastIndexOf(" ");
    const text = raw.length > 240 ? `${space > 200 ? cut.slice(0, space) : cut}\u2026` : raw;
    const advice = sentence(hint);
    const body = advice ? `${advice} \u0422\u0435\u043A\u0441\u0442 \u043E\u0448\u0438\u0431\u043A\u0438: ${text || "\u043F\u0443\u0441\u0442\u043E\u0439"}` : text || "\u043E\u0448\u0438\u0431\u043A\u0430 \u0431\u0435\u0437 \u0442\u0435\u043A\u0441\u0442\u0430";
    return sentence(place ? `${place}: ${body}` : body);
  }
  function stillFailure(reason) {
    const clean = reason.replace(/\s+/g, " ").trim();
    return `${AI_STILL_FAILED} ${clean || AI_STILL_NO_REASON}`.slice(0, 760);
  }
  function filmStatus(input) {
    const gesture = input.motionOk ? AI_PLAY_GESTURE : AI_PROTOTYPE_GESTURE;
    if (input.layout) {
      const playback = input.motionOk ? AI_LAYOUT_PLAYBACK : AI_LAYOUT_PLAYBACK.replace(AI_PLAY_GESTURE, gesture);
      return { playback, gesture };
    }
    const place = `AI-\u0440\u043E\u043B\u0438\u043A \u043D\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435 \xAB\u0420\u0435\u0441\u0430\u0439\u0437\u044B\xBB, \u0441\u0435\u043A\u0446\u0438\u044F \xAB${AI_FILM_SECTION}\xBB.`;
    const reason = input.failure.replace(/\s+/g, " ").trim();
    if (input.ready > 0 && !reason) {
      if (input.motionOk) return { playback: AI_PLAYBACK, gesture };
      return { playback: `\u041A\u0430\u0434\u0440\u044B \u0440\u043E\u043B\u0438\u043A\u0430 \u2014 \u0441\u0442\u0438\u043B\u043B\u044B Nano Banana. ${place} ${gesture}`, gesture };
    }
    if (input.ready > 0) {
      const head = `\u041A\u0430\u0434\u0440\u044B \u0440\u043E\u043B\u0438\u043A\u0430 \u043E\u0442 Nano Banana \u043F\u0440\u0438\u0448\u043B\u0438 \u043D\u0435 \u0432\u0441\u0435: \u0448\u043E\u0442\u043E\u0432 \u0441\u043E \u0441\u043B\u043E\u044F\u043C\u0438 ${input.ready} \u0438\u0437 ${input.total}. ${reason}`.slice(0, 760);
      return { playback: `${head} ${place} ${gesture}`, gesture };
    }
    const gap = input.missingKey ? AI_STILL_NEED_KEY : stillFailure(reason);
    if (input.motionOk) return { playback: `${gap} ${gesture}`, gesture };
    return { playback: `${gap} ${place} ${gesture}`, gesture };
  }
  function masterMotionAfterGeneratorFailure(failure, placed, total) {
    const text = failure.replace(/\s+/g, " ").trim();
    if (!text) return false;
    const count = Number.isFinite(total) && total > 0 ? Math.floor(total) : 0;
    const done = Number.isFinite(placed) && placed > 0 ? Math.floor(placed) : 0;
    if (count > 0 && done >= count) return false;
    return true;
  }
  function masterLayoutAfterGeneratorStatus(input) {
    const gesture = input.motionOk ? AI_PLAY_GESTURE : AI_PROTOTYPE_GESTURE;
    const label = input.label.replace(/\s+/g, " ").trim() || "\u0413\u0435\u043D\u0435\u0440\u0430\u0442\u043E\u0440";
    const failure = input.failure.replace(/\s+/g, " ").trim();
    const blocked = /content moderation|модерац|blocked this request/i.test(failure);
    const http = /HTTP\s+\d{3}/.exec(failure);
    const done = Number.isFinite(input.placed) && input.placed > 0 ? Math.floor(input.placed) : 0;
    const total = Number.isFinite(input.total) && input.total > 0 ? Math.floor(input.total) : 0;
    const head = done > 0 && total > 0 ? `${label}: \u0433\u043E\u0442\u043E\u0432\u043E ${done} \u0438\u0437 ${total}, \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0435 \u0448\u043E\u0442\u044B \u0441\u043E\u0431\u0440\u0430\u043D\u044B \u0438\u0437 \u043C\u0430\u0441\u0442\u0435\u0440\u0430${blocked ? ", \u0437\u0430\u043F\u0440\u043E\u0441 \u0437\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D \u043C\u043E\u0434\u0435\u0440\u0430\u0446\u0438\u0435\u0439 \u043F\u0440\u043E\u0432\u0430\u0439\u0434\u0435\u0440\u0430" : ""}.` : blocked ? `${label} \u0437\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D \u043C\u043E\u0434\u0435\u0440\u0430\u0446\u0438\u0435\u0439 \u043F\u0440\u043E\u0432\u0430\u0439\u0434\u0435\u0440\u0430${http ? ` (${http[0]})` : ""}.` : `${label} \u043D\u0435 \u043F\u043E\u0441\u0442\u0430\u0432\u0438\u043B \u043A\u0430\u0434\u0440\u044B.`;
    const video = "\u041A\u0440\u0435\u0434\u0438\u0442\u044B \u043D\u0430 \u0432\u0438\u0434\u0435\u043E \u043D\u0435 \u0441\u043F\u0438\u0441\u0430\u043D\u044B: \u0440\u043E\u043B\u0438\u043A \u043D\u0435 \u0437\u0430\u043A\u0430\u0437\u044B\u0432\u0430\u043B\u0441\u044F.";
    const film2 = "\u041D\u0430 \u0442\u0430\u0439\u043C\u043B\u0430\u0439\u043D\u0435 Motion \u2014 \u0440\u043E\u043B\u0438\u043A \u0438\u0437 \u0441\u043B\u043E\u0451\u0432 \u043C\u0430\u0441\u0442\u0435\u0440\u0430 KV_Trail1: \u043B\u043E\u0433\u043E\u0442\u0438\u043F \u0438 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u0443\u0436\u0435 \u0432 \u043A\u0430\u0434\u0440\u0435, \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A \xAB\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430\xBB \u043F\u0440\u043E\u044F\u0432\u043B\u044F\u0435\u0442\u0441\u044F, \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0446\u0435\u043B\u0438\u043A\u043E\u043C \u0432\u044B\u0440\u0430\u0441\u0442\u0430\u0435\u0442 \u0441 \xAB\u0434\u043E 140 \u0434\u043D\u0435\u0439\xBB, \u0434\u0430\u043B\u044C\u0448\u0435 \u0443\u0434\u0435\u0440\u0436\u0430\u043D\u0438\u0435.";
    const detail = blocked || done > 0 ? "" : failure;
    const tail = `${film2} ${gesture}`;
    const body = [head, video, detail].filter(Boolean).join(" ");
    const room = 760 - tail.length - 1;
    const clipped = room > 40 && body.length > room ? `${body.slice(0, room - 1)}\u2026` : body;
    return `${clipped} ${tail}`.replace(/\s+/g, " ").trim();
  }
  var AI_PLAYBACK = `\u041A\u0430\u0434\u0440\u044B \u0440\u043E\u043B\u0438\u043A\u0430 \u2014 \u0441\u043B\u043E\u0438 \u0433\u043B\u0443\u0431\u0438\u043D\u044B Nano Banana, \u043F\u0430\u0440\u0430\u043B\u043B\u0430\u043A\u0441 2.5D. AI-\u0440\u043E\u043B\u0438\u043A \u043D\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435 \xAB\u0420\u0435\u0441\u0430\u0439\u0437\u044B\xBB, \u0441\u0435\u043A\u0446\u0438\u044F \xAB${AI_FILM_SECTION}\xBB. ${AI_PLAY_GESTURE} \u0421\u0431\u043E\u0440\u043A\u0430 \u0441\u043B\u043E\u0451\u0432 \u043C\u043E\u0436\u0435\u0442 \u0437\u0430\u043D\u044F\u0442\u044C \u0432\u0440\u0435\u043C\u044F. \u0421\u0443\u0431\u0442\u0438\u0442\u0440\u044B \u0441\u043E\u0432\u043F\u0430\u0434\u0430\u044E\u0442 \u0441 \u0440\u0435\u043F\u043B\u0438\u043A\u0430\u043C\u0438. \u0412\u0438\u0434\u0435\u043E\u0441\u043B\u043E\u0439 \u0432 \u0444\u0430\u0439\u043B \u043D\u0435 \u0432\u0441\u0442\u0430\u0432\u043B\u0435\u043D.`;
  var AI_LAYOUT_PLAYBACK = `\u042D\u0442\u043E DOOH-\u0440\u043E\u043B\u0438\u043A \u0438\u0437 \u043C\u0430\u0441\u0442\u0435\u0440\u0430, \u043D\u0435 AI-\u0440\u043E\u043B\u0438\u043A \u043F\u043E \u0422\u0417. \u0420\u043E\u043B\u0438\u043A \u0441\u043E\u0431\u0440\u0430\u043D \u0438\u0437 \u0441\u043B\u043E\u0451\u0432 \u043C\u0430\u043A\u0435\u0442\u0430 KV_Trail / KV_Trail1 \u043F\u043E Master_KK-140day: 5 \u0441, \u043B\u043E\u0433\u043E\u0442\u0438\u043F \u0443\u0436\u0435 \u0432 \u043A\u0430\u0434\u0440\u0435, \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A \xAB\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430\xBB \u043F\u0440\u043E\u044F\u0432\u043B\u044F\u0435\u0442\u0441\u044F, \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0446\u0435\u043B\u0438\u043A\u043E\u043C \u0432\u044B\u0440\u0430\u0441\u0442\u0430\u0435\u0442 \u0441 \xAB\u0434\u043E 140 \u0434\u043D\u0435\u0439\xBB, \u043C\u043E\u043D\u0435\u0442\u044B, \u043F\u043E\u0434\u043B\u043E\u0436\u043A\u0430 \u0438 \u0441\u043F\u0438\u0440\u0430\u043B\u044C \u043C\u0435\u043D\u044F\u044E\u0442 \u043C\u0435\u0441\u0442\u043E \u0438 \u043C\u0430\u0441\u0448\u0442\u0430\u0431, \u0434\u0430\u043B\u044C\u0448\u0435 \u0443\u0434\u0435\u0440\u0436\u0430\u043D\u0438\u0435. Nano Banana \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u0430: \u043F\u043B\u0430\u0442\u043D\u044B\u0435 \u043A\u0430\u0434\u0440\u044B \u043D\u0435 \u0437\u0430\u043F\u0440\u0430\u0448\u0438\u0432\u0430\u044E\u0442\u0441\u044F, \u043F\u043E\u043A\u0430 \u043D\u0435 \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u0430 \u0433\u0430\u043B\u043A\u0430 \xAB\u0420\u0438\u0441\u043E\u0432\u0430\u0442\u044C \u043A\u0430\u0434\u0440\u044B Nano Banana\xBB. AI-\u0440\u043E\u043B\u0438\u043A \u043D\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435 \xAB\u0420\u0435\u0441\u0430\u0439\u0437\u044B\xBB, \u0441\u0435\u043A\u0446\u0438\u044F \xAB${AI_FILM_SECTION}\xBB. ${AI_PLAY_GESTURE} \u0412\u0438\u0434\u0435\u043E\u0441\u043B\u043E\u0439 \u0432 \u0444\u0430\u0439\u043B \u043D\u0435 \u0432\u0441\u0442\u0430\u0432\u043B\u0435\u043D.`;
  var AI_FILM_JSON = `
{
  "id": "ai",
  "width": 1080,
  "height": 1920,
  "maxSec": 10,
  "maxMb": 50,
  "character": "the same young woman whenever she is in frame, natural proportions, one face, a chunky #005AFF sweater",
  "style": "polished Ozon Bank TV commercial frame, stylized 3D, warm off-white room, soft window light, vertical 9:16, Ozon Bank blue #005AFF with sparing pink #FF0078 and lime #9BF050",
  "negative": "text, letters, logos, watermark, credit card, extra fingers, deformed face, deformed hands, neon lighting, flat vector illustration, stick figure, cartoon, wink, confetti, flicker, shaking",
  "logoFromSec": 8.7,
  "shots": [
    {
      "index": 1,
      "durationSec": 2.6,
      "angle": "\u0421\u0440\u0435\u0434\u043D\u0438\u0439 \u043F\u043B\u0430\u043D \u0441\u0437\u0430\u0434\u0438, \u0442\u0438\u0445\u0430\u044F \u043A\u043E\u043C\u043D\u0430\u0442\u0430",
      "action": "\u0414\u0435\u0432\u0443\u0448\u043A\u0430 \u0441\u0438\u0434\u0438\u0442 \u0432 \u0443\u044E\u0442\u043D\u043E\u043C \u0434\u043E\u043C\u0435 \u0438 \u0441\u0442\u0440\u043E\u0438\u0442 \u0433\u043E\u0440\u043E\u0447\u043A\u0443 \u0438\u0437 \u0431\u0443\u043C\u0430\u0436\u043D\u044B\u0445 \u043A\u0443\u043F\u044E\u0440.",
      "prompt": "Quiet medium view from behind in a warm off-white room with one tall window of soft light. Polished commercial frame: the same young woman in a chunky #005AFF sweater and a small neat stack of plain paper banknotes, each a plain rounded rectangle with no numbers. Her head sits well above the lower third. Large quiet areas."
    },
    {
      "index": 2,
      "durationSec": 1,
      "angle": "\u0422\u0440\u0438 \u0447\u0435\u0442\u0432\u0435\u0440\u0442\u0438 \u0441\u0437\u0430\u0434\u0438, \u043F\u0430\u043B\u043E\u0447\u043A\u0430",
      "action": "\u0414\u043E\u0441\u0442\u0430\u0451\u0442 \u0432\u043E\u043B\u0448\u0435\u0431\u043D\u0443\u044E \u043F\u0430\u043B\u043E\u0447\u043A\u0443 \u0438 \u0432\u0437\u043C\u0430\u0445\u0438\u0432\u0430\u0435\u0442 \u0435\u044E.",
      "prompt": "Same warm room, three-quarter view from behind. One hand lifts a slim wand with a pink tip, and one small lime spark sits at the tip. Lots of empty space. Polished commercial frame."
    },
    {
      "index": 3,
      "durationSec": 2.5,
      "angle": "\u041D\u0438\u0436\u043D\u0438\u0439 \u043F\u043B\u0430\u043D, \u043A\u0443\u043F\u043E\u043B \u0432\u044B\u0440\u0430\u0441\u0442\u0430\u0435\u0442",
      "action": "\u041D\u0430\u0434 \u043D\u0435\u0439 \u0438 \u0434\u0435\u043D\u044C\u0433\u0430\u043C\u0438 \u0432\u044B\u0440\u0430\u0441\u0442\u0430\u0435\u0442 \u0437\u0430\u0449\u0438\u0442\u043D\u044B\u0439 \u043A\u0443\u043F\u043E\u043B.",
      "prompt": "Low angle in the same warm room. One clean glass dome with a soft blue edge grows until it covers her and the small banknote stack. Large quiet areas. Polished commercial frame."
    },
    {
      "index": 4,
      "durationSec": 2.4,
      "angle": "\u0428\u0438\u0440\u0435, \u0441\u043D\u0430\u0440\u0443\u0436\u0438 \u043A\u0443\u043F\u043E\u043B\u0430",
      "action": "\u041E \u043A\u0443\u043F\u043E\u043B \u0440\u0430\u0437\u0431\u0438\u0432\u0430\u044E\u0442\u0441\u044F \u043C\u043E\u043B\u043D\u0438\u0438, \u0437\u0432\u043E\u043D\u043A\u0438 \u0438 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F.",
      "prompt": "A little wider, outside the glass dome, still in the quiet warm room. Three simple symbols only, a lime bolt, a pink phone and a lime bubble, travel on one path and fall away. No confetti and no shaking. She stays in the chunky #005AFF sweater. Polished commercial frame."
    },
    {
      "index": 5,
      "durationSec": 1.5,
      "angle": "\u041A\u0440\u0443\u043F\u043D\u044B\u0439 \u043F\u043B\u0430\u043D \u043B\u0438\u0446\u0430 \u043D\u0430 \u0441\u0438\u043D\u0435\u043C, \u0443\u043B\u044B\u0431\u043A\u0430",
      "action": "\u0423\u043B\u044B\u0431\u0430\u0435\u0442\u0441\u044F. \u0421\u043B\u0435\u0432\u0430, \u0432 \u0441\u0432\u043E\u0431\u043E\u0434\u043D\u043E\u043C \u043C\u0435\u0441\u0442\u0435, \u043F\u043E\u044F\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u043B\u043E\u0433\u043E\u0442\u0438\u043F Ozon \u0411\u0430\u043D\u043A\u0430.",
      "prompt": "Close-up, three-quarter front: the same young woman looks into the camera and smiles warmly, natural soft light, plain soft blue #005AFF background behind her. She sits on the right half of the frame. Leave a large empty space on the lower left for the logo. Large quiet area.",
      "lockup": "Ozon \u0411\u0430\u043D\u043A"
    }
  ],
  "cues": [
    { "startSec": 0.2, "endSec": 2.45, "text": "\u041F\u0440\u0438\u044F\u0442\u043D\u043E \u043E\u0442\u043A\u043B\u0430\u0434\u044B\u0432\u0430\u0442\u044C \u0434\u0435\u043D\u044C\u0433\u0438 \u043D\u0430 \u043F\u043B\u0430\u043D\u044B \u0438 \u043C\u0435\u0447\u0442\u044B." },
    { "startSec": 2.6, "endSec": 5.5, "text": "\u0410 \u0435\u0449\u0451 \u043F\u0440\u0438\u044F\u0442\u043D\u043E \u0437\u043D\u0430\u0442\u044C, \u0447\u0442\u043E \u0434\u0435\u043D\u044C\u0433\u0438 \u043F\u043E\u0434 \u0437\u0430\u0449\u0438\u0442\u043E\u0439 \u043E\u0442 \u043C\u043E\u0448\u0435\u043D\u043D\u0438\u043A\u043E\u0432." },
    { "startSec": 5.55, "endSec": 8.35, "text": "\u0412 \u044D\u0442\u043E\u043C \u043F\u043E\u043C\u043E\u0436\u0435\u0442 \u0441\u0442\u0440\u0430\u0445\u043E\u0432\u043A\u0430, \u043A\u043E\u0442\u043E\u0440\u0443\u044E \u043C\u043E\u0436\u043D\u043E \u043E\u0444\u043E\u0440\u043C\u0438\u0442\u044C \u0432 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0438 Ozon \u0411\u0430\u043D\u043A\u0430." },
    { "startSec": 8.4, "endSec": 9.95, "text": "\u0410 \u043F\u0430\u043B\u043E\u0447\u043A\u0430 \u2014 \u044D\u0442\u043E \u0442\u0430\u043A, \u0434\u043B\u044F \u043A\u0440\u0430\u0441\u043E\u0442\u044B." }
  ]
}
`;
  var DOOH_FILM_JSON = `
{
  "id": "dooh-140",
  "width": 1080,
  "height": 1920,
  "maxSec": 5,
  "maxMb": 50,
  "character": "the same whole Ozon Bank credit card, uncropped, with two ruble coins and a blue spiral",
  "style": "polished Ozon Bank TV commercial frame, stylized 3D, vertical 9:16, blue and purple gradient, Ozon Bank blue #005AFF and deep blue #001EBE, green backdrop #9BF050, a small heart accent #FF0078",
  "negative": "text, letters, logos, watermark, cropped card, cut-off card, extra fingers, deformed face, deformed hands, neon lighting, flat vector illustration, stick figure, cartoon, wink, confetti, flicker, shaking",
  "logoFromSec": 0,
  "shots": [
    {
      "index": 1,
      "durationSec": 0.6,
      "angle": "\u0412\u0445\u043E\u0434: \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A \u0438 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0441\u043F\u0440\u0430\u0432\u0430",
      "action": "\u041B\u043E\u0433\u043E\u0442\u0438\u043F \xABozon \u0431\u0430\u043D\u043A\xBB \u0438 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u043C\u0430\u0441\u0442\u0435\u0440\u0430 \u0443\u0436\u0435 \u0432 \u043A\u0430\u0434\u0440\u0435. \u041F\u043E\u044F\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A \xAB\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430\xBB. \u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0446\u0435\u043B\u0438\u043A\u043E\u043C, \u043C\u0435\u043D\u044C\u0448\u0435 \u0438 \u043F\u0440\u0430\u0432\u0435\u0435, \u043C\u043E\u043D\u0435\u0442\u044B \u0441\u043F\u0440\u0430\u0432\u0430 \u0441\u0432\u0435\u0440\u0445\u0443, \u0441\u043F\u0438\u0440\u0430\u043B\u044C \u043D\u0438\u0436\u0435.",
      "prompt": "Opening of the vertical Ozon Bank credit-card key visual. The bank mark is already at the top and the legal block is already at the bottom. The headline is appearing. A whole uncropped purple credit card is smaller and sits to the right. Two ruble coins are arriving at the upper right. The green backdrop comes in from the right and the blue spiral is still low."
    },
    {
      "index": 2,
      "durationSec": 0.6,
      "angle": "\u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0432\u0441\u0442\u0430\u0451\u0442 \u0441 \xAB\u0434\u043E 140 \u0434\u043D\u0435\u0439\xBB",
      "action": "\u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0432\u044B\u0440\u0430\u0441\u0442\u0430\u0435\u0442 \u0438 \u043E\u0441\u0442\u0430\u0451\u0442\u0441\u044F \u0446\u0435\u043B\u0438\u043A\u043E\u043C \u0432 \u043A\u0430\u0434\u0440\u0435. \u041D\u0430 \u043D\u0435\u0439 \u0447\u0438\u0442\u0430\u0435\u0442\u0441\u044F \xAB\u0434\u043E 140 \u0434\u043D\u0435\u0439\xBB. \u041C\u043E\u043D\u0435\u0442\u044B \u0441\u0430\u0434\u044F\u0442\u0441\u044F \u043D\u0430 \u0432\u0435\u0440\u0445\u043D\u0438\u0439 \u043F\u0440\u0430\u0432\u044B\u0439 \u043A\u0440\u0430\u0439, \u043F\u043E\u0434\u043B\u043E\u0436\u043A\u0430 \u0438 \u0441\u043F\u0438\u0440\u0430\u043B\u044C \u0434\u043E\u0445\u043E\u0434\u044F\u0442 \u0434\u043E \u0441\u0432\u043E\u0438\u0445 \u043C\u0435\u0441\u0442. \u0417\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A \xAB\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430\xBB \u043E\u0441\u0442\u0430\u0451\u0442\u0441\u044F.",
      "prompt": "The same whole credit card grows toward its final size and stays fully inside the frame. The 3D 140-day offer is readable on the card. Two ruble coins settle on the upper right of the card. The green backdrop and the blue spiral reach their places. The headline stays."
    },
    {
      "index": 3,
      "durationSec": 3.8,
      "angle": "\u0423\u0434\u0435\u0440\u0436\u0430\u043D\u0438\u0435 \u0434\u043E 5 \u0441\u0435\u043A\u0443\u043D\u0434",
      "action": "\u041A\u0430\u0434\u0440 \u0434\u0435\u0440\u0436\u0438\u0442\u0441\u044F \u0434\u043E \u043A\u043E\u043D\u0446\u0430 \u043F\u044F\u0442\u0438 \u0441\u0435\u043A\u0443\u043D\u0434. \u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0446\u0435\u043B\u0430\u044F \u0438 \u043D\u0430 \u043C\u0435\u0441\u0442\u0435. \u041C\u043E\u043D\u0435\u0442\u044B \u0438 \u0441\u043F\u0438\u0440\u0430\u043B\u044C \u0441\u043B\u0435\u0433\u043A\u0430 \u0434\u044B\u0448\u0430\u0442. \u0422\u0435\u043A\u0441\u0442 \u043D\u0435 \u0441\u043C\u0435\u043D\u044F\u0435\u0442\u0441\u044F: \xAB\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430\xBB \u0438 \xAB\u0434\u043E 140 \u0434\u043D\u0435\u0439\xBB.",
      "prompt": "Hold the settled key visual through the rest of the five-second film. The whole credit card stays inside the frame. The coins and the blue spiral drift a little. The headline and the 140-day offer stay. No end card."
    }
  ],
  "cues": [
    { "startSec": 0.08, "endSec": 0.62, "text": "\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430" },
    { "startSec": 0.62, "endSec": 5, "text": "\u0434\u043E 140 \u0434\u043D\u0435\u0439" }
  ]
}
`;
  var AI_FILM = JSON.parse(AI_FILM_JSON);
  var DOOH_FILM = JSON.parse(DOOH_FILM_JSON);
  function filmFor(layout) {
    return layout ? DOOH_FILM : AI_FILM;
  }
  function filmById(id) {
    return id === DOOH_FILM.id ? DOOH_FILM : AI_FILM;
  }
  var DOOH_MOTION_FRAME = "DOOH-\u0440\u043E\u043B\u0438\u043A 140 \u0434\u043D\u0435\u0439 \xB7 Motion";
  function motionFrameName(film2) {
    return film2.id === DOOH_FILM.id ? DOOH_MOTION_FRAME : AI_MOTION_FRAME;
  }
  var KV_MOTION = {
    1: {
      backdrop: { cx: 0.56, cy: 0.5, scale: 1.06 },
      card: { cx: 0.62, cy: 0.56, scale: 0.72 },
      coins: { cx: 0.74, cy: 0.32, scale: 0.55 },
      spiral: { cx: 0.5, cy: 0.68, scale: 0.55 }
    },
    2: {
      backdrop: { cx: 0.52, cy: 0.5, scale: 1.02 },
      card: { cx: 0.52, cy: 0.52, scale: 0.9 },
      coins: { cx: 0.68, cy: 0.34, scale: 0.82 },
      spiral: { cx: 0.48, cy: 0.58, scale: 0.82 }
    },
    3: {
      backdrop: { cx: 0.5, cy: 0.5, scale: 1 },
      card: { cx: 0.5, cy: 0.5, scale: 1 },
      coins: { cx: 0.64, cy: 0.36, scale: 1 },
      spiral: { cx: 0.5, cy: 0.5, scale: 1 }
    }
  };
  function kvLayerRole(name) {
    const normalized = name.trim().toLowerCase().replace(/ё/g, "\u0435");
    if (/спирал|spiral/.test(normalized)) return "spiral";
    if (/монет|coin/.test(normalized)) return "coins";
    if (/подлож|backdrop|задник/.test(normalized)) return "backdrop";
    if (/(^|[\s._-])140|карточ|\bcard\b|(^|[\s._-])kv([\s._-]|$)/.test(normalized)) return "card";
    return null;
  }
  function kvMotionPlace(shotIndex, role) {
    var _a;
    const shot = (_a = KV_MOTION[shotIndex]) != null ? _a : KV_MOTION[1];
    return shot[role];
  }
  function turnedSize(width, height, rotation = 0) {
    if (!(width > 0) || !(height > 0)) return { width: 0, height: 0 };
    const quarter = Math.abs(Math.round(rotation / 90)) % 2 === 1;
    return quarter ? { width: height, height: width } : { width, height };
  }
  function filmMasterPick(masters) {
    let portrait = -1;
    let namedPortrait = -1;
    let namedVertical = -1;
    masters.forEach((master, index) => {
      var _a;
      const size = turnedSize(master.width, master.height, (_a = master.rotation) != null ? _a : 0);
      if (!(size.width > 0) || !(size.height > 0)) return;
      if (contractorMasterKind(master.name) === "vertical" && namedVertical < 0) namedVertical = index;
      if (size.height > size.width) {
        if (portrait < 0) portrait = index;
        if (contractorMasterKind(master.name) === "vertical" && namedPortrait < 0) namedPortrait = index;
      }
    });
    if (namedPortrait >= 0) return namedPortrait;
    if (portrait >= 0) return portrait;
    return namedVertical;
  }
  function placeFilmPlate(masterW, masterH, frameW, frameH, rotation = 0) {
    const visual = turnedSize(masterW, masterH, rotation);
    const vw = Math.max(1, visual.width);
    const vh = Math.max(1, visual.height);
    const frameWidth = Math.max(1, frameW);
    const frameHeight = Math.max(1, frameH);
    const k = Math.max(frameWidth / vw, frameHeight / vh);
    const w = vw * k;
    const h = vh * k;
    return {
      k,
      w,
      h,
      x: (frameWidth - w) / 2,
      y: (frameHeight - h) / 2
    };
  }
  function totalDurationSec(shots = AI_FILM.shots) {
    return Math.round(shots.reduce((sum, shot) => sum + shot.durationSec, 0) * 1e3) / 1e3;
  }
  function shotStartSec(shot, shots = AI_FILM.shots) {
    let cursor = 0;
    for (const item of shots) {
      if (item.index === shot.index) return Math.round(cursor * 1e3) / 1e3;
      cursor += item.durationSec;
    }
    return cursor;
  }
  function fullPrompt(shot, film2 = AI_FILM) {
    return `A single polished Ozon Bank TV commercial frame, vertical 9:16, stylized 3D. ${shot.prompt} ${PARALLAX_LOCK} Character: ${film2.character}. Style: ${film2.style}. Avoid: ${film2.negative}.`;
  }
  function layerPrompt(layer, film2 = AI_FILM) {
    const head = layer.kind === "plate" ? `Layer ${layer.id}, opaque background plate.` : `Layer ${layer.id}, one transparent depth plane. ${PARALLAX_ALPHA}`;
    const hero = layer.hero ? ` Character: ${film2.character}.` : "";
    return `${head} ${layer.prompt} ${PARALLAX_LOCK} Aspect ratio 9:16.${hero} Style: ${film2.style}. Avoid: ${film2.negative}.`;
  }
  function stillRole(shotIndex, layerId) {
    return `still-${shotIndex}-${layerId}`;
  }
  function depthLayers(shot, film2 = AI_FILM) {
    var _a;
    const depth = film2.id === "dooh-140" ? DEPTH_DOOH : DEPTH_AI;
    return (_a = depth[shot.index]) != null ? _a : [];
  }
  var DEPTH_AI = {
    1: [
      { id: "L1", name: "\u043A\u043E\u043C\u043D\u0430\u0442\u0430", kind: "plate", z: PARALLAX.farZ, prompt: "The warm off-white room with the tall window only. Remove the woman and the banknotes and fill those places with the same room. No person." },
      { id: "L2", name: "\u0433\u0435\u0440\u043E\u0438\u043D\u044F", kind: "rgba", z: PARALLAX.heroZ, hero: true, prompt: "Only the young woman, seated, exactly as in the frame. No room and no banknotes." },
      { id: "L3", name: "\u043A\u0443\u043F\u044E\u0440\u044B", kind: "rgba", z: PARALLAX.nearZ, bobY: 3, bobYFreq: 2, prompt: "Only the small neat stack of plain paper banknotes. No woman and no room." }
    ],
    2: [
      { id: "L1", name: "\u043A\u043E\u043C\u043D\u0430\u0442\u0430", kind: "plate", z: PARALLAX.farZ, prompt: "The same warm room only. Remove the woman and the wand and fill those places with the room. No person." },
      { id: "L2", name: "\u0433\u0435\u0440\u043E\u0438\u043D\u044F \u0441 \u043F\u0430\u043B\u043E\u0447\u043A\u043E\u0439", kind: "rgba", z: PARALLAX.heroZ, hero: true, prompt: "Only the young woman with her raised hand and the slim wand with the pink tip. No room." },
      { id: "L3", name: "\u0438\u0441\u043A\u0440\u044B", kind: "rgba", z: PARALLAX.nearZ, bobY: 8, bobYFreq: 3, prompt: "Only the small lime and pink sparks at the wand tip. Nothing else." }
    ],
    3: [
      { id: "L1", name: "\u043A\u043E\u043C\u043D\u0430\u0442\u0430", kind: "plate", z: PARALLAX.farZ, prompt: "The same warm room from a low angle only. Remove the woman, the banknotes and the dome and fill those places with the room. No person." },
      { id: "L2", name: "\u0433\u0435\u0440\u043E\u0438\u043D\u044F \u0438 \u043A\u0443\u043F\u044E\u0440\u044B", kind: "rgba", z: PARALLAX.heroZ, hero: true, prompt: "Only the young woman and the banknote stack beside her. No dome and no room." },
      { id: "L3", name: "\u043A\u0443\u043F\u043E\u043B", kind: "rgba", z: PARALLAX.nearZ, prompt: "Only the clean glass dome with the soft blue edge, semi-transparent glass. No woman and no room." }
    ],
    4: [
      { id: "L1", name: "\u043A\u043E\u043C\u043D\u0430\u0442\u0430", kind: "plate", z: PARALLAX.farZ, prompt: "The same warm room, a little wider, only. Remove the dome, the woman and the symbols and fill those places with the room. No person." },
      { id: "L2", name: "\u043A\u0443\u043F\u043E\u043B \u0441 \u0433\u0435\u0440\u043E\u0438\u043D\u0435\u0439", kind: "rgba", z: PARALLAX.midZ, hero: true, prompt: "Only the glass dome with the calm young woman and the banknotes inside. No symbols and no room." },
      { id: "L3", name: "\u0443\u0433\u0440\u043E\u0437\u044B", kind: "rgba", z: PARALLAX.nearZ, bobY: 10, bobYFreq: 3, prompt: "Only the lime bolt, the pink phone and the lime message bubble near the dome edge. No dome and no room." }
    ],
    5: [
      { id: "L1", name: "\u0441\u0438\u043D\u0438\u0439 \u0444\u043E\u043D", kind: "plate", z: PARALLAX.farZ, prompt: "The plain soft blue #005AFF background only. Remove the woman and fill her place with the same blue. No person." },
      { id: "L2", name: "\u0433\u0435\u0440\u043E\u0438\u043D\u044F", kind: "rgba", z: PARALLAX.heroZ, hero: true, prompt: "Only the smiling young woman in close-up, exactly as in the frame. No background." }
    ]
  };
  var DEPTH_DOOH = {
    1: [
      {
        id: "L1",
        name: "\u0444\u043E\u043D",
        kind: "plate",
        z: PARALLAX.farZ,
        prompt: "Blue and purple gradient field of the Ozon Bank key visual. Remove the credit card, the coins and the spiral completely and fill those places with the same gradient. Leave the top and the bottom of the frame clear. No card and no coins."
      },
      {
        id: "L2",
        name: "\u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430",
        kind: "rgba",
        z: PARALLAX.heroZ,
        prompt: "Only the whole purple Ozon Bank credit card, smaller and toward the right, uncropped, with the 3D 140-day offer still arriving. No coins, no spiral and no gradient."
      },
      {
        id: "L3",
        name: "\u043C\u043E\u043D\u0435\u0442\u044B",
        kind: "rgba",
        z: PARALLAX.nearZ,
        bobY: 6,
        bobYFreq: 2,
        prompt: "Only two silver ruble coins at the upper right, still arriving. No card and no gradient."
      }
    ],
    2: [
      {
        id: "L1",
        name: "\u0444\u043E\u043D",
        kind: "plate",
        z: PARALLAX.farZ,
        prompt: "The same blue and purple gradient with the green rounded backdrop shapes behind the card. Remove the credit card, the coins and the spiral and fill those places with the gradient and the green shapes. No card and no coins."
      },
      {
        id: "L2",
        name: "\u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430",
        kind: "rgba",
        z: PARALLAX.midZ,
        prompt: "Only the whole purple credit card, nearly full size and fully inside the frame, with the 3D 140-day offer readable. No coins, no spiral and no backdrop."
      },
      {
        id: "L3",
        name: "\u043C\u043E\u043D\u0435\u0442\u044B",
        kind: "rgba",
        z: PARALLAX.heroZ,
        bobY: 4,
        bobYFreq: 2,
        prompt: "Only two silver ruble coins resting on the upper right of where the card sits. No card and no backdrop."
      },
      {
        id: "L4",
        name: "\u0441\u043F\u0438\u0440\u0430\u043B\u044C",
        kind: "rgba",
        z: PARALLAX.nearZ,
        prompt: "Only the blue spiral rising into the lower part of the frame. No card, no coins and no backdrop."
      }
    ],
    3: [
      {
        id: "L1",
        name: "\u0444\u043E\u043D",
        kind: "plate",
        z: PARALLAX.farZ,
        prompt: "The settled blue and purple gradient with the green backdrop shapes. Remove the credit card, the coins and the spiral and fill those places with the same gradient. No card and no coins."
      },
      {
        id: "L2",
        name: "\u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430",
        kind: "rgba",
        z: PARALLAX.midZ,
        prompt: "Only the whole settled purple credit card, fully inside the frame, with the 3D 140-day offer. No coins, no spiral and no backdrop."
      },
      {
        id: "L3",
        name: "\u043C\u043E\u043D\u0435\u0442\u044B",
        kind: "rgba",
        z: PARALLAX.heroZ,
        bobY: 8,
        bobYFreq: 2,
        prompt: "Only two silver ruble coins drifting a little above the upper right of the card. No card and no backdrop."
      },
      {
        id: "L4",
        name: "\u0441\u043F\u0438\u0440\u0430\u043B\u044C",
        kind: "rgba",
        z: PARALLAX.nearZ,
        bobY: 5,
        bobYFreq: 1,
        prompt: "Only the blue spiral along the lower part of the frame, drifting a little. No card, no coins and no backdrop."
      }
    ]
  };
  function filmStillCacheKey(index, layerId, prompt, model, size, apiMode) {
    return `${index}
${layerId}
${model}
${size}
${apiMode}
${prompt}`;
  }
  function shotCue(shot, film2 = AI_FILM) {
    var _a;
    const start = shotStartSec(shot, film2.shots);
    const mid = start + shot.durationSec / 2;
    return (_a = film2.cues.find((item) => item.startSec <= mid && mid < item.endSec)) != null ? _a : film2.cues.find((item) => item.startSec < start + shot.durationSec && item.endSec > start);
  }
  function shotSubtitle(shot, film2 = AI_FILM) {
    var _a, _b;
    return (_b = (_a = shotCue(shot, film2)) == null ? void 0 : _a.text) != null ? _b : "";
  }
  function durationToken(sec) {
    const rounded = Math.round(sec * 10) / 10;
    return `${rounded.toFixed(1)}s`;
  }
  function shotFrameName(stem, shot) {
    return `${stem}_${String(shot.index).padStart(2, "0")}_${durationToken(shot.durationSec)}`;
  }
  function playableShotName(stem, shot, subtitle) {
    const line = subtitle.replace(/\s+/g, " ").trim();
    const base = shotFrameName(stem, shot);
    return line ? `${base} \xB7 ${line}` : base;
  }
  function afterTimeoutMs(durationSec) {
    const sec = Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 1;
    return Math.max(1, Math.round(sec * 1e3));
  }
  function shotOpacityKeys(startSec, durationSec, totalSec, last, fadeSec = 0.24) {
    const total = roundSec(totalSec);
    const start = roundSec(Math.min(Math.max(0, startSec), total));
    const end = roundSec(Math.min(total, Math.max(start, startSec + durationSec)));
    const room = Math.max(0.05, end - start);
    const fade = Math.min(Math.max(0.05, fadeSec), room / 3);
    const keys = [];
    const push = (t, value, ease) => {
      const time = roundSec(Math.max(0, Math.min(total, t)));
      const prev = keys[keys.length - 1];
      if (prev && prev.t === time) keys[keys.length - 1] = { t: time, value, ease };
      else keys.push({ t: time, value, ease });
    };
    if (start <= 0) push(0, 1, "HOLD");
    else {
      push(0, 0, "HOLD");
      push(start - fade, 0, "HOLD");
      push(start, 1, "EASE_IN_AND_OUT");
    }
    if (!last && end > start) {
      push(end, 1, "HOLD");
      push(end + fade, 0, "EASE_IN_AND_OUT");
    }
    return keys;
  }
  function subtitleOpacityKeys(startSec, endSec) {
    const fade = 0.16;
    const start = roundSec(startSec);
    const end = roundSec(endSec);
    return tidy([
      { t: 0, value: 0, ease: "HOLD" },
      { t: start - fade, value: 0, ease: "HOLD" },
      { t: start, value: 1, ease: "EASE_IN_AND_OUT" },
      { t: Math.max(start, end - fade), value: 1, ease: "HOLD" },
      { t: end, value: 0, ease: "EASE_IN_AND_OUT" }
    ]);
  }
  function filmAnimClips(film2 = AI_FILM) {
    if (film2.shots.length < 1) return [];
    const t = shotStarts(film2);
    const clips = [];
    film2.shots.forEach((shot, index) => {
      var _a;
      const begin = (_a = t[index]) != null ? _a : 0;
      for (const layer of depthLayers(shot, film2)) {
        const locals = sampleLocals(shot.durationSec);
        const pose = (local) => {
          var _a2, _b;
          return parallaxPose(layer.z, local, (_a2 = layer.bobY) != null ? _a2 : 0, (_b = layer.bobYFreq) != null ? _b : 2);
        };
        const tracks = [
          ...scaleTracks(locals.map((local, step) => ({
            t: roundSec(begin + local),
            value: roundScale(pose(local).scale / PARALLAX.baseZoom),
            ease: step === 0 ? "HOLD" : "LINEAR"
          }))),
          track("TRANSLATION_X", locals.map((local, step) => ({
            t: roundSec(begin + local),
            value: roundPx(pose(local).x),
            ease: step === 0 ? "HOLD" : "LINEAR"
          }))),
          track("TRANSLATION_Y", locals.map((local, step) => ({
            t: roundSec(begin + local),
            value: roundPx(pose(local).y),
            ease: step === 0 ? "HOLD" : "LINEAR"
          })))
        ];
        if (film2.id === "dooh-140") applyStoryMotion(tracks, shot.index, layer.id);
        else applyAiStoryMotion(tracks, shot.index, layer.id);
        clips.push({ role: stillRole(shot.index, layer.id), tracks });
      }
    });
    if (film2.id !== "dooh-140") {
      clips.push({
        role: "logo",
        tracks: [track("OPACITY", [
          { t: 0, value: 0, ease: "HOLD" },
          { t: roundSec(film2.logoFromSec - 0.3), value: 0, ease: "HOLD" },
          { t: film2.logoFromSec, value: 1, ease: "EASE_IN_AND_OUT" }
        ])]
      });
      film2.cues.forEach((cue, index) => {
        clips.push({ role: `cue-${index + 1}`, tracks: [track("OPACITY", subtitleOpacityKeys(cue.startSec, cue.endSec))] });
      });
      return clips;
    }
    clips.push({
      role: "logo",
      tracks: [track("OPACITY", [{ t: 0, value: 1, ease: "HOLD" }])]
    });
    const hold = film2.shots.find((shot) => shot.index === 3);
    if (hold) {
      const begin = shotStartSec(hold, film2.shots);
      const end = roundSec(begin + hold.durationSec);
      const mid = roundSec(begin + hold.durationSec * 0.5);
      clips.push({
        role: "kv-3-coins",
        tracks: [track("TRANSLATION_Y", [
          { t: begin, value: 0, ease: "HOLD" },
          { t: mid, value: -12, ease: "EASE_IN_AND_OUT" },
          { t: end, value: 4, ease: "EASE_IN_AND_OUT" }
        ])]
      });
      clips.push({
        role: "kv-3-spiral",
        tracks: [track("TRANSLATION_Y", [
          { t: begin, value: 6, ease: "HOLD" },
          { t: end, value: -8, ease: "EASE_IN_AND_OUT" }
        ])]
      });
    }
    clips.push({
      role: "kv-1-headline",
      tracks: [track("OPACITY", [
        { t: 0, value: 0, ease: "HOLD" },
        { t: 0.08, value: 0, ease: "HOLD" },
        { t: 0.5, value: 1, ease: "EASE_IN_AND_OUT" }
      ])]
    });
    film2.cues.forEach((cue, index) => {
      clips.push({
        role: `cue-${index + 1}`,
        tracks: [track("OPACITY", subtitleOpacityKeys(cue.startSec, cue.endSec))]
      });
    });
    return clips;
  }
  function parallaxPose(z, t, bobY = 0, bobYFreq = 2) {
    const width = AI_FILM.width;
    const height = AI_FILM.height;
    const theta = 2 * Math.PI * (t / PARALLAX.loopSec);
    const cam = {
      x: PARALLAX.ampX * Math.sin(theta),
      y: PARALLAX.ampY * Math.sin(2 * theta),
      z: PARALLAX.dollyZ * (1 - Math.cos(theta)),
      yaw: PARALLAX.yawDeg * Math.sin(theta) * Math.PI / 180,
      pitch: PARALLAX.pitchDeg * Math.sin(2 * theta) * Math.PI / 180
    };
    const bob = bobY * Math.sin(bobYFreq * theta);
    const center = projectPlane(width / 2, height / 2, z, cam, 0, bob, width, height);
    const right = projectPlane(width / 2 + 100, height / 2, z, cam, 0, bob, width, height);
    const down = projectPlane(width / 2, height / 2 + 100, z, cam, 0, bob, width, height);
    return {
      x: center[0] - width / 2,
      y: center[1] - height / 2,
      scale: ((right[0] - center[0]) / 100 + (down[1] - center[1]) / 100) / 2
    };
  }
  function parallaxFrame(frameW, frameH) {
    const cover = PARALLAX.baseZoom * PARALLAX_EDGE;
    const w = Math.round(frameW * cover);
    const h = Math.round(frameH * cover);
    return {
      w,
      h,
      x: Math.round((frameW - w) / 2),
      y: Math.round((frameH - h) / 2)
    };
  }
  function projectPlane(u, v, z, cam, ox, oy, width, height) {
    const cx = width * 0.5;
    const cy = height * 0.5;
    const s = z / PARALLAX.focalLength;
    const turned = rotateCamera((u + ox - cx) * s - cam.x, (v + oy - cy) * s - cam.y, z - cam.z, cam.yaw, cam.pitch);
    const focal = PARALLAX.focalLength * PARALLAX.baseZoom;
    const depth = Math.max(turned[2], 10);
    return [cx + focal * (turned[0] / depth), cy + focal * (turned[1] / depth)];
  }
  function rotateCamera(x, y, z, yaw, pitch) {
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const yx = cy * x + sy * z;
    const yy = y;
    const yz = -sy * x + cy * z;
    return [yx, cp * yy - sp * yz, sp * yy + cp * yz];
  }
  function sampleLocals(duration) {
    const times = [];
    for (let t = 0; t < duration; t += 0.4) times.push(roundSec(t));
    const end = roundSec(duration);
    if (times[times.length - 1] !== end) times.push(end);
    return times;
  }
  function shotStarts(film2) {
    const starts = [];
    let cursor = 0;
    for (const shot of film2.shots) {
      starts.push(roundSec(cursor));
      cursor += shot.durationSec;
    }
    return starts;
  }
  function track(property, points) {
    return { property, keys: tidy(points) };
  }
  function scaleTracks(points) {
    const keys = tidy(points);
    return [
      { property: "SCALE_X", keys },
      { property: "SCALE_Y", keys }
    ];
  }
  function applyStoryMotion(tracks, shotIndex, layerId) {
    if (shotIndex !== 1 || layerId !== "L2") return;
    const growTo = 1.22;
    for (const item of tracks) {
      if (item.property !== "SCALE_X" && item.property !== "SCALE_Y") continue;
      item.keys = item.keys.map((key, index, all) => {
        const u = all.length <= 1 ? 1 : index / (all.length - 1);
        return __spreadProps(__spreadValues({}, key), { value: roundScale(key.value * (1 + (growTo - 1) * Math.min(1, u))) });
      });
    }
  }
  function applyAiStoryMotion(tracks, shotIndex, layerId) {
    if (layerId !== "L3") return;
    const shape = (u) => {
      if (shotIndex === 3) return { scale: 0.15 + 0.85 * easeOutBack(Math.min(1, u / 0.55)), dx: 0, dy: 0 };
      if (shotIndex === 4) return { scale: 1, dx: -260 * (1 - Math.min(1, u / 0.7)), dy: -220 * (1 - Math.min(1, u / 0.7)) };
      if (shotIndex === 1) return { scale: 1, dx: 0, dy: -40 * (1 - Math.min(1, u / 0.5)) };
      return null;
    };
    for (const item of tracks) {
      item.keys = item.keys.map((key, index, all) => {
        const u = all.length <= 1 ? 1 : index / (all.length - 1);
        const s = shape(u);
        if (!s) return key;
        if (item.property === "SCALE_X" || item.property === "SCALE_Y") return __spreadProps(__spreadValues({}, key), { value: roundScale(key.value * s.scale) });
        if (item.property === "TRANSLATION_X") return __spreadProps(__spreadValues({}, key), { value: roundPx(key.value + s.dx) });
        if (item.property === "TRANSLATION_Y") return __spreadProps(__spreadValues({}, key), { value: roundPx(key.value + s.dy) });
        return key;
      });
    }
  }
  function easeOutBack(u) {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2;
  }
  function tidy(points, limit = 10) {
    const sorted = points.map((key) => __spreadProps(__spreadValues({}, key), { t: roundSec(Math.max(0, Math.min(limit, key.t))) })).sort((a, b) => a.t - b.t);
    const keys = [];
    for (const key of sorted) {
      const prev = keys[keys.length - 1];
      if (prev && prev.t === key.t) keys[keys.length - 1] = key;
      else keys.push(key);
    }
    return keys;
  }
  function roundSec(sec) {
    return Math.round(sec * 1e3) / 1e3;
  }
  function roundPx(value) {
    return Math.round(value * 10) / 10;
  }
  function roundScale(value) {
    return Math.round(value * 1e3) / 1e3;
  }
  function logoClearBox(frameW, frameH, widthOverHeight) {
    const aspect = widthOverHeight > 0 ? widthOverHeight : 4;
    const stacked = aspect < 1;
    const ratio = 1 / aspect;
    const limit = Math.max(1, frameH - AI_SUBTITLE_BAR_H - 24);
    let width = Math.max(1, Math.round(frameW * 0.42));
    let height = Math.max(1, Math.round(width * ratio));
    const fit = (w, h) => {
      const inset = edgeMarginPx(h, stacked);
      const yLow = limit - h;
      const y = Math.max(inset, Math.min(yLow, Math.max(inset, limit - h)));
      return {
        x: Math.max(0, Math.min(inset, Math.max(0, frameW - w))),
        y: Math.max(0, Math.min(y, Math.max(0, frameH - h))),
        w: Math.max(1, Math.min(w, frameW)),
        h: Math.max(1, Math.min(h, frameH))
      };
    };
    for (let guard = 0; guard < 12; guard += 1) {
      const inset = edgeMarginPx(height, stacked);
      const fitsWidth = inset + width <= frameW - 4;
      const fitsHeight = inset + height <= limit;
      if (fitsWidth && fitsHeight) return fit(width, height);
      width = Math.max(1, Math.floor(width * 0.85));
      height = Math.max(1, Math.round(width * ratio));
    }
    return fit(width, height);
  }
  function clock(sec) {
    const total = Math.max(0, Math.round(sec * 1e3));
    const minutes = Math.floor(total / 6e4);
    const seconds = Math.floor(total % 6e4 / 1e3);
    const tenth = Math.floor(total % 1e3 / 100);
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${tenth}`;
  }
  function shotListText(deliveryFile, film2 = AI_FILM, missingKey = false, layout = false) {
    const dooh = film2.id === "dooh-140";
    const lines = [
      dooh ? "DOOH-\u0420\u041E\u041B\u0418\u041A \u0418\u0417 \u041C\u0410\u0421\u0422\u0415\u0420\u0410 140 \u0414\u041D\u0415\u0419 (\u043D\u0435 AI-\u0440\u043E\u043B\u0438\u043A \u043F\u043E \u0422\u0417)" : "AI-\u0420\u041E\u041B\u0418\u041A \u041F\u041E \u0422\u0417: \u0441\u0442\u0440\u0430\u0445\u043E\u0432\u043A\u0430 \u043E\u0442 \u043C\u043E\u0448\u0435\u043D\u043D\u0438\u043A\u043E\u0432",
      `\u0424\u0430\u0439\u043B \u0441\u0434\u0430\u0447\u0438: ${deliveryFile}`,
      dooh ? `1080\xD71920, ${totalDurationSec(film2.shots)} \u0441. \u0422\u0435\u043A\u0441\u0442 \u043A\u0430\u043A \u0432 Master_KK-140day. \u041E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0439 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u043F\u043B\u0430\u0433\u0438\u043D \u043D\u0435 \u0441\u0442\u0430\u0432\u0438\u0442.` : `1080\xD71920, ${totalDurationSec(film2.shots)} \u0441, \u0434\u043E 50 \u041C\u0411. \u0421\u0443\u0431\u0442\u0438\u0442\u0440\u044B \u0438 \u0433\u043E\u043B\u043E\u0441 \u0437\u0430 \u043A\u0430\u0434\u0440\u043E\u043C. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430 \u043D\u0435\u0442.`,
      "",
      "\u0428\u041E\u0422\u042B"
    ];
    for (const shot of film2.shots) {
      const start = shotStartSec(shot, film2.shots);
      lines.push(`${String(shot.index).padStart(2, "0")} \xB7 ${clock(start)}\u2013${clock(start + shot.durationSec)} \xB7 ${shot.angle}`);
      lines.push(shot.action);
      lines.push(shot.prompt);
      lines.push("");
    }
    lines.push(dooh ? "\u0422\u0415\u041A\u0421\u0422 \u041D\u0410 \u042D\u041A\u0420\u0410\u041D\u0415" : "\u0413\u041E\u041B\u041E\u0421 \u0417\u0410 \u041A\u0410\u0414\u0420\u041E\u041C \u0418 \u0421\u0423\u0411\u0422\u0418\u0422\u0420\u042B");
    for (const cue of film2.cues) lines.push(`${clock(cue.startSec)}\u2013${clock(cue.endSec)} ${cue.text}`);
    lines.push("");
    lines.push(dooh ? "\u041B\u043E\u0433\u043E\u0442\u0438\u043F \xABozon \u0431\u0430\u043D\u043A\xBB \u0441\u0442\u043E\u0438\u0442 \u0441 \u043F\u0435\u0440\u0432\u043E\u0433\u043E \u043A\u0430\u0434\u0440\u0430: \u043E\u043D \u0443\u0436\u0435 \u0432 \u043C\u0430\u0441\u0442\u0435\u0440\u0435." : `\u041B\u043E\u0433\u043E\u0442\u0438\u043F \u2014 \u0444\u0430\u0439\u043B\u043E\u043C \u0441 ${film2.logoFromSec} \u0441, \u0441\u043B\u0435\u0432\u0430, \u043C\u043E\u0434\u0435\u043B\u044C \u0435\u0433\u043E \u043D\u0435 \u0440\u0438\u0441\u0443\u0435\u0442. \u0415\u0441\u043B\u0438 \u0437\u043D\u0430\u043A\u0430 \u0432 \u0444\u0430\u0439\u043B\u0435 \u043D\u0435\u0442 \u2014 \u0441\u043B\u043E\u0432\u043E \xABOzon \u0411\u0430\u043D\u043A\xBB, \u0431\u0435\u0437 \u043D\u043E\u0432\u043E\u0433\u043E \u0437\u043D\u0430\u043A\u0430.`);
    lines.push("");
    lines.push(`\u0421\u043C\u043E\u0442\u0440\u0435\u0442\u044C \u0432 Figma: \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0430 \xAB\u0420\u0435\u0441\u0430\u0439\u0437\u044B\xBB, \u0441\u0435\u043A\u0446\u0438\u044F \xAB${AI_FILM_SECTION}\xBB, \u043A\u0430\u0434\u0440 \xAB${motionFrameName(film2)}\xBB. ${AI_PLAY_GESTURE}`);
    if (layout || dooh) {
      lines.push("\u041A\u0430\u0440\u0442\u0438\u043D\u043A\u0430 \u2014 \u0441\u043B\u043E\u0438 \u043C\u0430\u0441\u0442\u0435\u0440\u0430 KV_Trail \u0438\u043B\u0438 KV_Trail1: \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430, \u043C\u043E\u043D\u0435\u0442\u044B, \u0444\u043E\u043D \u0438 \u0441\u043F\u0438\u0440\u0430\u043B\u044C \u043C\u0435\u043D\u044F\u044E\u0442 \u043C\u0435\u0441\u0442\u043E \u0438 \u043C\u0430\u0441\u0448\u0442\u0430\u0431 \u043E\u0442 \u0448\u043E\u0442\u0430 \u043A \u0448\u043E\u0442\u0443, \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u043D\u0435 \u043E\u0431\u0440\u0435\u0437\u0430\u0435\u0442\u0441\u044F. Nano Banana \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u0430. \u0414\u043B\u044F AI-\u0440\u043E\u043B\u0438\u043A\u0430 \u043F\u043E \u0422\u0417 \u0432\u043A\u043B\u044E\u0447\u0438\u0442\u0435 \u0433\u0430\u043B\u043A\u0443 \xAB\u0420\u0438\u0441\u043E\u0432\u0430\u0442\u044C \u043A\u0430\u0434\u0440\u044B Nano Banana\xBB.");
    } else {
      lines.push("\u041A\u0430\u0434\u0440\u044B \u2014 \u0441\u043B\u043E\u0438 Nano Banana 9:16: \u043D\u0435\u043F\u0440\u043E\u0437\u0440\u0430\u0447\u043D\u044B\u0439 \u0444\u043E\u043D \u0438 \u043F\u0440\u043E\u0437\u0440\u0430\u0447\u043D\u044B\u0435 \u043F\u043B\u0430\u043D\u044B, \u043A\u0430\u043C\u0435\u0440\u0430 medium. \u0411\u043B\u0438\u0436\u043D\u0438\u0439 \u043F\u043B\u0430\u043D \u0435\u0434\u0435\u0442 \u0441\u0438\u043B\u044C\u043D\u0435\u0435 \u0434\u0430\u043B\u044C\u043D\u0435\u0433\u043E; \u043A\u0443\u043F\u043E\u043B \u0440\u0430\u0441\u0442\u0451\u0442, \u0443\u0433\u0440\u043E\u0437\u044B \u043B\u0435\u0442\u044F\u0442 \u043A \u043A\u0443\u043F\u043E\u043B\u0443. \u0421\u0443\u0431\u0442\u0438\u0442\u0440\u044B \u2014 \u0431\u0435\u043B\u0430\u044F \u0441\u0442\u0440\u043E\u043A\u0430 \u043D\u0430 \u043F\u043B\u0430\u0448\u043A\u0435. \u041B\u043E\u0433\u043E\u0442\u0438\u043F \u2014 \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0439 \u0441\u043B\u043E\u0439. \u0412\u0438\u0434\u0435\u043E\u0441\u043B\u043E\u0439 \u0432 \u0444\u0430\u0439\u043B \u043D\u0435 \u0432\u0441\u0442\u0430\u0432\u043B\u0435\u043D.");
      if (missingKey) lines.push(AI_STILL_NEED_KEY);
      lines.push("\u0424\u0430\u0439\u043B MP4 \u0441 \u0433\u043E\u043B\u043E\u0441\u043E\u043C: film/LAYERS.md \u2192 python scripts/parallax/render_film.py \u2192");
    }
    lines.push(`node scripts/assemble-ai-film.mjs --shots <\u043F\u0430\u043F\u043A\u0430 \u0448\u043E\u0442\u043E\u0432> --audio <\u0433\u043E\u043B\u043E\u0441.wav> --logo <logo.png> --out 1080x1920/${deliveryFile}`);
    return lines.join("\n").trim();
  }

  // src/plugin/fonts.ts
  var FALLBACK = { family: "Inter", style: "Regular" };
  var brandReady = false;
  async function loadBrandFonts() {
    await figma.loadFontAsync({ family: "Inter", style: "Regular" });
    await figma.loadFontAsync({ family: "Inter", style: "Bold" });
    try {
      await figma.loadFontAsync({ family: BRAND_FONT_FAMILY, style: "Light" });
      await figma.loadFontAsync({ family: BRAND_FONT_FAMILY, style: "Regular" });
      await figma.loadFontAsync({ family: BRAND_FONT_FAMILY, style: "Bold" });
      brandReady = true;
    } catch (e) {
      brandReady = false;
    }
  }
  function uiFont(weight) {
    if (brandReady) return { family: BRAND_FONT_FAMILY, style: weight };
    if (weight === "Bold") return { family: "Inter", style: "Bold" };
    return FALLBACK;
  }
  async function loadTreeFonts(roots) {
    const fonts = /* @__PURE__ */ new Map();
    const add = (font) => fonts.set(`${font.family}|${font.style}`, font);
    const visit = (node) => {
      if (node.removed) return;
      if (node.type === "TEXT") {
        if (node.fontName === figma.mixed) {
          for (let index = 0; index < node.characters.length; index += 1) {
            add(node.getRangeFontName(index, index + 1));
          }
        } else {
          add(node.fontName);
        }
      }
      if ("children" in node) {
        for (const child of node.children) {
          if (!child.removed) visit(child);
        }
      }
    };
    for (const root of roots) visit(root);
    add(FALLBACK);
    add({ family: "Inter", style: "Medium" });
    add({ family: "Inter", style: "Bold" });
    for (const font of fonts.values()) {
      try {
        await figma.loadFontAsync(font);
      } catch (e) {
      }
    }
    await figma.loadFontAsync(FALLBACK);
  }
  function fitText(node, boxWidth, boxHeight, maxPx, minPx) {
    if (node.hasMissingFont) node.fontName = FALLBACK;
    node.textAlignHorizontal = "LEFT";
    node.textAutoResize = "HEIGHT";
    node.lineHeight = { unit: "PERCENT", value: 110 };
    node.resize(Math.max(4, boxWidth), Math.max(1, node.height));
    const min = Math.max(1, Math.round(Math.min(minPx, maxPx)));
    const max = Math.max(min, Math.round(Math.max(minPx, maxPx)));
    let lo = min;
    let hi = max;
    let best = min;
    while (lo <= hi) {
      const mid = lo + hi >> 1;
      node.fontSize = mid;
      if (node.height <= boxHeight + 0.5) {
        best = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    node.fontSize = best;
    return best;
  }
  function contain(node, box) {
    if (node.width <= 0 || node.height <= 0) return;
    const scale = Math.min(box.w / node.width, box.h / node.height);
    scaleNode(node, scale);
    node.x = box.x + (box.w - node.width) / 2;
    node.y = box.y + (box.h - node.height) / 2;
  }
  function scaleNode(node, scale) {
    if (Math.abs(scale - 1) < 1e-4) return;
    const container = node.type === "FRAME" || node.type === "GROUP" || node.type === "COMPONENT" || node.type === "INSTANCE" || node.type === "BOOLEAN_OPERATION";
    if (container) {
      node.rescale(scale);
      return;
    }
    if ("resize" in node) {
      const resizable = node;
      resizable.resize(Math.max(1, node.width * scale), Math.max(1, node.height * scale));
    }
  }
  function scaleLayer(node, factor) {
    if (factor <= 0 || Math.abs(factor - 1) < 1e-4) return;
    if (node.type === "TEXT") {
      scaleTextNode(node, factor);
      return;
    }
    if ("rescale" in node) {
      node.rescale(factor);
      return;
    }
    if ("resize" in node) {
      const resizable = node;
      resizable.resize(Math.max(1, node.width * factor), Math.max(1, node.height * factor));
    }
  }
  function scaleTextNode(node, factor) {
    if (node.characters.length === 0) return;
    if (node.fontSize === figma.mixed) {
      const length = node.characters.length;
      let index = 0;
      while (index < length) {
        const size = node.getRangeFontSize(index, index + 1);
        let end = index + 1;
        while (end < length && node.getRangeFontSize(end, end + 1) === size) end += 1;
        if (typeof size === "number") node.setRangeFontSize(index, end, Math.max(1, size * factor));
        index = end;
      }
    } else {
      node.fontSize = Math.max(1, node.fontSize * factor);
    }
    const width = Math.max(1, node.width * factor);
    if (node.textAutoResize === "NONE" || node.textAutoResize === "TRUNCATE") {
      node.resize(width, Math.max(1, node.height * factor));
      return;
    }
    node.resize(width, Math.max(1, node.height));
  }
  function largestSize(node) {
    if (node.fontSize !== figma.mixed) return node.fontSize;
    let best = 0;
    for (let index = 0; index < node.characters.length; index += 1) {
      const size = node.getRangeFontSize(index, index + 1);
      if (typeof size === "number" && size > best) best = size;
    }
    return best || 12;
  }
  function setLargestSize(node, size) {
    const current = largestSize(node);
    if (current <= 0 || Math.abs(current - size) < 0.01) return;
    const factor = size / current;
    if (node.fontSize !== figma.mixed) {
      node.fontSize = Math.max(1, size);
      return;
    }
    const length = node.characters.length;
    let index = 0;
    while (index < length) {
      const value = node.getRangeFontSize(index, index + 1);
      let end = index + 1;
      while (end < length && node.getRangeFontSize(end, end + 1) === value) end += 1;
      if (typeof value === "number") node.setRangeFontSize(index, end, Math.max(1, value * factor));
      index = end;
    }
  }
  function relativeLineHeight(node) {
    const line = node.lineHeight;
    if (line === figma.mixed) {
      node.lineHeight = { unit: "PERCENT", value: 105 };
      return;
    }
    if (line.unit === "PIXELS") {
      const size = largestSize(node);
      node.lineHeight = { unit: "PERCENT", value: Math.max(90, Math.min(140, line.value / size * 100)) };
    }
  }
  function fitKeepingStyle(node, boxWidth, boxHeight, maxPx, minPx) {
    if (node.characters.length === 0) return 0;
    relativeLineHeight(node);
    node.textAutoResize = "HEIGHT";
    node.resize(Math.max(4, boxWidth), Math.max(1, node.height));
    const min = Math.max(1, Math.round(Math.min(minPx, maxPx)));
    const max = Math.max(min, Math.round(Math.max(minPx, maxPx)));
    const probe = wordProbe(node);
    let lo = min;
    let hi = max;
    let best = min;
    try {
      while (lo <= hi) {
        const mid = lo + hi >> 1;
        setLargestSize(node, mid);
        let wordFits = true;
        if (probe) {
          probe.fontSize = mid;
          wordFits = probe.width <= boxWidth + 0.5;
        }
        if (node.height <= boxHeight + 0.5 && wordFits) {
          best = mid;
          lo = mid + 1;
        } else {
          hi = mid - 1;
        }
      }
    } finally {
      probe == null ? void 0 : probe.remove();
    }
    setLargestSize(node, best);
    hugText(node, boxWidth);
    return best;
  }
  function wordProbe(node) {
    const words = node.characters.split(/\s+/).filter(Boolean);
    if (words.length === 0) return null;
    let index = 0;
    let longest = words[0];
    let longestAt = 0;
    for (const word of words) {
      const at = node.characters.indexOf(word, index);
      index = at + word.length;
      if (word.length > longest.length) {
        longest = word;
        longestAt = at;
      }
    }
    try {
      const probe = figma.createText();
      probe.fontName = node.getRangeFontName(longestAt, longestAt + 1);
      const spacing = node.getRangeLetterSpacing(longestAt, longestAt + 1);
      if (spacing !== figma.mixed) probe.letterSpacing = spacing;
      probe.characters = longest;
      probe.textAutoResize = "WIDTH_AND_HEIGHT";
      probe.visible = false;
      return probe;
    } catch (e) {
      return null;
    }
  }
  function hugText(node, boxWidth) {
    if (node.characters.includes("\n") || node.height <= largestSize(node) * 1.6) {
      node.textAutoResize = "WIDTH_AND_HEIGHT";
      if (node.width <= boxWidth + 0.5) return;
    }
    node.textAutoResize = "HEIGHT";
    node.resize(Math.max(4, boxWidth), Math.max(1, node.height));
    const height = node.height;
    let lo = boxWidth * 0.4;
    let hi = boxWidth;
    const probe = wordProbe(node);
    if (probe) {
      try {
        probe.fontSize = largestSize(node);
        lo = Math.min(hi, Math.max(lo, probe.width + 1));
      } finally {
        probe.remove();
      }
    }
    for (let step = 0; step < 8; step += 1) {
      const mid = (lo + hi) / 2;
      node.resize(Math.max(4, mid), Math.max(1, node.height));
      if (node.height > height + 0.5) lo = mid;
      else hi = mid;
    }
    node.resize(Math.max(4, Math.ceil(hi)), Math.max(1, node.height));
  }
  function textSize(node) {
    return largestSize(node);
  }
  function shrinkText(node, factor, boxWidth) {
    setLargestSize(node, Math.max(1, largestSize(node) * factor));
    hugText(node, boxWidth);
  }

  // src/plugin/aiStoryboard.ts
  var WHITE = { r: 1, g: 1, b: 1 };
  var ROOM = "#F6F1E8";
  var film = AI_FILM;
  function buildAiStoryboard(format, campaign, contractor, stills = /* @__PURE__ */ new Map(), missingKey = false, failure = "", layout = false) {
    const files = filesFor(format, campaign, contractor);
    const delivery = files[0];
    const stem = layerNameFor(files);
    film = filmFor(layout);
    const shots = film.shots.map((shot) => {
      var _a;
      return drawShot(format, shot, stem, delivery.filename, (_a = stills.get(shot.index)) != null ? _a : [], missingKey, failure, layout);
    });
    return [wrapMotionStage(shots, !layout), drawShotList(stem, delivery.filename, missingKey, layout)];
  }
  function wrapMotionStage(shots, showCues) {
    var _a, _b, _c, _d;
    const stage = figma.createFrame();
    figma.currentPage.appendChild(stage);
    const width = (_b = (_a = shots[0]) == null ? void 0 : _a.width) != null ? _b : film.width;
    const height = (_d = (_c = shots[0]) == null ? void 0 : _c.height) != null ? _d : film.height;
    stage.resize(width, height);
    stage.clipsContent = true;
    stage.name = motionFrameName(film);
    stage.setPluginData("film", film.id);
    stage.fills = [{ type: "SOLID", color: rgb(ROOM) }];
    stage.setPluginData("pack", "motion");
    stage.setPluginData("mode", "motion");
    stage.setPluginData("durationSec", String(totalDurationSec(film.shots)));
    for (const shot of shots) {
      stage.appendChild(shot);
      shot.x = 0;
      shot.y = 0;
      shot.setPluginData("mode", "motion");
    }
    if (showCues) {
      film.cues.forEach((cue, index) => {
        makeSubtitleBar(stage, cue.text, `cue-${index + 1}`);
      });
    }
    return stage;
  }
  function drawShot(format, shot, stem, deliveryFile, layers, missingKey, failure, layout) {
    const width = film.width;
    const height = film.height;
    const subtitle = shotSubtitle(shot, film);
    const hasStill = layers.length > 0;
    const frame = figma.createFrame();
    figma.currentPage.appendChild(frame);
    frame.resize(width, height);
    frame.clipsContent = true;
    frame.name = playableShotName(stem, shot, subtitle);
    frame.fills = [{ type: "SOLID", color: rgb(background(shot.index, hasStill)) }];
    frame.exportSettings = [{ format: "PNG", contentsOnly: true, suffix: "" }];
    frame.setPluginData("pack", "frame");
    frame.setPluginData("formatId", format.id);
    frame.setPluginData("mode", "motion");
    frame.setPluginData("sourceMaster", "ai-brief");
    frame.setPluginData("hasArt", hasStill ? "1" : "0");
    frame.setPluginData("layerName", frame.name);
    frame.setPluginData("deliveryFile", deliveryFile);
    frame.setPluginData("shot", String(shot.index));
    frame.setPluginData("durationSec", String(shot.durationSec));
    frame.setPluginData("angle", shot.angle);
    frame.setPluginData("prompt", shot.prompt);
    frame.setPluginData("subtitle", subtitle);
    frame.setPluginData("spec", JSON.stringify({
      id: format.id,
      channel: format.channel,
      title: format.title,
      widthPx: width,
      heightPx: height,
      safePx: format.safePx,
      disclaimer: "omit",
      sizeLabel: format.sizeLabel,
      ageMark: false
    }));
    if (hasStill) placeLayers(frame, layers, shot);
    else if (!layout) paintNeedKey(frame, missingKey, failure);
    return frame;
  }
  function paintShotSubtitle(frame) {
    if (frame.children.some((child) => child.name === "subtitle-bar")) return;
    const text = frame.getPluginData("subtitle");
    if (!text) return;
    makeSubtitleBar(frame, text);
  }
  function placeLayers(frame, placed, shot) {
    const box = parallaxFrame(film.width, film.height);
    const byId = new Map(placed.map((item) => [item.id, item.hash]));
    for (const layer of depthLayers(shot, film)) {
      const hash = byId.get(layer.id);
      if (!hash) continue;
      const node = figma.createRectangle();
      node.name = `\u0441\u043B\u043E\u0439 ${layer.id} \xB7 ${layer.name}`;
      node.resize(box.w, box.h);
      node.fills = [{ type: "IMAGE", imageHash: hash, scaleMode: "FILL" }];
      frame.appendChild(node);
      node.x = box.x;
      node.y = box.y;
      node.setPluginData("anim", stillRole(shot.index, layer.id));
    }
  }
  function paintNeedKey(frame, missingKey, failure) {
    const margin = 60;
    placeText(frame, "still-status", missingKey ? AI_STILL_NEED_KEY : stillFailure(failure), {
      x: margin,
      y: 720,
      width: film.width - margin * 2,
      maxHeight: 760,
      size: 28,
      min: 16,
      color: rgb(BRAND_COLORS.blueDark),
      align: "CENTER"
    });
  }
  function drawShotList(stem, deliveryFile, missingKey, layout) {
    const frame = figma.createFrame();
    figma.currentPage.appendChild(frame);
    frame.resize(960, 2680);
    frame.clipsContent = true;
    frame.name = `${stem}_shotlist`;
    frame.fills = [{ type: "SOLID", color: rgb(ROOM) }];
    frame.setPluginData("pack", "shotlist");
    frame.setPluginData("deliveryFile", deliveryFile);
    placeText(frame, "shot-list", shotListText(deliveryFile, film, missingKey, layout), {
      x: 48,
      y: 48,
      width: 864,
      maxHeight: 2580,
      size: 24,
      min: 13,
      color: rgb(BRAND_COLORS.blueDark)
    });
    return frame;
  }
  function makeSubtitleBar(parent, text, role) {
    const bar = figma.createFrame();
    bar.name = "subtitle-bar";
    bar.clipsContent = true;
    bar.fills = [{ type: "SOLID", color: rgb(AI_SUBTITLE_BAR) }];
    parent.appendChild(bar);
    const label = placeSubtitle(bar, text);
    const padX = 28;
    const padY = 12;
    bar.resize(Math.max(4, Math.ceil(label.width + padX * 2)), Math.max(4, Math.ceil(label.height + padY * 2)));
    bar.cornerRadius = Math.round(bar.height / 2);
    label.x = Math.round((bar.width - label.width) / 2);
    label.y = Math.round((bar.height - label.height) / 2);
    bar.x = Math.round((film.width - bar.width) / 2);
    const bandTop = film.height - AI_SUBTITLE_BAR_H;
    bar.y = Math.max(bandTop, Math.min(bandTop + Math.round((AI_SUBTITLE_BAR_H - bar.height) / 2), film.height - bar.height - 16));
    if (role) bar.setPluginData("anim", role);
    return bar;
  }
  function placeText(parent, name, characters, box) {
    var _a;
    const text = figma.createText();
    text.name = name;
    text.fontName = uiFont(box.bold ? "Bold" : "Regular");
    text.characters = characters;
    text.fills = [{ type: "SOLID", color: box.color }];
    text.textAlignHorizontal = (_a = box.align) != null ? _a : "LEFT";
    parent.appendChild(text);
    text.x = box.x;
    text.y = box.y;
    const max = Math.max(box.min, Math.round(box.size));
    fitText(text, Math.max(4, box.width), Math.max(4, box.maxHeight), max, Math.min(box.min, max));
    if (box.align) text.textAlignHorizontal = box.align;
    return text;
  }
  function subtitleLines(characters) {
    const clean = characters.replace(/\s+/g, " ").trim();
    const words = clean.split(" ");
    if (clean.length <= 32 || words.length < 4) return clean;
    let best = 1;
    let bestDiff = Infinity;
    for (let i = 1; i < words.length; i += 1) {
      const diff = Math.abs(words.slice(0, i).join(" ").length - words.slice(i).join(" ").length);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = i;
      }
    }
    return `${words.slice(0, best).join(" ")}
${words.slice(best).join(" ")}`;
  }
  function placeSubtitle(bar, characters) {
    const lines = subtitleLines(characters).split("\n");
    const maxWidth = film.width - 80 - 56;
    let size = 32;
    const measure = (line, fontSize) => {
      const probe = figma.createText();
      probe.fontName = uiFont("Bold");
      probe.fontSize = fontSize;
      probe.characters = line || " ";
      probe.textAutoResize = "WIDTH_AND_HEIGHT";
      const width = probe.width;
      probe.remove();
      return width;
    };
    while (size > 20 && lines.some((line) => measure(line, size) > maxWidth)) size -= 1;
    const text = figma.createText();
    text.name = "subtitle";
    text.fontName = uiFont("Bold");
    text.fontSize = size;
    text.characters = lines.join("\n");
    text.fills = [{ type: "SOLID", color: WHITE }];
    text.textAlignHorizontal = "CENTER";
    text.textAutoResize = "WIDTH_AND_HEIGHT";
    text.lineHeight = { unit: "PERCENT", value: 110 };
    bar.appendChild(text);
    return text;
  }
  function background(index, hasStill) {
    if (index === 5 && hasStill) return BRAND_COLORS.blue;
    return ROOM;
  }
  function rgb(hex) {
    const raw = hex.replace("#", "");
    return {
      r: Number.parseInt(raw.slice(0, 2), 16) / 255,
      g: Number.parseInt(raw.slice(2, 4), 16) / 255,
      b: Number.parseInt(raw.slice(4, 6), 16) / 255
    };
  }

  // src/plugin/filmStills.ts
  var cache = /* @__PURE__ */ new Map();
  var STOP_ASKING = "AI-\u0440\u043E\u043B\u0438\u043A: \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0435 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F \u043D\u0435 \u0437\u0430\u043F\u0440\u0430\u0448\u0438\u0432\u0430\u044E \u2014 \u044D\u0442\u0430 \u043E\u0448\u0438\u0431\u043A\u0430 \u043F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u0441\u044F \u043D\u0430 \u043A\u0430\u0436\u0434\u043E\u043C \u0437\u0430\u043F\u0440\u043E\u0441\u0435. \u0427\u0442\u043E \u0443\u0436\u0435 \u043F\u0440\u0438\u0448\u043B\u043E, \u043E\u0441\u0442\u0430\u0451\u0442\u0441\u044F \u0432 \u043A\u044D\u0448\u0435 \u0434\u043E \u0437\u0430\u043A\u0440\u044B\u0442\u0438\u044F \u043F\u043B\u0430\u0433\u0438\u043D\u0430.";
  async function loadFilmStills(settings, log, cancelled2) {
    var _a, _b;
    const hashes = /* @__PURE__ */ new Map();
    const total = AI_FILM.shots.length;
    if (!settings.filmStills) return { hashes, needKey: false, ready: 0, stopped: false, failure: "" };
    if (filmImageChoice(settings)) return { hashes, needKey: false, ready: 0, stopped: false, failure: "" };
    if (!requestsPaidStills(settings)) return { hashes, needKey: true, ready: 0, stopped: false, failure: "" };
    const jobs = AI_FILM.shots.reduce((sum, shot) => {
      const layers = depthLayers(shot);
      return sum + layers.length + (layers.some((layer) => layer.kind === "rgba") ? 1 : 0);
    }, 0);
    log(`AI-\u0440\u043E\u043B\u0438\u043A: Nano Banana \u0441\u043E\u0431\u0438\u0440\u0430\u0435\u0442 ${jobs} \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0439 9:16, \u043D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 ${PARALLAX_BATCH} \u0437\u0430 \u0440\u0430\u0437. \u042D\u0442\u043E \u043C\u043E\u0436\u0435\u0442 \u0437\u0430\u043D\u044F\u0442\u044C \u0432\u0440\u0435\u043C\u044F.`);
    let received = 0;
    const progress = () => {
      const message = { type: "film-progress", done: received, total: jobs };
      figma.ui.postMessage(message);
    };
    progress();
    let halted = false;
    let stopped = false;
    let failure = "";
    let wanted = 0;
    let placedTotal = 0;
    let stage = "\u043F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u043A\u0430 \u043F\u0435\u0440\u0432\u043E\u0433\u043E \u0437\u0430\u043F\u0440\u043E\u0441\u0430";
    const noteFailure = (where, text) => {
      if (!failure) failure = stillReason(where, text, explainGeminiFailure(text));
    };
    for (const shot of AI_FILM.shots) {
      const layers = depthLayers(shot);
      wanted += layers.length;
      if (halted || stopped) continue;
      if (cancelled2()) {
        stopped = true;
        continue;
      }
      const shotName = `\u0448\u043E\u0442 ${shot.index} \u0438\u0437 ${total}`;
      const split = layers.some((layer) => layer.kind === "rgba");
      let reference = null;
      let referenceBase64;
      if (split) {
        stage = `${shotName}, \u043E\u0431\u0449\u0438\u0439 \u043A\u0430\u0434\u0440`;
        const got = await take(shot.index, "ref", fullPrompt(shot), void 0, settings, log, total);
        if (got.bytes) received += 1;
        progress();
        if (got.failure) noteFailure(stage, got.failure);
        if (got.fatal) halted = true;
        reference = got.bytes;
        if (!reference) continue;
        try {
          referenceBase64 = figma.base64Encode(reference);
        } catch (error) {
          const text = `\u043E\u0431\u0449\u0438\u0439 \u043A\u0430\u0434\u0440 \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0435\u0440\u0435\u0434\u0430\u0442\u044C \u043C\u043E\u0434\u0435\u043B\u0438: ${describeThrown(error) || "\u043E\u0448\u0438\u0431\u043A\u0430 \u0431\u0435\u0437 \u0442\u0435\u043A\u0441\u0442\u0430"}`;
          log(`AI-\u0440\u043E\u043B\u0438\u043A, ${shotName}: \u0441\u043B\u043E\u0438 \u043D\u0435 \u0437\u0430\u043F\u0440\u043E\u0448\u0435\u043D\u044B (${text}).`);
          noteFailure(stage, text);
          halted = true;
          continue;
        }
      }
      const placed = [];
      const queue = [...layers];
      while (queue.length > 0 && !halted && !stopped) {
        if (cancelled2()) {
          stopped = true;
          break;
        }
        const batch = queue.splice(0, PARALLAX_BATCH);
        stage = `${shotName}, \u0441\u043B\u043E\u0438 ${batch.map((layer) => layer.id).join(", ")}`;
        const results = await Promise.all(batch.map(async (layer) => ({
          layer,
          got: await take(shot.index, layer.id, layerPrompt(layer), referenceBase64, settings, log, total)
        })));
        for (const { layer, got } of results) {
          if (got.bytes) received += 1;
          const where = `${shotName}, \u0441\u043B\u043E\u0439 ${layer.id}`;
          if (got.failure) noteFailure(where, got.failure);
          if (got.fatal) halted = true;
          if (!got.bytes) continue;
          const made = placeHash(got.bytes, log, shot.index, total, layer.id);
          if (made.hash) {
            placed.push({ id: layer.id, hash: made.hash });
          } else {
            noteFailure(where, made.failure);
            halted = true;
            cache.delete(filmStillCacheKey(shot.index, layer.id, layerPrompt(layer), `${settings.model}
${resolveImageBaseUrl(settings)}`, settings.size, settings.apiMode));
          }
        }
        progress();
      }
      if (placed.length === 0 && reference) {
        const made = placeHash(reference, log, shot.index, total, "\u043E\u0431\u0449\u0438\u0439 \u043A\u0430\u0434\u0440");
        if (made.hash) {
          placed.push({ id: (_b = (_a = layers[0]) == null ? void 0 : _a.id) != null ? _b : "L1", hash: made.hash });
          log(`AI-\u0440\u043E\u043B\u0438\u043A, \u0448\u043E\u0442 ${shot.index} \u0438\u0437 ${total}: \u043F\u043B\u0430\u043D\u044B \u043D\u0435 \u0441\u043E\u0431\u0440\u0430\u043B\u0438\u0441\u044C, \u0432 \u043A\u0430\u0434\u0440\u0435 \u0446\u0435\u043B\u044B\u0439 \u0441\u0442\u0438\u043B\u043B \u043E\u0434\u043D\u0438\u043C \u0434\u0430\u043B\u044C\u043D\u0438\u043C \u0441\u043B\u043E\u0435\u043C.`);
        } else {
          noteFailure(`${shotName}, \u043E\u0431\u0449\u0438\u0439 \u043A\u0430\u0434\u0440`, made.failure);
        }
      }
      if (placed.length > 0) {
        hashes.set(shot.index, placed);
        placedTotal += placed.length;
        log(`AI-\u0440\u043E\u043B\u0438\u043A, \u0448\u043E\u0442 ${shot.index} \u0438\u0437 ${total}: \u0433\u043E\u0442\u043E\u0432\u043E \u0441\u043B\u043E\u0451\u0432 ${placed.length} \u0438\u0437 ${layers.length}.`);
      }
    }
    if (halted) log(STOP_ASKING);
    const ready = hashes.size;
    let unlogged = "";
    if (stopped) {
      const note = `\u0441\u0431\u043E\u0440\u043A\u0443 \u043E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u043B\u0438 \u043A\u043D\u043E\u043F\u043A\u043E\u0439 \xAB\u0421\u0442\u043E\u043F\xBB \u043D\u0430 \u044D\u0442\u0430\u043F\u0435 \xAB${stage}\xBB`;
      unlogged = `${note.charAt(0).toUpperCase()}${note.slice(1)}.`;
      failure = failure ? `${failure} \u0417\u0430\u0442\u0435\u043C ${note}.` : unlogged;
    }
    if (!failure && (ready < total || placedTotal < wanted)) {
      failure = `\u041F\u0440\u0438\u0447\u0438\u043D\u0430 \u043D\u0435 \u0437\u0430\u043F\u0438\u0441\u0430\u043D\u0430: \u0441\u0431\u043E\u0440\u043A\u0430 \u043A\u0430\u0434\u0440\u043E\u0432 \u043E\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u043B\u0430\u0441\u044C \u043D\u0430 \u044D\u0442\u0430\u043F\u0435 \xAB${stage}\xBB, \u0448\u043E\u0442\u043E\u0432 \u0441\u043E \u0441\u043B\u043E\u044F\u043C\u0438 ${ready} \u0438\u0437 ${total}. \u041F\u0440\u0438\u0448\u043B\u0438\u0442\u0435 \u0436\u0443\u0440\u043D\u0430\u043B \u0441 \u0432\u043A\u043B\u0430\u0434\u043A\u0438 \xAB\u041C\u0430\u043A\u0435\u0442\xBB.`;
      unlogged = failure;
    }
    if (failure) {
      log(`AI-\u0440\u043E\u043B\u0438\u043A: \u043A\u0430\u0434\u0440\u044B \u043F\u0440\u0438\u0448\u043B\u0438 \u043D\u0435 \u0432\u0441\u0435 \u2014 \u0448\u043E\u0442\u043E\u0432 \u0441\u043E \u0441\u043B\u043E\u044F\u043C\u0438 ${ready} \u0438\u0437 ${total}, \u0441\u043B\u043E\u0451\u0432 ${placedTotal} \u0438\u0437 ${wanted}.${unlogged ? ` ${unlogged}` : ""}`);
    }
    return { hashes, needKey: false, ready, stopped, failure };
  }
  async function take(index, layerId, prompt, referenceBase64, settings, log, total) {
    const route = resolveImageBaseUrl(settings);
    const key = filmStillCacheKey(index, layerId, prompt, `${settings.model}
${route}`, settings.size, settings.apiMode);
    const cached = cache.get(key);
    const line = `AI-\u0440\u043E\u043B\u0438\u043A, \u0448\u043E\u0442 ${index} \u0438\u0437 ${total}, ${layerId === "ref" ? "\u043E\u0431\u0449\u0438\u0439 \u043A\u0430\u0434\u0440" : layerId}`;
    if (cached) {
      log(`${line}: \u0443\u0436\u0435 \u0435\u0441\u0442\u044C, \u043F\u043E\u0432\u0442\u043E\u0440\u043D\u043E \u043D\u0435 \u0437\u0430\u043F\u0440\u0430\u0448\u0438\u0432\u0430\u044E.`);
      return { bytes: cached, fatal: false, failure: "" };
    }
    const via = isOpenRouterHost(imageHostOf(route)) ? ` ${OPENROUTER_ROUTE_NOTE}` : "";
    log(`${line}: Nano Banana \u0440\u0438\u0441\u0443\u0435\u0442\u2026${via}`);
    try {
      const image = await fetchGemini(settings, prompt, AI_STILL_RATIO, referenceBase64, (text) => {
        log(`${line}: ${scrub(text, settings.apiKey)}`);
      });
      const bytes = decodeStill(image.data);
      cache.set(key, bytes);
      return { bytes, fatal: false, failure: "" };
    } catch (error) {
      const text = scrub(describeThrown(error), settings.apiKey) || "\u043E\u0448\u0438\u0431\u043A\u0430 \u0431\u0435\u0437 \u0442\u0435\u043A\u0441\u0442\u0430";
      const hint = explainGeminiFailure(text);
      log(`${line}: \u043D\u0435 \u0441\u043E\u0431\u0440\u0430\u043B\u0441\u044F (${text}).${hint ? ` ${hint}` : ""}`);
      return { bytes: null, fatal: isFatalGeminiFailure(text), failure: text };
    }
  }
  function decodeStill(data) {
    let bytes;
    try {
      bytes = figma.base64Decode(/\s/.test(data) ? data.replace(/\s+/g, "") : data);
    } catch (error) {
      throw new Error(`Gemini \u043F\u0440\u0438\u0441\u043B\u0430\u043B \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0443, \u043A\u043E\u0442\u043E\u0440\u0443\u044E \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u044C: ${describeThrown(error) || "\u043E\u0448\u0438\u0431\u043A\u0430 \u0431\u0435\u0437 \u0442\u0435\u043A\u0441\u0442\u0430"}`);
    }
    if (bytes.length < 32) throw new Error("\u043F\u0443\u0441\u0442\u043E\u0439 \u043E\u0442\u0432\u0435\u0442 \u043C\u043E\u0434\u0435\u043B\u0438: \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0430 \u043A\u043E\u0440\u043E\u0447\u0435 32 \u0431\u0430\u0439\u0442");
    return bytes;
  }
  function placeHash(bytes, log, index, total, layerName) {
    try {
      return { hash: figma.createImage(bytes).hash, failure: "" };
    } catch (error) {
      const failure = `Figma \u043D\u0435 \u043F\u0440\u0438\u043D\u044F\u043B\u0430 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0443 (${kindOf(bytes)}, ${bytes.length} \u0431\u0430\u0439\u0442): ${describeThrown(error) || "\u043E\u0448\u0438\u0431\u043A\u0430 \u0431\u0435\u0437 \u0442\u0435\u043A\u0441\u0442\u0430"}`;
      log(`AI-\u0440\u043E\u043B\u0438\u043A, \u0448\u043E\u0442 ${index} \u0438\u0437 ${total}, ${layerName}: \u043A\u0430\u0434\u0440 \u043D\u0435 \u0432\u0441\u0442\u0430\u043B (${failure}).`);
      return { hash: "", failure };
    }
  }
  function kindOf(bytes) {
    if (bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71) return "PNG";
    if (bytes[0] === 255 && bytes[1] === 216) return "JPEG";
    if (bytes[0] === 71 && bytes[1] === 73 && bytes[2] === 70) return "GIF";
    if (bytes[0] === 82 && bytes[1] === 73 && bytes[2] === 70 && bytes[3] === 70) return "WEBP";
    return "\u043D\u0435\u0438\u0437\u0432\u0435\u0441\u0442\u043D\u044B\u0439 \u0444\u043E\u0440\u043C\u0430\u0442";
  }
  function scrub(text, apiKey) {
    const secret = apiKey.trim();
    const clean = secret ? text.split(secret).join("\u2026") : text;
    return clean.replace(/\s+/g, " ").trim().slice(0, 700);
  }

  // src/plugin/filmImages.ts
  var filmImageLimits = {
    requestMs: 18e4
  };
  async function fetchFilmImage(settings, prompt, imageBase64, note, cancelled2) {
    if (cancelled2()) throw new Error(shown(settings, "\u0421\u0431\u043E\u0440\u043A\u0430 \u043E\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0430. \u0417\u0430\u043F\u0440\u043E\u0441 \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D."));
    const choice = filmImageChoice(settings);
    const request = buildFilmImageRequest(settings, prompt, imageBase64);
    if (!request || !choice) {
      throw new Error(requestsFilmImages(settings) ? shown(settings, "Seedream, Recraft \u0438 Flux \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B \u043D\u0430 OpenRouter. \u0412\u0441\u0442\u0430\u0432\u044C\u0442\u0435 \u043A\u043B\u044E\u0447 \u0441 openrouter.ai (\u043E\u043D \u043D\u0430\u0447\u0438\u043D\u0430\u0435\u0442\u0441\u044F \u0441 sk-or-) \u0432 \u043F\u043E\u043B\u0435 \xAB\u041A\u043B\u044E\u0447 Gemini\xBB. \u0417\u0430\u043F\u0440\u043E\u0441 \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D.") : shown(settings, "\u041C\u043E\u0434\u0435\u043B\u044C \u043A\u0430\u0440\u0442\u0438\u043D\u043E\u043A \u043D\u0435 \u0432\u044B\u0431\u0440\u0430\u043D\u0430. \u0417\u0430\u043F\u0440\u043E\u0441 \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D."));
    }
    const spec = FILM_IMAGE_MODELS[choice];
    note(`\u0417\u0430\u043F\u0440\u043E\u0441 \u0443\u0448\u0451\u043B \u0432 ${spec.label} (${spec.model}).`);
    const payload = await postJson(settings, request);
    const image = readFilmImage(payload);
    if (!image) throw new Error(shown(settings, "\u0432 \u043E\u0442\u0432\u0435\u0442\u0435 \u043D\u0435\u0442 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0438"));
    if (image.kind === "foreign") {
      throw new Error(shown(settings, "\u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0430 \u043F\u0440\u0438\u0448\u043B\u0430 \u0441\u0441\u044B\u043B\u043A\u043E\u0439 \u043D\u0435 \u043D\u0430 openrouter.ai, \u043F\u043B\u0430\u0433\u0438\u043D \u0435\u0451 \u043D\u0435 \u0441\u043A\u0430\u0447\u0438\u0432\u0430\u0435\u0442"));
    }
    if (image.kind === "bytes") return decodeImage(image.data, settings);
    return getImage(settings, image.url);
  }
  function shown(settings, detail) {
    var _a;
    const choice = filmImageChoice(settings);
    const spec = choice ? FILM_IMAGE_MODELS[choice] : null;
    const head = spec ? `\u0417\u0430\u043F\u0440\u043E\u0441 \u0443\u0448\u0451\u043B \u0432 ${spec.label} (${spec.model}).` : "\u0417\u0430\u043F\u0440\u043E\u0441 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0438 \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D.";
    const root = (_a = seedanceApiRoot(settings)) != null ? _a : OPENROUTER_API_ROOT;
    const clean = withRouteNote(redactSecret(detail, settings.apiKey), root);
    const advice = explainGeminiFailure(clean);
    const text = advice && !`${head} ${clean}`.includes(advice) ? `${head} ${clean} ${advice}` : `${head} ${clean}`;
    return text.replace(/\s+/g, " ").trim().slice(0, 760);
  }
  async function postJson(settings, request) {
    let response;
    let text;
    try {
      response = await withTimeout2(
        fetch(request.url, { method: "POST", headers: request.headers, body: request.body }),
        filmImageLimits.requestMs,
        "\u0442\u0430\u0439\u043C\u0430\u0443\u0442: \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0430 \u043D\u0435 \u043F\u0440\u0438\u0448\u043B\u0430"
      );
      text = await withTimeout2(response.text(), filmImageLimits.requestMs, "\u0442\u0430\u0439\u043C\u0430\u0443\u0442: \u043E\u0442\u0432\u0435\u0442 \u0441 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u043E\u0439 \u043D\u0435 \u0434\u043E\u0447\u0438\u0442\u0430\u043B\u0441\u044F");
    } catch (error) {
      throw new Error(shown(settings, networkText(error)));
    }
    if (!response.ok) throw new Error(shown(settings, formatApiError(response.status, text)));
    try {
      return JSON.parse(text);
    } catch (e) {
      throw new Error(shown(settings, `\u043E\u0442\u0432\u0435\u0442 \u043D\u0435 JSON (HTTP ${response.status})`));
    }
  }
  async function getImage(settings, url) {
    let response;
    let bytes;
    try {
      response = await withTimeout2(
        fetch(url, {
          method: "GET",
          redirect: "manual",
          headers: { Authorization: `Bearer ${settings.apiKey.trim()}` }
        }),
        filmImageLimits.requestMs,
        "\u0442\u0430\u0439\u043C\u0430\u0443\u0442: \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0430 \u0441 openrouter.ai \u043D\u0435 \u0441\u043A\u0430\u0447\u0430\u043B\u0430\u0441\u044C"
      );
      if (response.status >= 300 && response.status < 400) {
        throw new Error("\u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0430 \u043E\u0442\u0434\u0430\u0451\u0442\u0441\u044F \u0440\u0435\u0434\u0438\u0440\u0435\u043A\u0442\u043E\u043C \u0441 openrouter.ai, \u043F\u043B\u0430\u0433\u0438\u043D \u0435\u0451 \u043D\u0435 \u0441\u043A\u0430\u0447\u0438\u0432\u0430\u0435\u0442");
      }
      const buffer = await withTimeout2(response.arrayBuffer(), filmImageLimits.requestMs, "\u0442\u0430\u0439\u043C\u0430\u0443\u0442: \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0430 \u043D\u0435 \u0434\u043E\u0447\u0438\u0442\u0430\u043B\u0430\u0441\u044C");
      bytes = new Uint8Array(buffer);
    } catch (error) {
      throw new Error(shown(settings, networkText(error)));
    }
    if (!response.ok) throw new Error(shown(settings, formatApiError(response.status, bytesToText(bytes))));
    if (bytes.length < 32) throw new Error(shown(settings, "\u043F\u0443\u0441\u0442\u043E\u0439 \u043E\u0442\u0432\u0435\u0442 \u043C\u043E\u0434\u0435\u043B\u0438: \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0430 \u043A\u043E\u0440\u043E\u0447\u0435 32 \u0431\u0430\u0439\u0442"));
    return bytes;
  }
  function decodeImage(data, settings) {
    const clean = /\s/.test(data) ? data.replace(/\s+/g, "") : data;
    let bytes;
    try {
      bytes = decodeBase64(clean);
    } catch (error) {
      throw new Error(shown(settings, `\u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0443 \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u044C: ${describeThrown(error) || "\u043E\u0448\u0438\u0431\u043A\u0430 \u0431\u0435\u0437 \u0442\u0435\u043A\u0441\u0442\u0430"}`));
    }
    if (bytes.length < 32) throw new Error(shown(settings, "\u043F\u0443\u0441\u0442\u043E\u0439 \u043E\u0442\u0432\u0435\u0442 \u043C\u043E\u0434\u0435\u043B\u0438: \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0430 \u043A\u043E\u0440\u043E\u0447\u0435 32 \u0431\u0430\u0439\u0442"));
    return bytes;
  }
  var BASE64_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  function decodeBase64(data) {
    var _a, _b, _c, _d, _e;
    const host = globalThis;
    if ((_a = host.figma) == null ? void 0 : _a.base64Decode) return host.figma.base64Decode(data);
    const clean = data.replace(/=+$/, "");
    const out = [];
    for (let index = 0; index < clean.length; index += 4) {
      const a = BASE64_ALPHABET.indexOf((_b = clean[index]) != null ? _b : "");
      const b = BASE64_ALPHABET.indexOf((_c = clean[index + 1]) != null ? _c : "");
      const c = BASE64_ALPHABET.indexOf((_d = clean[index + 2]) != null ? _d : "");
      const d = BASE64_ALPHABET.indexOf((_e = clean[index + 3]) != null ? _e : "");
      if (a < 0 || b < 0) break;
      const value = a << 18 | b << 12 | (c < 0 ? 0 : c) << 6 | (d < 0 ? 0 : d);
      out.push(value >> 16 & 255);
      if (c >= 0) out.push(value >> 8 & 255);
      if (d >= 0) out.push(value & 255);
    }
    return Uint8Array.from(out);
  }
  function bytesToText(bytes) {
    let text = "";
    const step = 32768;
    for (let index = 0; index < bytes.length; index += step) {
      text += String.fromCharCode(...bytes.subarray(index, index + step));
    }
    return text;
  }
  function networkText(error) {
    const raw = describeThrown(error) || "\u043E\u0448\u0438\u0431\u043A\u0430 \u0431\u0435\u0437 \u0442\u0435\u043A\u0441\u0442\u0430";
    return raw.includes("\u0442\u0430\u0439\u043C\u0430\u0443\u0442") || raw.includes("\u043D\u0435 \u0441\u043A\u0430\u0447\u0438\u0432\u0430\u0435\u0442") || raw.includes("\u0440\u0435\u0434\u0438\u0440\u0435\u043A\u0442\u043E\u043C") ? raw : `\u0441\u0435\u0442\u044C: ${raw}`;
  }
  function withTimeout2(work, ms, message) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(message)), ms);
      work.then(
        (value) => {
          clearTimeout(timer);
          resolve(value);
        },
        (error) => {
          clearTimeout(timer);
          reject(new Error(describeThrown(error) || message));
        }
      );
    });
  }

  // src/plugin/seedance.ts
  var seedanceLimits = {
    /** Пауза между опросами. В документации OpenRouter — 10–30 с. */
    pollMs: 12e3,
    /** Сколько раз опросить после приёма задания. 40 × 12 с — около восьми минут. */
    pollTries: 40,
    submitMs: 9e4,
    downloadMs: 12e4
  };
  async function fetchSeedanceVideo(settings, imageBase64, note, cancelled2) {
    var _a;
    if (cancelled2()) throw new Error("\u0421\u0431\u043E\u0440\u043A\u0430 \u043E\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0430. \u0417\u0430\u043F\u0440\u043E\u0441 \u0432 Seedance \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D.");
    const request = buildSeedanceRequest(settings, imageBase64);
    if (!request) {
      throw new Error(requestsSeedance(settings) ? "Seedance \u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \u043D\u0430 OpenRouter. \u0412\u0441\u0442\u0430\u0432\u044C\u0442\u0435 \u043A\u043B\u044E\u0447 \u0441 openrouter.ai (\u043E\u043D \u043D\u0430\u0447\u0438\u043D\u0430\u0435\u0442\u0441\u044F \u0441 sk-or-) \u0432 \u043F\u043E\u043B\u0435 \xAB\u041A\u043B\u044E\u0447 Gemini\xBB. \u0417\u0430\u043F\u0440\u043E\u0441 \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D." : "\u0413\u0430\u043B\u043A\u0430 \xAB\u0421\u043E\u0431\u0440\u0430\u0442\u044C \u0440\u043E\u043B\u0438\u043A \u0432 Seedance\xBB \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u0430. \u0417\u0430\u043F\u0440\u043E\u0441 \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D.");
    }
    note(`${SEEDANCE_SENT} \u041C\u043E\u0434\u0435\u043B\u044C ${SEEDANCE_MODEL}, \u043E\u0434\u0438\u043D \u043A\u043B\u0438\u043F ${SEEDANCE_DURATION_SEC} \u0441, 720p. \u042D\u0442\u043E \u043F\u043B\u0430\u0442\u043D\u043E\u0435 \u0432\u0438\u0434\u0435\u043E OpenRouter.`);
    const root = (_a = seedanceApiRoot(settings)) != null ? _a : OPENROUTER_API_ROOT;
    const submitted = await postJson2(settings, request);
    let job = parseSeedanceJob(submitted);
    if (!(job == null ? void 0 : job.id)) throw new Error(shown2(settings, "\u0432 \u043E\u0442\u0432\u0435\u0442\u0435 \u043D\u0435\u0442 \u0437\u0430\u0434\u0430\u043D\u0438\u044F Seedance"));
    let tries = 0;
    while (!isTerminal(job.status)) {
      if (tries >= seedanceLimits.pollTries) {
        throw new Error(shown2(settings, "\u041E\u0442\u0432\u0435\u0442 \u043D\u0435 \u043F\u0440\u0438\u0448\u0451\u043B \u0437\u0430 \u043E\u0442\u0432\u0435\u0434\u0451\u043D\u043D\u043E\u0435 \u0432\u0440\u0435\u043C\u044F. \u0417\u0430\u043F\u0440\u043E\u0441 \u0443\u0436\u0435 \u043C\u043E\u0433 \u0431\u044B\u0442\u044C \u043F\u0440\u0438\u043D\u044F\u0442 \u0438 \u0441\u043F\u0438\u0441\u0430\u043D: \u043F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 Activity \u043D\u0430 openrouter.ai. \u0412\u0438\u0434\u0435\u043E \u0432 \u043C\u0430\u043A\u0435\u0442 \u043D\u0435 \u0432\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u043E."));
      }
      tries += 1;
      if (await sleep(seedanceLimits.pollMs, cancelled2)) {
        throw new Error(shown2(settings, "\u0421\u0431\u043E\u0440\u043A\u0430 \u043E\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0430. \u0417\u0430\u043F\u0440\u043E\u0441 \u0443\u0436\u0435 \u043C\u043E\u0433 \u0431\u044B\u0442\u044C \u043F\u0440\u0438\u043D\u044F\u0442 \u0438 \u0441\u043F\u0438\u0441\u0430\u043D: \u043F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 Activity \u043D\u0430 openrouter.ai. \u0412\u0438\u0434\u0435\u043E \u0432 \u043C\u0430\u043A\u0435\u0442 \u043D\u0435 \u0432\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u043E."));
      }
      const poll = seedancePollUrl(root, job);
      if (!poll) throw new Error(shown2(settings, "\u0430\u0434\u0440\u0435\u0441 \u043E\u043F\u0440\u043E\u0441\u0430 \u0437\u0430\u0434\u0430\u043D\u0438\u044F \u0432\u0435\u0434\u0451\u0442 \u043D\u0435 \u043D\u0430 openrouter.ai. \u0412\u0438\u0434\u0435\u043E \u0432 \u043C\u0430\u043A\u0435\u0442 \u043D\u0435 \u0432\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u043E."));
      note(`${SEEDANCE_SENT} \u0421\u0442\u0430\u0442\u0443\u0441: ${job.status}.`);
      const next = parseSeedanceJob(await getJson(settings, poll));
      if (!next) throw new Error(shown2(settings, "\u043E\u043F\u0440\u043E\u0441 \u0437\u0430\u0434\u0430\u043D\u0438\u044F \u0432\u0435\u0440\u043D\u0443\u043B \u043D\u0435 JSON"));
      job = mergeJob(job, next);
    }
    if (job.status !== "completed") {
      throw new Error(shown2(settings, job.error || `\u0441\u0442\u0430\u0442\u0443\u0441 ${job.status}`));
    }
    const download = seedanceDownloadUrl(root, job);
    if (!download) {
      throw new Error(shown2(settings, "\u0433\u043E\u0442\u043E\u0432\u043E\u0435 \u0432\u0438\u0434\u0435\u043E \u043B\u0435\u0436\u0438\u0442 \u043D\u0435 \u043D\u0430 openrouter.ai, \u043F\u043B\u0430\u0433\u0438\u043D \u0435\u0433\u043E \u043D\u0435 \u0441\u043A\u0430\u0447\u0438\u0432\u0430\u0435\u0442. \u0421\u043A\u0430\u0447\u0430\u0439\u0442\u0435 MP4 \u0432 Activity \u043D\u0430 openrouter.ai. \u0412\u0438\u0434\u0435\u043E \u0432 \u043C\u0430\u043A\u0435\u0442 \u043D\u0435 \u0432\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u043E."));
    }
    return getVideo(settings, download);
  }
  function mergeJob(prev, next) {
    return {
      id: next.id || prev.id,
      status: next.status || prev.status,
      pollingUrl: next.pollingUrl || prev.pollingUrl,
      unsignedUrls: next.unsignedUrls.length > 0 ? next.unsignedUrls : prev.unsignedUrls,
      error: next.error || prev.error
    };
  }
  function isTerminal(status) {
    return status === "completed" || status === "failed" || status === "cancelled" || status === "expired";
  }
  function shown2(settings, detail) {
    var _a;
    const root = (_a = seedanceApiRoot(settings)) != null ? _a : OPENROUTER_API_ROOT;
    const clean = withRouteNote(redactSecret(detail, settings.apiKey), root);
    const advice = explainGeminiFailure(clean);
    const head = clean.startsWith(SEEDANCE_SENT) ? clean : `${SEEDANCE_SENT} ${clean}`;
    const text = advice && !head.includes(advice) ? `${head} ${advice}` : head;
    return text.replace(/\s+/g, " ").trim().slice(0, 760);
  }
  async function postJson2(settings, request) {
    let response;
    let text;
    try {
      response = await withTimeout3(
        fetch(request.url, { method: "POST", headers: request.headers, body: request.body }),
        seedanceLimits.submitMs,
        "\u0442\u0430\u0439\u043C\u0430\u0443\u0442: Seedance \u043D\u0435 \u043F\u0440\u0438\u043D\u044F\u043B \u0437\u0430\u0434\u0430\u043D\u0438\u0435"
      );
      text = await withTimeout3(response.text(), seedanceLimits.submitMs, "\u0442\u0430\u0439\u043C\u0430\u0443\u0442: \u043E\u0442\u0432\u0435\u0442 Seedance \u043D\u0435 \u0434\u043E\u0447\u0438\u0442\u0430\u043B\u0441\u044F");
    } catch (error) {
      throw new Error(shown2(settings, networkText2(error)));
    }
    if (!response.ok) throw new Error(shown2(settings, formatApiError(response.status, text)));
    try {
      return JSON.parse(text);
    } catch (e) {
      throw new Error(shown2(settings, `\u043E\u0442\u0432\u0435\u0442 \u043D\u0435 JSON (HTTP ${response.status})`));
    }
  }
  async function getJson(settings, url) {
    let response;
    let text;
    try {
      response = await withTimeout3(
        fetch(url, { method: "GET", headers: { Authorization: `Bearer ${settings.apiKey.trim()}` } }),
        seedanceLimits.submitMs,
        "\u0442\u0430\u0439\u043C\u0430\u0443\u0442: \u043E\u043F\u0440\u043E\u0441 Seedance \u043D\u0435 \u043E\u0442\u0432\u0435\u0442\u0438\u043B"
      );
      text = await withTimeout3(response.text(), seedanceLimits.submitMs, "\u0442\u0430\u0439\u043C\u0430\u0443\u0442: \u043E\u043F\u0440\u043E\u0441 Seedance \u043D\u0435 \u0434\u043E\u0447\u0438\u0442\u0430\u043B\u0441\u044F");
    } catch (error) {
      throw new Error(shown2(settings, networkText2(error)));
    }
    if (!response.ok) throw new Error(shown2(settings, formatApiError(response.status, text)));
    try {
      return JSON.parse(text);
    } catch (e) {
      throw new Error(shown2(settings, `\u043E\u0442\u0432\u0435\u0442 \u043D\u0435 JSON (HTTP ${response.status})`));
    }
  }
  async function getVideo(settings, url) {
    let response;
    let bytes;
    try {
      response = await withTimeout3(
        fetch(url, { method: "GET", headers: { Authorization: `Bearer ${settings.apiKey.trim()}` } }),
        seedanceLimits.downloadMs,
        "\u0442\u0430\u0439\u043C\u0430\u0443\u0442: \u0432\u0438\u0434\u0435\u043E Seedance \u043D\u0435 \u0441\u043A\u0430\u0447\u0430\u043B\u043E\u0441\u044C"
      );
      const buffer = await withTimeout3(response.arrayBuffer(), seedanceLimits.downloadMs, "\u0442\u0430\u0439\u043C\u0430\u0443\u0442: \u0432\u0438\u0434\u0435\u043E Seedance \u043D\u0435 \u0434\u043E\u0447\u0438\u0442\u0430\u043B\u043E\u0441\u044C");
      bytes = new Uint8Array(buffer);
    } catch (error) {
      throw new Error(shown2(settings, networkText2(error)));
    }
    const type = contentType(response);
    if (!response.ok || type.includes("json") || type.startsWith("text/")) {
      const text = bytesToText2(bytes);
      throw new Error(shown2(settings, response.ok ? `\u043E\u0442\u0432\u0435\u0442 \u0431\u0435\u0437 \u0432\u0438\u0434\u0435\u043E: ${text.slice(0, 240)}` : formatApiError(response.status, text)));
    }
    if (!type.startsWith("video/") && !isMp4(bytes)) {
      throw new Error(shown2(settings, "\u043E\u0442\u0432\u0435\u0442 \u0431\u0435\u0437 \u0432\u0438\u0434\u0435\u043E"));
    }
    return bytes;
  }
  function contentType(response) {
    var _a, _b;
    const bag = response;
    const listed = (_a = bag.headersObject) != null ? _a : {};
    const key = Object.keys(listed).find((name) => name.toLowerCase() === "content-type");
    if (key && listed[key]) return listed[key].toLowerCase();
    if (bag.headers && typeof bag.headers.get === "function") return ((_b = bag.headers.get("content-type")) != null ? _b : "").toLowerCase();
    return "";
  }
  function bytesToText2(bytes) {
    let text = "";
    const count = Math.min(bytes.length, 600);
    for (let i = 0; i < count; i += 1) text += String.fromCharCode(bytes[i]);
    return text;
  }
  function isMp4(bytes) {
    return bytes.length >= 12 && bytes[4] === 102 && bytes[5] === 116 && bytes[6] === 121 && bytes[7] === 112;
  }
  function networkText2(error) {
    const raw = describeThrown(error) || "\u043E\u0448\u0438\u0431\u043A\u0430 \u0431\u0435\u0437 \u0442\u0435\u043A\u0441\u0442\u0430";
    return raw.includes("\u0442\u0430\u0439\u043C\u0430\u0443\u0442") ? raw : `\u0441\u0435\u0442\u044C: ${raw}`;
  }
  function sleep(ms, cancelled2) {
    if (cancelled2()) return Promise.resolve(true);
    if (ms <= 0) return Promise.resolve(cancelled2());
    return new Promise((resolve) => {
      const step = 250;
      let left = ms;
      const tick = () => {
        if (cancelled2()) {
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
  function withTimeout3(work, ms, message) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(message)), ms);
      work.then(
        (value) => {
          clearTimeout(timer);
          resolve(value);
        },
        (error) => {
          clearTimeout(timer);
          reject(new Error(describeThrown(error)));
        }
      );
    });
  }

  // src/plugin/filmPlayback.ts
  var CUT = { type: "DISSOLVE", easing: { type: "LINEAR" }, duration: 0 };
  function applyFilmMotion(stage, shots) {
    var _a;
    const ordered = shots.filter((frame) => nodeIsLive(frame) && frame.getPluginData("pack") === "frame" && frame.getPluginData("shot")).sort((a, b) => Number(a.getPluginData("shot")) - Number(b.getPluginData("shot")));
    if (ordered.length === 0) return "\u043D\u0435\u0442 \u0448\u043E\u0442\u043E\u0432 \u0440\u043E\u043B\u0438\u043A\u0430";
    let cursor = 0;
    const spans = ordered.map((frame, index) => {
      const raw = Number(frame.getPluginData("durationSec"));
      const duration = Number.isFinite(raw) && raw > 0 ? raw : 0;
      const start = Math.round(cursor * 1e3) / 1e3;
      cursor += duration;
      return { frame, start, duration, last: index === ordered.length - 1 };
    });
    const total = Math.round(cursor * 1e3) / 1e3;
    if (!(total > 0)) return "\u0434\u043B\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0440\u043E\u043B\u0438\u043A\u0430 \u043D\u0435 \u0437\u0430\u0434\u0430\u043D\u0430";
    try {
      const early = stage.timelines[0];
      if (early) stage.setTimelineDuration(early.id, total);
      else {
        writeOpacity(ordered[0], [{ t: 0, value: 1 }]);
        const created = (_a = stage.timelines[0]) != null ? _a : ordered[0].timelines[0];
        const host = stage.timelines[0] ? stage : ordered[0];
        if (created) host.setTimelineDuration(created.id, total);
      }
      for (const span of spans) {
        const keys = shotOpacityKeys(span.start, span.duration, total, span.last);
        writeOpacity(span.frame, keys);
      }
      const owner = stage.timelines[0] ? stage : ordered[0];
      const timeline = owner.timelines[0];
      if (!timeline) return "\u0443 \u043A\u0430\u0434\u0440\u0430 \u043D\u0435\u0442 \u0442\u0430\u0439\u043C\u043B\u0430\u0439\u043D\u0430 Motion";
      owner.setTimelineDuration(timeline.id, total);
      writeAnimClips(stage);
      stage.setPluginData("motion", "animatic");
      stage.setPluginData("durationSec", String(total));
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : String(error);
    }
  }
  function applyHoldTimeline(frame, durationSec) {
    const duration = Math.round(durationSec * 1e3) / 1e3;
    if (!(duration > 0)) return "\u0434\u043B\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0440\u043E\u043B\u0438\u043A\u0430 \u043D\u0435 \u0437\u0430\u0434\u0430\u043D\u0430";
    try {
      writeOpacity(frame, [{ t: 0, value: 1 }]);
      const timeline = frame.timelines[0];
      if (!timeline) return "\u0443 \u043A\u0430\u0434\u0440\u0430 \u043D\u0435\u0442 \u0442\u0430\u0439\u043C\u043B\u0430\u0439\u043D\u0430 Motion";
      frame.setTimelineDuration(timeline.id, duration);
      frame.setPluginData("motion", "hold");
      frame.setPluginData("durationSec", String(duration));
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : String(error);
    }
  }
  function releaseFilmStage(stage, shots) {
    const parent = stage.parent;
    if (!parent || !("appendChild" in parent)) return;
    let x = stage.x;
    const y = stage.y;
    for (const shot of shots) {
      if (shot.removed) continue;
      clearMotionTree(shot);
      paintShotSubtitle(shot);
      parent.appendChild(shot);
      shot.x = x;
      shot.y = y;
      x += shot.width + 80;
    }
    if (!stage.removed) stage.remove();
  }
  function writeOpacity(node, keys) {
    writeFloat(node, "OPACITY", keys.map((key) => {
      var _a;
      return {
        t: key.t,
        value: key.value,
        ease: (_a = key.ease) != null ? _a : "HOLD"
      };
    }));
  }
  function writeAnimClips(stage) {
    const clips = new Map(filmAnimClips(filmById(stage.getPluginData("film"))).map((clip) => [clip.role, clip]));
    if (!nodeIsLive(stage)) return;
    const tagged = stage.findAll((node) => nodeIsLive(node) && node.getPluginData("anim").length > 0);
    for (const node of tagged) {
      if (!nodeIsLive(node)) continue;
      try {
        const clip = clips.get(node.getPluginData("anim"));
        if (!clip) continue;
        for (const item of clip.tracks) {
          if (!nodeIsLive(node)) break;
          writeFloat(node, item.property, item.keys);
        }
      } catch (e) {
      }
    }
  }
  function writeFloat(node, property, keys) {
    if (!nodeIsLive(node)) return;
    const first = keys[0];
    if (!first) return;
    if (property === "OPACITY" && "opacity" in node) node.opacity = first.value;
    node.applyManualKeyframeTrack(
      { type: "PROPERTY", name: property },
      {
        baseValue: { type: "FLOAT", value: first.value },
        keyframes: keys.map((key) => ({
          timelinePosition: key.t,
          easing: { type: key.ease },
          value: { type: "FLOAT", value: key.value }
        }))
      }
    );
  }
  var MOTION_PROPS = ["OPACITY", "TRANSLATION_X", "TRANSLATION_Y", "SCALE_X", "SCALE_Y", "ROTATION"];
  function clearMotionTree(node) {
    if (!nodeIsLive(node)) return;
    for (const name of MOTION_PROPS) {
      try {
        node.removeManualKeyframeTrack({ type: "PROPERTY", name });
      } catch (e) {
      }
    }
    if ("opacity" in node) node.opacity = 1;
    if ("children" in node && nodeIsLive(node)) {
      for (const child of [...node.children]) {
        if (nodeIsLive(child)) clearMotionTree(child);
      }
    }
  }
  async function linkFilmPrototype(frames) {
    const ordered = frames.filter((frame) => nodeIsLive(frame) && frame.getPluginData("pack") === "frame" && frame.getPluginData("shot")).sort((a, b) => Number(a.getPluginData("shot")) - Number(b.getPluginData("shot")));
    if (ordered.length === 0) return null;
    try {
      for (let index = 0; index < ordered.length - 1; index += 1) {
        const wait = afterTimeoutMs(Number(ordered[index].getPluginData("durationSec")));
        const jump = {
          type: "NODE",
          destinationId: ordered[index + 1].id,
          navigation: "NAVIGATE",
          transition: CUT
        };
        await ordered[index].setReactionsAsync([
          { trigger: { type: "AFTER_TIMEOUT", timeout: wait }, action: jump, actions: [jump] }
        ]);
      }
      await ordered[ordered.length - 1].setReactionsAsync([]);
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : String(error);
    }
  }
  async function markFilmStart(page, first) {
    try {
      const kept = [];
      for (const point of page.flowStartingPoints) {
        if (point.nodeId === first.id) continue;
        const node = await figma.getNodeByIdAsync(point.nodeId);
        if (skipMissingNode(point.nodeId, node ? { removed: node.removed } : null)) continue;
        kept.push({ nodeId: point.nodeId, name: point.name });
      }
      page.flowStartingPoints = [{ nodeId: first.id, name: "AI-\u0440\u043E\u043B\u0438\u043A" }, ...kept];
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : String(error);
    }
  }
  async function placeClosingLogo(frame) {
    const found = await findClosingLogo();
    if ((found == null ? void 0 : found.kind) === "image") {
      const box2 = logoClearBox(frame.width, frame.height, found.w / found.h);
      const lockup2 = makeLockup(frame, box2);
      const rect = figma.createRectangle();
      rect.name = "\u043B\u043E\u0433\u043E\u0442\u0438\u043F";
      rect.resize(Math.max(1, box2.w), Math.max(1, box2.h));
      rect.fills = [{ type: "IMAGE", imageHash: found.hash, scaleMode: "FIT" }];
      lockup2.appendChild(rect);
      rect.x = 0;
      rect.y = 0;
      frame.setPluginData("logo", "image");
      return "image";
    }
    if ((found == null ? void 0 : found.kind) === "vector") {
      let copy = null;
      let lockup2 = null;
      try {
        await loadTreeFonts([found.node]);
        copy = found.node.type === "COMPONENT" ? found.node.createInstance() : found.node.clone();
        frame.appendChild(copy);
        stripHearts(copy);
        if (copy.width < 1 || copy.height < 1) throw new Error("\u043F\u0443\u0441\u0442\u043E\u0439 \u043B\u043E\u0433\u043E\u0442\u0438\u043F");
        const box2 = logoClearBox(frame.width, frame.height, copy.width / Math.max(1, copy.height));
        lockup2 = makeLockup(frame, box2);
        lockup2.appendChild(copy);
        contain(copy, { x: 0, y: 0, w: box2.w, h: box2.h });
        frame.setPluginData("logo", "vector");
        return "vector";
      } catch (e) {
        copy == null ? void 0 : copy.remove();
        lockup2 == null ? void 0 : lockup2.remove();
      }
    }
    const box = logoClearBox(frame.width, frame.height, 4);
    const lockup = makeLockup(frame, box);
    lockup.name = AI_WORDMARK;
    const text = figma.createText();
    text.name = AI_WORDMARK;
    text.fontName = uiFont("Bold");
    text.characters = AI_WORDMARK;
    text.fills = [{ type: "SOLID", color: inkOn(frame) }];
    lockup.appendChild(text);
    text.x = 0;
    text.y = 0;
    fitText(text, Math.max(4, box.w), Math.max(4, box.h), Math.max(24, Math.round(box.h * 0.72)), 24);
    text.textAlignHorizontal = "LEFT";
    text.y = Math.max(0, (lockup.height - text.height) / 2);
    frame.setPluginData("logo", "wordmark");
    return "wordmark";
  }
  function makeLockup(frame, box) {
    const lockup = figma.createFrame();
    lockup.name = "\u043B\u043E\u0433\u043E\u0442\u0438\u043F";
    lockup.resize(Math.max(1, box.w), Math.max(1, box.h));
    lockup.fills = [];
    lockup.clipsContent = true;
    frame.appendChild(lockup);
    lockup.x = box.x;
    lockup.y = box.y;
    lockup.setPluginData("anim", "logo");
    tagLogo(lockup);
    return lockup;
  }
  function inkOn(frame) {
    const fills = frame.fills;
    if (fills !== figma.mixed && Array.isArray(fills)) {
      const paint = fills.find((item) => item.type === "SOLID" && item.visible !== false);
      if (paint && paint.color.b > 0.8 && paint.color.r < 0.25 && paint.color.g < 0.6) return { r: 1, g: 1, b: 1 };
    }
    return hexColor(BRAND_COLORS.blue);
  }
  function hexColor(hex) {
    const raw = hex.replace("#", "");
    return {
      r: Number.parseInt(raw.slice(0, 2), 16) / 255,
      g: Number.parseInt(raw.slice(2, 4), 16) / 255,
      b: Number.parseInt(raw.slice(4, 6), 16) / 255
    };
  }
  function tagLogo(node) {
    node.setPluginData("slot", "logo");
    node.setPluginData("slotW", String(Math.round(node.width)));
    node.setPluginData("slotH", String(Math.round(node.height)));
  }
  async function findClosingLogo() {
    let image = null;
    let imageArea = Infinity;
    let vector = null;
    let vectorArea = Infinity;
    for (const page of figma.root.children) {
      if (page.type !== "PAGE") continue;
      await page.loadAsync();
      const named = page.findAll((node) => logoRoot(node));
      for (const node of named) {
        const picture = smallestImage(node);
        if (picture) {
          const area2 = picture.w * picture.h;
          if (area2 < imageArea) {
            imageArea = area2;
            image = { kind: "image", hash: picture.hash, w: picture.w, h: picture.h };
          }
          continue;
        }
        if (!containsVector(node) || node.width < 1 || node.height < 1) continue;
        const area = node.width * node.height;
        if (area < vectorArea) {
          vectorArea = area;
          vector = node;
        }
      }
    }
    if (image) return image;
    if (vector) return { kind: "vector", node: vector };
    return null;
  }
  function logoRoot(node) {
    if (isLogoMark(node.name) || contractorMasterKind(node.name)) return false;
    if (blockedContext(node)) return false;
    return roleFromName(node.name) === "logo";
  }
  function blockedContext(node) {
    let current = node;
    while (current && current.type !== "PAGE" && current.type !== "DOCUMENT") {
      if ("getPluginData" in current && current.getPluginData("pack")) return true;
      if ("name" in current && (isLayoutDiagram(current.name) || isFallbackMasterName(current.name))) return true;
      current = current.parent;
    }
    return false;
  }
  function directImageHash(node) {
    if (!("fills" in node) || !Array.isArray(node.fills)) return null;
    for (const paint of node.fills) {
      if (paint.type === "IMAGE" && paint.visible !== false && paint.imageHash) return paint.imageHash;
    }
    return null;
  }
  function smallestImage(node) {
    let best = null;
    const visit = (current, skipHeart) => {
      if (skipHeart && isLogoMark(current.name)) return;
      const hash = directImageHash(current);
      if (hash && current.width > 1 && current.height > 1) {
        const area = current.width * current.height;
        if (!best || area < best.w * best.h) best = { hash, w: current.width, h: current.height };
      }
      if ("children" in current) {
        for (const child of current.children) visit(child, true);
      }
    };
    visit(node, false);
    return best;
  }
  function containsVector(node) {
    if (node.type === "VECTOR" || node.type === "BOOLEAN_OPERATION") return true;
    if (!("children" in node)) return false;
    return node.children.some((child) => !isLogoMark(child.name) && containsVector(child));
  }
  function stripHearts(node) {
    if (!("children" in node) || node.type === "INSTANCE") return;
    for (const child of [...node.children]) {
      if (isLogoMark(child.name)) child.remove();
      else stripHearts(child);
    }
  }

  // src/plugin/measure.ts
  function textShareOf(frame) {
    let area = 0;
    for (const node of frame.findAll((child) => child.type === "TEXT" && child.visible)) {
      const text = node;
      if (text.name === "age-mark" || text.name === "disclaimer-text") continue;
      if (insideLegal(text)) continue;
      const bounds = text.absoluteRenderBounds;
      area += bounds ? bounds.width * bounds.height : Math.max(0, text.width) * Math.max(0, text.height);
    }
    return area / Math.max(1, frame.width * frame.height);
  }
  function insideLegal(node) {
    let current = node;
    while (current && current.type !== "PAGE" && current.type !== "DOCUMENT") {
      if ("getPluginData" in current && current.getPluginData("slot") === "disclaimer") return true;
      current = current.parent;
    }
    return false;
  }

  // src/plugin/slots.ts
  function nodeHasImage(node) {
    if ("fills" in node && Array.isArray(node.fills)) {
      return node.fills.some((paint) => paint.type === "IMAGE" && paint.visible !== false);
    }
    return false;
  }
  function isMasterNode(node) {
    return node.type === "FRAME" || node.type === "COMPONENT" || node.type === "INSTANCE";
  }
  function findSlots(root) {
    const found = /* @__PURE__ */ new Map();
    const sized = root;
    const frame = typeof sized.width === "number" && typeof sized.height === "number" ? { w: sized.width, h: sized.height } : null;
    const visit = (node, depth) => {
      if (node.removed) return;
      if (node !== root) {
        const role = roleOf(
          node.name,
          { x: node.x, y: node.y, w: node.width, h: node.height },
          frame,
          node.type,
          nodeHasImage(node)
        );
        if (role && !found.has(role)) found.set(role, node);
      }
      if (depth >= 4 || !("children" in node)) return;
      for (const child of node.children) {
        if (!child.removed) visit(child, depth + 1);
      }
    };
    visit(root, 0);
    return found;
  }
  function slotMode(slots) {
    const marked = CONTENT_ROLES.filter((role) => slots.has(role)).length;
    return marked >= 1 ? "slots" : "scale";
  }
  function describeSelection() {
    const page = figma.currentPage.name;
    return figma.currentPage.selection.filter((node) => !node.removed && isMasterNode(node)).map((node) => describeMaster(node, page));
  }
  function describeMaster(node, page) {
    const slots = findSlots(node);
    const seen = visualSize(node);
    return {
      id: node.id,
      name: node.name,
      width: Math.round(seen.width > 0 ? seen.width : node.width),
      height: Math.round(seen.height > 0 ? seen.height : node.height),
      mode: slotMode(slots),
      page,
      slots: ROLES.map((role) => {
        var _a;
        return {
          role,
          found: slots.has(role),
          layerName: (_a = slots.get(role)) == null ? void 0 : _a.name
        };
      })
    };
  }

  // src/plugin/masters.ts
  async function findContractorMasters() {
    const found = [];
    for (const page of figma.root.children) {
      if (page.type !== "PAGE") continue;
      await page.loadAsync();
      const nodes = page.findAll((child) => isMasterNode(child));
      for (const node of nodes) {
        if (node.removed || isPreviousPackNode(node)) continue;
        if (contractorMasterKind(node.name)) found.push(node);
      }
    }
    return chooseContractorMasters(found);
  }
  async function resolveMasters(selected) {
    const diagram = selected.find((node) => isLayoutDiagram(node.name));
    if (diagram) throw new Error(diagramRefusal(diagram.name));
    const usable = selected.filter((node) => node.getPluginData("fallback") !== "1" && !isFallbackMasterName(node.name));
    const picked = usable.filter((node) => contractorMasterKind(node.name));
    const fromFile = await findContractorMasters();
    const masters = chooseContractorMasters([...picked, ...fromFile], picked.length > 0 ? new Set(picked) : void 0);
    if (masters.length === 0) return { masters: [], source: "" };
    const pageNote = masterPageNote(
      masters.map((node) => {
        var _a;
        return { name: node.name, page: (_a = pageOf(node)) == null ? void 0 : _a.name };
      }),
      figma.currentPage.name
    );
    const source = pageNote != null ? pageNote : picked.length === 0 ? DOCUMENT_MASTER_SOURCE : "";
    return { masters, source };
  }
  function isPreviousPackNode(node) {
    let current = node;
    while (current && current.type !== "PAGE" && current.type !== "DOCUMENT") {
      if (current.removed) return true;
      if ("getPluginData" in current && current.getPluginData("pack")) return true;
      current = current.parent;
    }
    return false;
  }
  function pageOf(node) {
    let parent = node.parent;
    while (parent && parent.type !== "PAGE") parent = parent.parent;
    return parent && parent.type === "PAGE" ? parent : null;
  }
  async function focusContractorMasters(drawFallback) {
    const found = await findContractorMasters();
    if (found.length === 0) {
      await drawFallback();
      return "\u0412 \u0444\u0430\u0439\u043B\u0435 \u043D\u0435\u0442 KV_Trail \u0438 KV_Trail1. \u041D\u0430 \u0445\u043E\u043B\u0441\u0442 \u043F\u043E\u043B\u043E\u0436\u0435\u043D \u0447\u0435\u0440\u043D\u043E\u0432\u0438\u043A \u2014 \u044D\u0442\u043E \u043D\u0435 \u043F\u0440\u043E\u0434\u0430\u043A\u0448\u0435\u043D-\u043C\u0430\u0441\u0442\u0435\u0440. \u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \xAB\u0418\u0441\u0445\u043E\u0434\u043D\u0438\u043A\u0438 \u0434\u043B\u044F \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A\u043E\u0432\xBB \u0438 \u0432\u044B\u0434\u0435\u043B\u0438\u0442\u0435 \u044D\u0442\u0438 \u0444\u0440\u0435\u0439\u043C\u044B.";
    }
    const home = pageOf(found[0]);
    if (!home) {
      return "KV_Trail \u043D\u0430\u0439\u0434\u0435\u043D, \u043D\u043E \u043D\u0435 \u043B\u0435\u0436\u0438\u0442 \u043D\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435. \u0412\u044B\u0434\u0435\u043B\u0438\u0442\u0435 \u0444\u0440\u0435\u0439\u043C \u0432\u0440\u0443\u0447\u043D\u0443\u044E.";
    }
    await figma.setCurrentPageAsync(home);
    const here = found.filter((node) => pageOf(node) === home);
    figma.currentPage.selection = here;
    figma.viewport.scrollAndZoomIntoView(here);
    const names = here.map((node) => node.name).join(" \u0438 ");
    const missing = found.length - here.length;
    const extra = missing > 0 ? " \u0412\u0442\u043E\u0440\u043E\u0439 \u043C\u0430\u0441\u0442\u0435\u0440 \u043B\u0435\u0436\u0438\u0442 \u043D\u0430 \u0434\u0440\u0443\u0433\u043E\u0439 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435." : "";
    return `\u0412 \u0444\u0430\u0439\u043B\u0435 \u0435\u0441\u0442\u044C ${names}. \u0427\u0435\u0440\u043D\u043E\u0432\u0438\u043A \u043D\u0435 \u0441\u043E\u0437\u0434\u0430\u043D \u2014 \u0432\u044B\u0434\u0435\u043B\u0435\u043D\u044B \u044D\u0442\u0438 \u043C\u0430\u0441\u0442\u0435\u0440\u0430.${extra}`;
  }

  // src/plugin/generate.ts
  var PAGE_NAME = "\u0420\u0435\u0441\u0430\u0439\u0437\u044B";
  var SECTION_TITLE = {
    ooh: "OOH \xB7 \u0441\u0442\u0430\u0442\u0438\u043A\u0430",
    dooh: "DOOH \xB7 \u0446\u0438\u0444\u0440\u0430",
    digital: "Digital",
    ai: AI_FILM_SECTION
  };
  var cancelled = false;
  var glyphShares = /* @__PURE__ */ new Map();
  function glyphShare(font, chars, fallback) {
    const key = `${font.family}|${font.style}|${chars}`;
    const known = glyphShares.get(key);
    if (known != null) return known;
    let share = fallback;
    let probe = null;
    try {
      probe = figma.createText();
      probe.fontName = font;
      probe.fontSize = 100;
      probe.characters = chars;
      const bounds = probe.absoluteRenderBounds;
      if (bounds && bounds.height > 1) share = bounds.height / 100;
    } catch (e) {
      share = fallback;
    } finally {
      probe == null ? void 0 : probe.remove();
    }
    glyphShares.set(key, share);
    return share;
  }
  function legalFloorOf(format) {
    if (!format.legalLetterPx) return 0;
    return legalFontFloor(format.legalLetterPx, glyphShare(uiFont("Regular"), "\u043D", X_HEIGHT_SHARE));
  }
  function ageFloorOf(format) {
    if (!format.ageDigitPx) return 0;
    return ageFontFloor(format.ageDigitPx, glyphShare(uiFont("Bold"), "18", DIGIT_HEIGHT_SHARE));
  }
  function withLegalFloor(limit, format) {
    const floor = legalFloorOf(format);
    return { min: Math.max(limit.min, floor), max: Math.max(limit.max, floor) };
  }
  function cancelGeneration() {
    cancelled = true;
  }
  async function generatePack(request) {
    var _a, _b, _c, _d;
    cancelled = false;
    const campaign = request.campaign.trim();
    const contractor = request.contractor.trim();
    if (!campaign) throw new Error("\u041D\u0443\u0436\u043D\u043E \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u043C\u0430\u043A\u0435\u0442\u0430");
    if (request.formats.length === 0) throw new Error("\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0445\u043E\u0442\u044F \u0431\u044B \u043E\u0434\u0438\u043D \u0444\u043E\u0440\u043C\u0430\u0442");
    const imageChoice = filmImageChoice(request.ai);
    const layoutFilm = request.formats.some((format) => format.channel === "ai") && !imageChoice && (!request.ai.filmStills || request.ai.seedance);
    const artMaster = request.formats.some((format) => format.channel !== "ai") || layoutFilm;
    const needsMaster = artMaster || imageChoice !== null && request.formats.some((format) => format.channel === "ai");
    const masters = [];
    let source = "";
    if (needsMaster) {
      const selected = [];
      const looked = /* @__PURE__ */ new Map();
      const flags = /* @__PURE__ */ new Map();
      for (const id of request.masterIds) {
        const node = await figma.getNodeByIdAsync(id);
        if (!node || node.type === "DOCUMENT" || node.type === "PAGE" || !isMasterNode(node)) {
          flags.set(id, null);
          continue;
        }
        flags.set(id, node.removed ? { removed: true } : { removed: false, packed: isPreviousPackNode(node) });
        if (!node.removed) looked.set(id, node);
      }
      for (const id of keepLiveIds(request.masterIds, flags)) {
        const node = looked.get(id);
        if (node && isMasterNode(node) && nodeIsLive(node)) selected.push(node);
      }
      const resolved = await resolveMasters(selected);
      masters.push(...resolved.masters);
      source = resolved.source;
      if (masters.length === 0 && artMaster) throw new Error(NO_CONTRACTOR_MASTERS);
    }
    if (request.formats.some((format) => format.channel === "digital" && !format.contractor) && !contractor) {
      throw new Error("\u0414\u043B\u044F digital \u043D\u0443\u0436\u043D\u043E \u0438\u043C\u044F \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A\u0430: \u043E\u043D\u043E \u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u0441\u044F \u043F\u0430\u043F\u043A\u043E\u0439 \u0438 \u043F\u0440\u0435\u0444\u0438\u043A\u0441\u043E\u043C \u0444\u0430\u0439\u043B\u0430");
    }
    const page = await ensurePage();
    clearPack(page);
    if (masters.length > 0) {
      const kept = await dropStaleMasters(masters);
      if (kept.length !== masters.length) {
        const again = await resolveMasters(kept);
        const fresh = again.masters.filter((node) => nodeIsLive(node) && !isPreviousPackNode(node));
        masters.splice(0, masters.length, ...fresh);
        if (again.source) source = again.source;
      } else {
        masters.splice(0, masters.length, ...kept);
      }
    }
    const named = masters.some((master) => nodeIsLive(master) && master.children.some((child) => nodeIsLive(child) && roleFromName(child.name)));
    await loadTreeFonts(masters.filter((node) => nodeIsLive(node)));
    await loadBrandFonts();
    page.setPluginData("campaign", campaign);
    page.setPluginData("contractor", contractor);
    const warnings = [];
    if (masters.length > 0 && !named) {
      warnings.push("\u0421\u043B\u043E\u0438 \u043D\u0435 \u043D\u0430\u0437\u0432\u0430\u043D\u044B. \u041C\u0430\u0441\u0448\u0442\u0430\u0431 \u0438 \u0434\u043E\u0440\u0438\u0441\u043E\u0432\u043A\u0430 \u0441\u0440\u0430\u0431\u043E\u0442\u0430\u044E\u0442, \u043D\u043E \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u043D\u0435 \u043E\u0442\u043B\u0438\u0447\u0438\u0442 \u043B\u043E\u0433\u043E\u0442\u0438\u043F \u043E\u0442 \u0444\u043E\u043D\u0430. \u041D\u0430\u0437\u043E\u0432\u0438\u0442\u0435 \u0441\u043B\u043E\u0438 \u0438\u043B\u0438 \u043F\u043E\u043C\u0435\u0442\u044C\u0442\u0435 #bg \u0438 #fix.");
    }
    const grouped = /* @__PURE__ */ new Map();
    const completed = [];
    const cache2 = /* @__PURE__ */ new Map();
    let count = 0;
    let painted = 0;
    let notedKey = false;
    let notedAi = false;
    let notedFilmKey = false;
    let filmMissingKey = false;
    let filmReadyShots = 0;
    let filmFailure = "";
    let seedancePlayback = "";
    let seedanceOnce = false;
    let imagePlayback = "";
    let imageOnce = false;
    let imageOutcome = null;
    let keptMasterAfterGenerator = null;
    let playback = "";
    let gesture = "";
    const filmRuns = [];
    for (const format of request.formats) {
      if (cancelled) {
        warnings.push("\u041E\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u043E \u0434\u043E \u043A\u043E\u043D\u0446\u0430 \u0441\u043F\u0438\u0441\u043A\u0430.");
        break;
      }
      const spec = withDisclaimer(format, request.overrides);
      const label = `${spec.widthPx}\xD7${spec.heightPx} ${spec.title}`;
      if (spec.channel === "ai") {
        if (!notedAi) {
          notedAi = true;
          if (spec.widthPx !== 1080 || spec.heightPx !== 1920) {
            warnings.push(`${label}: \u0432 \u0422\u0417 \u043A\u0430\u0434\u0440 1080\xD71920. \u0420\u043E\u043B\u0438\u043A \u043D\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435 \xAB\u0420\u0435\u0441\u0430\u0439\u0437\u044B\xBB \u0441\u043E\u0431\u0440\u0430\u043D \u0432 \u044D\u0442\u043E\u043C \u0440\u0430\u0437\u043C\u0435\u0440\u0435.`);
          }
        }
        const useLayout = !imageChoice && (!request.ai.filmStills || request.ai.seedance);
        const stillRun = imageChoice || request.ai.seedance ? { hashes: /* @__PURE__ */ new Map(), needKey: false, ready: 0, stopped: false, failure: "" } : requestsPaidStills(request.ai) || request.ai.filmStills ? await loadFilmStills(request.ai, postLog, () => cancelled) : { hashes: /* @__PURE__ */ new Map(), needKey: false, ready: 0, stopped: false, failure: "" };
        if (stillRun.needKey) filmMissingKey = true;
        if (!filmFailure && stillRun.failure) filmFailure = stillRun.failure;
        if (stillRun.needKey && !notedFilmKey) {
          notedFilmKey = true;
          postLog(AI_STILL_NEED_KEY);
          if (stillRun.ready > 0) warnings.push(AI_STILL_NEED_KEY);
        }
        filmReadyShots = Math.max(filmReadyShots, stillRun.ready);
        const film2 = filmFor(useLayout);
        if (useLayout) warnings.push(`${label}: \u0441\u043E\u0431\u0440\u0430\u043D DOOH-\u0440\u043E\u043B\u0438\u043A \u0438\u0437 \u043C\u0430\u0441\u0442\u0435\u0440\u0430 140 \u0434\u043D\u0435\u0439, \u0430 \u043D\u0435 AI-\u0440\u043E\u043B\u0438\u043A \u043F\u043E \u0422\u0417. \u0414\u043B\u044F AI-\u0440\u043E\u043B\u0438\u043A\u0430 \u0432\u043A\u043B\u044E\u0447\u0438\u0442\u0435 \u0433\u0430\u043B\u043A\u0443 \xAB\u0420\u0438\u0441\u043E\u0432\u0430\u0442\u044C \u043A\u0430\u0434\u0440\u044B Nano Banana\xBB.`);
        const board = buildAiStoryboard(spec, campaign, contractor, stillRun.hashes, stillRun.needKey, stillRun.failure, useLayout);
        const stage = board.find((node) => node.getPluginData("pack") === "motion");
        const shots = (stage ? stage.children : board).filter(
          (node) => nodeIsLive(node) && node.type === "FRAME" && node.getPluginData("pack") === "frame"
        );
        let layoutMaster = "";
        let placedPlate = false;
        let filmMaster = null;
        if (useLayout && masters.length > 0 && shots.length > 0) {
          filmMaster = chooseFilmMaster(masters);
          const master2 = filmMaster;
          if (master2) {
            layoutMaster = master2.name;
            for (const shot of shots) {
              if (!nodeIsLive(shot)) continue;
              try {
                placeKvMotion(shot, master2, Number(shot.getPluginData("shot")));
                if (!nodeIsLive(shot)) continue;
                shot.setPluginData("sourceMaster", master2.name);
                shot.setPluginData("hasArt", "1");
                placedPlate = true;
              } catch (error) {
                warnings.push(`\u041A\u0430\u0434\u0440 \u0440\u043E\u043B\u0438\u043A\u0430 \u0438\u0437 \xAB${master2.name}\xBB: ${error instanceof Error ? error.message : String(error)}`);
              }
            }
          }
        } else if (imageChoice && masters.length > 0) {
          filmMaster = chooseFilmMaster(masters);
        }
        const last = shots[shots.length - 1];
        if (last && !placedPlate && !imageChoice) {
          try {
            const placed = await placeClosingLogo(last);
            postLog(placed === "wordmark" ? "\u041D\u0430 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0435\u043C \u043A\u0430\u0434\u0440\u0435 \u0441\u043B\u043E\u0432\u043E \xABOzon \u0411\u0430\u043D\u043A\xBB \u0431\u0435\u0437 \u043D\u043E\u0432\u043E\u0433\u043E \u0437\u043D\u0430\u043A\u0430: \u0432 \u0444\u0430\u0439\u043B\u0435 \u043D\u0435\u0442 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0438 \u043B\u043E\u0433\u043E\u0442\u0438\u043F\u0430." : "\u041D\u0430 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0435\u043C \u043A\u0430\u0434\u0440\u0435 \u0441\u0442\u043E\u0438\u0442 \u043B\u043E\u0433\u043E\u0442\u0438\u043F \u0438\u0437 \u0444\u0430\u0439\u043B\u0430, \u043E\u0445\u0440\u0430\u043D\u043D\u043E\u0435 \u043F\u043E\u043B\u0435 \u0440\u0430\u0432\u043D\u043E \u0432\u044B\u0441\u043E\u0442\u0435 \u0437\u043D\u0430\u043A\u0430.");
          } catch (error) {
            warnings.push(`\u041B\u043E\u0433\u043E\u0442\u0438\u043F \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0435\u0433\u043E \u043A\u0430\u0434\u0440\u0430: ${error instanceof Error ? error.message : String(error)}`);
          }
        }
        if (!imageChoice && request.ai.seedance && !seedanceOnce) {
          seedanceOnce = true;
          seedancePlayback = await runSeedanceFilm(request.ai, stage, filmMaster, board, () => cancelled);
        }
        if (imageChoice && !imageOnce) {
          imageOnce = true;
          imageOutcome = await runFilmImages(request.ai, shots, filmMaster, board, () => cancelled);
          imagePlayback = imageOutcome.text;
        }
        let restoredMaster = false;
        if (!useLayout && imageOutcome && imageOutcome.failed && filmMaster && stage && masterMotionAfterGeneratorFailure(imageOutcome.text, imageOutcome.placed, film2.shots.length)) {
          const restored = restoreMasterMotion(stage, shots, filmMaster, board, imageOutcome.label);
          for (const error of restored.errors) warnings.push(`\u041A\u0430\u0434\u0440 \u0440\u043E\u043B\u0438\u043A\u0430 \u0438\u0437 \xAB${filmMaster.name}\xBB: ${error}`);
          if (restored.filled > 0) {
            restoredMaster = true;
            keptMasterAfterGenerator = {
              label: imageOutcome.label,
              failure: imageOutcome.text,
              placed: imageOutcome.placed,
              total: film2.shots.length
            };
            postLog(`\u041A\u0430\u0434\u0440 \xAB${AI_MOTION_FRAME}\xBB \u0441\u043E\u0431\u0440\u0430\u043D \u0438\u0437 \u0441\u043B\u043E\u0451\u0432 \u043C\u0430\u0441\u0442\u0435\u0440\u0430 \xAB${filmMaster.name}\xBB.`);
          }
        }
        if (last && nodeIsLive(last) && !placedPlate && imageChoice && !restoredMaster) {
          try {
            const placed = await placeClosingLogo(last);
            postLog(placed === "wordmark" ? "\u041D\u0430 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0435\u043C \u043A\u0430\u0434\u0440\u0435 \u0441\u043B\u043E\u0432\u043E \xABOzon \u0411\u0430\u043D\u043A\xBB \u0431\u0435\u0437 \u043D\u043E\u0432\u043E\u0433\u043E \u0437\u043D\u0430\u043A\u0430: \u0432 \u0444\u0430\u0439\u043B\u0435 \u043D\u0435\u0442 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0438 \u043B\u043E\u0433\u043E\u0442\u0438\u043F\u0430." : "\u041D\u0430 \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0435\u043C \u043A\u0430\u0434\u0440\u0435 \u0441\u0442\u043E\u0438\u0442 \u043B\u043E\u0433\u043E\u0442\u0438\u043F \u0438\u0437 \u0444\u0430\u0439\u043B\u0430, \u043E\u0445\u0440\u0430\u043D\u043D\u043E\u0435 \u043F\u043E\u043B\u0435 \u0440\u0430\u0432\u043D\u043E \u0432\u044B\u0441\u043E\u0442\u0435 \u0437\u043D\u0430\u043A\u0430.");
          } catch (error) {
            warnings.push(`\u041B\u043E\u0433\u043E\u0442\u0438\u043F \u043F\u043E\u0441\u043B\u0435\u0434\u043D\u0435\u0433\u043E \u043A\u0430\u0434\u0440\u0430: ${error instanceof Error ? error.message : String(error)}`);
          }
        }
        if (stage && shots.length > 0) filmRuns.push({ stage, shots });
        const list = (_a = grouped.get(spec.channel)) != null ? _a : [];
        list.push(...board);
        grouped.set(spec.channel, list);
        completed.push(spec.id);
        count += shots.length;
        figma.ui.postMessage({ type: "progress", done: completed.length, total: request.formats.length });
        const stillNote = imageChoice ? "" : stillRun.ready > 0 ? `, \u0441\u043B\u043E\u0438 Nano Banana: ${stillRun.ready} \u0438\u0437 ${film2.shots.length} \u0448\u043E\u0442\u043E\u0432` : useLayout ? `. \u041A\u0430\u0440\u0442\u0438\u043D\u043A\u0430 \u0438\u0437 \u043C\u0430\u043A\u0435\u0442\u0430${layoutMaster ? ` \xAB${layoutMaster}\xBB` : ""}, Nano Banana \u043D\u0435 \u0432\u044B\u0437\u044B\u0432\u0430\u043B\u0430\u0441\u044C` : "";
        postLog(`${label}: \u0440\u043E\u043B\u0438\u043A \u043D\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435 \xAB\u0420\u0435\u0441\u0430\u0439\u0437\u044B\xBB, ${shots.length} \u0448\u043E\u0442\u043E\u0432 \u0432 \u043A\u0430\u0434\u0440\u0435 \xAB${useLayout ? DOOH_MOTION_FRAME : AI_MOTION_FRAME}\xBB${stillNote}.`);
        if (stillRun.stopped) {
          warnings.push("\u041E\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u043E \u0434\u043E \u043A\u043E\u043D\u0446\u0430 \u0441\u043F\u0438\u0441\u043A\u0430.");
          break;
        }
        continue;
      }
      const master = chooseMaster(masters, spec.widthPx, spec.heightPx);
      if (!master) {
        warnings.push(`${label}: ${NO_CONTRACTOR_MASTERS}`);
        continue;
      }
      const art = plateHasArt(master);
      const seen = visualSize(master);
      const plan = outpaintPlan(seen.width, seen.height, spec.widthPx, spec.heightPx, request.ai.model);
      let imageHash = null;
      if (plan.needed && art && request.ai.enabled && !request.ai.apiKey && !notedKey) {
        notedKey = true;
        warnings.push("\u041A\u043B\u044E\u0447 Gemini \u043D\u0435 \u0443\u043A\u0430\u0437\u0430\u043D \u2014 \u0434\u0430\u043B\u0451\u043A\u0438\u0435 \u043F\u0440\u043E\u043F\u043E\u0440\u0446\u0438\u0438 \u0441\u043E\u0431\u0438\u0440\u0430\u044E\u0442\u0441\u044F \u0431\u0435\u0437 \u0434\u043E\u0440\u0438\u0441\u043E\u0432\u043A\u0438 \u0444\u043E\u043D\u0430.");
      }
      if (plan.needed && art && request.ai.enabled && request.ai.apiKey) {
        const key = `${master.id}|${plan.ratio}|${request.ai.size}|${request.ai.anchor}|${request.ai.keep ? 1 : 0}|${request.ai.extra}`;
        if (!cache2.has(key)) {
          postLog(`${label}: \u0434\u043E\u0440\u0438\u0441\u043E\u0432\u043A\u0430 \u0444\u043E\u043D\u0430 ${plan.ratio} \u0438\u0437 \xAB${master.name}\xBB\u2026`);
          try {
            const plate = await exportPlate(master);
            const out = await requestImage({ bytes: plate, ratio: plan.ratio, settings: request.ai });
            if (cancelled) {
              warnings.push("\u041E\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u043E \u0434\u043E \u043A\u043E\u043D\u0446\u0430 \u0441\u043F\u0438\u0441\u043A\u0430.");
              break;
            }
            cache2.set(key, figma.createImage(out).hash);
            painted += 1;
          } catch (error) {
            cache2.set(key, null);
            const text = error instanceof Error ? error.message : String(error);
            warnings.push(`${label}: ${text}. \u041A\u0430\u0434\u0440 \u0441\u043E\u0431\u0440\u0430\u043D \u0431\u0435\u0437 \u0434\u043E\u0440\u0438\u0441\u043E\u0432\u043A\u0438.`);
            postLog(`${label}: ${text}`);
          }
        }
        imageHash = (_b = cache2.get(key)) != null ? _b : null;
      }
      try {
        const frame = buildFrame(master, spec, campaign, contractor, imageHash, art, warnings);
        const list = (_c = grouped.get(spec.channel)) != null ? _c : [];
        list.push(frame);
        grouped.set(spec.channel, list);
        completed.push(spec.id);
        count += 1;
        figma.ui.postMessage({ type: "progress", done: completed.length, total: request.formats.length });
        postLog(`${label}: \u0433\u043E\u0442\u043E\u0432\u043E \u0438\u0437 \xAB${master.name}\xBB${imageHash ? " (\u0444\u043E\u043D \u043E\u0442 \u043C\u043E\u0434\u0435\u043B\u0438)" : ""}`);
      } catch (error) {
        warnings.push(`${spec.title}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
    page.setPluginData("formatIds", JSON.stringify(cancelled ? completed : request.formats.map((format) => format.id)));
    let cursorY = 0;
    const made = [];
    for (const channel of ["ooh", "dooh", "digital", "ai"]) {
      const frames = grouped.get(channel);
      if (!frames || frames.length === 0) continue;
      const section = figma.createSection();
      section.name = SECTION_TITLE[channel];
      section.setPluginData("pack", "section");
      page.appendChild(section);
      section.x = 0;
      section.y = cursorY;
      const height = layoutSection(section, frames);
      cursorY += height + 160;
      made.push(...frames);
    }
    let playHead = null;
    if (filmRuns.length > 0) {
      let motionOk = true;
      for (const run of filmRuns) {
        const motionError = applyFilmMotion(run.stage, run.shots);
        if (!motionError) {
          playHead = run.stage;
          continue;
        }
        motionOk = false;
        warnings.push(`\u0422\u0430\u0439\u043C\u043B\u0430\u0439\u043D Motion \u043D\u0435 \u0437\u0430\u043F\u0438\u0441\u0430\u043B\u0441\u044F: ${motionError}. \u041A\u0430\u0434\u0440\u044B \u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u044B \u043F\u0440\u043E\u0442\u043E\u0442\u0438\u043F\u043E\u043C.`);
        releaseFilmStage(run.stage, run.shots);
        const linkError = await linkFilmPrototype(run.shots);
        if (linkError) warnings.push(`\u0421\u0432\u044F\u0437\u0438 \u043F\u0440\u043E\u0442\u043E\u0442\u0438\u043F\u0430 \u043D\u0435 \u0432\u0441\u0442\u0430\u043B\u0438: ${linkError}. \u041A\u0430\u0434\u0440\u044B \u043D\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435 \xAB\u0420\u0435\u0441\u0430\u0439\u0437\u044B\xBB \u0443\u0436\u0435 \u043B\u0435\u0436\u0430\u0442 \u043F\u043E \u043F\u043E\u0440\u044F\u0434\u043A\u0443.`);
        const first = run.shots[0];
        playHead = first != null ? first : null;
        if (!first) continue;
        const startError = await markFilmStart(page, first);
        if (startError) warnings.push(`\u0421\u0442\u0430\u0440\u0442\u043E\u0432\u0430\u044F \u0442\u043E\u0447\u043A\u0430 Prototype \u043D\u0435 \u0432\u0441\u0442\u0430\u043B\u0430: ${startError}. ${AI_PROTOTYPE_GESTURE}`);
      }
      const film2 = filmStatus({
        missingKey: filmMissingKey,
        ready: filmReadyShots,
        total: filmFor(layoutFilm).shots.length,
        failure: filmFailure,
        motionOk,
        layout: layoutFilm
      });
      if (keptMasterAfterGenerator) {
        playback = masterLayoutAfterGeneratorStatus(__spreadProps(__spreadValues({}, keptMasterAfterGenerator), { motionOk }));
        gesture = film2.gesture;
      } else if (imagePlayback) {
        playback = imagePlayback.includes(film2.gesture) ? imagePlayback : `${imagePlayback} ${film2.gesture}`;
        gesture = film2.gesture;
      } else if (seedancePlayback) {
        playback = seedancePlayback.includes(film2.gesture) ? seedancePlayback : `${seedancePlayback} ${film2.gesture}`;
        gesture = film2.gesture;
      } else {
        playback = film2.playback;
        gesture = film2.gesture;
      }
      if (motionOk) playHead = filmRuns[0].stage;
    }
    const doohFrames = (_d = grouped.get("dooh")) != null ? _d : [];
    let held = 0;
    let holdError = "";
    for (const frame of doohFrames) {
      if (frame.removed) continue;
      const sec = Number(frame.getPluginData("durationSec"));
      if (!(sec > 0)) continue;
      const error = applyHoldTimeline(frame, sec);
      if (error) holdError = error;
      else held += 1;
    }
    if (holdError) warnings.push(`\u0422\u0430\u0439\u043C\u043B\u0430\u0439\u043D Motion \u043D\u0430 \u043A\u0430\u0434\u0440\u0435 DOOH \u043D\u0435 \u0437\u0430\u043F\u0438\u0441\u0430\u043B\u0441\u044F: ${holdError}`);
    else if (held > 0) postLog(`DOOH: ${held} \u043A\u0430\u0434\u0440\u043E\u0432 \u043D\u0430 \u0442\u0430\u0439\u043C\u043B\u0430\u0439\u043D\u0435 Motion. \u0412\u044B\u0434\u0435\u043B\u0438\u0442\u0435 \u043A\u0430\u0434\u0440 \u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 Play \u2014 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0430 \u0434\u0435\u0440\u0436\u0438\u0442\u0441\u044F \u0432\u0441\u044E \u0434\u043B\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C \u0440\u043E\u043B\u0438\u043A\u0430.`);
    if (made.length > 0) {
      const visible = made.filter((node) => !node.removed);
      const focus = playHead && !playHead.removed ? [playHead] : visible;
      if (focus.length > 0) figma.currentPage.selection = focus;
      if (visible.length > 0) figma.viewport.scrollAndZoomIntoView(visible);
    }
    const notes = warnings.filter((text) => isLimitationNotice(text));
    return { count, warnings: countedRemarks(warnings), notes, painted, source, playback, gesture };
  }
  function chooseMaster(masters, width, height) {
    const seen = masters.filter((node) => nodeIsLive(node) && !isPreviousPackNode(node)).map((node) => __spreadValues({ node }, visualSize(node))).filter((item) => item.width > 0 && item.height > 0);
    if (seen.length === 0) return null;
    const composition = compositionOf(width, height);
    const wantPortrait = composition === "stack";
    const family = seen.filter((item) => item.height > item.width === wantPortrait);
    return pickMaster(family.length > 0 ? family : seen, width, height).node;
  }
  function chooseFilmMaster(masters) {
    var _a;
    const live = masters.filter((node) => nodeIsLive(node) && !isPreviousPackNode(node));
    const index = filmMasterPick(live.map((node) => {
      const seen = visualSize(node);
      return { name: node.name, width: seen.width, height: seen.height };
    }));
    return index >= 0 ? (_a = live[index]) != null ? _a : null : null;
  }
  async function dropStaleMasters(list) {
    const ids = [];
    const looked = /* @__PURE__ */ new Map();
    const flags = /* @__PURE__ */ new Map();
    for (const node of list) {
      if (!nodeIsLive(node)) continue;
      const id = node.id;
      ids.push(id);
      const again = await figma.getNodeByIdAsync(id);
      if (!again || again.type === "DOCUMENT" || again.type === "PAGE" || !isMasterNode(again)) {
        flags.set(id, null);
        continue;
      }
      flags.set(id, again.removed ? { removed: true } : { removed: false, packed: isPreviousPackNode(again) });
      if (!again.removed) looked.set(id, again);
    }
    const kept = [];
    for (const id of keepLiveIds(ids, flags)) {
      const node = looked.get(id);
      if (node && isMasterNode(node) && nodeIsLive(node)) kept.push(node);
    }
    return kept;
  }
  function withDisclaimer(format, overrides) {
    var _a;
    const disclaimer = (_a = overrides[format.id]) != null ? _a : format.disclaimer;
    return disclaimer === format.disclaimer ? format : __spreadProps(__spreadValues({}, format), { disclaimer });
  }
  async function ensurePage() {
    const existing = figma.root.children.find((page2) => page2.type === "PAGE" && page2.name === PAGE_NAME);
    const page = existing != null ? existing : figma.createPage();
    page.name = PAGE_NAME;
    await page.loadAsync();
    await figma.setCurrentPageAsync(page);
    return page;
  }
  function clearPack(page) {
    for (const child of [...page.children]) {
      if (child.getPluginData("pack")) child.remove();
    }
  }
  var KV_FALLBACK_ROLES = ["backdrop", "card", "coins", "spiral"];
  function placeKvMotion(shot, master, shotIndex) {
    if (!nodeIsLive(shot) || !nodeIsLive(master)) return;
    const plate = prepareFilmPlate(master);
    if (!nodeIsLive(plate) || !nodeIsLive(shot)) {
      if (nodeIsLive(plate)) plate.remove();
      return;
    }
    const clip = shot.clipsContent;
    shot.clipsContent = false;
    shot.appendChild(plate);
    fitFilmPlate(plate, shot);
    plate.name = master.name;
    if (!nodeIsLive(plate) || !nodeIsLive(shot)) {
      shot.clipsContent = clip;
      return;
    }
    shot.insertChild(0, plate);
    const found = collectKvLayers(plate);
    if (found.length === 0) {
      if (nodeIsLive(plate)) plate.setPluginData("anim", `kv-${shotIndex}-poster`);
      fadeHeadlineOnEntrance(shot, shotIndex);
      fitFilmPlate(plate, shot);
      shot.clipsContent = clip;
      return;
    }
    const used = /* @__PURE__ */ new Set();
    for (const item of found) {
      if (!nodeIsLive(item.node) || !nodeIsLive(shot)) continue;
      try {
        shot.appendChild(item.node);
        applyKvPose(item.node, shot, kvMotionPlace(shotIndex, item.role));
        if (!nodeIsLive(item.node)) continue;
        item.node.setPluginData("anim", `kv-${shotIndex}-${item.role}`);
        used.add(item.role);
      } catch (e) {
      }
    }
    if (!used.has("backdrop") && nodeIsLive(plate) && nodeIsLive(shot)) {
      if (nodeIsLive(plate)) plate.setPluginData("anim", `kv-${shotIndex}-poster`);
    }
    fadeHeadlineOnEntrance(shot, shotIndex);
    fitFilmPlate(plate, shot);
    if (nodeIsLive(shot)) shot.clipsContent = clip;
  }
  function prepareFilmPlate(master) {
    const raw = duplicate(master);
    if (!nodeIsLive(raw)) throw new Error("\u041C\u0430\u0441\u0442\u0435\u0440 \u0443\u0436\u0435 \u0441\u043D\u044F\u0442");
    figma.currentPage.appendChild(raw);
    const total = canvasRotation(master);
    let own = 0;
    try {
      if ("rotation" in raw && nodeIsLive(raw)) own = raw.rotation;
    } catch (e) {
      own = 0;
    }
    if (nodeIsLive(raw) && Math.abs(total) >= 0.01 && Math.abs(total - own) > 0.5) {
      try {
        raw.rotation = total;
      } catch (e) {
      }
    }
    return prepareCopy(raw);
  }
  function fitFilmPlate(plate, shot) {
    if (!nodeIsLive(plate) || !nodeIsLive(shot)) return;
    const seen = visualSize(plate);
    const width = seen.width > 0 ? seen.width : plate.width;
    const height = seen.height > 0 ? seen.height : plate.height;
    const placed = placeFilmPlate(width, height, shot.width, shot.height);
    if (placed.k > 0 && Number.isFinite(placed.k) && Math.abs(placed.k - 1) > 5e-4) plate.rescale(placed.k);
    if (!nodeIsLive(plate) || !nodeIsLive(shot)) return;
    moveBoxTo(plate, shot, placed.x, placed.y);
  }
  function fadeHeadlineOnEntrance(shot, shotIndex) {
    if (shotIndex !== 1 || !nodeIsLive(shot)) return;
    const texts = shot.findAll((node) => nodeIsLive(node) && node.type === "TEXT" && roleFromName(node.name) === "headline");
    for (const node of texts) {
      if (!nodeIsLive(node) || !("opacity" in node)) continue;
      node.opacity = 0;
      node.setPluginData("anim", "kv-1-headline");
    }
  }
  function collectKvLayers(root) {
    const named = [];
    const walk2 = (node, isRoot) => {
      if (!nodeIsLive(node)) return;
      const kids2 = "children" in node ? [...node.children] : null;
      if (!kids2) {
        const role2 = isRoot ? null : kvLayerRole(node.name);
        if (role2) named.push({ role: role2, node });
        return;
      }
      const role = isRoot ? null : kvLayerRole(node.name);
      const childHasRole = kids2.some((child) => nodeIsLive(child) && kvLayerRole(child.name));
      if (role && !childHasRole) {
        named.push({ role, node });
        return;
      }
      for (const child of kids2) {
        if (!nodeIsLive(child)) continue;
        walk2(child, false);
      }
    };
    walk2(root, true);
    if (named.length > 0) return named.filter((item) => nodeIsLive(item.node));
    const kids = root.children.filter((child) => nodeIsLive(child) && child.visible && child.type !== "TEXT" && roleFromName(child.name) !== "logo" && roleFromName(child.name) !== "headline" && roleFromName(child.name) !== "disclaimer");
    const sorted = [...kids].sort((a, b) => b.width * b.height - a.width * a.height);
    return sorted.slice(0, KV_FALLBACK_ROLES.length).map((node, index) => ({
      role: KV_FALLBACK_ROLES[index],
      node
    }));
  }
  function applyKvPose(node, shot, pose) {
    if (!nodeIsLive(node) || !nodeIsLive(shot)) return;
    try {
      if (pose.scale > 0 && Math.abs(pose.scale - 1) > 0.015) scaleLayer(node, pose.scale);
      if (!nodeIsLive(node) || !nodeIsLive(shot)) return;
      const box = boxOf(node, shot);
      moveBoxTo(node, shot, pose.cx * shot.width - box.w / 2, pose.cy * shot.height - box.h / 2);
      if (!nodeIsLive(node)) return;
      node.setPluginData("kvScale", String(pose.scale));
      node.setPluginData("kvCx", String(pose.cx));
      node.setPluginData("kvCy", String(pose.cy));
    } catch (e) {
    }
  }
  async function runFilmImages(settings, shots, master, board, isCancelled) {
    const choice = filmImageChoice(settings);
    if (!choice) return { text: "", placed: 0, failed: false, label: "" };
    const spec = FILM_IMAGE_MODELS[choice];
    const stop = (text) => ({ text, placed: 0, failed: true, label: spec.label });
    if (!settings.apiKey.trim()) {
      return stop(`${spec.label} \u043D\u0435 \u0432\u044B\u0437\u044B\u0432\u0430\u043B\u0441\u044F: \u043A\u043B\u044E\u0447 \u043F\u0443\u0441\u0442\u043E\u0439. \u0417\u0430\u043F\u0440\u043E\u0441 \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D. Nano Banana \u0438 Seedance \u043D\u0435 \u0432\u044B\u0437\u044B\u0432\u0430\u043B\u0438\u0441\u044C.`);
    }
    if (!seedanceApiRoot(settings)) {
      return stop(`${spec.label} \u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \u043D\u0430 OpenRouter. \u0412\u0441\u0442\u0430\u0432\u044C\u0442\u0435 \u043A\u043B\u044E\u0447 \u0441 openrouter.ai (\u043E\u043D \u043D\u0430\u0447\u0438\u043D\u0430\u0435\u0442\u0441\u044F \u0441 sk-or-) \u0432 \u043F\u043E\u043B\u0435 \xAB\u041A\u043B\u044E\u0447 Gemini\xBB. \u0417\u0430\u043F\u0440\u043E\u0441 \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D. Nano Banana \u0438 Seedance \u043D\u0435 \u0432\u044B\u0437\u044B\u0432\u0430\u043B\u0438\u0441\u044C.`);
    }
    let referenced = false;
    let imageBase64 = "";
    if (spec.reference && master && !isCancelled()) {
      try {
        const still = await exportMasterStill(master);
        if (still.length > 0) {
          imageBase64 = figma.base64Encode(still);
          referenced = true;
        }
      } catch (error) {
        postLog(`${spec.label}: \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0443 \u043C\u0430\u0441\u0442\u0435\u0440\u0430 \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u0438\u043B\u043E\u0436\u0438\u0442\u044C (${describeThrown(error)}). \u0423\u0439\u0434\u0451\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u0440\u043E\u043C\u043F\u0442 \u0448\u043E\u0442\u0430.`);
      }
    }
    if (!spec.reference) {
      postLog(`${spec.label}: \u0443 \u043C\u043E\u0434\u0435\u043B\u0438 \u043D\u0430 OpenRouter \u043D\u0435\u0442 \u0432\u0445\u043E\u0434\u0430 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0438, \u0440\u0435\u0444\u0435\u0440\u0435\u043D\u0441 KV \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F.`);
    } else if (!referenced) {
      postLog(`${spec.label}: \u0440\u0435\u0444\u0435\u0440\u0435\u043D\u0441 \u043C\u0430\u0441\u0442\u0435\u0440\u0430 \u043D\u0435 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D, \u0443\u0448\u0451\u043B \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u0440\u043E\u043C\u043F\u0442 \u0448\u043E\u0442\u0430.`);
    }
    const total = AI_FILM.shots.length;
    const sent = filmImageSentStatus(choice, referenced);
    postLog(sent);
    let ready = 0;
    let failure = "";
    for (const shot of AI_FILM.shots) {
      if (isCancelled()) {
        failure = "\u0421\u0431\u043E\u0440\u043A\u0430 \u043E\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0430. \u041E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0435 \u043A\u0430\u0434\u0440\u044B \u043D\u0435 \u0437\u0430\u043F\u0440\u043E\u0448\u0435\u043D\u044B.";
        break;
      }
      const frame = shots.find((node) => node.getPluginData("shot") === String(shot.index));
      if (!frame) continue;
      postLog(`${spec.label}: \u0448\u043E\u0442 ${shot.index} \u0438\u0437 ${total}.`);
      try {
        const bytes = await fetchFilmImage(settings, fullPrompt(shot), imageBase64, postLog, isCancelled);
        placeFilmImage(frame, bytes, spec.label);
        ready += 1;
      } catch (error) {
        failure = describeThrown(error);
        break;
      }
    }
    if (ready > 0) noteFilmImagesOnList(board, `${sent} \u041A\u0430\u0434\u0440\u043E\u0432 ${ready} \u0438\u0437 ${total}.`);
    if (failure) return { text: failure, placed: ready, failed: true, label: spec.label };
    return {
      text: `${sent} \u041A\u0430\u0434\u0440\u043E\u0432 ${ready} \u0438\u0437 ${total}. Nano Banana \u0438 Seedance \u043D\u0435 \u0432\u044B\u0437\u044B\u0432\u0430\u043B\u0438\u0441\u044C.`,
      placed: ready,
      failed: false,
      label: spec.label
    };
  }
  function restoreMasterMotion(stage, shots, master, board, generatorLabel) {
    const errors = [];
    const live = shots.filter((shot) => nodeIsLive(shot));
    const open = live.filter((shot) => !shotHasGeneratorImage(shot, generatorLabel));
    if (open.length === 0 || !nodeIsLive(master) || !nodeIsLive(stage)) return { filled: 0, errors };
    if (open.length === live.length) clearStageCues(stage);
    let filled = 0;
    for (const shot of open) {
      if (!nodeIsLive(shot) || !nodeIsLive(master)) continue;
      try {
        clearFallbackChrome(shot);
        placeKvMotion(shot, master, Number(shot.getPluginData("shot")));
        if (!nodeIsLive(shot)) continue;
        const landed = shot.children.some((child) => nodeIsLive(child) && (child.name === master.name || child.getPluginData("anim").startsWith("kv-")));
        if (!landed) continue;
        shot.setPluginData("sourceMaster", master.name);
        shot.setPluginData("hasArt", "1");
        filled += 1;
      } catch (error) {
        errors.push(error instanceof Error ? error.message : String(error));
      }
    }
    if (filled > 0 && open.length === live.length) rewriteShotListAsMaster(board);
    else if (filled > 0) appendShotList(board, "\u041F\u0443\u0441\u0442\u044B\u0435 \u0448\u043E\u0442\u044B \u0441\u043E\u0431\u0440\u0430\u043D\u044B \u0438\u0437 \u0441\u043B\u043E\u0451\u0432 \u043C\u0430\u0441\u0442\u0435\u0440\u0430.");
    return { filled, errors };
  }
  function shotHasGeneratorImage(shot, label) {
    if (!label || !nodeIsLive(shot)) return false;
    if (shot.getPluginData("sourceMaster") === label) return true;
    return shot.children.some((child) => nodeIsLive(child) && child.name === label);
  }
  function clearFallbackChrome(shot) {
    for (const child of [...shot.children]) {
      if (!nodeIsLive(child)) continue;
      const anim = child.getPluginData("anim");
      if (child.name === "still-status" || child.name === "\u043B\u043E\u0433\u043E\u0442\u0438\u043F" || child.name === AI_WORDMARK || anim === "logo") child.remove();
    }
    if (shot.getPluginData("logo")) shot.setPluginData("logo", "");
  }
  function clearStageCues(stage) {
    for (const child of [...stage.children]) {
      if (!nodeIsLive(child)) continue;
      const anim = child.getPluginData("anim");
      if (child.name === "subtitle-bar" || anim.startsWith("cue-")) child.remove();
    }
  }
  function rewriteShotListAsMaster(board) {
    const list = board.find((node) => node.getPluginData("pack") === "shotlist");
    if (!list) return;
    const text = list.findOne((node) => node.type === "TEXT" && node.name === "shot-list");
    if (!text || text.type !== "TEXT") return;
    const file = list.getPluginData("deliveryFile") || "1080x1920_\u0440\u043E\u043B\u0438\u043A.mp4";
    try {
      text.characters = shotListText(file, DOOH_FILM, false, true);
    } catch (e) {
    }
  }
  function appendShotList(board, line) {
    const list = board.find((node) => node.getPluginData("pack") === "shotlist");
    if (!list) return;
    const text = list.findOne((node) => node.type === "TEXT" && node.name === "shot-list");
    if (!text || text.type !== "TEXT") return;
    try {
      text.characters = `${text.characters}
${line}`;
    } catch (e) {
    }
  }
  function placeFilmImage(shot, bytes, label) {
    const hash = figma.createImage(bytes).hash;
    const rect = figma.createRectangle();
    rect.name = label;
    rect.resize(shot.width, shot.height);
    rect.fills = [{ type: "IMAGE", imageHash: hash, scaleMode: "FIT" }];
    shot.insertChild(0, rect);
    rect.x = 0;
    rect.y = 0;
    const note = shot.findOne((node) => node.name === "still-status");
    if (note) note.remove();
    shot.setPluginData("hasArt", "1");
    shot.setPluginData("sourceMaster", label);
  }
  function noteFilmImagesOnList(board, line) {
    const list = board.find((node) => node.getPluginData("pack") === "shotlist");
    if (!list) return;
    const text = list.findOne((node) => node.type === "TEXT" && node.name === "shot-list");
    if (!text || text.type !== "TEXT") return;
    try {
      text.characters = `${text.characters}
${line} Nano Banana \u0438 Seedance \u043D\u0435 \u0432\u044B\u0437\u044B\u0432\u0430\u043B\u0438\u0441\u044C.`;
    } catch (e) {
    }
  }
  async function runSeedanceFilm(settings, stage, master, board, isCancelled) {
    if (!stage) return "Seedance \u043D\u0435 \u0432\u044B\u0437\u044B\u0432\u0430\u043B\u0441\u044F: \u043A\u0430\u0434\u0440 \u0440\u043E\u043B\u0438\u043A\u0430 \u043D\u0435 \u0441\u043E\u0431\u0440\u0430\u043D. \u0417\u0430\u043F\u0440\u043E\u0441 \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D.";
    if (!requestsSeedance(settings)) {
      return "\u0413\u0430\u043B\u043A\u0430 \xAB\u0421\u043E\u0431\u0440\u0430\u0442\u044C \u0440\u043E\u043B\u0438\u043A \u0432 Seedance\xBB \u0432\u043A\u043B\u044E\u0447\u0435\u043D\u0430, \u043D\u043E \u043A\u043B\u044E\u0447 \u043F\u0443\u0441\u0442\u043E\u0439. \u0417\u0430\u043F\u0440\u043E\u0441 \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D. \u0420\u043E\u043B\u0438\u043A \u0441\u043E\u0431\u0440\u0430\u043D \u0438\u0437 \u043C\u0430\u043A\u0435\u0442\u0430, Nano Banana \u043D\u0435 \u0432\u044B\u0437\u044B\u0432\u0430\u043B\u0430\u0441\u044C.";
    }
    if (!seedanceApiRoot(settings)) {
      return "Seedance \u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \u043D\u0430 OpenRouter. \u0412\u0441\u0442\u0430\u0432\u044C\u0442\u0435 \u043A\u043B\u044E\u0447 \u0441 openrouter.ai (\u043E\u043D \u043D\u0430\u0447\u0438\u043D\u0430\u0435\u0442\u0441\u044F \u0441 sk-or-) \u0432 \u043F\u043E\u043B\u0435 \xAB\u041A\u043B\u044E\u0447 Gemini\xBB. \u0417\u0430\u043F\u0440\u043E\u0441 \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D.";
    }
    if (!master) return "Seedance \u043D\u0435 \u0432\u044B\u0437\u044B\u0432\u0430\u043B\u0441\u044F: \u0432 \u0444\u0430\u0439\u043B\u0435 \u043D\u0435\u0442 \u043C\u0430\u0441\u0442\u0435\u0440\u0430 KV_Trail1. \u0417\u0430\u043F\u0440\u043E\u0441 \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D.";
    if (isCancelled()) return "\u0421\u0431\u043E\u0440\u043A\u0430 \u043E\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0430. \u0417\u0430\u043F\u0440\u043E\u0441 \u0432 Seedance \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D.";
    try {
      const still = await exportMasterStill(master);
      if (still.length === 0) return "Seedance \u043D\u0435 \u0432\u044B\u0437\u044B\u0432\u0430\u043B\u0441\u044F: \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0430 \u043C\u0430\u0441\u0442\u0435\u0440\u0430 \u043F\u0443\u0441\u0442\u0430\u044F. \u0417\u0430\u043F\u0440\u043E\u0441 \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D.";
      const bytes = await fetchSeedanceVideo(settings, figma.base64Encode(still), postLog, isCancelled);
      const problem = await placeSeedanceVideo(stage, bytes);
      if (problem) return seedanceNotInsertedStatus(problem);
      noteSeedanceOnList(board);
      return seedancePlacedStatus();
    } catch (error) {
      return describeThrown(error);
    }
  }
  async function placeSeedanceVideo(stage, bytes) {
    if (!isMp42(bytes)) return "\u043E\u0442\u0432\u0435\u0442 \u043F\u0440\u0438\u0448\u0451\u043B \u0431\u0435\u0437 \u0444\u0430\u0439\u043B\u0430 MP4";
    let video;
    try {
      video = await figma.createVideoAsync(bytes);
    } catch (error) {
      return describeThrown(error) || "Figma \u043D\u0435 \u043F\u0440\u0438\u043D\u044F\u043B\u0430 \u0432\u0438\u0434\u0435\u043E";
    }
    const rect = figma.createRectangle();
    try {
      rect.name = "Seedance";
      rect.resize(stage.width, stage.height);
      rect.fills = [{ type: "VIDEO", scaleMode: "FIT", videoHash: video.hash }];
      rect.setPluginData("pack", "seedance");
      const bars = stage.children.filter((child) => child.name === "subtitle-bar");
      const index = bars.length > 0 ? stage.children.indexOf(bars[0]) : stage.children.length;
      stage.insertChild(Math.max(0, index), rect);
      rect.x = 0;
      rect.y = 0;
      stage.setPluginData("seedance", "1");
    } catch (error) {
      if (!rect.removed) rect.remove();
      return describeThrown(error) || "Figma \u043D\u0435 \u043F\u0440\u0438\u043D\u044F\u043B\u0430 \u0437\u0430\u043B\u0438\u0432\u043A\u0443 \u0432\u0438\u0434\u0435\u043E";
    }
    return "";
  }
  function isMp42(bytes) {
    return bytes.length >= 12 && bytes[4] === 102 && bytes[5] === 116 && bytes[6] === 121 && bytes[7] === 112;
  }
  function noteSeedanceOnList(board) {
    const list = board.find((node) => node.getPluginData("pack") === "shotlist");
    if (!list) return;
    const text = list.findOne((node) => node.type === "TEXT" && node.name === "shot-list");
    if (!text || text.type !== "TEXT") return;
    try {
      text.characters = `${text.characters}
Seedance: \u0441\u043B\u043E\u0439 \xABSeedance\xBB \u2014 \u0437\u0430\u043B\u0438\u0432\u043A\u0430 Video \u0432 \u043A\u0430\u0434\u0440\u0435, \u043D\u0435 \u0444\u0430\u0439\u043B MP4. Nano Banana \u043D\u0435 \u0432\u044B\u0437\u044B\u0432\u0430\u043B\u0430\u0441\u044C.`;
    } catch (e) {
    }
  }
  function duplicate(master) {
    if (!nodeIsLive(master)) throw new Error("\u041C\u0430\u0441\u0442\u0435\u0440 \u0443\u0436\u0435 \u0441\u043D\u044F\u0442");
    if (master.type === "COMPONENT") return master.createInstance().detachInstance();
    if (master.type === "INSTANCE") return master.clone().detachInstance();
    return master.clone();
  }
  function hasImage(node) {
    if (!nodeIsLive(node)) return false;
    if ("fills" in node && Array.isArray(node.fills)) {
      if (node.fills.some((paint) => paint.type === "IMAGE" && paint.visible !== false)) return true;
    }
    if ("children" in node) return node.children.some((child) => nodeIsLive(child) && hasImage(child));
    return false;
  }
  function facts(node, masterW, masterH) {
    return {
      name: node.name,
      type: node.type,
      x: node.x,
      y: node.y,
      w: node.width,
      h: node.height,
      hasImage: hasImage(node),
      masterW,
      masterH
    };
  }
  function carriesOfferImage(master) {
    const visit = (node) => {
      if (!nodeIsLive(node)) return false;
      if (isProtectedVisual(node.name) && hasImage(node)) return true;
      if ("children" in node) return node.children.some((child) => visit(child));
      return false;
    };
    return visit(master);
  }
  function plateHasArt(master) {
    if (!nodeIsLive(master)) return false;
    if ("fills" in master && Array.isArray(master.fills)) {
      if (master.fills.some((paint) => paint.type === "IMAGE" && paint.visible !== false)) return true;
    }
    return master.children.some((child) => nodeIsLive(child) && isPlate(facts(child, master.width, master.height)) && hasImage(child));
  }
  async function exportMasterStill(master) {
    if (!nodeIsLive(master)) return new Uint8Array();
    const raw = duplicate(master);
    figma.currentPage.appendChild(raw);
    raw.x = -2e5;
    raw.y = -2e5;
    const copy = prepareCopy(raw);
    if (!nodeIsLive(copy)) return new Uint8Array();
    try {
      const long = Math.max(copy.width, copy.height);
      const edge = Math.max(1, Math.min(1280, Math.round(long)));
      const wide = copy.width >= copy.height;
      return await copy.exportAsync({
        format: "JPG",
        constraint: { type: wide ? "WIDTH" : "HEIGHT", value: edge }
      });
    } finally {
      if (nodeIsLive(copy)) copy.remove();
    }
  }
  async function exportPlate(master) {
    if (!nodeIsLive(master)) return new Uint8Array();
    const raw = duplicate(master);
    figma.currentPage.appendChild(raw);
    raw.x = -2e5;
    raw.y = -2e5;
    const copy = prepareCopy(raw);
    if (!nodeIsLive(copy)) return new Uint8Array();
    try {
      for (const child of [...copy.children]) {
        if (!nodeIsLive(child)) continue;
        if (!isPlate(facts(child, copy.width, copy.height))) child.remove();
      }
      stripProtected(copy);
      const wide = copy.width >= copy.height;
      const edge = Math.max(1, Math.min(2048, Math.round(wide ? copy.width : copy.height)));
      return await copy.exportAsync({
        format: "PNG",
        constraint: { type: wide ? "WIDTH" : "HEIGHT", value: edge }
      });
    } finally {
      if (nodeIsLive(copy)) copy.remove();
    }
  }
  function buildFrame(master, format, campaign, contractor, imageHash, art, warnings) {
    var _a;
    const files = filesFor(format, campaign, contractor);
    if (!nodeIsLive(master)) throw new Error("\u041C\u0430\u0441\u0442\u0435\u0440 \u0443\u0436\u0435 \u0441\u043D\u044F\u0442");
    const raw = duplicate(master);
    figma.currentPage.appendChild(raw);
    const frame = prepareCopy(raw);
    try {
      replaceMissingFonts(frame);
      collapseDoubleSpaces(frame);
      const masterW = frame.width;
      const masterH = frame.height;
      const items = frame.children.filter((child) => nodeIsLive(child)).map((child) => {
        const box = boxOf(child, frame);
        const layer = __spreadProps(__spreadValues({}, facts(child, masterW, masterH)), { x: box.x, y: box.y, w: box.w, h: box.h });
        return {
          node: child,
          box,
          plate: isPlate(layer),
          stretch: shouldStretch(layer),
          role: roleOf(child.name, box, { w: masterW, h: masterH }, child.type, hasImage(child))
        };
      });
      if (frame.layoutMode !== "NONE") frame.layoutMode = "NONE";
      frame.resizeWithoutConstraints(format.widthPx, format.heightPx);
      frame.clipsContent = true;
      frame.name = layerNameFor(files);
      frame.setPluginData("pack", "frame");
      frame.setPluginData("formatId", format.id);
      const reflow = needsReflow(masterW, masterH, format.widthPx, format.heightPx);
      frame.setPluginData("mode", imageHash ? "adapt-ai" : reflow ? "design" : "adapt");
      frame.setPluginData("sourceMaster", master.name);
      frame.setPluginData("hasArt", art || imageHash || carriesOfferImage(master) ? "1" : "0");
      const insets = safeInsets(format.widthPx, format.heightPx, format);
      frame.setPluginData("layerName", frame.name);
      if (format.channel === "dooh" && format.durationSec && format.durationSec > 0) {
        frame.setPluginData("durationSec", String(format.durationSec));
      }
      frame.setPluginData("spec", JSON.stringify({
        id: format.id,
        channel: format.channel,
        title: format.title,
        widthPx: format.widthPx,
        heightPx: format.heightPx,
        safePx: format.safePx,
        safeTop: insets.top,
        safeRight: insets.right,
        safeBottom: insets.bottom,
        safeLeft: insets.left,
        disclaimer: format.disclaimer,
        sizeLabel: format.sizeLabel,
        maxTextShare: format.maxTextShare,
        ageMark: drawsAgeMark(format),
        legalLetterPx: format.legalLetterPx,
        ageDigitPx: format.ageDigitPx
      }));
      frame.exportSettings = [{ format: exportKind(format), contentsOnly: true, suffix: "" }];
      const pending2 = [];
      for (const item of items) {
        try {
          if (item.role === "disclaimer") {
            item.node.remove();
            continue;
          }
          if (imageHash && item.plate) {
            item.node.remove();
            continue;
          }
          if (item.stretch && "resize" in item.node) {
            item.node.resize(Math.max(1, item.box.w / masterW * format.widthPx), Math.max(1, item.box.h / masterH * format.heightPx));
            moveBoxTo(item.node, frame, item.box.x / masterW * format.widthPx, item.box.y / masterH * format.heightPx);
            if (item.plate) item.node.setPluginData("plate", "1");
            const slot = (_a = item.role) != null ? _a : hasImage(item.node) ? "visual" : "bg";
            if (slot) tag(item.node, slot, item.node.width, item.node.height);
            continue;
          }
          pending2.push(item);
        } catch (error) {
          warnings.push(`${format.title}: \u0441\u043B\u043E\u0439 \xAB${item.node.name}\xBB \u043D\u0435 \u0441\u0434\u0432\u0438\u043D\u0443\u043B\u0441\u044F (${error instanceof Error ? error.message : String(error)})`);
        }
      }
      const photo = Boolean(imageHash);
      if (imageHash) {
        frame.fills = [{ type: "IMAGE", imageHash, scaleMode: "FILL" }];
      }
      hideNestedDisclaimer(frame);
      const age = drawsAgeMark(format) ? createAgeMark(format, photo) : null;
      if (reflow) composeFrame(frame, format, pending2, age, photo, masterW, masterH, warnings);
      else adaptFrame(frame, format, pending2, age, photo, masterW, masterH, warnings);
      if (format.maxTextShare && format.maxTextShare > 0) keepTextShare(frame, format.maxTextShare);
      polishFrame(frame, format);
      addGuide(frame, format);
      return frame;
    } catch (error) {
      frame.remove();
      throw error;
    }
  }
  var TEXT_ROLES = ["headline", "subhead", "cta"];
  function composeFrame(frame, format, pending2, age, photo, masterW, masterH, warnings) {
    var _a, _b, _c, _d;
    const W = format.widthPx;
    const H = format.heightPx;
    const logos = pending2.filter((item) => item.role === "logo" && !isLogoMark(item.node.name));
    const marks = pending2.filter((item) => item.role === "logo" && isLogoMark(item.node.name));
    const logoBlock = logos.length > 0 ? unionBox(logos.map((item) => item.box)) : null;
    const logoAspect = logoBlock ? logoBlock.w / logoBlock.h : 4;
    const logoStacked = largestIsStacked(logos.map((item) => item.box));
    frame.setPluginData("logoAspect", String(logoAspect));
    frame.setPluginData("logoStacked", logoStacked ? "1" : "0");
    const plan = planFrame({
      width: W,
      height: H,
      safePx: format.safePx,
      logoAspect,
      stackedLogo: logoStacked,
      ageW: (_a = age == null ? void 0 : age.width) != null ? _a : 0,
      ageH: (_b = age == null ? void 0 : age.height) != null ? _b : 0,
      legal: format.disclaimer === "required",
      textShare: format.maxTextShare,
      insets: customInsets(format),
      legalFontPx: legalFloorOf(format),
      legalChars: disclaimerText(format.channel).length
    }, (_c = format.disclaimerMinPx) != null ? _c : 0);
    frame.setPluginData("composition", plan.composition);
    const limits = typeLimits(W, H, plan.composition);
    const settled = /* @__PURE__ */ new Set();
    const fail = (item, error) => {
      warnings.push(`${format.title}: \u0441\u043B\u043E\u0439 \xAB${item.node.name}\xBB \u043D\u0435 \u0441\u0434\u0432\u0438\u043D\u0443\u043B\u0441\u044F (${error instanceof Error ? error.message : String(error)})`);
    };
    if (logos.length > 0) {
      const fitted = placeLogoCluster(logos.map((item) => item.box), plan.logo, W);
      logos.forEach((item, index) => {
        try {
          placeScaled(item, frame, fitted[index]);
          tag(item.node, "logo", item.node.width, item.node.height);
          settled.add(item.node);
        } catch (error) {
          fail(item, error);
        }
      });
    }
    for (const item of marks) {
      try {
        item.node.visible = false;
        settled.add(item.node);
      } catch (error) {
        fail(item, error);
      }
    }
    if (age) {
      frame.appendChild(age);
      age.x = plan.age.x;
      age.y = plan.age.y;
    }
    const legalZone = plan.legal;
    const text = placeTexts(pending2, plan.text, limits, false, settled, format, warnings);
    let legal = null;
    if (legalZone) {
      legal = createDisclaimer(legalZone, format, withLegalFloor(limits.disclaimer, format), text.size, photo);
      frame.appendChild(legal);
    }
    const visuals = pending2.filter((item) => item.role === "visual" && !settled.has(item.node));
    if (visuals.length > 0) {
      const cell = brandKvCell(W, H, kvBlocks(frame, legal), plan.composition);
      const placed = placeKv(masterW, masterH, cell, W, H);
      const crop = figma.createFrame();
      crop.name = "KV-crop";
      crop.fills = [];
      crop.clipsContent = false;
      frame.insertChild(firstContentIndex(frame), crop);
      markKv(crop, placed.content, { x: 0, y: 0, w: W, h: H });
      crop.setPluginData("kvK", String(placed.k));
      crop.setPluginData("masterW", String(masterW));
      crop.setPluginData("masterH", String(masterH));
      for (const item of visuals) {
        try {
          scaleLayer(item.node, placed.k);
          crop.appendChild(item.node);
          item.node.setPluginData("mx", String(item.box.x));
          item.node.setPluginData("my", String(item.box.y));
          moveBoxTo(item.node, frame, placed.originX + item.box.x * placed.k, placed.originY + item.box.y * placed.k);
          settled.add(item.node);
        } catch (error) {
          fail(item, error);
        }
      }
      tag(crop, "visual", crop.width, crop.height);
    }
    for (const item of pending2) {
      if (settled.has(item.node)) continue;
      try {
        const placed = placeLayer(item.box, masterW, masterH, W, H, !item.plate, item.plate ? 0 : format.safePx);
        placeScaled(item, frame, placed);
        if (item.plate) item.node.setPluginData("plate", "1");
        const slot = (_d = item.role) != null ? _d : item.plate ? hasImage(item.node) ? "visual" : "bg" : null;
        if (slot) tag(item.node, slot, item.node.width, item.node.height);
      } catch (error) {
        fail(item, error);
      }
    }
    if (legal) frame.appendChild(legal);
    if (age) {
      frame.appendChild(age);
      clampNode(age, W, H);
    }
  }
  function placeScaled(item, frame, placed) {
    scaleLayer(item.node, placed.k);
    moveBoxTo(item.node, frame, placed.x, placed.y);
  }
  function kvBlocks(frame, legal) {
    const blocks = frame.children.filter((child) => child.visible && child.name !== "KV-crop").map((child) => ({
      slot: child.getPluginData("slot"),
      x: child.x,
      y: child.y,
      w: child.width,
      h: child.height
    }));
    if (legal && !blocks.some((block) => block.slot === "disclaimer")) {
      blocks.push({ slot: "disclaimer", x: legal.x, y: legal.y, w: legal.width, h: legal.height });
    }
    return blocks;
  }
  function markKv(crop, content, window) {
    crop.x = window.x;
    crop.y = window.y;
    crop.resizeWithoutConstraints(Math.max(1, window.w), Math.max(1, window.h));
    crop.clipsContent = false;
    crop.setPluginData("kvX", String(content.x));
    crop.setPluginData("kvY", String(content.y));
    crop.setPluginData("kvW", String(content.w));
    crop.setPluginData("kvH", String(content.h));
  }
  function firstContentIndex(frame) {
    let index = 0;
    frame.children.forEach((child, at) => {
      if (child.getPluginData("plate") === "1" || child.getPluginData("slot") === "bg") index = at + 1;
    });
    return index;
  }
  function clampNode(node, frameW, frameH) {
    if (node.width > frameW || node.height > frameH) {
      const k = Math.min(frameW / Math.max(1, node.width), frameH / Math.max(1, node.height));
      scaleLayer(node, Math.max(1e-4, k));
    }
    node.x = Math.max(0, Math.min(node.x, Math.max(0, frameW - node.width)));
    node.y = Math.max(0, Math.min(node.y, Math.max(0, frameH - node.height)));
  }
  function stripProtected(node) {
    if (!("children" in node)) return;
    for (const child of [...node.children]) {
      if (isProtectedVisual(child.name)) child.remove();
      else stripProtected(child);
    }
  }
  function placeTexts(pending2, zone, limits, centerVertically, settled, format, warnings) {
    const present = TEXT_ROLES.filter((role) => pending2.some((item) => item.role === role));
    const share = present.length === 1 ? { headline: 1, subhead: 1, cta: 1 } : present.includes("cta") && present.length === 3 ? { headline: 0.55, subhead: 0.25, cta: 0.2 } : { headline: 0.64, subhead: 0.36, cta: 0.36 };
    let cursor = zone.y;
    let right = zone.x;
    let headlineSize = 0;
    const placed = [];
    for (const role of present) {
      for (const item of pending2.filter((entry) => entry.role === role)) {
        const budget = Math.max(4, Math.min(zone.h * share[role], zone.y + zone.h - cursor));
        try {
          if (item.node.type === "TEXT") {
            const lim = limits[role];
            const cap = role === "headline" || headlineSize <= 0 ? lim.max : Math.min(lim.max, Math.floor(headlineSize * 0.7));
            const wordFit = item.node.type === "TEXT" ? headlineColumnFont(item.node.characters, zone.w, 1, cap) : cap;
            const size = fitKeepingStyle(item.node, zone.w, budget, Math.min(cap, wordFit), 1);
            if (role === "headline") headlineSize = Math.max(headlineSize, size);
            item.node.x = zone.x;
            item.node.y = cursor;
            cursor += item.node.height + Math.max(2, Math.round(size * 0.35));
          } else {
            const fitted = fitCluster([item.box], { x: zone.x, y: cursor, w: zone.w, h: budget }, "start");
            applyFit(item.node, fitted[0]);
            cursor += item.node.height + Math.max(2, Math.round(zone.h * 0.04));
          }
          tag(item.node, role, zone.w, Math.max(item.node.height, budget));
          settled.add(item.node);
          placed.push(item.node);
          right = Math.max(right, item.node.x + item.node.width);
        } catch (error) {
          warnings.push(`${format.title}: \u0442\u0435\u043A\u0441\u0442 \xAB${item.node.name}\xBB \u043D\u0435 \u0443\u043B\u043E\u0436\u0438\u043B\u0441\u044F (${error instanceof Error ? error.message : String(error)})`);
        }
      }
    }
    if (placed.length === 0) return { bottom: zone.y, right: zone.x, size: 0 };
    const top = Math.min(...placed.map((node) => node.y));
    let bottom = Math.max(...placed.map((node) => node.y + node.height));
    if (centerVertically) {
      const shift = Math.max(0, (zone.h - (bottom - top)) / 2) - (top - zone.y);
      for (const node of placed) node.y += shift;
      bottom += shift;
    }
    return { bottom, right, size: headlineSize };
  }
  function adaptFrame(frame, format, pending2, age, photo, masterW, masterH, warnings) {
    var _a, _b;
    const W = format.widthPx;
    const H = format.heightPx;
    const safe = safeBounds(W, H, (_a = customInsets(format)) != null ? _a : format.safePx);
    const legalNeed = legalTextHeight(disclaimerText(format.channel).length, legalFloorOf(format), safe.w);
    const bar = format.disclaimer === "required" ? disclaimerBarBox(W, H, safe, Math.max((_b = format.disclaimerMinPx) != null ? _b : 0, legalNeed)) : null;
    const cover = Math.min(W / Math.max(1, masterW), H / Math.max(1, masterH));
    const originX = (W - masterW * cover) / 2;
    const originY = (H - masterH * cover) / 2;
    const live = pending2.filter((item) => !item.plate && item.role !== "bg");
    const plates = pending2.filter((item) => item.plate || item.role === "bg");
    const place = (item, placed) => {
      var _a2;
      placeScaled(item, frame, placed);
      if (item.plate) item.node.setPluginData("plate", "1");
      const slot = (_a2 = item.role) != null ? _a2 : item.plate ? hasImage(item.node) ? "visual" : "bg" : null;
      if (slot) tag(item.node, slot, item.node.width, item.node.height);
    };
    for (const item of plates) {
      try {
        place(item, { k: cover, x: originX + item.box.x * cover, y: originY + item.box.y * cover });
      } catch (error) {
        warnings.push(`${format.title}: \u0441\u043B\u043E\u0439 \xAB${item.node.name}\xBB \u043D\u0435 \u0441\u0434\u0432\u0438\u043D\u0443\u043B\u0441\u044F (${error instanceof Error ? error.message : String(error)})`);
      }
    }
    const placedLive = [];
    for (const item of live) {
      try {
        place(item, { k: cover, x: originX + item.box.x * cover, y: originY + item.box.y * cover });
        placedLive.push(item);
      } catch (error) {
        warnings.push(`${format.title}: \u0441\u043B\u043E\u0439 \xAB${item.node.name}\xBB \u043D\u0435 \u0441\u0434\u0432\u0438\u043D\u0443\u043B\u0441\u044F (${error instanceof Error ? error.message : String(error)})`);
      }
    }
    if (bar && placedLive.length > 0) {
      const boxes = placedLive.map((item) => boxOf(item.node, frame));
      const top = Math.min(...boxes.map((item) => item.y));
      const lowest = Math.max(...boxes.map((item) => item.y + item.h));
      const overlap = lowest - bar.y;
      if (overlap > 1 && top > 0) {
        const dy = Math.min(overlap, top);
        placedLive.forEach((item, index) => {
          moveBoxTo(item.node, frame, boxes[index].x, boxes[index].y - dy);
        });
      }
    }
    if (bar) {
      const limits = typeLimits(W, H);
      const legal = createDisclaimer({
        x: bar.x,
        w: bar.w,
        bottom: bar.y + bar.h,
        minH: bar.h,
        maxH: Math.max(bar.h, safe.h),
        fixedY: bar.y,
        fixedH: bar.h
      }, format, withLegalFloor(limits.disclaimer, format), headlineSizeOf(pending2), photo);
      frame.appendChild(legal);
    }
    if (age) {
      frame.appendChild(age);
      clampNode(age, W, H);
    }
  }
  function headlineSizeOf(pending2) {
    var _a;
    const node = (_a = pending2.find((item) => item.role === "headline" && item.node.type === "TEXT")) == null ? void 0 : _a.node;
    return node ? textSize(node) : 0;
  }
  function keepTextShare(frame, limit) {
    const editable = frame.children.filter((child) => {
      const slot = child.getPluginData("slot");
      return child.type === "TEXT" && (slot === "headline" || slot === "subhead" || slot === "cta");
    });
    for (let step = 0; step < 10; step += 1) {
      if (textShareOf(frame) <= limit * 0.92) return;
      for (const node of editable) {
        const width = Number(node.getPluginData("slotW")) || node.width;
        const bottom = node.y + node.height;
        shrinkText(node, 0.9, width);
        node.y = bottom - node.height;
      }
    }
  }
  function largestIsStacked(boxes) {
    if (boxes.length === 0) return false;
    const primary = boxes.reduce((best, box) => box.w * box.h > best.w * best.h ? box : best);
    return primary.h > primary.w;
  }
  function applyFit(node, placed) {
    scaleLayer(node, placed.k);
    node.x = placed.x;
    node.y = placed.y;
  }
  function unionBox(boxes) {
    const minX = Math.min(...boxes.map((box) => box.x));
    const minY = Math.min(...boxes.map((box) => box.y));
    const maxX = Math.max(...boxes.map((box) => box.x + box.w));
    const maxY = Math.max(...boxes.map((box) => box.y + box.h));
    return { x: minX, y: minY, w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) };
  }
  function replaceMissingFonts(frame) {
    const missing = frame.findAll((node) => node.type === "TEXT" && node.hasMissingFont);
    for (const node of missing) {
      try {
        node.fontName = uiFont("Bold");
      } catch (e) {
      }
    }
  }
  function hideNestedDisclaimer(frame) {
    for (const node of frame.findAll((child) => roleFromName(child.name) === "disclaimer")) {
      node.visible = false;
    }
  }
  function drawsAgeMark(format) {
    return format.channel !== "ai" && format.ageMark !== false;
  }
  function customInsets(format) {
    const custom = [format.safeTopPx, format.safeRightPx, format.safeBottomPx, format.safeLeftPx].some((value) => value != null);
    return custom ? safeInsets(format.widthPx, format.heightPx, format) : void 0;
  }
  function exportKind(format) {
    if (format.fileKind === "svg") return "SVG";
    if (format.channel === "ooh" || format.fileKind === "jpg") return "JPG";
    return "PNG";
  }
  function createDisclaimer(zone, format, limit, headlineSize, photo) {
    var _a, _b, _c;
    const pad = photo ? Math.max(2, Math.round(limit.min * 0.6)) : 0;
    const wrap = figma.createFrame();
    wrap.name = "disclaimer";
    wrap.clipsContent = true;
    wrap.fills = photo ? [{ type: "SOLID", color: hexColor2(BRAND_COLORS.blueDark) }] : [];
    const text = figma.createText();
    text.name = "disclaimer-text";
    text.fontName = uiFont("Regular");
    text.characters = disclaimerText(format.channel);
    text.fills = [{ type: "SOLID", color: hexColor2(LEGAL_INK) }];
    text.textAlignHorizontal = "LEFT";
    text.textAlignVertical = DISCLAIMER_TEXT_ALIGN;
    wrap.appendChild(text);
    const innerW = Math.max(4, zone.w - pad * 2);
    const hardCap = zone.fixedH != null && zone.maxH <= zone.fixedH + 0.5;
    const max = Math.max(limit.min, headlineSize > 0 ? Math.min(limit.max, Math.floor(headlineSize * 0.45)) : limit.max);
    const floor = ((_a = zone.fixedH) != null ? _a : zone.minH) - pad * 2;
    const minPx = hardCap ? 4 : limit.min;
    let size = fitText(text, innerW, Math.max(4, floor), max, minPx);
    if (text.height > floor + 0.5 && zone.fixedH == null) {
      size = fitText(text, innerW, Math.max(4, zone.maxH - pad * 2), max, minPx);
    }
    boldLegal(text);
    const room = zone.fixedH != null ? zone.fixedH - pad * 2 : Math.max(floor, Math.min(zone.maxH - pad * 2, text.height));
    const ttFloor = hardCap ? minPx : Math.max(4, legalFloorOf(format));
    while (text.height > room + 0.5 && size > ttFloor) {
      size = Math.max(ttFloor, size - 0.5);
      text.fontSize = size;
    }
    const fitted = (_b = zone.fixedH) != null ? _b : Math.max(zone.minH, Math.min(zone.maxH, text.height + pad * 2));
    const band = hardCap ? (_c = zone.fixedH) != null ? _c : fitted : Math.max(fitted, text.height + pad * 2, 4);
    if (hardCap) wrap.setPluginData("legalCap", "1");
    wrap.resize(Math.max(4, zone.w), band);
    text.x = pad;
    text.y = pad;
    wrap.x = zone.x;
    wrap.y = Math.max(0, zone.bottom - band);
    tag(wrap, "disclaimer", zone.w, band);
    return wrap;
  }
  function boldLegal(text) {
    const bold = uiFont("Bold");
    for (const range of legalBoldRanges(text.characters)) {
      if (range.end > range.start) text.setRangeFontName(range.start, range.end, bold);
    }
  }
  function hexColor2(hex) {
    const value = parseInt(hex.replace("#", ""), 16);
    return { r: (value >> 16 & 255) / 255, g: (value >> 8 & 255) / 255, b: (value & 255) / 255 };
  }
  function polishFrame(frame, format) {
    polishLegal(frame, format);
    stripLogoShadows(frame);
    uniformLogoScale(frame);
    ensureAge(frame, format);
    if (format.maxTextShare && format.maxTextShare > 0) keepTextShare(frame, format.maxTextShare);
    enforceTypeOrder(frame, format);
    polishLegal(frame, format);
    applySettle(frame, format);
    enforceTypeOrder(frame, format);
    syncSlotBounds(frame);
    addAdLabel(frame, format);
    keepBadgesClear(frame);
    seatAgeOnLegal(frame);
    containCropInCell(frame, format);
    keepFrameLegal(frame, format);
    pinDisclaimerText(frame);
  }
  function storedComposition(frame) {
    const stored = frame.getPluginData("composition");
    if (stored === "stack" || stored === "split" || stored === "row") return stored;
    return compositionOf(frame.width, frame.height);
  }
  function seatAgeOnLegal(frame) {
    const age = frame.children.find((child) => child.name === "age-mark");
    const logo = frame.children.find((child) => child.getPluginData("slot") === "logo");
    if (!age || !logo || !("width" in age) || !("height" in logo)) return;
    const composition = storedComposition(frame);
    const spot = ageSeat(
      composition,
      age.width,
      age.height,
      null,
      frame.width,
      logo.y,
      Math.max(4, Math.round(logo.height * 0.35)),
      frame.height,
      { x: logo.x, y: logo.y, w: logo.width, h: logo.height }
    );
    moveBoxTo(age, frame, spot.x, spot.y);
  }
  function holdCardToCeiling(frame, format) {
    var _a, _b, _c, _d;
    const crop = frame.children.find((child) => child.name === "KV-crop" && child.type === "FRAME");
    if (!crop) return;
    const masterW = Number(crop.getPluginData("masterW"));
    const masterH = Number(crop.getPluginData("masterH"));
    if (!(masterW > 0) || !(masterH > 0)) return;
    const now = placeKv(masterW, masterH, brandKvCell(frame.width, frame.height, kvBlocks(frame, null), storedComposition(frame)), frame.width, frame.height);
    const share = now.content.w * now.content.h / Math.max(1, frame.width * frame.height);
    const master = pickMaster([{ width: 1920, height: 1080 }, { width: 1080, height: 1920 }], frame.width, frame.height);
    const age = frame.children.find((child) => child.visible && (child.getPluginData("slot") === "age" || child.name === "age-mark"));
    const short = Math.min(frame.width, frame.height);
    const composition = storedComposition(frame);
    const storedAspect = Number(frame.getPluginData("logoAspect"));
    const storedStacked = frame.getPluginData("logoStacked");
    const input = {
      width: frame.width,
      height: frame.height,
      safePx: format.safePx,
      logoAspect: storedAspect > 0.2 ? storedAspect : master.height > master.width ? 0.4 : 6.5,
      stackedLogo: storedStacked === "1" ? true : storedStacked === "0" ? false : master.height > master.width,
      ageW: (_a = age == null ? void 0 : age.width) != null ? _a : Math.round(short * 0.05),
      ageH: (_b = age == null ? void 0 : age.height) != null ? _b : Math.round(short * 0.04),
      legal: format.disclaimer === "required",
      textShare: format.maxTextShare,
      insets: customInsets(format),
      legalFontPx: Math.max(legalFloorOf(format), typeLimits(frame.width, frame.height, composition).disclaimer.min),
      legalChars: format.disclaimer === "required" ? disclaimerText(format.channel).length : 0
    };
    const ceiling = achievableCard(input, (_c = format.disclaimerMinPx) != null ? _c : 0);
    if (!cardMissesRoom(share, ceiling.share)) return;
    const plan = planFrame(input, (_d = format.disclaimerMinPx) != null ? _d : 0);
    frame.setPluginData("composition", plan.composition);
    const logos = frame.children.filter((child) => child.visible && child.getPluginData("slot") === "logo" && !isLogoMark(child.name));
    if (logos.length > 0) {
      const fitted = placeLogoCluster(logos.map((node) => boxOf(node, frame)), plan.logo, frame.width);
      logos.forEach((node, index) => {
        scaleLayer(node, fitted[index].k);
        moveBoxTo(node, frame, fitted[index].x, fitted[index].y);
        tag(node, "logo", node.width, node.height);
      });
    }
    const copy = frame.children.filter((child) => {
      const slot = child.getPluginData("slot");
      return child.visible && (slot === "headline" || slot === "subhead" || slot === "cta");
    });
    if (copy.length > 0) {
      const limits = typeLimits(frame.width, frame.height, plan.composition);
      const rank = { headline: 0, subhead: 1, cta: 2 };
      copy.sort((a, b) => {
        var _a2, _b2;
        return ((_a2 = rank[a.getPluginData("slot")]) != null ? _a2 : 9) - ((_b2 = rank[b.getPluginData("slot")]) != null ? _b2 : 9);
      });
      const present = new Set(copy.map((node) => node.getPluginData("slot")));
      const portionOf = (slot) => {
        if (present.size <= 1) return 1;
        if (present.size >= 3) {
          if (slot === "headline") return 0.55;
          if (slot === "subhead") return 0.25;
          return 0.2;
        }
        return slot === "headline" ? 0.64 : 0.36;
      };
      let cursor = plan.text.y;
      const zoneBottom = plan.text.y + plan.text.h;
      for (const node of copy) {
        const slot = node.getPluginData("slot");
        const budget = Math.max(4, Math.min(plan.text.h * portionOf(slot), zoneBottom - cursor));
        const lim = slot === "subhead" || slot === "cta" ? limits[slot] : limits.headline;
        if (node.type === "TEXT") {
          try {
            fitKeepingStyle(node, plan.text.w, budget, lim.max, 1);
          } catch (e) {
          }
          node.textAutoResize = "HEIGHT";
          node.resize(Math.max(4, plan.text.w), Math.max(1, node.height));
          let guard = 0;
          while (node.height > budget + 0.5 && guard < 48) {
            guard += 1;
            if (node.fontSize === figma.mixed) break;
            const next = Math.max(1, node.fontSize - 1);
            if (next >= node.fontSize) break;
            node.fontSize = next;
          }
          if (node.height > budget + 1) scaleLayer(node, budget / Math.max(1, node.height));
          const fits = node.height <= budget + 1;
          tag(node, slot || "headline", Math.max(4, plan.text.w), fits ? Math.max(node.height, budget) : budget);
        } else {
          const fitted = fitCluster([boxOf(node, frame)], { x: plan.text.x, y: cursor, w: plan.text.w, h: budget }, "start");
          scaleLayer(node, fitted[0].k);
          if (slot) {
            const fits = node.height <= budget + 1;
            tag(node, slot, node.width, fits ? Math.max(node.height, budget) : budget);
          }
        }
        node.x = plan.text.x;
        node.y = cursor;
        cursor += Math.max(node.height, 4) + 2;
      }
    }
    if (plan.legal) {
      const wrap = frame.children.find((child) => child.getPluginData("slot") === "disclaimer" && child.type === "FRAME");
      if (wrap) {
        const packed = packedDisclaimerBox(frame, wrap, plan.legal);
        wrap.resize(Math.max(4, packed.w), Math.max(4, packed.h));
        wrap.x = packed.x;
        wrap.y = Math.max(0, packed.y);
        packLegalBand(wrap, format);
        tag(wrap, "disclaimer", wrap.width, wrap.height);
      }
    }
    if (age && logos.length > 0) {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const node of logos) {
        const box = boxOf(node, frame);
        minX = Math.min(minX, box.x);
        minY = Math.min(minY, box.y);
        maxX = Math.max(maxX, box.x + box.w);
        maxY = Math.max(maxY, box.y + box.h);
      }
      const logoBox = { x: minX, y: minY, w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) };
      const spot = ageSeat(
        plan.composition,
        age.width,
        age.height,
        null,
        frame.width,
        logoBox.y,
        Math.max(4, Math.round(logoBox.h * 0.35)),
        frame.height,
        logoBox
      );
      moveBoxTo(age, frame, spot.x, spot.y);
    }
  }
  function packLegalBand(wrap, format) {
    var _a;
    const texts = wrap.findAll((node) => node.type === "TEXT");
    const legal = (_a = texts.find((node) => node.name === "disclaimer-text")) != null ? _a : texts[0];
    const label = texts.find((node) => node.name === "ad-label");
    if (!legal) return;
    const innerW = Math.max(4, wrap.width);
    const innerH = Math.max(4, wrap.height);
    const floor = Math.max(4, legalFloorOf(format));
    if (label) {
      fitText(label, innerW, Math.max(8, Math.round(innerH * 0.3)), 12, 5);
      fitText(legal, innerW, Math.max(4, innerH - label.height - 2), Math.max(floor, 14), floor);
      boldLegal(legal);
      legal.x = 0;
      legal.y = 0;
      label.x = 0;
      label.y = Math.min(Math.max(0, innerH - label.height), legal.height + 1);
      return;
    }
    fitText(legal, innerW, innerH, Math.max(floor, 14), floor);
    boldLegal(legal);
    legal.x = 0;
    legal.y = 0;
  }
  function containCropInCell(frame, format) {
    holdCardToCeiling(frame, format);
    const crop = frame.children.find((child) => child.name === "KV-crop" && child.type === "FRAME");
    if (!crop || crop.width < 1 || crop.height < 1) return;
    const masterW = Number(crop.getPluginData("masterW"));
    const masterH = Number(crop.getPluginData("masterH"));
    const storedK = Number(crop.getPluginData("kvK"));
    if (!(masterW > 0) || !(masterH > 0) || !(storedK > 0)) return;
    const cell = brandKvCell(frame.width, frame.height, kvBlocks(frame, null), storedComposition(frame));
    const placed = placeKv(masterW, masterH, cell, frame.width, frame.height);
    const scale = placed.k / storedK;
    if (Math.abs(scale - 1) > 1e-3) {
      for (const child of [...crop.children]) scaleLayer(child, scale);
    }
    for (const child of [...crop.children]) {
      if (child.getPluginData("mx") === "" && child.getPluginData("my") === "") continue;
      const mx = Number(child.getPluginData("mx"));
      const my = Number(child.getPluginData("my"));
      moveBoxTo(child, frame, placed.originX + mx * placed.k, placed.originY + my * placed.k);
    }
    markKv(crop, placed.content, { x: 0, y: 0, w: frame.width, h: frame.height });
    crop.setPluginData("kvK", String(placed.k));
    tag(crop, "visual", crop.width, crop.height);
  }
  function keepFrameLegal(frame, format) {
    if (format.disclaimer !== "required") return;
    const wrap = frame.children.find((child) => child.getPluginData("slot") === "disclaimer" && child.type === "FRAME");
    if (!wrap) return;
    if (wrap.x < 0) wrap.x = 0;
    if (wrap.x + wrap.width > frame.width + 0.5) wrap.resize(Math.max(4, frame.width - Math.max(0, wrap.x)), wrap.height);
    if (wrap.y < 0) wrap.y = 0;
    if (wrap.y + wrap.height > frame.height + 0.5) {
      const nextH = Math.max(4, frame.height - Math.max(0, wrap.y));
      wrap.resize(wrap.width, nextH);
      wrap.y = Math.max(0, frame.height - wrap.height);
    }
    const text = wrap.findOne((node) => node.type === "TEXT" && node.name === "disclaimer-text");
    if (text) {
      const pad = Math.max(0, text.x);
      const size = text.fontSize === figma.mixed ? 12 : text.fontSize;
      fitText(text, Math.max(4, wrap.width - pad * 2), Math.max(4, wrap.height - pad), size, 4);
      boldLegal(text);
      text.x = pad;
      text.y = pad;
    }
    const bandTop = wrap.y;
    for (const slot of ["logo", "headline"]) {
      const node = frame.children.find((child) => child.visible && child.getPluginData("slot") === slot);
      if (!node) continue;
      const box = boxOf(node, frame);
      const overlapW = Math.min(box.x + box.w, wrap.x + wrap.width) - Math.max(box.x, wrap.x);
      const overlapH = Math.min(box.y + box.h, wrap.y + wrap.height) - Math.max(box.y, wrap.y);
      if (!(overlapW > 1 && overlapH > 1) || box.y >= bandTop) continue;
      const room = Math.max(4, bandTop - 4);
      if (box.y + box.h > bandTop - 1 && box.h > room) scaleLayer(node, room / Math.max(1, box.h));
      const next = boxOf(node, frame);
      moveBoxTo(node, frame, Math.max(0, next.x), Math.max(0, bandTop - 4 - next.h));
      tag(node, slot, node.width, node.height);
    }
    tag(wrap, "disclaimer", wrap.width, wrap.height);
  }
  function packedDisclaimerBox(frame, wrap, legal) {
    var _a, _b;
    const plannedH = (_a = legal.fixedH) != null ? _a : legal.minH;
    const plannedY = (_b = legal.fixedY) != null ? _b : Math.max(0, legal.bottom - plannedH);
    const planned = {
      x: legal.x,
      y: plannedY,
      w: Math.max(4, legal.w),
      h: Math.max(4, plannedH)
    };
    const capped = wrap.getPluginData("legalCap") === "1" || legal.fixedH != null;
    if (capped) return planned;
    const text = wrap.findOne((node) => node.type === "TEXT" && node.name === "disclaimer-text");
    if (!text || !(text.height > 0)) return planned;
    return growDisclaimerBox(frame.width, frame.height, planned, text.height, 0);
  }
  function pinDisclaimerText(frame) {
    const wrap = frame.children.find((child) => child.getPluginData("slot") === "disclaimer" && child.type === "FRAME");
    if (!wrap) return;
    const text = wrap.findOne((node) => node.type === "TEXT" && node.name === "disclaimer-text");
    if (!text) return;
    const label = wrap.findOne((node) => node.type === "TEXT" && node.name === "ad-label");
    text.textAlignHorizontal = "LEFT";
    text.textAlignVertical = DISCLAIMER_TEXT_ALIGN;
    const innerW = Math.max(4, wrap.width);
    text.textAutoResize = "HEIGHT";
    text.resize(innerW, Math.max(1, text.height));
    let contentH = text.height;
    const capped = wrap.getPluginData("legalCap") === "1";
    if (!capped && contentH > wrap.height + 0.5) {
      const grown = growDisclaimerBox(frame.width, frame.height, { x: wrap.x, y: wrap.y, w: wrap.width, h: wrap.height }, contentH, 0);
      wrap.resize(Math.max(4, grown.w), Math.max(4, grown.h));
      wrap.x = grown.x;
      wrap.y = Math.max(0, grown.y);
      text.resize(innerW, Math.max(1, text.height));
      contentH = text.height;
    }
    const labelH = label ? label.height : 0;
    const gap = label && text.fontSize !== figma.mixed ? Math.max(1, Math.round(text.fontSize * 0.3)) : 0;
    const room = Math.max(4, wrap.height - labelH - gap);
    if (contentH <= room + 0.5) {
      text.textAutoResize = "NONE";
      text.resize(innerW, room);
      text.x = 0;
      text.y = 0;
    } else {
      text.textAutoResize = "HEIGHT";
      text.x = 0;
      text.y = Math.max(0, room - contentH);
    }
    if (label) {
      label.textAlignHorizontal = "LEFT";
      label.x = 0;
      label.y = Math.max(0, wrap.height - label.height);
    }
    tag(wrap, "disclaimer", wrap.width, wrap.height);
  }
  function polishLegal(frame, format) {
    if (format.disclaimer !== "required") return;
    const wrap = frame.children.find((child) => child.getPluginData("slot") === "disclaimer" && child.type === "FRAME");
    if (!wrap) return;
    const text = wrap.findOne((node) => node.type === "TEXT");
    const pad = text ? Math.max(0, text.x) : 0;
    const capped = wrap.getPluginData("legalCap") === "1";
    const ttFloor = capped ? 4 : Math.max(4, legalFloorOf(format));
    if (text && text.fontSize !== figma.mixed) {
      let size = text.fontSize;
      const limit = capped ? wrap.height - pad : frame.height * 0.5;
      while (text.height > limit + 0.5 && size > ttFloor) {
        size = Math.max(ttFloor, size - 0.5);
        text.fontSize = size;
      }
    }
    if (capped) {
      tag(wrap, "disclaimer", wrap.width, wrap.height);
      if (text) {
        text.textAlignHorizontal = "LEFT";
        text.textAlignVertical = DISCLAIMER_TEXT_ALIGN;
        text.x = pad;
        text.y = Math.max(0, wrap.height - pad - text.height);
        const bold = uiFont("Bold");
        for (const range of legalBoldRanges(text.characters)) {
          if (range.end > range.start) text.setRangeFontName(range.start, range.end, bold);
        }
      }
      return;
    }
    const grown = growDisclaimerBox(
      frame.width,
      frame.height,
      { x: wrap.x, y: wrap.y, w: wrap.width, h: wrap.height },
      text ? text.height : 0,
      pad
    );
    wrap.resize(Math.max(4, grown.w), Math.max(4, grown.h));
    wrap.x = grown.x;
    wrap.y = grown.y;
    if (text && text.fontSize !== figma.mixed) {
      let size = text.fontSize;
      while (text.height > wrap.height - pad + 0.5 && size > ttFloor) {
        size = Math.max(ttFloor, size - 0.5);
        text.fontSize = size;
      }
    }
    if (text && text.height > wrap.height - pad + 0.5) {
      const extra = growDisclaimerBox(frame.width, frame.height, { x: wrap.x, y: wrap.y, w: wrap.width, h: wrap.height }, text.height, pad);
      wrap.resize(Math.max(4, extra.w), Math.max(4, extra.h));
      wrap.x = extra.x;
      wrap.y = extra.y;
    }
    if (text) {
      text.textAlignHorizontal = "LEFT";
      text.textAlignVertical = DISCLAIMER_TEXT_ALIGN;
      text.x = pad;
      text.y = Math.max(0, wrap.height - pad - text.height);
      const bold = uiFont("Bold");
      for (const range of legalBoldRanges(text.characters)) {
        if (range.end > range.start) text.setRangeFontName(range.start, range.end, bold);
      }
    }
    tag(wrap, "disclaimer", wrap.width, wrap.height);
  }
  function stripLogoShadows(frame) {
    for (const node of frame.children) {
      if (node.getPluginData("slot") !== "logo" || !("effects" in node) || !Array.isArray(node.effects)) continue;
      const next = node.effects.filter((effect) => effect.type !== "DROP_SHADOW");
      if (next.length !== node.effects.length) node.effects = next;
    }
  }
  function uniformLogoScale(frame) {
    if (!nodeIsLive(frame)) return;
    for (const node of frame.children) {
      if (!nodeIsLive(node)) continue;
      if (node.getPluginData("slot") !== "logo" || !("relativeTransform" in node)) continue;
      try {
        const transform = node.relativeTransform;
        const sx = Math.hypot(transform[0][0], transform[1][0]);
        const sy = Math.hypot(transform[0][1], transform[1][1]);
        if (sx <= 1e-3 || sy <= 1e-3) continue;
        if (Math.abs(sx - sy) / Math.max(sx, sy) <= 0.08) continue;
        if (!nodeIsLive(node)) continue;
        const k = sy / sx;
        node.relativeTransform = [
          [transform[0][0] * k, transform[0][1], transform[0][2]],
          [transform[1][0] * k, transform[1][1], transform[1][2]]
        ];
      } catch (e) {
      }
    }
  }
  function ensureAge(frame, format) {
    if (!drawsAgeMark(format)) return;
    const present = frame.findAll((node) => node.visible && node.type === "TEXT" && node.name === "age-mark" && node.characters.replace(/\s+/g, "") === AGE_MARK);
    if (present.length > 0) return;
    const age = createAgeMark(format, false);
    frame.appendChild(age);
    const pad = safeInsets(format.widthPx, format.heightPx, format);
    age.x = Math.max(pad.left, frame.width - pad.right - age.width);
    age.y = pad.top;
  }
  function enforceTypeOrder(frame, format) {
    const heads = slotTexts(frame, "headline");
    const subs = slotTexts(frame, "subhead");
    const legal = disclaimerTextNode(frame);
    const headSize = maxTextSize(heads);
    const subSize = maxTextSize(subs);
    if (headSize > 0 && subSize >= headSize) setTextSize(subs, headSize - 1);
    const top = headSize > 0 && subSize > 0 ? Math.min(maxTextSize(subs), headSize) : headSize || subSize;
    if (legal && top > 0 && textSize(legal) >= top) setTextSize([legal], Math.max(legalFloorOf(format), top - 1));
    const legalSize = legal ? textSize(legal) : 0;
    const nextHead = maxTextSize(heads);
    if (nextHead > 0 && legalSize > 0 && nextHead <= legalSize) setTextSize(heads, legalSize + 1);
  }
  function slotTexts(frame, slot) {
    const node = frame.children.find((child) => child.getPluginData("slot") === slot);
    if (!node) return [];
    if (node.type === "TEXT") return [node];
    if ("findAll" in node) return node.findAll((child) => child.type === "TEXT");
    return [];
  }
  function disclaimerTextNode(frame) {
    const wrap = frame.children.find((child) => child.getPluginData("slot") === "disclaimer");
    if (!wrap) return null;
    if (wrap.type === "TEXT") return wrap;
    if ("findOne" in wrap) return wrap.findOne((node) => node.type === "TEXT");
    return null;
  }
  function maxTextSize(nodes) {
    return nodes.reduce((best, node) => Math.max(best, textSize(node)), 0);
  }
  function setTextSize(nodes, size) {
    const next = Math.max(4, size);
    for (const node of nodes) node.fontSize = next;
  }
  function applySettle(frame, format) {
    const pad = safeInsets(format.widthPx, format.heightPx, format);
    const entries = frame.children.filter((child) => child.visible && OVERLAP_SLOTS.includes(child.getPluginData("slot"))).map((node) => {
      const box = boxOf(node, frame);
      const block = __spreadProps(__spreadValues({}, box), { slot: node.getPluginData("slot"), name: node.name });
      return { node, block };
    });
    if (entries.length === 0) return;
    const settled = settleBlocks(entries.map((entry) => entry.block), frame.width, frame.height, pad);
    entries.forEach((entry, index) => applyBlock(frame, entry.node, entry.block, settled[index]));
  }
  function applyBlock(frame, node, before, after) {
    if (node.name === "kv-crop" || node.name === "KV-crop") return;
    if (Math.abs(before.x - after.x) < 0.5 && Math.abs(before.y - after.y) < 0.5 && Math.abs(before.w - after.w) < 0.5 && Math.abs(before.h - after.h) < 0.5) return;
    const k = Math.min(after.w / Math.max(1, before.w), after.h / Math.max(1, before.h));
    if (k < 0.999) scaleLayer(node, Math.max(1e-4, k));
    moveBoxTo(node, frame, after.x, after.y);
    const slot = node.getPluginData("slot");
    if (slot) tag(node, slot, node.width, node.height);
  }
  function keepBadgesClear(frame) {
    const avoid = frame.children.filter((child) => {
      const slot = child.getPluginData("slot");
      return child.visible && (slot === "visual" || slot === "disclaimer" || slot === "logo" || slot === "headline" || slot === "subhead" || slot === "cta");
    }).map((child) => {
      if (child.name === "KV-crop") {
        const w = Number(child.getPluginData("kvW"));
        const h = Number(child.getPluginData("kvH"));
        if (w > 0 && h > 0) return { x: Number(child.getPluginData("kvX")) || 0, y: Number(child.getPluginData("kvY")) || 0, w, h };
      }
      return boxOf(child, frame);
    });
    for (const node of [...frame.children]) {
      if (node.name !== "age-mark" && node.name !== "ad-label") continue;
      clampNode(node, frame.width, frame.height);
      const box = boxOf(node, frame);
      const hits = (x, y, w, h) => avoid.some((item) => {
        const width = Math.min(x + w, item.x + item.w) - Math.max(x, item.x);
        const height = Math.min(y + h, item.y + item.h) - Math.max(y, item.y);
        return width > 0.5 && height > 0.5;
      });
      if (!hits(box.x, box.y, box.w, box.h)) continue;
      const spots = [
        { x: frame.width - box.w, y: 0 },
        { x: 0, y: 0 },
        { x: frame.width - box.w, y: frame.height - box.h },
        { x: 0, y: frame.height - box.h }
      ];
      const free = spots.find((spot) => spot.x >= -0.5 && spot.y >= -0.5 && !hits(spot.x, spot.y, box.w, box.h));
      if (!free) continue;
      moveBoxTo(node, frame, Math.max(0, free.x), Math.max(0, free.y));
      clampNode(node, frame.width, frame.height);
    }
  }
  function syncSlotBounds(frame) {
    for (const child of frame.children) {
      const slot = child.getPluginData("slot");
      if (!slot) continue;
      if (slot === "disclaimer" && "findOne" in child) {
        const text = child.findOne((node) => node.type === "TEXT");
        const pad = text ? Math.max(0, text.x) : 0;
        if (text && text.height > child.height - pad + 1) continue;
      }
      tag(child, slot, child.width, child.height);
    }
  }
  function addAdLabel(frame, format) {
    var _a;
    const label = (_a = format.adLabel) == null ? void 0 : _a.trim();
    if (!label || frame.findOne((node) => node.name === "ad-label")) return;
    const pad = safeInsets(format.widthPx, format.heightPx, format);
    const text = figma.createText();
    text.name = "ad-label";
    text.fontName = uiFont("Regular");
    text.characters = label;
    text.fills = [{ type: "SOLID", color: hexColor2(LEGAL_INK) }];
    text.textAlignHorizontal = "LEFT";
    text.lineHeight = { unit: "PERCENT", value: 110 };
    const wrap = frame.children.find((child) => child.getPluginData("slot") === "disclaimer" && child.type === "FRAME");
    const legal = wrap ? wrap.findOne((node) => node.type === "TEXT" && node.name === "disclaimer-text") : null;
    if (wrap && legal) {
      const size = legal.fontSize === figma.mixed ? textSize(legal) : legal.fontSize;
      wrap.appendChild(text);
      text.fontSize = size;
      text.textAutoResize = "HEIGHT";
      text.resize(Math.max(4, legal.width), Math.max(1, text.height));
      const gap = Math.round(size * 0.3);
      const bottom = wrap.y + wrap.height;
      const padBottom = Math.max(0, wrap.height - legal.y - legal.height);
      const padTop = legal.x;
      const need = padTop + legal.height + gap + text.height + padBottom;
      if (need > wrap.height) {
        wrap.resize(wrap.width, Math.ceil(need));
        wrap.y = bottom - wrap.height;
      }
      text.x = legal.x;
      text.y = wrap.height - padBottom - text.height;
      legal.y = text.y - gap - legal.height;
      tag(wrap, "disclaimer", wrap.width, wrap.height);
      return;
    }
    frame.appendChild(text);
    const limits = typeLimits(format.widthPx, format.heightPx).disclaimer;
    const maxW = Math.max(8, frame.width - pad.left - pad.right);
    fitText(text, maxW, Math.max(4, frame.height * 0.12), Math.min(limits.max, 14), 4);
    hugText(text, maxW);
    text.x = Math.max(2, pad.left);
    text.y = Math.max(2, frame.height - pad.bottom - text.height - 2);
  }
  function createAgeMark(format, photo) {
    const short = Math.min(format.widthPx, format.heightPx);
    const row = compositionOf(format.widthPx, format.heightPx) === "row";
    const text = figma.createText();
    text.name = "age-mark";
    text.fontName = uiFont("Bold");
    text.characters = AGE_MARK;
    text.fontSize = Math.max(8, Math.round(row ? format.heightPx * 0.16 : short * 0.03), ageFloorOf(format));
    text.fills = [{ type: "SOLID", color: hexColor2(LEGAL_INK) }];
    text.textAutoResize = "WIDTH_AND_HEIGHT";
    const pad = photo ? Math.max(3, Math.round(text.fontSize * 0.4)) : 0;
    const badge = figma.createFrame();
    badge.name = "age-mark";
    badge.fills = photo ? [{ type: "SOLID", color: hexColor2(BRAND_COLORS.blueDark), opacity: 0.6 }] : [];
    badge.appendChild(text);
    text.x = pad;
    text.y = Math.round(pad / 2);
    badge.resize(Math.max(4, text.width + pad * 2), Math.max(4, text.height + pad));
    badge.setPluginData("slot", "age");
    return badge;
  }
  function tag(node, role, slotW, slotH) {
    node.setPluginData("slot", role);
    node.setPluginData("slotW", String(Math.round(slotW)));
    node.setPluginData("slotH", String(Math.round(slotH)));
  }
  function addGuide(frame, format) {
    const pad = safeInsets(format.widthPx, format.heightPx, format);
    if (pad.top <= 0 && pad.right <= 0 && pad.bottom <= 0 && pad.left <= 0) return;
    const safe = safeBounds(format.widthPx, format.heightPx, pad);
    const guide = figma.createRectangle();
    guide.name = "_safe";
    guide.x = safe.x;
    guide.y = safe.y;
    guide.resize(safe.w, safe.h);
    guide.fills = [];
    guide.strokes = [{ type: "SOLID", color: { r: 1, g: 0.22, b: 0.38 } }];
    guide.strokeWeight = Math.max(1, Math.round(Math.min(format.widthPx, format.heightPx) * 4e-3));
    guide.strokeAlign = "INSIDE";
    guide.dashPattern = [8, 6];
    guide.visible = false;
    guide.locked = true;
    frame.appendChild(guide);
  }
  function layoutSection(section, frames) {
    let x = 48;
    let y = 48;
    let rowHeight = 0;
    let maxX = 48;
    for (const frame of frames) {
      if (x > 48 && x + frame.width > 14e3) {
        x = 48;
        y += rowHeight + 80;
        rowHeight = 0;
      }
      section.appendChild(frame);
      frame.x = x;
      frame.y = y;
      x += frame.width + 80;
      rowHeight = Math.max(rowHeight, frame.height);
      maxX = Math.max(maxX, x);
    }
    const height = Math.max(200, y + rowHeight + 48);
    section.resize(Math.max(400, maxX + 48), height);
    return height;
  }
  function postLog(text) {
    figma.ui.postMessage({ type: "log", text });
  }

  // src/shared/geometryReport.ts
  var KEEP = /logo|headline|subhead|cta|disclaimer|age|visual|kv|card|до|монет/i;
  function trim(nodes, depth) {
    return nodes.map((node) => {
      if (!node.children || node.children.length === 0) return node;
      if (depth <= 0 && !KEEP.test(node.name)) {
        const _a = node, { children } = _a, rest = __objRest(_a, ["children"]);
        return __spreadProps(__spreadValues({}, rest), { children: [{ name: `\u2026${children.length}`, type: "omitted", x: 0, y: 0, w: 0, h: 0 }] });
      }
      return __spreadProps(__spreadValues({}, node), { children: trim(node.children, depth - 1) });
    });
  }
  function buildGeometryReport(input) {
    const full = { masters: input.masters, frames: input.frames };
    if (JSON.stringify(full).length <= 52e3) return full;
    const cut = {
      masters: input.masters.map((frame) => __spreadProps(__spreadValues({}, frame), { layers: trim(frame.layers, 2) })),
      frames: input.frames.map((frame) => __spreadProps(__spreadValues({}, frame), { layers: trim(frame.layers, 2) })),
      truncated: "\u0413\u043B\u0443\u0431\u043E\u043A\u0438\u0435 \u0434\u0435\u043A\u043E\u0440\u0430\u0442\u0438\u0432\u043D\u044B\u0435 \u0441\u043B\u043E\u0438 \u043E\u043F\u0443\u0449\u0435\u043D\u044B, \u0447\u0442\u043E\u0431\u044B \u043E\u0442\u0447\u0451\u0442 \u0432\u043B\u0435\u0437 \u0432 \u0447\u0430\u0442"
    };
    return cut;
  }

  // src/plugin/qa.ts
  var SAFE_SLOTS = /* @__PURE__ */ new Set(["logo", "headline", "subhead", "cta", "disclaimer"]);
  async function auditPack() {
    const page = figma.root.children.find((node) => node.type === "PAGE" && node.name === PAGE_NAME);
    if (!page) {
      return {
        issues: [{ level: "error", formatId: "", frameName: "", nodeId: "", text: "\u041D\u0435\u0442 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B \xAB\u0420\u0435\u0441\u0430\u0439\u0437\u044B\xBB. \u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u0441\u043E\u0431\u0435\u0440\u0438\u0442\u0435 \u043F\u0430\u043A\u0435\u0442." }],
        frames: 0
      };
    }
    await page.loadAsync();
    const frames = page.findAll((node) => node.type === "FRAME" && node.getPluginData("pack") === "frame");
    await loadTreeFonts(frames);
    const issues = [];
    const seen = /* @__PURE__ */ new Set();
    for (const frame of frames) {
      const spec = readSpec(frame);
      if (!spec) continue;
      seen.add(spec.id);
      issues.push(...auditFrame(frame, spec));
    }
    let requested = [];
    try {
      requested = JSON.parse(page.getPluginData("formatIds") || "[]");
    } catch (e) {
      requested = [];
    }
    for (const id of requested) {
      if (!seen.has(id)) {
        issues.push({ level: "error", formatId: id, frameName: id, nodeId: "", text: "\u0424\u043E\u0440\u043C\u0430\u0442 \u043D\u0435 \u0441\u043E\u0431\u0440\u0430\u043D \u2014 \u043F\u0430\u043A\u0435\u0442 \u043D\u0435\u043F\u043E\u043B\u043D\u044B\u0439" });
      }
    }
    issues.sort((a, b) => a.level === b.level ? 0 : a.level === "error" ? -1 : 1);
    return { issues, frames: frames.length };
  }
  async function setGuidesVisible(visible) {
    const page = figma.root.children.find((node) => node.type === "PAGE" && node.name === PAGE_NAME);
    if (!page) return;
    await page.loadAsync();
    for (const guide of page.findAll((node) => node.name === "_safe")) guide.visible = visible;
  }
  function auditFrame(frame, spec) {
    var _a, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k;
    if (!nodeIsLive(frame)) return [];
    const issues = [];
    const fail = (text, node = frame) => issues.push(issue("error", spec, node, text));
    const warn = (text, node = frame) => issues.push(issue("warn", spec, node, text));
    if (Math.abs(frame.width - spec.widthPx) > 0.5 || Math.abs(frame.height - spec.heightPx) > 0.5) {
      fail(`\u0420\u0430\u0437\u043C\u0435\u0440 \u043A\u0430\u0434\u0440\u0430 ${Math.round(frame.width)}\xD7${Math.round(frame.height)} \u043D\u0435 \u0440\u0430\u0432\u0435\u043D ${spec.widthPx}\xD7${spec.heightPx}`);
    }
    const expectedName = frame.getPluginData("layerName");
    if (expectedName && frame.name !== expectedName) fail("\u0418\u043C\u044F \u0441\u043B\u043E\u044F \u0440\u0430\u0437\u043E\u0448\u043B\u043E\u0441\u044C \u0441 \u043F\u0440\u0430\u0432\u0438\u043B\u043E\u043C \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u044F \u0444\u0430\u0439\u043B\u043E\u0432");
    const pad = insetsOf(spec);
    for (const child of frame.children) {
      if (!nodeIsLive(child)) continue;
      const slot = child.getPluginData("slot");
      if (!SAFE_SLOTS.has(slot)) continue;
      const box = { x: child.x, y: child.y, w: child.width, h: child.height };
      const label = (_a = ROLE_LABEL[slot]) != null ? _a : slot;
      if (slot === "disclaimer") {
        if (box.x < -1 || box.y < -1 || box.x + box.w > frame.width + 1 || box.y + box.h > frame.height + 1) {
          fail("\u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u0432\u044B\u0445\u043E\u0434\u0438\u0442 \u0437\u0430 \u043A\u0440\u0430\u0439 \u043A\u0430\u0434\u0440\u0430", child);
        }
      } else if (outsideSafe(box, { w: frame.width, h: frame.height }, pad)) {
        fail(`\xAB${label}\xBB \u0432\u044B\u0445\u043E\u0434\u0438\u0442 \u0437\u0430 \u043E\u0445\u0440\u0430\u043D\u043D\u043E\u0435 \u043F\u043E\u043B\u0435`, child);
      }
      const slotH = Number(child.getPluginData("slotH"));
      if (slotH > 0 && child.height > slotH + 1) fail(`\xAB${label}\xBB \u043D\u0435 \u043F\u043E\u043C\u0435\u0449\u0430\u0435\u0442\u0441\u044F \u0432 \u0441\u0432\u043E\u0439 \u0431\u043B\u043E\u043A`, child);
    }
    const legalNodes = frame.findAll((node) => node.visible && roleFromName(node.name) === "disclaimer");
    if (spec.disclaimer === "omit" && legalNodes.length > 0) {
      fail("\u0412 \u044D\u0442\u043E\u043C \u043A\u0430\u0434\u0440\u0435 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u0434\u043E\u043B\u0436\u0435\u043D \u043E\u0442\u0441\u0443\u0442\u0441\u0442\u0432\u043E\u0432\u0430\u0442\u044C", legalNodes[0]);
    }
    if (spec.disclaimer === "required" && legalNodes.length === 0) fail("\u041D\u0435\u0442 \u043E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u043E\u0433\u043E \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430");
    const legalText = findLegalText(frame);
    if (spec.disclaimer === "required" && legalText && !disclaimerMatches(legalText.characters, spec.channel)) {
      fail("\u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u043D\u0435 \u0441\u043E\u0432\u043F\u0430\u0434\u0430\u0435\u0442 \u0441 \u0442\u0435\u043A\u0441\u0442\u043E\u043C \u0431\u0440\u0438\u0444\u0430", legalText);
    }
    if (spec.disclaimer === "required") {
      const bar = (_b = childBySlot(frame, "disclaimer")) != null ? _b : legalNodes[0];
      if (bar && bar.width * bar.height < frame.width * frame.height * 0.05 - 1) {
        fail("\u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u0437\u0430\u043D\u0438\u043C\u0430\u0435\u0442 \u043C\u0435\u043D\u044C\u0448\u0435 5% \u043F\u043B\u043E\u0449\u0430\u0434\u0438 \u043A\u0430\u0434\u0440\u0430", bar);
      }
    }
    const compositionNow = (() => {
      const stored = frame.getPluginData("composition");
      if (stored === "stack" || stored === "split" || stored === "row") return stored;
      return compositionOf(frame.width, frame.height);
    })();
    let shortWideLetter = null;
    if (legalText && spec.legalLetterPx) {
      const letter = smallestGlyph(legalText, "\u043D");
      if (letter > 0 && letter < spec.legalLetterPx - 0.5) {
        if (compositionNow === "split") {
          const bar = (_c = childBySlot(frame, "disclaimer")) != null ? _c : legalNodes[0];
          const fontPx = legalText.fontSize === figma.mixed ? 0 : legalText.fontSize;
          const ttFont = legalFontFloor(spec.legalLetterPx, 0.5);
          const ttNeed = legalTextHeight(disclaimerText(spec.channel).length, ttFont, Math.max(1, (_d = bar == null ? void 0 : bar.width) != null ? _d : frame.width));
          shortWideLetter = {
            letter,
            tt: spec.legalLetterPx,
            packed: bar ? disclaimerBandPacked(legalText.height, legalText.y, bar.height, fontPx) : false,
            ttFits: bar ? ttNeed <= bar.height + 1 : false
          };
        } else {
          fail(`\u0421\u0442\u0440\u043E\u0447\u043D\u0430\u044F \u0431\u0443\u043A\u0432\u0430 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430 ${Math.round(letter)} px, \u043F\u043E \u0422\u0422 \u043D\u0435 \u043C\u0435\u043D\u044C\u0448\u0435 ${spec.legalLetterPx} px`, legalText);
        }
      }
    }
    const ageTextNode = frame.findOne((node) => node.type === "TEXT" && node.name === "age-mark");
    const ageBadge = frame.children.find((child) => child.getPluginData("slot") === "age" || child.name === "age-mark");
    const legalBar = (_e = childBySlot(frame, "disclaimer")) != null ? _e : legalNodes[0];
    const logoForAge = childBySlot(frame, "logo");
    if (ageBadge && logoForAge) {
      const beside = ageBadge.x + 1 >= logoForAge.x + logoForAge.width;
      const under = Math.abs(ageBadge.x - logoForAge.x) <= 4 && ageBadge.y + 1 >= logoForAge.y + logoForAge.height;
      const onLogoLine = Math.abs(ageBadge.y + ageBadge.height / 2 - (logoForAge.y + logoForAge.height / 2)) <= logoForAge.height;
      if (compositionNow === "row") {
        if (!beside && !under) fail("18+ \u0441\u0442\u043E\u0438\u0442 \u043D\u0435 \u0443 \u043B\u043E\u0433\u043E\u0442\u0438\u043F\u0430", ageBadge);
        if (legalBar && ageBadge.y + ageBadge.height > legalBar.y + 2) fail("18+ \u0437\u0430\u0435\u0445\u0430\u043B \u043D\u0430 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440", ageBadge);
      } else if (!(beside && onLogoLine)) {
        fail("18+ \u0441\u0442\u043E\u0438\u0442 \u043D\u0435 \u0441\u043F\u0440\u0430\u0432\u0430 \u043E\u0442 \u043B\u043E\u0433\u043E\u0442\u0438\u043F\u0430", ageBadge);
      }
    }
    if (spec.disclaimer === "required" && legalBar) {
      const leftLimit = Math.max(pad.left + 16, frame.width * 0.16);
      const bottomGap = frame.height - (legalBar.y + legalBar.height);
      const bottomLimit = Math.max(pad.bottom + 8, frame.height * 0.16 + 8);
      if (legalBar.x > leftLimit) fail("\u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u0441\u0442\u043E\u0438\u0442 \u043D\u0435 \u0443 \u043B\u0435\u0432\u043E\u0433\u043E \u043F\u043E\u043B\u044F", legalBar);
      if (bottomGap > bottomLimit) fail("\u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u0441\u0442\u043E\u0438\u0442 \u043D\u0435 \u043D\u0430 \u043D\u0438\u0436\u043D\u0435\u043C \u043A\u0440\u0430\u0435", legalBar);
      if (legalText && (legalText.textAlignHorizontal === "CENTER" || legalText.textAlignVertical === "CENTER")) {
        fail("\u0422\u0435\u043A\u0441\u0442 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430 \u0432\u044B\u0440\u043E\u0432\u043D\u0435\u043D \u043F\u043E \u0446\u0435\u043D\u0442\u0440\u0443", legalText);
      }
    }
    if (spec.ageDigitPx) {
      const ageText = ageTextNode;
      const digit = ageText ? smallestGlyph(ageText, "18") : 0;
      if (ageText && digit > 0 && digit < spec.ageDigitPx - 0.5) {
        fail(`\u0426\u0438\u0444\u0440\u0430 18+ ${Math.round(digit)} px, \u043F\u043E \u0422\u0422 \u043D\u0435 \u043C\u0435\u043D\u044C\u0448\u0435 ${spec.ageDigitPx} px`, ageText);
      }
    }
    if (legalText) {
      const slotH = Number(inherited(legalText, "slotH"));
      if (slotH > 0 && legalText.height > slotH + 1) fail("\u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u043D\u0435 \u043F\u043E\u043C\u0435\u0449\u0430\u0435\u0442\u0441\u044F \u0432 \u043E\u0442\u0432\u0435\u0434\u0451\u043D\u043D\u044B\u0439 \u0431\u043B\u043E\u043A", legalText);
    }
    const sizes = {
      headline: fontSizeOf(frame, "headline"),
      subhead: fontSizeOf(frame, "subhead"),
      disclaimer: legalText && legalText.fontSize !== figma.mixed ? legalText.fontSize : void 0
    };
    for (const message of readingOrderIssues(sizes)) warn(message);
    for (const message of overlaps(frame)) warn(message.text, message.node);
    const logo = childBySlot(frame, "logo");
    if (logo && compositionNow !== "row" && logo.x > Math.max(pad.left, 8) + logo.height * 1.5) {
      fail("\u041B\u043E\u0433\u043E\u0442\u0438\u043F \u043D\u0435 \u0443 \u043B\u0435\u0432\u043E\u0433\u043E \u043A\u0440\u0430\u044F: \u0441\u0435\u0442\u043A\u0430 \u0431\u0440\u0435\u043D\u0434\u0431\u0443\u043A\u0430 \u0434\u0435\u0440\u0436\u0438\u0442 \u0435\u0433\u043E \u0441\u043B\u0435\u0432\u0430, \u043E\u0442\u0441\u0442\u0443\u043F \u0440\u0430\u0432\u0435\u043D \u0432\u044B\u0441\u043E\u0442\u0435 \u0437\u043D\u0430\u043A\u0430", logo);
    }
    const headline = childBySlot(frame, "headline");
    if (headline && headline.x > frame.width * 0.45 && compositionOf(frame.width, frame.height) !== "row") {
      fail("\u0417\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A \u043D\u0435 \u0443 \u043B\u0435\u0432\u043E\u0433\u043E \u043A\u0440\u0430\u044F", headline);
    }
    if (frame.getPluginData("hasArt") === "1") {
      const visual = childBySlot(frame, "visual");
      if (visual) {
        const blocks = frame.children.filter((child) => child !== visual && child.visible).map((child) => ({
          slot: child.getPluginData("slot"),
          x: child.x,
          y: child.y,
          w: child.width,
          h: child.height
        }));
        const stored = frame.getPluginData("composition");
        const composition = stored === "stack" || stored === "split" || stored === "row" ? stored : compositionOf(frame.width, frame.height);
        const cell = brandKvCell(frame.width, frame.height, blocks, composition);
        const storedW = Number(visual.getPluginData("kvW"));
        const storedH = Number(visual.getPluginData("kvH"));
        const content = {
          x: Number(visual.getPluginData("kvX")) || visual.x,
          y: Number(visual.getPluginData("kvY")) || visual.y,
          w: storedW > 0 ? storedW : visual.width,
          h: storedH > 0 ? storedH : visual.height
        };
        const window = { x: visual.x, y: visual.y, w: visual.width, h: visual.height };
        const clipped = content.x < window.x - 1.5 || content.y < window.y - 1.5 || content.x + content.w > window.x + window.w + 1.5 || content.y + content.h > window.y + window.h + 1.5;
        if (clipped) fail("\u041A\u043B\u044E\u0447\u0435\u0432\u043E\u0439 \u0432\u0438\u0437\u0443\u0430\u043B \u043E\u0431\u0440\u0435\u0437\u0430\u043D \u043E\u043A\u043D\u043E\u043C \u043A\u0430\u0434\u0440\u0430", visual);
        const reason = kvContained(content, cell, frame.width, frame.height);
        const insideFrame = content.x >= -1.5 && content.y >= -1.5 && content.x + content.w <= frame.width + 1.5 && content.y + content.h <= frame.height + 1.5;
        if (reason && !reason.includes("\u043D\u0435 \u043A\u0430\u0441\u0430\u0435\u0442\u0441\u044F") && !(reason.includes("\u043E\u043A\u043D\u043E\u043C \u044F\u0447\u0435\u0439\u043A\u0438") && insideFrame)) fail(reason, visual);
        let artBottom = content.y + content.h;
        const layers = "children" in visual ? visual.children : [visual];
        for (const child of layers) {
          if (!nodeIsLive(child) || !child.visible) continue;
          const cut = kvWindowIssue(frame.width, frame.height, boxOf(child, frame), renderBoxOf(child, frame));
          if (cut) fail(cut, child);
          const visible = renderBoxOf(child, frame);
          artBottom = Math.max(artBottom, visible.y + visible.h);
        }
        const legalBar2 = childBySlot(frame, "disclaimer");
        if (legalBar2) {
          const band = kvDeadBandIssue(frame.height, artBottom, legalBar2.y);
          if (band) warn(band, visual);
        }
        const age = frame.children.find((child) => child.getPluginData("slot") === "age");
        const master = pickMaster([{ width: 1920, height: 1080 }, { width: 1080, height: 1920 }], frame.width, frame.height);
        const short = Math.min(frame.width, frame.height);
        const storedAspect = Number(frame.getPluginData("logoAspect"));
        const storedStacked = frame.getPluginData("logoStacked");
        const ceiling = achievableCard({
          width: frame.width,
          height: frame.height,
          safePx: spec.safePx,
          logoAspect: storedAspect > 0.2 ? storedAspect : master.height > master.width ? 0.4 : 6.5,
          stackedLogo: storedStacked === "1" ? true : storedStacked === "0" ? false : master.height > master.width,
          ageW: (_f = age == null ? void 0 : age.width) != null ? _f : Math.round(short * 0.05),
          ageH: (_g = age == null ? void 0 : age.height) != null ? _g : Math.round(short * 0.04),
          legal: spec.disclaimer === "required",
          insets: spec.safeTop != null ? {
            top: spec.safeTop,
            right: (_h = spec.safeRight) != null ? _h : spec.safePx,
            bottom: (_i = spec.safeBottom) != null ? _i : spec.safePx,
            left: (_j = spec.safeLeft) != null ? _j : spec.safePx
          } : void 0,
          legalFontPx: Math.max(legalFontFloor(spec.legalLetterPx, 0.5), typeLimits(frame.width, frame.height, composition).disclaimer.min),
          legalChars: spec.disclaimer === "required" ? disclaimerText(spec.channel).length : 0
        });
        const share = kvShareIssue(content, cell, frame.width, frame.height, ceiling);
        if (share && shortWideLetter && share.startsWith("\u0424\u043E\u0440\u043C\u0430\u0442 \u0432\u043C\u0435\u0449\u0430\u0435\u0442 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443")) {
          const judged = wideLetterCeiling(share, shortWideLetter.letter, shortWideLetter.tt, shortWideLetter.packed, shortWideLetter.ttFits);
          if (judged.line) warn(judged.line, visual);
          if (judged.remark && legalText) warn(judged.remark, legalText);
          shortWideLetter = null;
        } else if (share) {
          if (share.startsWith("\u0424\u043E\u0440\u043C\u0430\u0442 \u0432\u043C\u0435\u0449\u0430\u0435\u0442 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443") || share.includes("\u043D\u0435 \u043E\u0441\u0442\u0430\u0432\u043B\u044F\u044E\u0442 \u043C\u0435\u0441\u0442\u0430")) warn(share, visual);
          else fail(share, visual);
        }
        const ratio = frame.width / Math.max(1, frame.height);
        const cardShare = content.w * content.h / Math.max(1, frame.width * frame.height);
        const stamp = wideStampIssue(cardShare, ceiling.share, composition, ratio);
        if (stamp) fail(stamp, visual);
        for (const other of frame.children) {
          if (other === visual || !other.visible) continue;
          const slot = other.getPluginData("slot");
          if (slot !== "logo" && slot !== "headline" && slot !== "subhead" && slot !== "cta" && slot !== "disclaimer" && slot !== "age") continue;
          const overlapW = Math.min(content.x + content.w, other.x + other.width) - Math.max(content.x, other.x);
          const overlapH = Math.min(content.y + content.h, other.y + other.height) - Math.max(content.y, other.y);
          if (overlapW > 1 && overlapH > 1) {
            fail(`\u041A\u043B\u044E\u0447\u0435\u0432\u043E\u0439 \u0432\u0438\u0437\u0443\u0430\u043B \u043D\u0430\u0435\u0437\u0436\u0430\u0435\u0442 \u043D\u0430 \xAB${slot === "age" ? "18+" : (_k = ROLE_LABEL[slot]) != null ? _k : slot}\xBB`, visual);
          }
        }
      }
    }
    if (shortWideLetter && legalText) {
      const judged = wideLetterCeiling(null, shortWideLetter.letter, shortWideLetter.tt, shortWideLetter.packed, shortWideLetter.ttFits);
      if (judged.remark) warn(judged.remark, legalText);
    }
    if (logo && distorted(logo)) warn("\u0424\u043E\u0440\u043C\u0430 \u043B\u043E\u0433\u043E\u0442\u0438\u043F\u0430 \u0438\u0441\u043A\u0430\u0436\u0435\u043D\u0430: \u043C\u0430\u0441\u0448\u0442\u0430\u0431 \u043F\u043E \u043E\u0441\u044F\u043C \u0440\u0430\u0437\u043D\u044B\u0439", logo);
    if (logo && "effects" in logo && Array.isArray(logo.effects)) {
      const shadow = logo.effects.some((effect) => effect.visible !== false && effect.type === "DROP_SHADOW");
      if (shadow) warn("\u0423 \u043B\u043E\u0433\u043E\u0442\u0438\u043F\u0430 \u0442\u0435\u043D\u044C \u2014 \u0431\u0440\u0435\u043D\u0434\u0431\u0443\u043A \u044D\u0442\u043E \u0437\u0430\u043F\u0440\u0435\u0449\u0430\u0435\u0442", logo);
    }
    const proof = /* @__PURE__ */ new Set();
    const offerParts = [];
    for (const node of frame.findAll((child) => child.type === "TEXT")) {
      const text = node;
      if (text.name === "ad-label" || text.name === "age-mark") continue;
      if (inherited(text, "slot") === "disclaimer") continue;
      offerParts.push(text.characters);
      for (const message of proofIssues(text.characters)) proof.add(message);
    }
    for (const message of proof) fail(message);
    if (spec.channel !== "ai" && frame.getPluginData("hasArt") !== "1" && offerParts.length > 0 && offerMissing(offerParts.join("\n"))) {
      warn("\u0412 \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043A\u0435 \u0438 \u043F\u043E\u0434\u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043A\u0435 \u043D\u0435\u0442 \u043C\u0430\u0440\u043A\u0435\u0440\u0430 \u043E\u0444\u0444\u0435\u0440\u0430: \xAB\u043B\u044C\u0433\u043E\u0442\xBB \u0438\u043B\u0438 \xAB140\xBB");
    }
    const agePresent = frame.findAll((node) => {
      if (!node.visible || node.type !== "TEXT" || node.name !== "age-mark") return false;
      return node.characters.replace(/\s+/g, "") === "18+";
    }).length > 0;
    if (expectsAgeMark(spec) && !agePresent) fail("\u041D\u0430 \u043A\u0430\u0434\u0440\u0435 \u043D\u0435\u0442 \u043E\u0442\u043C\u0435\u0442\u043A\u0438 18+");
    if (!expectsAgeMark(spec) && agePresent) fail("\u041D\u0430 \u044D\u0442\u043E\u043C \u043A\u0430\u0434\u0440\u0435 \u043D\u0435 \u0434\u043E\u043B\u0436\u043D\u043E \u0431\u044B\u0442\u044C 18+");
    if (spec.maxTextShare && spec.maxTextShare > 0 && textShareOf(frame) > spec.maxTextShare) {
      warn(`\u0422\u0435\u043A\u0441\u0442 \u0437\u0430\u043D\u0438\u043C\u0430\u0435\u0442 \u0431\u043E\u043B\u044C\u0448\u0435 ${Math.round(spec.maxTextShare * 100)}% \u043F\u043B\u043E\u0449\u0430\u0434\u0438 \u2014 \u043B\u0438\u043C\u0438\u0442 VK Ads`);
    }
    return issues;
  }
  var OVERLAP_SLOTS2 = ["logo", "headline", "subhead", "cta", "visual", "disclaimer", "age"];
  var SLOT_LABEL = __spreadProps(__spreadValues({}, ROLE_LABEL), { age: "18+" });
  function overlaps(frame) {
    var _a, _b;
    const full = frame.width * frame.height * 0.8;
    const blocks = frame.children.filter((child) => nodeIsLive(child) && child.visible && OVERLAP_SLOTS2.includes(child.getPluginData("slot")) && child.getPluginData("plate") !== "1" && child.width * child.height < full);
    const found = [];
    for (let i = 0; i < blocks.length; i += 1) {
      for (let j = i + 1; j < blocks.length; j += 1) {
        const a = blocks[i];
        const b = blocks[j];
        const slotA = a.getPluginData("slot");
        const slotB = b.getPluginData("slot");
        if (slotA === slotB) continue;
        const laidA = { x: a.x, y: a.y, w: a.width, h: a.height, slot: slotA, name: a.name };
        const laidB = { x: b.x, y: b.y, w: b.width, h: b.height, slot: slotB, name: b.name };
        if (!blockingOverlap(laidA, laidB)) continue;
        const front = slotA === "visual" ? b : a;
        found.push({ text: `\xAB${(_a = SLOT_LABEL[slotA]) != null ? _a : slotA}\xBB \u043D\u0430\u0435\u0437\u0436\u0430\u0435\u0442 \u043D\u0430 \xAB${(_b = SLOT_LABEL[slotB]) != null ? _b : slotB}\xBB`, node: front });
      }
    }
    return found;
  }
  function distorted(node) {
    if (!nodeIsLive(node) || !("relativeTransform" in node)) return false;
    try {
      const transform = node.relativeTransform;
      const sx = Math.hypot(transform[0][0], transform[1][0]);
      const sy = Math.hypot(transform[0][1], transform[1][1]);
      if (sx <= 1e-3 || sy <= 1e-3) return false;
      return Math.abs(sx - sy) / Math.max(sx, sy) > 0.08;
    } catch (e) {
      return false;
    }
  }
  function findLegalText(frame) {
    const slot = childBySlot(frame, "disclaimer");
    if (!slot) return null;
    return longestText(textsIn(slot));
  }
  function fontSizeOf(frame, slot) {
    const node = childBySlot(frame, slot);
    if (!node) return void 0;
    const sizes = textsIn(node).map((text) => text.fontSize).filter((size) => size !== figma.mixed);
    if (sizes.length === 0) return void 0;
    return Math.max(...sizes);
  }
  function textsIn(node) {
    if (node.type === "TEXT") return [node];
    if ("findAll" in node) return node.findAll((child) => child.type === "TEXT");
    return [];
  }
  function longestText(nodes) {
    if (nodes.length === 0) return null;
    return nodes.reduce((best, text) => text.characters.length >= best.characters.length ? text : best);
  }
  function childBySlot(frame, slot) {
    return frame.children.find((child) => child.getPluginData("slot") === slot);
  }
  function inherited(node, key) {
    let current = node;
    while (current && current.type !== "PAGE" && current.type !== "DOCUMENT") {
      if ("getPluginData" in current) {
        const value = current.getPluginData(key);
        if (value) return value;
      }
      current = current.parent;
    }
    return "";
  }
  function insetsOf(spec) {
    var _a, _b, _c, _d;
    if (spec.safeTop == null && spec.safeRight == null && spec.safeBottom == null && spec.safeLeft == null) {
      const inset = spec.safePx;
      return { top: inset, right: inset, bottom: inset, left: inset };
    }
    return {
      top: (_a = spec.safeTop) != null ? _a : 0,
      right: (_b = spec.safeRight) != null ? _b : 0,
      bottom: (_c = spec.safeBottom) != null ? _c : 0,
      left: (_d = spec.safeLeft) != null ? _d : 0
    };
  }
  function smallestGlyph(node, chars) {
    var _a, _b;
    let size = Infinity;
    let font = null;
    for (let i = 0; i < node.characters.length; i += 1) {
      const value = node.getRangeFontSize(i, i + 1);
      if (typeof value === "number" && value < size) {
        size = value;
        const name = node.getRangeFontName(i, i + 1);
        font = name === figma.mixed ? null : name;
      }
    }
    if (!font || !Number.isFinite(size)) return 0;
    let probe = null;
    try {
      probe = figma.createText();
      probe.fontName = font;
      probe.fontSize = size;
      probe.characters = chars;
      return (_b = (_a = probe.absoluteRenderBounds) == null ? void 0 : _a.height) != null ? _b : 0;
    } catch (e) {
      return 0;
    } finally {
      probe == null ? void 0 : probe.remove();
    }
  }
  function readSpec(frame) {
    try {
      const spec = JSON.parse(frame.getPluginData("spec"));
      if (!spec || typeof spec.id !== "string" || typeof spec.widthPx !== "number") return null;
      return spec;
    } catch (e) {
      return null;
    }
  }
  function issue(level, spec, node, text) {
    return { level, formatId: spec.id, frameName: spec.title || node.name, nodeId: node.id, text };
  }

  // src/plugin/geometryReport.ts
  var ROUND = (value) => Math.round(value * 10) / 10;
  function lineHeightOf(node) {
    const value = node.lineHeight;
    if (value === figma.mixed) return "mixed";
    if (value.unit === "AUTO") return "auto";
    return `${value.value}${value.unit === "PERCENT" ? "%" : "px"}`;
  }
  function lineCount(node) {
    const value = node.lineHeight;
    if (value === figma.mixed || node.fontSize === figma.mixed) return void 0;
    const step = value.unit === "PIXELS" ? value.value : node.fontSize * (value.unit === "PERCENT" ? value.value / 100 : 1.2);
    if (step <= 0) return void 0;
    return Math.max(1, Math.round(node.height / step));
  }
  function fillMode(node) {
    if (!("fills" in node) || !Array.isArray(node.fills)) return void 0;
    const image = node.fills.find((fill) => fill.type === "IMAGE" && fill.visible !== false);
    return image && image.type === "IMAGE" ? image.scaleMode : void 0;
  }
  function walk(node, frame, depth) {
    if (!nodeIsLive(node) || !nodeIsLive(frame)) {
      return { name: "\u0441\u043D\u044F\u0442", type: "removed", x: 0, y: 0, w: 0, h: 0 };
    }
    const box = boxOf(node, frame);
    const drawn = renderBoxOf(node, frame);
    const item = {
      name: node.name,
      type: node.type,
      x: ROUND(box.x),
      y: ROUND(box.y),
      w: ROUND(box.w),
      h: ROUND(box.h)
    };
    try {
      if ("rotation" in node && Math.abs(node.rotation) > 0.05) item.rot = ROUND(node.rotation);
    } catch (e) {
      return item;
    }
    if (!nodeIsLive(node)) return item;
    if (!node.visible) item.vis = false;
    if ("clipsContent" in node && node.clipsContent) item.clips = true;
    if (Math.abs(drawn.x - box.x) > 0.5 || Math.abs(drawn.y - box.y) > 0.5 || Math.abs(drawn.w - box.w) > 0.5 || Math.abs(drawn.h - box.h) > 0.5) {
      item.render = [ROUND(drawn.x), ROUND(drawn.y), ROUND(drawn.w), ROUND(drawn.h)];
    }
    const fill = fillMode(node);
    if (fill) item.fill = fill;
    if (node.type === "TEXT") {
      const font = node.fontName === figma.mixed ? null : node.fontName;
      if (font) item.font = `${font.family} ${font.style}`;
      if (node.fontSize !== figma.mixed) item.size = ROUND(node.fontSize);
      item.lh = lineHeightOf(node);
      item.chars = node.characters.length;
      item.textH = ROUND(node.height);
      const lines = lineCount(node);
      if (lines) item.lines = lines;
      const slot = node.getPluginData("slot") || node.name;
      if (slot === "disclaimer" || node.name === "disclaimer-text") item.glyph = ROUND(smallestGlyph(node, "\u043D"));
      if (node.name === "age-mark") item.glyph = ROUND(smallestGlyph(node, "18"));
    }
    if (!nodeIsLive(node)) return item;
    const children = "children" in node ? node.children.filter((child) => nodeIsLive(child)) : [];
    if (depth > 0 && children.length > 0) {
      item.children = children.map((child) => walk(child, frame, depth - 1));
    } else if (children.length > 0) {
      item.children = [{ name: `\u2026${children.length}`, type: "omitted", x: 0, y: 0, w: 0, h: 0 }];
    }
    return item;
  }
  function frameOf(node, id) {
    if (!nodeIsLive(node)) return { id, name: "\u0441\u043D\u044F\u0442", w: 0, h: 0, layers: [] };
    let rot;
    try {
      rot = Math.abs(node.rotation) > 0.05 ? ROUND(node.rotation) : void 0;
    } catch (e) {
      rot = void 0;
    }
    return {
      id,
      name: node.name,
      w: ROUND(node.width),
      h: ROUND(node.height),
      rot,
      clips: node.clipsContent,
      layers: node.children.filter((child) => nodeIsLive(child)).map((child) => walk(child, node, 5))
    };
  }
  async function collectGeometry() {
    const masters = [];
    for (const page of figma.root.children) {
      if (page.type !== "PAGE") continue;
      await page.loadAsync();
      for (const node of page.findAll((child) => child.type === "FRAME" && (child.name === "KV_Trail" || child.name === "KV_Trail1"))) {
        masters.push(frameOf(node));
      }
    }
    const resize = figma.root.children.find((node) => node.type === "PAGE" && node.name === PAGE_NAME);
    const frames = [];
    if (resize && resize.type === "PAGE") {
      await resize.loadAsync();
      const built = resize.findAll((node) => node.type === "FRAME" && node.getPluginData("pack") === "frame");
      for (const frame of built) {
        let id = frame.name;
        try {
          id = JSON.parse(frame.getPluginData("spec")).id || frame.name;
        } catch (e) {
          id = frame.name;
        }
        frames.push(frameOf(frame, id));
      }
    }
    return buildGeometryReport({ masters, frames });
  }

  // src/plugin/template.ts
  async function useContractorMasters() {
    return focusContractorMasters(createFallback);
  }
  async function createFallback() {
    await loadBrandFonts();
    const frame = figma.createFrame();
    frame.name = "\u0427\u0435\u0440\u043D\u043E\u0432\u0438\u043A \u2014 \u043D\u0435 KV_Trail";
    frame.resize(960, 540);
    frame.clipsContent = true;
    frame.fills = [{ type: "SOLID", color: { r: 0.91, g: 0.92, b: 0.94 } }];
    frame.setPluginData("fallback", "1");
    const note = figma.createText();
    note.name = "note";
    note.fontName = uiFont("Regular");
    note.fontSize = 28;
    note.characters = "\u042D\u0442\u043E \u043D\u0435 \u043C\u0430\u0441\u0442\u0435\u0440.\n\u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u0444\u0430\u0439\u043B \xAB\u0418\u0441\u0445\u043E\u0434\u043D\u0438\u043A\u0438 \u0434\u043B\u044F \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A\u043E\u0432\xBB\n\u0438 \u0432\u044B\u0434\u0435\u043B\u0438\u0442\u0435 KV_Trail \u0438 KV_Trail1.";
    note.fills = [{ type: "SOLID", color: { r: 0.12, g: 0.14, b: 0.18 } }];
    note.textAlignHorizontal = "LEFT";
    note.lineHeight = { unit: "PERCENT", value: 120 };
    note.textAutoResize = "HEIGHT";
    note.resize(820, note.height);
    frame.appendChild(note);
    note.x = 64;
    note.y = 180;
    const center = figma.viewport.center;
    frame.x = Math.round(center.x - 480);
    frame.y = Math.round(center.y - 270);
    figma.currentPage.selection = [frame];
    figma.viewport.scrollAndZoomIntoView([frame]);
  }

  // src/code.ts
  var running = false;
  var documentMasters = null;
  figma.showUI(__html__, { width: 400, height: 780, themeColors: true });
  void boot();
  figma.on("selectionchange", () => {
    publishMasters();
  });
  figma.ui.onmessage = (message) => {
    void handle(message);
  };
  async function boot() {
    const saved = await figma.clientStorage.getAsync("formats");
    let formats = null;
    if (saved) {
      try {
        formats = parseFormats(saved);
      } catch (e) {
        formats = null;
      }
    }
    const ai = readAiSettings(await figma.clientStorage.getAsync("ai-settings"));
    post({ type: "init", formats, ai });
    publishMasters();
    void scanDocumentMasters();
  }
  async function handle(message) {
    try {
      if (message.type === "generate") {
        if (running) {
          post({ type: "error", message: "\u0421\u0431\u043E\u0440\u043A\u0430 \u0443\u0436\u0435 \u0438\u0434\u0451\u0442. \u041D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u0421\u0442\u043E\u043F\xBB, \u0447\u0442\u043E\u0431\u044B \u043F\u0440\u0435\u0440\u0432\u0430\u0442\u044C." });
          return;
        }
        running = true;
        try {
          const saved = readAiSettings(await figma.clientStorage.getAsync("ai-settings"));
          const ai = withSavedApiKey(message.ai, saved);
          await figma.clientStorage.setAsync("ai-settings", ai);
          const result = await generatePack(__spreadProps(__spreadValues({}, message), { ai }));
          post({ type: "generated", count: result.count, warnings: result.warnings, notes: result.notes, painted: result.painted, source: result.source, playback: result.playback });
          const qa = await auditPack();
          post({ type: "qa", issues: qa.issues, frames: qa.frames });
          const from = result.source ? `${result.source} ` : "";
          const note = result.painted > 0 ? ` \u0424\u043E\u043D\u043E\u0432 \u0434\u043E\u0440\u0438\u0441\u043E\u0432\u0430\u043D\u043E: ${result.painted}.` : "";
          const head = `${from}\u0421\u043E\u0431\u0440\u0430\u043D\u043E \u043A\u0430\u0434\u0440\u043E\u0432: ${result.count}.${note}`;
          figma.notify(result.gesture ? `${head} ${result.gesture}` : head);
        } finally {
          running = false;
          post({ type: "done" });
        }
        return;
      }
      if (message.type === "gen-result") {
        settleImage(message.id, message.error, message.bytes);
        return;
      }
      if (message.type === "gemini-fetch") {
        const id = message.id;
        const apiKey = message.settings.apiKey;
        try {
          const image = await fetchGemini(message.settings, message.prompt, message.ratio, message.imageBase64);
          post({ type: "gemini-image", id, data: image.data, mime: image.mime });
        } catch (error) {
          post({ type: "gemini-image", id, error: hideKey(describeThrown(error), apiKey) });
        }
        return;
      }
      if (message.type === "cancel") {
        cancelGeneration();
        return;
      }
      if (message.type === "save-ai") {
        const saved = readAiSettings(await figma.clientStorage.getAsync("ai-settings"));
        await figma.clientStorage.setAsync("ai-settings", withSavedApiKey(readAiSettings(message.ai), saved));
        return;
      }
      if (message.type === "audit") {
        const qa = await auditPack();
        post({ type: "qa", issues: qa.issues, frames: qa.frames });
        return;
      }
      if (message.type === "geometry") {
        const report = await collectGeometry();
        post({ type: "geometry", json: JSON.stringify(report) });
        return;
      }
      if (message.type === "template") {
        const note = await useContractorMasters();
        figma.notify(note);
        post({ type: "log", text: note });
        publishMasters();
        return;
      }
      if (message.type === "save-formats") {
        const formats = parseFormats(message.formats);
        await figma.clientStorage.setAsync("formats", formats);
        post({ type: "init", formats });
        return;
      }
      if (message.type === "reset-formats") {
        await figma.clientStorage.deleteAsync("formats");
        post({ type: "init", formats: null });
        return;
      }
      if (message.type === "guides") {
        await setGuidesVisible(message.visible);
        return;
      }
      if (message.type === "focus") {
        await focusNode(message.nodeId);
      }
    } catch (error) {
      const text = error instanceof Error ? error.message : String(error);
      post({ type: "error", message: text });
      figma.notify(text, { error: true });
    }
  }
  async function focusNode(nodeId) {
    if (!nodeId) return;
    const node = await figma.getNodeByIdAsync(nodeId);
    if (!node || skipMissingNode(nodeId, { removed: node.removed })) return;
    if (node.type === "DOCUMENT" || node.type === "PAGE") return;
    let parent = node.parent;
    while (parent && parent.type !== "PAGE") parent = parent.parent;
    if ((parent == null ? void 0 : parent.type) === "PAGE") await figma.setCurrentPageAsync(parent);
    figma.currentPage.selection = [node];
    figma.viewport.scrollAndZoomIntoView([node]);
  }
  function publishMasters() {
    var _a;
    const selected = describeSelection();
    if (selected.some((item) => isLayoutDiagram(item.name))) {
      post({ type: "selection", masters: selected, scope: "selection" });
      return;
    }
    const picked = selected.filter((item) => contractorMasterKind(item.name));
    if (documentMasters === null && picked.length === 0) {
      post({ type: "selection", masters: [], scope: "pending" });
      return;
    }
    const chosen = chooseContractorMasters(
      [...picked, ...documentMasters != null ? documentMasters : []],
      picked.length > 0 ? new Set(picked) : void 0
    );
    if (chosen.length === 0) {
      post({ type: "selection", masters: [], scope: "missing" });
      return;
    }
    const scope = picked.length > 0 ? "selection" : "document";
    const origin = (_a = masterPageNote(chosen, figma.currentPage.name)) != null ? _a : void 0;
    post(origin ? { type: "selection", masters: chosen, scope, origin } : { type: "selection", masters: chosen, scope });
  }
  async function scanDocumentMasters() {
    try {
      const nodes = await findContractorMasters();
      documentMasters = nodes.map((node) => {
        var _a;
        return describeMaster(node, (_a = pageOf(node)) == null ? void 0 : _a.name);
      });
      publishMasters();
    } catch (error) {
      const text = error instanceof Error ? error.message : String(error);
      post({ type: "error", message: text });
    }
  }
  function post(message) {
    figma.ui.postMessage(message);
  }
  function hideKey(text, apiKey) {
    const secret = apiKey.trim();
    const clean = secret ? text.split(secret).join("\u2026") : text;
    return clean.replace(/\s+/g, " ").slice(0, 240);
  }
})();
