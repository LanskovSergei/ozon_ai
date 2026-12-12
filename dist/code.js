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

  // src/shared/ai.ts
  var DEFAULT_AI = {
    enabled: true,
    apiKey: "",
    model: "gemini-nano-banana-2.1",
    size: "2K",
    anchor: "center",
    keep: true,
    extra: "",
    apiMode: "interactions",
    baseUrl: "https://generativelanguage.googleapis.com"
  };
  function readAiSettings(raw) {
    const record = raw && typeof raw === "object" ? raw : {};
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
      baseUrl
    };
  }

  // src/shared/units.ts
  function mmToPx(mm, dpi) {
    return Math.round(mm / 25.4 * dpi);
  }

  // src/shared/formats.ts
  function digital(id, title, width, height, hint, defaultOn = false) {
    const shortSide = Math.min(width, height);
    const safePx = height <= 120 ? Math.max(4, Math.round(height * 0.08)) : Math.max(8, Math.round(shortSide * 0.04));
    return {
      id,
      channel: "digital",
      title,
      sizeLabel: `${width}x${height}`,
      widthPx: width,
      heightPx: height,
      safePx,
      fileKind: "jpg",
      disclaimer: "required",
      defaultOn,
      hint
    };
  }
  function screen(channel, id, title, width, height, hint, defaultOn = false) {
    const shortSide = Math.min(width, height);
    return {
      id,
      channel,
      title,
      sizeLabel: `${width}x${height}`,
      widthPx: width,
      heightPx: height,
      safePx: Math.max(16, Math.round(shortSide * 0.05)),
      fileKind: "mp4",
      disclaimer: channel === "ai" ? "omit" : "required",
      defaultOn,
      hint
    };
  }
  function printFormat(id, title, widthMm, heightMm, dpi, safeMm, hint, defaultOn = false) {
    return {
      id,
      channel: "ooh",
      title,
      sizeLabel: `${widthMm}x${heightMm}`,
      widthPx: mmToPx(widthMm, dpi),
      heightPx: mmToPx(heightMm, dpi),
      safePx: mmToPx(safeMm, dpi),
      fileKind: "tiff",
      disclaimer: "required",
      defaultOn,
      hint,
      widthMm,
      heightMm,
      dpi
    };
  }
  var STARTER_FORMATS = [
    printFormat("ooh-city", "\u0421\u0438\u0442\u0438\u0444\u043E\u0440\u043C\u0430\u0442", 1200, 1800, 30, 40, "1200\xD71800 \u043C\u043C, 30 dpi. \u0412\u044B\u043B\u0435\u0442\u044B \u0432 \u043A\u0430\u0434\u0440 \u043D\u0435 \u0432\u0445\u043E\u0434\u044F\u0442.", true),
    printFormat("ooh-billboard", "\u0429\u0438\u0442 6\xD73", 6e3, 3e3, 12, 80, "6000\xD73000 \u043C\u043C, 12 dpi. \u0412\u044B\u043B\u0435\u0442\u044B \u0432 \u043A\u0430\u0434\u0440 \u043D\u0435 \u0432\u0445\u043E\u0434\u044F\u0442.", true),
    printFormat("ooh-supersite", "\u0421\u0443\u043F\u0435\u0440\u0441\u0430\u0439\u0442 15\xD75", 15e3, 5e3, 6, 150, "15000\xD75000 \u043C\u043C, 6 dpi. \u0412\u044B\u043B\u0435\u0442\u044B \u0432 \u043A\u0430\u0434\u0440 \u043D\u0435 \u0432\u0445\u043E\u0434\u044F\u0442."),
    printFormat("ooh-pillar", "\u041F\u0438\u043B\u043B\u0430\u0440", 1400, 3e3, 24, 50, "1400\xD73000 \u043C\u043C, 24 dpi. \u0412\u044B\u043B\u0435\u0442\u044B \u0432 \u043A\u0430\u0434\u0440 \u043D\u0435 \u0432\u0445\u043E\u0434\u044F\u0442."),
    screen("dooh", "dooh-fhd", "DOOH FHD", 1920, 1080, "\u0413\u043E\u0440\u0438\u0437\u043E\u043D\u0442\u0430\u043B\u044C\u043D\u044B\u0439 \u044D\u043A\u0440\u0430\u043D", true),
    screen("dooh", "dooh-portrait", "DOOH \u043F\u043E\u0440\u0442\u0440\u0435\u0442", 1080, 1920, "\u0412\u0435\u0440\u0442\u0438\u043A\u0430\u043B\u044C\u043D\u044B\u0439 \u044D\u043A\u0440\u0430\u043D", true),
    screen("dooh", "dooh-uhd", "DOOH 4K", 3840, 2160, "\u0413\u043E\u0440\u0438\u0437\u043E\u043D\u0442\u0430\u043B\u044C\u043D\u044B\u0439 4K"),
    screen("dooh", "dooh-hd", "DOOH HD", 1280, 720, "\u0413\u043E\u0440\u0438\u0437\u043E\u043D\u0442\u0430\u043B\u044C\u043D\u044B\u0439 HD"),
    screen("dooh", "dooh-square", "DOOH \u043A\u0432\u0430\u0434\u0440\u0430\u0442", 1080, 1080, "\u041A\u0432\u0430\u0434\u0440\u0430\u0442\u043D\u044B\u0439 \u044D\u043A\u0440\u0430\u043D"),
    digital("d-300x250", "\u041C\u0435\u0434\u0438\u0430\u0431\u0430\u043D\u043D\u0435\u0440", 300, 250, "Yandex / VK / myTarget", true),
    digital("d-240x400", "240\xD7400", 240, 400, "Yandex"),
    digital("d-300x600", "300\xD7600", 300, 600, "Yandex", true),
    digital("d-728x90", "728\xD790", 728, 90, "Yandex", true),
    digital("d-160x600", "160\xD7600", 160, 600, "Yandex"),
    digital("d-970x250", "970\xD7250", 970, 250, "Yandex"),
    digital("d-320x50", "320\xD750", 320, 50, "\u041C\u043E\u0431\u0438\u043B\u044C\u043D\u044B\u0439 \u0431\u0430\u043D\u043D\u0435\u0440"),
    digital("d-320x100", "320\xD7100", 320, 100, "\u041C\u043E\u0431\u0438\u043B\u044C\u043D\u044B\u0439 \u0431\u0430\u043D\u043D\u0435\u0440"),
    digital("d-336x280", "336\xD7280", 336, 280, "IAB"),
    digital("d-1080", "\u041A\u0432\u0430\u0434\u0440\u0430\u0442 1080", 1080, 1080, "VK / performance", true),
    digital("d-1080x1350", "\u041F\u043E\u0440\u0442\u0440\u0435\u0442 4:5", 1080, 1350, "VK"),
    digital("d-stories", "Stories", 1080, 1920, "Stories", true),
    digital("d-1920x1080", "\u041E\u0431\u043B\u043E\u0436\u043A\u0430 16:9", 1920, 1080, "Digital / video cover", true),
    screen("ai", "ai-fhd", "AI-\u0440\u043E\u043B\u0438\u043A", 1920, 1080, "\u041A\u0430\u0434\u0440 \u0440\u0430\u0441\u043A\u0430\u0434\u0440\u043E\u0432\u043A\u0438. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u043D\u0435 \u0441\u0442\u0430\u0432\u0438\u0442\u0441\u044F. \u0420\u0430\u0437\u043C\u0435\u0440 \u0437\u0430\u043C\u0435\u043D\u0438\u0442\u0435, \u0435\u0441\u043B\u0438 \u0432\u043E \u0432\u043A\u043B\u0430\u0434\u043A\u0435 \u0422\u0422 \u043E\u043D \u0434\u0440\u0443\u0433\u043E\u0439.", true)
  ];
  var CHANNELS = ["ooh", "dooh", "digital", "ai"];
  var KINDS = ["jpg", "png", "gif", "html", "tiff", "mp4"];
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
    mp4: "mp4"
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
  function rowsFromText(text2) {
    const trimmed = text2.trim();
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
    return {
      id,
      channel,
      title,
      sizeLabel,
      widthPx,
      heightPx,
      safePx,
      fileKind,
      disclaimer,
      defaultOn,
      hint
    };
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

  // src/plugin/bridge.ts
  var pending = /* @__PURE__ */ new Map();
  var sequence = 0;
  function requestImage(payload) {
    const id = sequence + 1;
    sequence = id;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (!pending.has(id)) return;
        pending.delete(id);
        reject(new Error("\u0442\u0430\u0439\u043C\u0430\u0443\u0442 \u0434\u043E\u0440\u0438\u0441\u043E\u0432\u043A\u0438"));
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
      figma.ui.postMessage({
        type: "gen",
        id,
        bytes: payload.bytes,
        ratio: payload.ratio,
        settings: payload.settings
      });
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
  function roleFromName(name) {
    var _a;
    const normalized = name.trim().toLowerCase().replace(/ё/g, "\u0435");
    const token = (_a = normalized.split(/[\s/_|#.:-]+/)[0]) != null ? _a : normalized;
    for (const role of ROLES) {
      if (ALIASES[role].some((alias) => alias === normalized || alias === token)) return role;
    }
    return null;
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
    const scale = Math.sqrt(width * height / (masterW * masterH));
    let factor = scale;
    if (clamp) {
      if (box.w * factor > width * 0.92) factor = width * 0.92 / box.w;
      if (box.h * factor > height * 0.92) factor = height * 0.92 / box.h;
    }
    const nextW = box.w * factor;
    const nextH = box.h * factor;
    return {
      k: Math.max(0.01, factor),
      x: axisPos(box.x, box.w, masterW, width, nextW, scale, clamp, inset),
      y: axisPos(box.y, box.h, masterH, height, nextH, scale, clamp, inset)
    };
  }
  function isFullBleed(box, masterW, masterH) {
    return box.x <= masterW * 0.03 && box.y <= masterH * 0.03 && box.x + box.w >= masterW * 0.97 && box.y + box.h >= masterH * 0.97 && box.w <= masterW * 1.1 && box.h <= masterH * 1.1;
  }
  function isPlate(layer) {
    const name = layer.name || "";
    if (name.includes("#bg")) return true;
    if (name.includes("#fix")) return false;
    const role = roleFromName(name);
    if (role === "bg" || role === "visual") return true;
    if (role === "logo" || role === "headline" || role === "subhead" || role === "cta" || role === "disclaimer") return false;
    if (layer.type === "TEXT") return false;
    if (layer.hasImage) return layer.w * layer.h >= layer.masterW * layer.masterH * 0.2;
    return layer.w * layer.h >= layer.masterW * layer.masterH * 0.6;
  }

  // src/shared/brand.ts
  var DISCLAIMER = [
    "\u041E\u041E\u041E \xAB\u041E\u0417\u041E\u041D \u0411\u0410\u041D\u041A\xBB",
    "\u041E\u0426\u0415\u041D\u0418\u0412\u0410\u0419\u0422\u0415 \u0421\u0412\u041E\u0418 \u0424\u0418\u041D\u0410\u041D\u0421\u041E\u0412\u042B\u0415 \u0412\u041E\u0417\u041C\u041E\u0416\u041D\u041E\u0421\u0422\u0418 \u0418 \u0420\u0418\u0421\u041A\u0418.",
    "\u041B\u044C\u0433\u043E\u0442\u043D\u044B\u0439 \u043F\u0435\u0440\u0438\u043E\u0434 \u0434\u043E 140 \u0434\u043D\u0435\u0439 \u043F\u0440\u0435\u0434\u043E\u0441\u0442\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u0417\u0430\u0435\u043C\u0449\u0438\u043A\u0443 \u043D\u0430 \u043F\u043E\u043A\u0443\u043F\u043A\u0438 \u0442\u043E\u0432\u0430\u0440\u043E\u0432 \u043D\u0430 Ozon \u043F\u0440\u0438 \u043D\u0430\u043B\u0438\u0447\u0438\u0438 \u0441\u043E\u043E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0443\u044E\u0449\u0435\u0439 \u0438\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u043E\u043D\u043D\u043E\u0439 \u043F\u043B\u0430\u0448\u043A\u0438 \u0438 \u043F\u0440\u0438 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u0438 \u0417\u0430\u0435\u043C\u0449\u0438\u043A\u043E\u043C \u0443\u0441\u043B\u043E\u0432\u0438\u0439, \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u043D\u044B\u0445 \u0432 \u041E\u0431\u0449\u0438\u0445 \u0443\u0441\u043B\u043E\u0432\u0438\u044F\u0445 \u043F\u043E\u0442\u0440\u0435\u0431\u0438\u0442\u0435\u043B\u044C\u0441\u043A\u043E\u0433\u043E \u043A\u0440\u0435\u0434\u0438\u0442\u0430 \xAB\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F Ozon \u041A\u0430\u0440\u0442\u0430\xBB. \u041F\u043E\u0442\u0440\u0435\u0431\u0438\u0442\u0435\u043B\u044C\u0441\u043A\u0438\u0439 \u043A\u0440\u0435\u0434\u0438\u0442 \xAB\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F Ozon \u041A\u0430\u0440\u0442\u0430\xBB \u043F\u0440\u0435\u0434\u043E\u0441\u0442\u0430\u0432\u043B\u044F\u0435\u0442 \u041E\u041E\u041E \xAB\u041E\u0417\u041E\u041D \u0411\u0430\u043D\u043A\xBB. \u0418\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u044F \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0442\u0435\u043B\u044C\u043D\u0430 \u043D\u0430 01.08.2026 \u0438 \u043C\u043E\u0436\u0435\u0442 \u0431\u044B\u0442\u044C \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0430."
  ].join("\n");
  function normalizeLegal(value) {
    return value.replace(/\r\n/g, "\n").split("\n").map((line) => line.replace(/[ \t]+/g, " ").trim()).join("\n").trim();
  }
  function disclaimerMatches(actual) {
    return normalizeLegal(actual) === normalizeLegal(DISCLAIMER);
  }

  // src/shared/layout.ts
  function aspectOf(width, height) {
    const ratio = width / height;
    if (height <= 120 || height <= 250 && ratio >= 4) return "strip";
    if (ratio <= 0.45) return "skyscraper";
    if (ratio >= 1.2) return "landscape";
    if (ratio <= 0.85) return "portrait";
    return "square";
  }
  function safeBounds(width, height, inset) {
    const safe = Math.max(0, Math.min(inset, Math.floor(width / 4), Math.floor(height / 4)));
    return {
      x: safe,
      y: safe,
      w: Math.max(1, width - safe * 2),
      h: Math.max(1, height - safe * 2)
    };
  }
  function typeLimits(shortSide) {
    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
    return {
      headline: {
        max: Math.round(clamp(shortSide * 0.12, 14, 280)),
        min: Math.round(clamp(shortSide * 0.045, 10, 64))
      },
      subhead: {
        max: Math.round(clamp(shortSide * 0.06, 11, 120)),
        min: Math.round(clamp(shortSide * 0.028, 8, 40))
      },
      cta: {
        max: Math.round(clamp(shortSide * 0.045, 11, 72)),
        min: Math.round(clamp(shortSide * 0.025, 9, 28))
      },
      disclaimer: {
        max: Math.round(clamp(shortSide * 0.032, 8, 42)),
        min: Math.round(clamp(shortSide * 0.016, 6, 18))
      }
    };
  }

  // src/shared/naming.ts
  function sanitizeFilePart(input) {
    const cleaned = input.trim().replace(/\s+/g, "_").replace(/[\\/:*?"<>|]/g, "").replace(/_+/g, "_").replace(/^_|_$/g, "");
    return cleaned || "maket";
  }
  function filesFor(format, campaign, contractor) {
    const name = sanitizeFilePart(campaign);
    const size = sanitizeFilePart(format.sizeLabel);
    if (format.channel === "ooh") {
      return [
        { folder: size, filename: `${size}_${name}_jpg.jpg`, kind: "preview-jpg" },
        {
          folder: size,
          filename: `${size}_${name}_tiff.tiff`,
          kind: "print-tiff",
          note: "\u0422\u043E\u0442 \u0436\u0435 \u043A\u0430\u0434\u0440. Figma \u043E\u0442\u0434\u0430\u0451\u0442 JPG-\u043F\u0440\u0435\u0432\u044C\u044E, \u0432 \u0441\u0434\u0430\u0447\u0443 \u043A\u043B\u0430\u0434\u0451\u0442\u0441\u044F TIFF."
        }
      ];
    }
    if (format.channel === "dooh") {
      return [
        {
          folder: size,
          filename: `${size}_${name}_mp4.mp4`,
          kind: "dooh-mp4",
          note: "\u041A\u0430\u0434\u0440 \u0437\u0430\u0434\u0430\u0451\u0442 \u0440\u0430\u0437\u043C\u0435\u0440 \u0440\u043E\u043B\u0438\u043A\u0430. MP4 \u0441\u043E\u0431\u0438\u0440\u0430\u0435\u0442\u0441\u044F \u0438\u0437 \u0430\u043D\u0438\u043C\u0430\u0446\u0438\u0438."
        }
      ];
    }
    if (format.channel === "ai") {
      return [
        {
          folder: size,
          filename: `${size}_${name}_mp4.mp4`,
          kind: "ai-mp4",
          note: "\u0411\u0435\u0437 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430 \u0438 \u043C\u0430\u0440\u043A\u0438\u0440\u043E\u0432\u043A\u0438."
        }
      ];
    }
    const owner = sanitizeFilePart(contractor);
    return [
      {
        folder: owner,
        filename: `${owner}_${size}.${format.fileKind}`,
        kind: "digital",
        note: format.fileKind === "gif" || format.fileKind === "html" ? "\u041A\u0430\u0434\u0440 \u2014 \u0438\u0441\u0445\u043E\u0434\u043D\u0438\u043A. HTML \u0438 GIF \u0441\u043E\u0431\u0438\u0440\u0430\u044E\u0442\u0441\u044F \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E, \u0432 \u0438\u043C\u0435\u043D\u0438 \u0440\u0430\u0437\u043C\u0435\u0440, \u043D\u0435 \u0432\u0435\u0441." : void 0
      }
    ];
  }
  function layerNameFor(files) {
    var _a;
    const primary = (_a = files.find((file) => file.kind !== "print-tiff")) != null ? _a : files[0];
    return primary.filename.replace(/\.[^.]+$/, "");
  }

  // src/plugin/fonts.ts
  var FALLBACK = { family: "Inter", style: "Regular" };
  async function loadTreeFonts(roots) {
    const fonts = /* @__PURE__ */ new Map();
    const add = (font) => fonts.set(`${font.family}|${font.style}`, font);
    const visit = (node) => {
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
        for (const child of node.children) visit(child);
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
    if (node.fontName === figma.mixed) node.fontName = FALLBACK;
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

  // src/plugin/slots.ts
  function isMasterNode(node) {
    return node.type === "FRAME" || node.type === "COMPONENT" || node.type === "INSTANCE";
  }
  function findSlots(root) {
    const found = /* @__PURE__ */ new Map();
    const visit = (node, depth) => {
      if (node !== root) {
        const role = roleFromName(node.name);
        if (role && !found.has(role)) found.set(role, node);
      }
      if (depth >= 4 || !("children" in node)) return;
      for (const child of node.children) visit(child, depth + 1);
    };
    visit(root, 0);
    return found;
  }
  function slotMode(slots) {
    const marked = CONTENT_ROLES.filter((role) => slots.has(role)).length;
    return marked >= 1 ? "slots" : "scale";
  }
  function describeSelection() {
    return figma.currentPage.selection.filter(isMasterNode).map(describeMaster);
  }
  function describeMaster(node) {
    const slots = findSlots(node);
    return {
      id: node.id,
      name: node.name,
      width: Math.round(node.width),
      height: Math.round(node.height),
      mode: slotMode(slots),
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

  // src/plugin/generate.ts
  var PAGE_NAME = "\u0420\u0435\u0441\u0430\u0439\u0437\u044B";
  var SECTION_TITLE = {
    ooh: "OOH \xB7 \u0441\u0442\u0430\u0442\u0438\u043A\u0430",
    dooh: "DOOH \xB7 \u0446\u0438\u0444\u0440\u0430",
    digital: "Digital",
    ai: "AI-\u0440\u043E\u043B\u0438\u043A"
  };
  var cancelled = false;
  function cancelGeneration() {
    cancelled = true;
  }
  async function generatePack(request) {
    var _a, _b;
    cancelled = false;
    const campaign = request.campaign.trim();
    const contractor = request.contractor.trim();
    if (!campaign) throw new Error("\u041D\u0443\u0436\u043D\u043E \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u043C\u0430\u043A\u0435\u0442\u0430");
    if (request.formats.length === 0) throw new Error("\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0445\u043E\u0442\u044F \u0431\u044B \u043E\u0434\u0438\u043D \u0444\u043E\u0440\u043C\u0430\u0442");
    if (request.formats.some((format) => format.channel === "digital") && !contractor) {
      throw new Error("\u0414\u043B\u044F digital \u043D\u0443\u0436\u043D\u043E \u0438\u043C\u044F \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A\u0430: \u043E\u043D\u043E \u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u0441\u044F \u043F\u0430\u043F\u043A\u043E\u0439 \u0438 \u043F\u0440\u0435\u0444\u0438\u043A\u0441\u043E\u043C \u0444\u0430\u0439\u043B\u0430");
    }
    const masters = [];
    for (const id of request.masterIds) {
      const node = await figma.getNodeByIdAsync(id);
      if (node && node.type !== "DOCUMENT" && node.type !== "PAGE" && isMasterNode(node)) masters.push(node);
    }
    if (masters.length === 0) throw new Error("\u0412\u044B\u0434\u0435\u043B\u0438\u0442\u0435 \u0444\u0440\u0435\u0439\u043C \u043C\u0430\u0441\u0442\u0435\u0440-\u043C\u0430\u043A\u0435\u0442\u0430");
    const named = masters.some((master) => master.children.some((child) => roleFromName(child.name)));
    await loadTreeFonts(masters);
    const page = await ensurePage();
    clearPack(page);
    page.setPluginData("campaign", campaign);
    page.setPluginData("contractor", contractor);
    const warnings = [];
    if (!named) {
      warnings.push("\u0421\u043B\u043E\u0438 \u043D\u0435 \u043D\u0430\u0437\u0432\u0430\u043D\u044B. \u041C\u0430\u0441\u0448\u0442\u0430\u0431 \u0438 \u0434\u043E\u0440\u0438\u0441\u043E\u0432\u043A\u0430 \u0441\u0440\u0430\u0431\u043E\u0442\u0430\u044E\u0442, \u043D\u043E \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u043D\u0435 \u043E\u0442\u043B\u0438\u0447\u0438\u0442 \u043B\u043E\u0433\u043E\u0442\u0438\u043F \u043E\u0442 \u0444\u043E\u043D\u0430. \u041D\u0430\u0437\u043E\u0432\u0438\u0442\u0435 \u0441\u043B\u043E\u0438 \u0438\u043B\u0438 \u043F\u043E\u043C\u0435\u0442\u044C\u0442\u0435 #bg \u0438 #fix.");
    }
    const grouped = /* @__PURE__ */ new Map();
    const completed = [];
    const cache = /* @__PURE__ */ new Map();
    let count = 0;
    let painted = 0;
    let notedKey = false;
    for (const format of request.formats) {
      if (cancelled) {
        warnings.push("\u041E\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u043E \u0434\u043E \u043A\u043E\u043D\u0446\u0430 \u0441\u043F\u0438\u0441\u043A\u0430.");
        break;
      }
      const spec = withDisclaimer(format, request.overrides);
      const master = pickMaster(masters, spec.widthPx, spec.heightPx);
      const art = plateHasArt(master);
      const plan = outpaintPlan(master.width, master.height, spec.widthPx, spec.heightPx, request.ai.model);
      const label = `${spec.widthPx}\xD7${spec.heightPx} ${spec.title}`;
      let imageHash = null;
      if (plan.needed && art && request.ai.enabled && !request.ai.apiKey && !notedKey) {
        notedKey = true;
        warnings.push("\u041A\u043B\u044E\u0447 Gemini \u043D\u0435 \u0443\u043A\u0430\u0437\u0430\u043D \u2014 \u0434\u0430\u043B\u0451\u043A\u0438\u0435 \u043F\u0440\u043E\u043F\u043E\u0440\u0446\u0438\u0438 \u0441\u043E\u0431\u0438\u0440\u0430\u044E\u0442\u0441\u044F \u0431\u0435\u0437 \u0434\u043E\u0440\u0438\u0441\u043E\u0432\u043A\u0438 \u0444\u043E\u043D\u0430.");
      }
      if (plan.needed && art && request.ai.enabled && request.ai.apiKey) {
        const key = `${master.id}|${plan.ratio}|${request.ai.size}|${request.ai.anchor}|${request.ai.keep ? 1 : 0}|${request.ai.extra}`;
        if (!cache.has(key)) {
          postLog(`${label}: \u0434\u043E\u0440\u0438\u0441\u043E\u0432\u043A\u0430 \u0444\u043E\u043D\u0430 ${plan.ratio} \u0438\u0437 \xAB${master.name}\xBB\u2026`);
          try {
            const plate = await exportPlate(master);
            const out = await requestImage({ bytes: plate, ratio: plan.ratio, settings: request.ai });
            if (cancelled) {
              warnings.push("\u041E\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u043E \u0434\u043E \u043A\u043E\u043D\u0446\u0430 \u0441\u043F\u0438\u0441\u043A\u0430.");
              break;
            }
            cache.set(key, figma.createImage(out).hash);
            painted += 1;
          } catch (error) {
            cache.set(key, null);
            const text2 = error instanceof Error ? error.message : String(error);
            warnings.push(`${label}: ${text2}. \u041A\u0430\u0434\u0440 \u0441\u043E\u0431\u0440\u0430\u043D \u0431\u0435\u0437 \u0434\u043E\u0440\u0438\u0441\u043E\u0432\u043A\u0438.`);
            postLog(`${label}: ${text2}`);
          }
        }
        imageHash = (_a = cache.get(key)) != null ? _a : null;
      }
      try {
        const frame = buildFrame(master, spec, campaign, contractor, imageHash, art, warnings);
        const list = (_b = grouped.get(spec.channel)) != null ? _b : [];
        list.push(frame);
        grouped.set(spec.channel, list);
        completed.push(spec.id);
        count += 1;
        figma.ui.postMessage({ type: "progress", done: count, total: request.formats.length });
        postLog(`${label}: \u0433\u043E\u0442\u043E\u0432\u043E${imageHash ? " (\u0444\u043E\u043D \u043E\u0442 \u043C\u043E\u0434\u0435\u043B\u0438)" : ""}`);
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
    if (made.length > 0) {
      figma.currentPage.selection = made;
      figma.viewport.scrollAndZoomIntoView(made);
    }
    return { count, warnings, painted };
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
  function duplicate(master) {
    if (master.type === "COMPONENT") return master.createInstance().detachInstance();
    if (master.type === "INSTANCE") return master.clone().detachInstance();
    return master.clone();
  }
  function hasImage(node) {
    if ("fills" in node && Array.isArray(node.fills)) {
      if (node.fills.some((paint) => paint.type === "IMAGE" && paint.visible !== false)) return true;
    }
    if ("children" in node) return node.children.some((child) => hasImage(child));
    return false;
  }
  function facts(node, masterW, masterH) {
    return {
      name: node.name,
      type: node.type,
      w: node.width,
      h: node.height,
      hasImage: hasImage(node),
      masterW,
      masterH
    };
  }
  function plateHasArt(master) {
    if ("fills" in master && Array.isArray(master.fills)) {
      if (master.fills.some((paint) => paint.type === "IMAGE" && paint.visible !== false)) return true;
    }
    return master.children.some((child) => isPlate(facts(child, master.width, master.height)) && hasImage(child));
  }
  async function exportPlate(master) {
    const copy = duplicate(master);
    figma.currentPage.appendChild(copy);
    copy.x = -2e5;
    copy.y = -2e5;
    try {
      for (const child of [...copy.children]) {
        if (!isPlate(facts(child, master.width, master.height))) child.remove();
      }
      const wide = copy.width >= copy.height;
      const edge = Math.max(1, Math.min(2048, Math.round(wide ? copy.width : copy.height)));
      return await copy.exportAsync({
        format: "PNG",
        constraint: { type: wide ? "WIDTH" : "HEIGHT", value: edge }
      });
    } finally {
      copy.remove();
    }
  }
  function buildFrame(master, format, campaign, contractor, imageHash, art, warnings) {
    var _a;
    const files = filesFor(format, campaign, contractor);
    const frame = duplicate(master);
    figma.currentPage.appendChild(frame);
    try {
      const masterW = master.width;
      const masterH = master.height;
      const items = frame.children.map((child) => ({
        node: child,
        box: { x: child.x, y: child.y, w: child.width, h: child.height },
        plate: isPlate(facts(child, masterW, masterH)),
        role: roleFromName(child.name)
      }));
      if (frame.layoutMode !== "NONE") frame.layoutMode = "NONE";
      frame.resizeWithoutConstraints(format.widthPx, format.heightPx);
      frame.clipsContent = true;
      frame.name = layerNameFor(files);
      frame.setPluginData("pack", "frame");
      frame.setPluginData("formatId", format.id);
      frame.setPluginData("mode", imageHash ? "adapt-ai" : "adapt");
      frame.setPluginData("hasArt", art || imageHash ? "1" : "0");
      const aspect = aspectOf(format.widthPx, format.heightPx);
      if (aspect === "strip" || aspect === "skyscraper") frame.setPluginData("draft", "narrow");
      frame.setPluginData("layerName", frame.name);
      frame.setPluginData("spec", JSON.stringify({
        id: format.id,
        channel: format.channel,
        title: format.title,
        widthPx: format.widthPx,
        heightPx: format.heightPx,
        safePx: format.safePx,
        disclaimer: format.disclaimer,
        sizeLabel: format.sizeLabel
      }));
      frame.exportSettings = [{ format: exportKind(format), contentsOnly: true, suffix: "" }];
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
          if (isFullBleed(item.box, masterW, masterH) && item.node.type !== "TEXT" && "resize" in item.node) {
            item.node.resize(Math.max(1, item.box.w / masterW * format.widthPx), Math.max(1, item.box.h / masterH * format.heightPx));
            item.node.x = item.box.x / masterW * format.widthPx;
            item.node.y = item.box.y / masterH * format.heightPx;
          } else {
            const placed = placeLayer(item.box, masterW, masterH, format.widthPx, format.heightPx, !item.plate, item.plate ? 0 : format.safePx);
            scaleLayer(item.node, placed.k);
            item.node.x = placed.x;
            item.node.y = placed.y;
          }
          if (item.plate) item.node.setPluginData("plate", "1");
          const slot = (_a = item.role) != null ? _a : item.plate ? hasImage(item.node) ? "visual" : "bg" : null;
          if (slot) tag(item.node, slot, item.node.width, item.node.height);
        } catch (error) {
          warnings.push(`${format.title}: \u0441\u043B\u043E\u0439 \xAB${item.node.name}\xBB \u043D\u0435 \u0441\u0434\u0432\u0438\u043D\u0443\u043B\u0441\u044F (${error instanceof Error ? error.message : String(error)})`);
        }
      }
      if (imageHash) {
        frame.fills = [{ type: "IMAGE", imageHash, scaleMode: "FILL" }];
      }
      hideNestedDisclaimer(frame);
      if (format.disclaimer === "required") addLegalBar(frame, format);
      addGuide(frame, format);
      return frame;
    } catch (error) {
      frame.remove();
      throw error;
    }
  }
  function hideNestedDisclaimer(frame) {
    for (const node of frame.findAll((child) => roleFromName(child.name) === "disclaimer")) {
      node.visible = false;
    }
  }
  function addLegalBar(frame, format) {
    const safe = safeBounds(format.widthPx, format.heightPx, format.safePx);
    const aspect = aspectOf(format.widthPx, format.heightPx);
    const ratio = aspect === "strip" ? 0.36 : aspect === "skyscraper" ? 0.2 : 0.16;
    const band = Math.min(Math.round(safe.h * 0.42), Math.max(20, Math.round(format.heightPx * ratio)));
    const top = safe.y + safe.h - band;
    for (const child of [...frame.children]) {
      if (!child.visible || child.getPluginData("plate") === "1") continue;
      const bottom = child.y + child.height;
      if (bottom > top) child.y = Math.max(safe.y, top - child.height - 2);
    }
    const legal = createDisclaimer(safe.w, band, format);
    frame.appendChild(legal);
    legal.x = safe.x;
    legal.y = top;
    tag(legal, "disclaimer", safe.w, band);
  }
  function exportKind(format) {
    if (format.channel === "ooh" || format.fileKind === "jpg") return "JPG";
    return "PNG";
  }
  function createDisclaimer(width, height, format) {
    const wrap = figma.createFrame();
    wrap.name = "disclaimer";
    wrap.resize(Math.max(4, width), Math.max(4, height));
    wrap.clipsContent = true;
    wrap.fills = [{ type: "SOLID", color: { r: 0, g: 0, b: 0 }, opacity: 0.55 }];
    const text2 = figma.createText();
    text2.name = "disclaimer-text";
    text2.fontName = { family: "Inter", style: "Regular" };
    text2.characters = DISCLAIMER;
    text2.fills = [{ type: "SOLID", color: { r: 1, g: 1, b: 1 } }];
    wrap.appendChild(text2);
    text2.x = 4;
    text2.y = 2;
    const limits = typeLimits(Math.min(format.widthPx, format.heightPx)).disclaimer;
    fitText(text2, Math.max(4, width - 8), Math.max(4, height - 4), limits.max, limits.min);
    return wrap;
  }
  function tag(node, role, slotW, slotH) {
    node.setPluginData("slot", role);
    node.setPluginData("slotW", String(Math.round(slotW)));
    node.setPluginData("slotH", String(Math.round(slotH)));
  }
  function addGuide(frame, format) {
    if (format.safePx <= 0) return;
    const safe = safeBounds(format.widthPx, format.heightPx, format.safePx);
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
  function postLog(text2) {
    figma.ui.postMessage({ type: "log", text: text2 });
  }

  // src/shared/checks.ts
  function outsideSafe(box, frame, inset, tolerance = 1) {
    return box.x < inset - tolerance || box.y < inset - tolerance || box.x + box.w > frame.w - inset + tolerance || box.y + box.h > frame.h - inset + tolerance;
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
  function proofIssues(text2) {
    const issues = [];
    if (PLACEHOLDER.test(text2)) issues.push("\u0412 \u0442\u0435\u043A\u0441\u0442\u0435 \u0437\u0430\u0433\u043B\u0443\u0448\u043A\u0430");
    if (/[ \t]{2,}/.test(text2)) issues.push("\u0412 \u0442\u0435\u043A\u0441\u0442\u0435 \u0434\u0432\u043E\u0439\u043D\u043E\u0439 \u043F\u0440\u043E\u0431\u0435\u043B");
    return issues;
  }
  function offerMissing(text2) {
    return !/льгот/i.test(text2) && !/140/.test(text2);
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
    var _a;
    const issues = [];
    const fail = (text2, node = frame) => issues.push(issue("error", spec, node, text2));
    const warn = (text2, node = frame) => issues.push(issue("warn", spec, node, text2));
    if (Math.abs(frame.width - spec.widthPx) > 0.5 || Math.abs(frame.height - spec.heightPx) > 0.5) {
      fail(`\u0420\u0430\u0437\u043C\u0435\u0440 \u043A\u0430\u0434\u0440\u0430 ${Math.round(frame.width)}\xD7${Math.round(frame.height)} \u043D\u0435 \u0440\u0430\u0432\u0435\u043D ${spec.widthPx}\xD7${spec.heightPx}`);
    }
    const expectedName = frame.getPluginData("layerName");
    if (expectedName && frame.name !== expectedName) fail("\u0418\u043C\u044F \u0441\u043B\u043E\u044F \u0440\u0430\u0437\u043E\u0448\u043B\u043E\u0441\u044C \u0441 \u043F\u0440\u0430\u0432\u0438\u043B\u043E\u043C \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u044F \u0444\u0430\u0439\u043B\u043E\u0432");
    for (const child of frame.children) {
      const slot = child.getPluginData("slot");
      if (!SAFE_SLOTS.has(slot)) continue;
      const box = { x: child.x, y: child.y, w: child.width, h: child.height };
      const label = (_a = ROLE_LABEL[slot]) != null ? _a : slot;
      if (outsideSafe(box, { w: frame.width, h: frame.height }, spec.safePx)) {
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
    if (spec.disclaimer === "required" && legalText && !disclaimerMatches(legalText.characters)) {
      fail("\u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u043D\u0435 \u0441\u043E\u0432\u043F\u0430\u0434\u0430\u0435\u0442 \u0441 \u0442\u0435\u043A\u0441\u0442\u043E\u043C \u0431\u0440\u0438\u0444\u0430", legalText);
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
    if (frame.getPluginData("draft") === "narrow") {
      warn("\u0423\u0437\u043A\u0438\u0439 \u0444\u043E\u0440\u043C\u0430\u0442 \u2014 \u0447\u0435\u0440\u043D\u043E\u0432\u0438\u043A: \u0442\u0435\u043A\u0441\u0442 \u043C\u043E\u0436\u0435\u0442 \u043D\u0430\u0435\u0445\u0430\u0442\u044C \u043D\u0430 \u043B\u043E\u0433\u043E\u0442\u0438\u043F, \u0435\u0433\u043E \u043D\u0443\u0436\u043D\u043E \u0434\u043E\u0432\u0435\u0440\u0441\u0442\u0430\u0442\u044C.");
    }
    const logo = childBySlot(frame, "logo");
    const headline = childBySlot(frame, "headline");
    if (logo && headline) {
      const ratio = overlapRatio(
        { x: logo.x, y: logo.y, w: logo.width, h: logo.height },
        { x: headline.x, y: headline.y, w: headline.width, h: headline.height }
      );
      if (ratio > 0.15) warn("\u0422\u0435\u043A\u0441\u0442 \u043D\u0430\u0435\u0437\u0436\u0430\u0435\u0442 \u043D\u0430 \u043B\u043E\u0433\u043E\u0442\u0438\u043F", headline);
    }
    const proof = /* @__PURE__ */ new Set();
    const offerParts = [];
    for (const node of frame.findAll((child) => child.type === "TEXT")) {
      const text2 = node;
      if (inherited(text2, "slot") === "disclaimer") continue;
      offerParts.push(text2.characters);
      for (const message of proofIssues(text2.characters)) proof.add(message);
    }
    for (const message of proof) fail(message);
    if (frame.getPluginData("hasArt") !== "1" && offerParts.length > 0 && offerMissing(offerParts.join("\n"))) {
      warn("\u0412 \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043A\u0435 \u0438 \u043F\u043E\u0434\u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043A\u0435 \u043D\u0435\u0442 \u043C\u0430\u0440\u043A\u0435\u0440\u0430 \u043E\u0444\u0444\u0435\u0440\u0430: \xAB\u043B\u044C\u0433\u043E\u0442\xBB \u0438\u043B\u0438 \xAB140\xBB");
    }
    return issues;
  }
  function findLegalText(frame) {
    const slot = childBySlot(frame, "disclaimer");
    if (!slot) return null;
    return longestText(textsIn(slot));
  }
  function fontSizeOf(frame, slot) {
    const node = childBySlot(frame, slot);
    if (!node) return void 0;
    const sizes = textsIn(node).map((text2) => text2.fontSize).filter((size) => size !== figma.mixed);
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
    return nodes.reduce((best, text2) => text2.characters.length >= best.characters.length ? text2 : best);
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
  function readSpec(frame) {
    try {
      const spec = JSON.parse(frame.getPluginData("spec"));
      if (!spec || typeof spec.id !== "string" || typeof spec.widthPx !== "number") return null;
      return spec;
    } catch (e) {
      return null;
    }
  }
  function issue(level, spec, node, text2) {
    return { level, formatId: spec.id, frameName: spec.title || node.name, nodeId: node.id, text: text2 };
  }

  // src/plugin/template.ts
  async function createTemplate() {
    await figma.loadFontAsync({ family: "Inter", style: "Regular" });
    await figma.loadFontAsync({ family: "Inter", style: "Medium" });
    await figma.loadFontAsync({ family: "Inter", style: "Bold" });
    const frame = figma.createFrame();
    frame.name = "\u041C\u0430\u0441\u0442\u0435\u0440 \u2014 \u043A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430";
    frame.resize(1080, 1080);
    frame.clipsContent = true;
    frame.fills = [{ type: "SOLID", color: hex("#005BFF") }];
    const visual = figma.createRectangle();
    visual.name = "visual";
    visual.resize(420, 440);
    visual.x = 600;
    visual.y = 160;
    visual.cornerRadius = 40;
    visual.fills = [{ type: "SOLID", color: hex("#E7EEFF") }];
    frame.appendChild(visual);
    frame.appendChild(place(text("logo", "ozon \u0431\u0430\u043D\u043A", 32, "Bold"), 64, 64));
    frame.appendChild(place(text("headline", "140 \u0434\u043D\u0435\u0439", 112, "Bold"), 64, 200));
    const subhead = text("subhead", "\u041B\u044C\u0433\u043E\u0442\u043D\u044B\u0439 \u043F\u0435\u0440\u0438\u043E\u0434\n\u043D\u0430 \u043F\u043E\u043A\u0443\u043F\u043A\u0438 \u043D\u0430 Ozon", 40, "Medium");
    subhead.resize(500, subhead.height);
    frame.appendChild(place(subhead, 64, 360));
    const button = figma.createFrame();
    button.name = "cta";
    button.resize(240, 72);
    button.cornerRadius = 16;
    button.fills = [{ type: "SOLID", color: hex("#FFFFFF") }];
    const label = text("cta-label", "\u041E\u0444\u043E\u0440\u043C\u0438\u0442\u044C", 28, "Bold");
    label.fills = [{ type: "SOLID", color: hex("#005BFF") }];
    button.appendChild(label);
    label.x = 48;
    label.y = 18;
    frame.appendChild(place(button, 64, 540));
    const bar = figma.createFrame();
    bar.name = "disclaimer";
    bar.resize(1080, 210);
    bar.fills = [{ type: "SOLID", color: { r: 0, g: 0, b: 0 }, opacity: 0.45 }];
    const legal = text("disclaimer-text", DISCLAIMER, 15, "Regular");
    legal.resize(1e3, legal.height);
    bar.appendChild(legal);
    legal.x = 40;
    legal.y = 16;
    frame.appendChild(place(bar, 0, 870));
    const center = figma.viewport.center;
    frame.x = Math.round(center.x - 540);
    frame.y = Math.round(center.y - 540);
    figma.currentPage.selection = [frame];
    figma.viewport.scrollAndZoomIntoView([frame]);
  }
  function text(name, value, size, style) {
    const node = figma.createText();
    node.name = name;
    node.fontName = { family: "Inter", style };
    node.fontSize = size;
    node.characters = value;
    node.fills = [{ type: "SOLID", color: hex("#FFFFFF") }];
    node.lineHeight = { unit: "PERCENT", value: 110 };
    node.textAutoResize = "HEIGHT";
    return node;
  }
  function place(node, x, y) {
    node.x = x;
    node.y = y;
    return node;
  }
  function hex(value) {
    const raw = value.replace("#", "");
    return {
      r: parseInt(raw.slice(0, 2), 16) / 255,
      g: parseInt(raw.slice(2, 4), 16) / 255,
      b: parseInt(raw.slice(4, 6), 16) / 255
    };
  }

  // src/code.ts
  figma.showUI(__html__, { width: 400, height: 780, themeColors: true });
  void boot();
  var running = false;
  figma.on("selectionchange", () => {
    post({ type: "selection", masters: describeSelection() });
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
    post({ type: "selection", masters: describeSelection() });
  }
  async function handle(message) {
    try {
      if (message.type === "generate") {
        if (running) return;
        running = true;
        try {
          await figma.clientStorage.setAsync("ai-settings", message.ai);
          const result = await generatePack(message);
          post({ type: "generated", count: result.count, warnings: result.warnings, painted: result.painted });
          const qa = await auditPack();
          post({ type: "qa", issues: qa.issues, frames: qa.frames });
          const note = result.painted > 0 ? ` \u0424\u043E\u043D\u043E\u0432 \u0434\u043E\u0440\u0438\u0441\u043E\u0432\u0430\u043D\u043E: ${result.painted}.` : "";
          figma.notify(`\u0421\u043E\u0431\u0440\u0430\u043D\u043E \u043A\u0430\u0434\u0440\u043E\u0432: ${result.count}.${note}`);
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
      if (message.type === "cancel") {
        cancelGeneration();
        return;
      }
      if (message.type === "save-ai") {
        await figma.clientStorage.setAsync("ai-settings", message.ai);
        return;
      }
      if (message.type === "audit") {
        const qa = await auditPack();
        post({ type: "qa", issues: qa.issues, frames: qa.frames });
        return;
      }
      if (message.type === "template") {
        await createTemplate();
        post({ type: "selection", masters: describeSelection() });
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
      const text2 = error instanceof Error ? error.message : String(error);
      post({ type: "error", message: text2 });
      figma.notify(text2, { error: true });
    }
  }
  async function focusNode(nodeId) {
    if (!nodeId) return;
    const node = await figma.getNodeByIdAsync(nodeId);
    if (!node || node.type === "DOCUMENT" || node.type === "PAGE") return;
    let parent = node.parent;
    while (parent && parent.type !== "PAGE") parent = parent.parent;
    if ((parent == null ? void 0 : parent.type) === "PAGE") await figma.setCurrentPageAsync(parent);
    figma.currentPage.selection = [node];
    figma.viewport.scrollAndZoomIntoView([node]);
  }
  function post(message) {
    figma.ui.postMessage(message);
  }
})();
