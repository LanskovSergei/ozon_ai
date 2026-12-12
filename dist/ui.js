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

  // src/shared/brand.ts
  var OFFER_TITLE = "\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430 \u0441 \u043B\u044C\u0433\u043E\u0442\u043D\u044B\u043C \u043F\u0435\u0440\u0438\u043E\u0434\u043E\u043C";
  var DISCLAIMER = [
    "\u041E\u041E\u041E \xAB\u041E\u0417\u041E\u041D \u0411\u0410\u041D\u041A\xBB",
    "\u041E\u0426\u0415\u041D\u0418\u0412\u0410\u0419\u0422\u0415 \u0421\u0412\u041E\u0418 \u0424\u0418\u041D\u0410\u041D\u0421\u041E\u0412\u042B\u0415 \u0412\u041E\u0417\u041C\u041E\u0416\u041D\u041E\u0421\u0422\u0418 \u0418 \u0420\u0418\u0421\u041A\u0418.",
    "\u041B\u044C\u0433\u043E\u0442\u043D\u044B\u0439 \u043F\u0435\u0440\u0438\u043E\u0434 \u0434\u043E 140 \u0434\u043D\u0435\u0439 \u043F\u0440\u0435\u0434\u043E\u0441\u0442\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u0417\u0430\u0435\u043C\u0449\u0438\u043A\u0443 \u043D\u0430 \u043F\u043E\u043A\u0443\u043F\u043A\u0438 \u0442\u043E\u0432\u0430\u0440\u043E\u0432 \u043D\u0430 Ozon \u043F\u0440\u0438 \u043D\u0430\u043B\u0438\u0447\u0438\u0438 \u0441\u043E\u043E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0443\u044E\u0449\u0435\u0439 \u0438\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u043E\u043D\u043D\u043E\u0439 \u043F\u043B\u0430\u0448\u043A\u0438 \u0438 \u043F\u0440\u0438 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u0438 \u0417\u0430\u0435\u043C\u0449\u0438\u043A\u043E\u043C \u0443\u0441\u043B\u043E\u0432\u0438\u0439, \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u043D\u044B\u0445 \u0432 \u041E\u0431\u0449\u0438\u0445 \u0443\u0441\u043B\u043E\u0432\u0438\u044F\u0445 \u043F\u043E\u0442\u0440\u0435\u0431\u0438\u0442\u0435\u043B\u044C\u0441\u043A\u043E\u0433\u043E \u043A\u0440\u0435\u0434\u0438\u0442\u0430 \xAB\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F Ozon \u041A\u0430\u0440\u0442\u0430\xBB. \u041F\u043E\u0442\u0440\u0435\u0431\u0438\u0442\u0435\u043B\u044C\u0441\u043A\u0438\u0439 \u043A\u0440\u0435\u0434\u0438\u0442 \xAB\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F Ozon \u041A\u0430\u0440\u0442\u0430\xBB \u043F\u0440\u0435\u0434\u043E\u0441\u0442\u0430\u0432\u043B\u044F\u0435\u0442 \u041E\u041E\u041E \xAB\u041E\u0417\u041E\u041D \u0411\u0430\u043D\u043A\xBB. \u0418\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u044F \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0442\u0435\u043B\u044C\u043D\u0430 \u043D\u0430 01.08.2026 \u0438 \u043C\u043E\u0436\u0435\u0442 \u0431\u044B\u0442\u044C \u0438\u0437\u043C\u0435\u043D\u0435\u043D\u0430."
  ].join("\n");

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
    const formats2 = rows.map((row, index) => parseRow(row, index + 1));
    const ids = /* @__PURE__ */ new Set();
    for (const format of formats2) {
      if (ids.has(format.id)) throw new Error(`\u041F\u043E\u0432\u0442\u043E\u0440\u044F\u0435\u0442\u0441\u044F id \xAB${format.id}\xBB`);
      ids.add(format.id);
    }
    return formats2;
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

  // src/shared/naming.ts
  function sanitizeFilePart(input) {
    const cleaned = input.trim().replace(/\s+/g, "_").replace(/[\\/:*?"<>|]/g, "").replace(/_+/g, "_").replace(/^_|_$/g, "");
    return cleaned || "maket";
  }
  function filesFor(format, campaign2, contractor2) {
    const name = sanitizeFilePart(campaign2);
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
    const owner = sanitizeFilePart(contractor2);
    return [
      {
        folder: owner,
        filename: `${owner}_${size}.${format.fileKind}`,
        kind: "digital",
        note: format.fileKind === "gif" || format.fileKind === "html" ? "\u041A\u0430\u0434\u0440 \u2014 \u0438\u0441\u0445\u043E\u0434\u043D\u0438\u043A. HTML \u0438 GIF \u0441\u043E\u0431\u0438\u0440\u0430\u044E\u0442\u0441\u044F \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E, \u0432 \u0438\u043C\u0435\u043D\u0438 \u0440\u0430\u0437\u043C\u0435\u0440, \u043D\u0435 \u0432\u0435\u0441." : void 0
      }
    ];
  }
  function deliveryTree(files) {
    var _a;
    const grouped = /* @__PURE__ */ new Map();
    for (const file of files) {
      const list = (_a = grouped.get(file.folder)) != null ? _a : [];
      list.push(file);
      grouped.set(file.folder, list);
    }
    const lines = [];
    for (const [folder, entries] of grouped) {
      lines.push(`${folder}/`);
      for (const entry of entries) lines.push(`  ${entry.filename}`);
    }
    return lines.join("\n");
  }
  var RULES = {
    ooh: "\u041F\u0430\u043F\u043A\u0430 \u2014 \u0440\u0430\u0437\u043C\u0435\u0440 \u043C\u0430\u043A\u0435\u0442\u0430. \u0414\u0432\u0430 \u0444\u0430\u0439\u043B\u0430: \u0440\u0430\u0437\u043C\u0435\u0440_\u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435_jpg \u0438 \u0440\u0430\u0437\u043C\u0435\u0440_\u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435_tiff.",
    dooh: "\u041F\u0430\u043F\u043A\u0430 \u2014 \u0440\u0430\u0437\u043C\u0435\u0440 \u0440\u043E\u043B\u0438\u043A\u0430 \u0432 \u043F\u0438\u043A\u0441\u0435\u043B\u044F\u0445. \u0424\u0430\u0439\u043B: \u0440\u0430\u0437\u043C\u0435\u0440_\u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435_mp4.",
    digital: "\u041F\u0430\u043F\u043A\u0430 \u2014 \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A. \u0424\u0430\u0439\u043B: \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A_\u0440\u0430\u0437\u043C\u0435\u0440. \u0420\u0430\u0437\u043C\u0435\u0440 \u2014 \u0433\u0430\u0431\u0430\u0440\u0438\u0442\u044B, \u043D\u0435 \u0432\u0435\u0441.",
    ai: "\u041E\u0434\u0438\u043D \u0440\u043E\u043B\u0438\u043A \u043F\u043E \u0422\u0417. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u0438 \u043C\u0430\u0440\u043A\u0438\u0440\u043E\u0432\u043A\u0443 \u043D\u0435 \u0434\u043E\u0431\u0430\u0432\u043B\u044F\u0435\u043C."
  };
  function buildManifest(formats2, campaign2, contractor2) {
    const files = formats2.flatMap((format) => filesFor(format, campaign2, contractor2));
    return {
      offer: OFFER_TITLE,
      campaign: campaign2.trim(),
      contractor: contractor2.trim(),
      rules: RULES,
      files
    };
  }

  // src/shared/roles.ts
  var ROLE_LABEL = {
    bg: "\u0424\u043E\u043D",
    logo: "\u041B\u043E\u0433\u043E\u0442\u0438\u043F",
    headline: "\u0417\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A",
    subhead: "\u041F\u043E\u0434\u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A",
    visual: "\u0412\u0438\u0437\u0443\u0430\u043B",
    cta: "\u041A\u043D\u043E\u043F\u043A\u0430",
    disclaimer: "\u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440"
  };

  // src/ui/gemini.ts
  var PROMPT = [
    "This image is an advertising key visual placed on a larger canvas. The sharp region is the original artwork;",
    "the blurred regions around it are placeholders. Repaint ONLY the blurred placeholder regions so that the background",
    "of the original (gradient, colours, lighting, abstract shapes) continues seamlessly to the canvas edges.",
    "Keep the sharp original region exactly as it is: do not move, resize, redraw or restyle any object, text, digit or logo in it.",
    "Do not add any new text, letters, logos, watermarks, people or objects.",
    "Output a single image that fills the whole canvas, with no borders or frames."
  ].join(" ");
  async function outpaintImage(raw, ratio, settings) {
    const bytes = asBytes(raw);
    if (!bytes) throw new Error("\u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u044C \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0435");
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const srcUrl = URL.createObjectURL(new Blob([copy], { type: "image/png" }));
    try {
      const src = await loadImage(srcUrl);
      const parts = ratio.split(":");
      const aspect = Number(parts[0]) / Number(parts[1]);
      const longSide = Math.min(4096, Math.max(2048, Math.round(512 * Math.max(aspect, 1 / aspect))));
      const width = aspect >= 1 ? longSide : Math.round(longSide * aspect);
      const height = aspect >= 1 ? Math.round(longSide / aspect) : longSide;
      const fit = Math.min(width / src.width, height / src.height);
      const fittedW = src.width * fit;
      const fittedH = src.height * fit;
      const anchor = settings.anchor === "start" ? 0 : settings.anchor === "end" ? 1 : 0.5;
      const originX = (width - fittedW) * anchor;
      const originY = (height - fittedH) * anchor;
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("\u043D\u0435\u0442 \u0445\u043E\u043B\u0441\u0442\u0430");
      const cover = Math.max(width / src.width, height / src.height) * 1.15;
      context.filter = `blur(${Math.round(longSide / 40)}px)`;
      context.drawImage(
        src,
        (width - src.width * cover) / 2,
        (height - src.height * cover) / 2,
        src.width * cover,
        src.height * cover
      );
      context.filter = "none";
      context.drawImage(src, originX, originY, fittedW, fittedH);
      const encoded = canvas.toDataURL("image/jpeg", 0.95).split(",")[1];
      if (!encoded) throw new Error("\u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u043E\u0434\u0433\u043E\u0442\u043E\u0432\u0438\u0442\u044C \u043A\u0430\u0434\u0440");
      const generated = await callModel(settings, encoded, ratio);
      const image = await loadImage(`data:${generated.mime};base64,${generated.data}`);
      const scale = Math.min(1, 4096 / Math.max(image.width, image.height));
      const outW = Math.max(1, Math.round(image.width * scale));
      const outH = Math.max(1, Math.round(image.height * scale));
      const result = document.createElement("canvas");
      result.width = outW;
      result.height = outH;
      const out = result.getContext("2d");
      if (!out) throw new Error("\u043D\u0435\u0442 \u0445\u043E\u043B\u0441\u0442\u0430");
      out.drawImage(image, 0, 0, outW, outH);
      if (settings.keep) {
        const pixelX = originX / width * outW;
        const pixelY = originY / height * outH;
        const pixelW = fittedW / width * outW;
        const pixelH = fittedH / height * outH;
        const overlay = document.createElement("canvas");
        overlay.width = Math.max(1, Math.round(pixelW));
        overlay.height = Math.max(1, Math.round(pixelH));
        const paint = overlay.getContext("2d");
        if (!paint) throw new Error("\u043D\u0435\u0442 \u0445\u043E\u043B\u0441\u0442\u0430");
        paint.drawImage(src, 0, 0, overlay.width, overlay.height);
        paint.globalCompositeOperation = "destination-in";
        const edge = 2;
        const fadeX = Math.min(0.2, outW * 0.03 / overlay.width);
        const fadeY = Math.min(0.2, outH * 0.03 / overlay.height);
        const horizontal = paint.createLinearGradient(0, 0, overlay.width, 0);
        horizontal.addColorStop(0, pixelX > edge ? "rgba(0,0,0,0)" : "#000");
        horizontal.addColorStop(fadeX, "#000");
        horizontal.addColorStop(1 - fadeX, "#000");
        horizontal.addColorStop(1, pixelX + pixelW < outW - edge ? "rgba(0,0,0,0)" : "#000");
        paint.fillStyle = horizontal;
        paint.fillRect(0, 0, overlay.width, overlay.height);
        const vertical = paint.createLinearGradient(0, 0, 0, overlay.height);
        vertical.addColorStop(0, pixelY > edge ? "rgba(0,0,0,0)" : "#000");
        vertical.addColorStop(fadeY, "#000");
        vertical.addColorStop(1 - fadeY, "#000");
        vertical.addColorStop(1, pixelY + pixelH < outH - edge ? "rgba(0,0,0,0)" : "#000");
        paint.fillStyle = vertical;
        paint.fillRect(0, 0, overlay.width, overlay.height);
        out.drawImage(overlay, pixelX, pixelY, pixelW, pixelH);
      }
      const blob = await new Promise((resolve) => result.toBlob(resolve, "image/png"));
      if (!blob) throw new Error("\u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043E\u0431\u0440\u0430\u0442\u044C \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0435");
      return new Uint8Array(await blob.arrayBuffer());
    } finally {
      URL.revokeObjectURL(srcUrl);
    }
  }
  function asBytes(value) {
    if (value instanceof Uint8Array) return value;
    if (value instanceof ArrayBuffer) return new Uint8Array(value);
    if (Array.isArray(value) && value.every((item) => typeof item === "number")) return new Uint8Array(value);
    return null;
  }
  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("\u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u044C \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0435"));
      image.src = src;
    });
  }
  function findImage(node) {
    let found = null;
    const walk = (value) => {
      if (!value || typeof value !== "object") return;
      if (Array.isArray(value)) {
        value.forEach(walk);
        return;
      }
      const record = value;
      const mime = typeof record.mime_type === "string" ? record.mime_type : typeof record.mimeType === "string" ? record.mimeType : "";
      if (typeof record.data === "string" && record.data.length > 500 && (record.type === "image" || mime.startsWith("image/"))) {
        found = { data: record.data, mime: mime || "image/png" };
      }
      Object.keys(record).forEach((key) => walk(record[key]));
    };
    walk(node);
    return found;
  }
  async function callModel(settings, imageBase64, ratio) {
    const base = settings.baseUrl.replace(/\/+$/, "");
    const prompt = PROMPT + (settings.extra ? ` Additional requirement: ${settings.extra}` : "");
    let url;
    let body;
    const headers = {
      "Content-Type": "application/json",
      "x-goog-api-key": settings.apiKey
    };
    if (settings.apiMode === "generateContent") {
      url = `${base}/v1beta/models/${encodeURIComponent(settings.model)}:generateContent`;
      body = {
        contents: [{ parts: [{ text: prompt }, { inlineData: { mimeType: "image/jpeg", data: imageBase64 } }] }],
        generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: ratio, imageSize: settings.size } }
      };
    } else {
      url = `${base}/v1beta/interactions`;
      headers["Api-Revision"] = "2026-05-20";
      body = {
        model: settings.model,
        input: [{ type: "text", text: prompt }, { type: "image", mime_type: "image/jpeg", data: imageBase64 }],
        response_format: { type: "image", mime_type: "image/png", aspect_ratio: ratio, image_size: settings.size }
      };
    }
    for (let attempt = 0; ; attempt += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 24e4);
      let response;
      try {
        response = await fetch(url, {
          method: "POST",
          headers,
          body: JSON.stringify(body),
          signal: controller.signal
        });
      } catch (error) {
        const name = error instanceof Error ? error.name : "";
        throw new Error(name === "AbortError" ? "\u0442\u0430\u0439\u043C\u0430\u0443\u0442 \u0437\u0430\u043F\u0440\u043E\u0441\u0430" : `\u0441\u0435\u0442\u044C: ${error instanceof Error ? error.message : String(error)}`);
      } finally {
        clearTimeout(timer);
      }
      if ((response.status === 429 || response.status >= 500) && attempt < 1) {
        await new Promise((resolve) => setTimeout(resolve, 4e3));
        continue;
      }
      const text = await response.text();
      if (!response.ok) throw new Error(`HTTP ${response.status}: ${text.slice(0, 300)}`);
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch (e) {
        throw new Error(`\u043E\u0442\u0432\u0435\u0442 \u043D\u0435 JSON: ${text.slice(0, 200)}`);
      }
      const image = findImage(parsed);
      if (!image) throw new Error(`\u0432 \u043E\u0442\u0432\u0435\u0442\u0435 \u043D\u0435\u0442 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F: ${text.slice(0, 200)}`);
      return image;
    }
  }

  // src/ui/ui.ts
  var GROUPS = [
    { channel: "ooh", title: "OOH \xB7 \u0441\u0442\u0430\u0442\u0438\u043A\u0430", meta: "TIFF \u0438 JPG-\u043F\u0440\u0435\u0432\u044C\u044E" },
    { channel: "dooh", title: "DOOH \xB7 \u0446\u0438\u0444\u0440\u0430", meta: "MP4" },
    { channel: "digital", title: "Digital", meta: "\u043F\u0430\u043F\u043A\u0430 \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A\u0430" },
    { channel: "ai", title: "AI-\u0440\u043E\u043B\u0438\u043A", meta: "\u0431\u0435\u0437 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430" }
  ];
  var formats = STARTER_FORMATS.map((format) => __spreadValues({}, format));
  var selected = new Set(formats.filter((format) => format.defaultOn).map((format) => format.id));
  var overrides = {};
  var masters = [];
  var issues = [];
  var applyingAi = false;
  var selection = must("selection");
  var slots = must("slots");
  var formatList = must("format-list");
  var qaList = must("qa-list");
  var tree = must("tree");
  var status = must("status");
  var generate = must("generate");
  var campaign = must("campaign");
  var contractor = must("contractor");
  var search = must("search");
  var custom = must("custom");
  var guides = must("guides");
  var aiEnabled = must("ai-enabled");
  var aiKey = must("ai-key");
  var aiModel = must("ai-model");
  var aiSize = must("ai-size");
  var aiAnchor = must("ai-anchor");
  var aiKeep = must("ai-keep");
  var aiExtra = must("ai-extra");
  var aiMode = must("ai-mode");
  var aiBase = must("ai-base");
  var logBox = must("log");
  var stop = must("stop");
  must("legal").textContent = `${OFFER_TITLE}

${DISCLAIMER}`;
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      var _a;
      return showTab((_a = tab.dataset.tab) != null ? _a : "master");
    });
  });
  campaign.addEventListener("input", renderTree);
  contractor.addEventListener("input", renderTree);
  search.addEventListener("input", applySearch);
  generate.addEventListener("click", onGenerate);
  stop.addEventListener("click", () => send({ type: "cancel" }));
  for (const node of [aiEnabled, aiKey, aiModel, aiSize, aiAnchor, aiKeep, aiExtra, aiMode, aiBase]) {
    node.addEventListener("change", () => {
      if (!applyingAi) send({ type: "save-ai", ai: readAi() });
    });
  }
  must("template").addEventListener("click", () => send({ type: "template" }));
  must("copy").addEventListener("click", copyManifest);
  must("apply-formats").addEventListener("click", applyCustom);
  must("reset-formats").addEventListener("click", () => send({ type: "reset-formats" }));
  guides.addEventListener("change", () => send({ type: "guides", visible: guides.checked }));
  applyAi(DEFAULT_AI);
  renderFormats();
  renderSlots();
  renderTree();
  renderQa();
  window.onmessage = (event) => {
    var _a;
    const message = event.data.pluginMessage;
    if (!message) return;
    if (message.type === "init") {
      if (message.ai) applyAi(message.ai);
      formats = ((_a = message.formats) != null ? _a : STARTER_FORMATS).map((format) => __spreadValues({}, format));
      selected = new Set(formats.filter((format) => format.defaultOn).map((format) => format.id));
      overrides = {};
      renderFormats();
      renderTree();
      return;
    }
    if (message.type === "selection") {
      masters = message.masters;
      renderSlots();
      return;
    }
    if (message.type === "progress") {
      setStatus(`\u0421\u0431\u043E\u0440\u043A\u0430 ${message.done} \u0438\u0437 ${message.total}`);
      return;
    }
    if (message.type === "log") {
      logLine(message.text);
      return;
    }
    if (message.type === "generated") {
      for (const warning of message.warnings) logLine(warning);
      const painted = message.painted > 0 ? ` \u0424\u043E\u043D\u043E\u0432 \u0434\u043E\u0440\u0438\u0441\u043E\u0432\u0430\u043D\u043E: ${message.painted}.` : "";
      const extra = message.warnings.length ? ` \u0417\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u044F: ${message.warnings.length}.` : "";
      setStatus(`\u0421\u043E\u0431\u0440\u0430\u043D\u043E \u043A\u0430\u0434\u0440\u043E\u0432: ${message.count}.${painted}${extra}`);
      return;
    }
    if (message.type === "done") {
      setBusy(false);
      return;
    }
    if (message.type === "gen") {
      void replyImage(message);
      return;
    }
    if (message.type === "qa") {
      issues = message.issues;
      renderQa();
      showTab(issues.length > 0 ? "qa" : "ship");
      return;
    }
    if (message.type === "error") setStatus(message.message, true);
  };
  function onGenerate() {
    if (masters.length === 0) {
      setStatus("\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u0432\u044B\u0434\u0435\u043B\u0438\u0442\u0435 \u0444\u0440\u0435\u0439\u043C \u043C\u0430\u0441\u0442\u0435\u0440\u0430", true);
      return;
    }
    const chosen = chosenFormats();
    if (chosen.length === 0) {
      setStatus("\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0444\u043E\u0440\u043C\u0430\u0442\u044B", true);
      showTab("formats");
      return;
    }
    if (chosen.some((format) => format.channel === "digital") && contractor.value.trim() === "") {
      setStatus("\u0414\u043B\u044F digital \u043D\u0443\u0436\u043D\u043E \u0438\u043C\u044F \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A\u0430", true);
      showTab("master");
      return;
    }
    logBox.textContent = "";
    const ai = readAi();
    setStatus("\u0421\u043E\u0431\u0438\u0440\u0430\u044E \u043A\u0430\u0434\u0440\u044B\u2026");
    setBusy(true);
    send({
      type: "generate",
      masterIds: masters.map((item) => item.id),
      campaign: campaign.value,
      contractor: contractor.value,
      formats: chosen,
      overrides,
      ai
    });
  }
  function chosenFormats() {
    return formats.filter((format) => selected.has(format.id)).map((format) => {
      var _a;
      return __spreadProps(__spreadValues({}, format), {
        disclaimer: (_a = overrides[format.id]) != null ? _a : format.disclaimer
      });
    });
  }
  function renderSlots() {
    generate.disabled = masters.length === 0;
    if (masters.length === 0) {
      selection.innerHTML = "\u0412\u044B\u0434\u0435\u043B\u0438\u0442\u0435 \u043E\u0434\u0438\u043D \u0438\u043B\u0438 \u0434\u0432\u0430 \u0444\u0440\u0435\u0439\u043C\u0430 \u043C\u0430\u0441\u0442\u0435\u0440\u0430";
      slots.innerHTML = "";
      return;
    }
    selection.innerHTML = masters.map((item) => `<strong>${escapeHtml(item.name)}</strong> \u2014 ${item.width}\xD7${item.height}`).join("<br>");
    const roles = masters[0].slots.map((slot) => slot.role);
    slots.innerHTML = roles.map((role) => {
      const found = masters.some((item) => item.slots.some((slot) => slot.role === role && slot.found));
      return `<span class="chip${found ? " on" : ""}">${escapeHtml(ROLE_LABEL[role])}</span>`;
    }).join("");
  }
  function renderFormats() {
    const query = search.value.trim().toLowerCase();
    formatList.innerHTML = GROUPS.map((group) => {
      const items = formats.filter((format) => format.channel === group.channel);
      if (items.length === 0) return "";
      const rows = items.map((format) => {
        var _a, _b;
        const haystack = `${format.title} ${format.sizeLabel} ${(_a = format.hint) != null ? _a : ""}`.toLowerCase();
        const hidden = query !== "" && !haystack.includes(query);
        const mode = (_b = overrides[format.id]) != null ? _b : format.disclaimer;
        return `<div class="fmt${hidden ? " hidden" : ""}">
        <label>
          <input type="checkbox" data-id="${escapeHtml(format.id)}" ${selected.has(format.id) ? "checked" : ""} />
          <span><b>${escapeHtml(format.title)}</b><small>${escapeHtml(meta(format))}${format.hint ? ` \xB7 ${escapeHtml(format.hint)}` : ""}</small></span>
        </label>
        <button class="linkish" type="button" data-legal="${escapeHtml(format.id)}">${mode === "omit" ? "\u0431\u0435\u0437 legal" : "legal"}</button>
      </div>`;
      }).join("");
      return `<div class="group" data-channel="${group.channel}">
      <div class="group-head"><strong>${group.title}</strong><button type="button" data-all="${group.channel}">\u0432\u0441\u0435</button></div>
      <div class="hint">${group.meta}</div>
      ${rows}
    </div>`;
    }).join("");
    formatList.querySelectorAll("input[type=checkbox]").forEach((input) => {
      input.addEventListener("change", () => {
        var _a;
        const id = (_a = input.dataset.id) != null ? _a : "";
        if (input.checked) selected.add(id);
        else selected.delete(id);
        renderTree();
      });
    });
    formatList.querySelectorAll("[data-all]").forEach((button) => {
      button.addEventListener("click", () => toggleGroup(button.dataset.all));
    });
    formatList.querySelectorAll("[data-legal]").forEach((button) => {
      button.addEventListener("click", (event) => {
        var _a;
        event.preventDefault();
        event.stopPropagation();
        toggleLegal((_a = button.dataset.legal) != null ? _a : "");
      });
    });
  }
  function toggleGroup(channel) {
    const items = formats.filter((format) => format.channel === channel);
    const allOn = items.every((format) => selected.has(format.id));
    for (const format of items) {
      if (allOn) selected.delete(format.id);
      else selected.add(format.id);
    }
    renderFormats();
    renderTree();
  }
  function toggleLegal(id) {
    var _a;
    const format = formats.find((item) => item.id === id);
    if (!format) return;
    const current = (_a = overrides[id]) != null ? _a : format.disclaimer;
    const next = current === "omit" ? "required" : "omit";
    if (next === format.disclaimer) delete overrides[id];
    else overrides[id] = next;
    renderFormats();
    renderTree();
  }
  function applySearch() {
    const query = search.value.trim().toLowerCase();
    formatList.querySelectorAll(".fmt").forEach((row) => {
      var _a, _b;
      const text = (_b = (_a = row.textContent) == null ? void 0 : _a.toLowerCase()) != null ? _b : "";
      row.classList.toggle("hidden", query !== "" && !text.includes(query));
    });
  }
  function renderTree() {
    const chosen = chosenFormats();
    if (chosen.length === 0) {
      tree.textContent = "\u0424\u043E\u0440\u043C\u0430\u0442\u044B \u043D\u0435 \u0432\u044B\u0431\u0440\u0430\u043D\u044B";
      return;
    }
    const manifest = buildManifest(chosen, campaign.value, contractor.value);
    tree.textContent = deliveryTree(manifest.files);
  }
  function renderQa() {
    if (issues.length === 0) {
      qaList.innerHTML = `<div class="hint">\u041F\u043E\u0441\u043B\u0435 \u0441\u0431\u043E\u0440\u043A\u0438 \u0437\u0434\u0435\u0441\u044C \u043F\u043E\u044F\u0432\u044F\u0442\u0441\u044F \u043E\u0448\u0438\u0431\u043A\u0438 \u043E\u0445\u0440\u0430\u043D\u043D\u044B\u0445 \u043F\u043E\u043B\u0435\u0439, \u0438\u0435\u0440\u0430\u0440\u0445\u0438\u0438, \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430 \u0438 \u043F\u043E\u043B\u043D\u043E\u0442\u044B \u043F\u0430\u043A\u0435\u0442\u0430.</div>`;
      return;
    }
    qaList.innerHTML = issues.map((item, index) => {
      const tag = item.level === "error" ? "\u041E\u0448\u0438\u0431\u043A\u0430" : "\u0417\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u0435";
      return `<button class="issue ${item.level}" type="button" data-index="${index}">
      <span>${tag} \xB7 ${escapeHtml(item.frameName)}</span>
      <span>${escapeHtml(item.text)}</span>
    </button>`;
    }).join("");
    qaList.querySelectorAll(".issue").forEach((button) => {
      button.addEventListener("click", () => {
        const item = issues[Number(button.dataset.index)];
        if (item == null ? void 0 : item.nodeId) send({ type: "focus", nodeId: item.nodeId });
      });
    });
  }
  function applyCustom() {
    try {
      const next = parseFormats(custom.value);
      send({ type: "save-formats", formats: next });
      setStatus(`\u0421\u043F\u0438\u0441\u043E\u043A \u0437\u0430\u043C\u0435\u043D\u0451\u043D: ${next.length}`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error), true);
    }
  }
  async function copyManifest() {
    const manifest = buildManifest(chosenFormats(), campaign.value, contractor.value);
    const text = JSON.stringify(manifest, null, 2);
    try {
      await navigator.clipboard.writeText(text);
      setStatus("\u041C\u0430\u043D\u0438\u0444\u0435\u0441\u0442 \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D");
    } catch (e) {
      setStatus("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C. \u0412\u044B\u0434\u0435\u043B\u0438\u0442\u0435 \u0441\u043F\u0438\u0441\u043E\u043A \u043F\u0430\u043F\u043E\u043A \u0438 \u0441\u043A\u043E\u043F\u0438\u0440\u0443\u0439\u0442\u0435 \u0435\u0433\u043E \u0432\u0440\u0443\u0447\u043D\u0443\u044E.", true);
    }
  }
  function showTab(name) {
    document.querySelectorAll(".tab").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.tab === name);
    });
    document.querySelectorAll(".panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `tab-${name}`);
    });
  }
  function meta(format) {
    if (format.channel === "ooh") {
      return `${format.sizeLabel} \u043C\u043C \xB7 \u043A\u0430\u0434\u0440 ${format.widthPx}\xD7${format.heightPx} \xB7 \u043F\u043E\u043B\u0435 ${format.safePx}px`;
    }
    return `${format.widthPx}\xD7${format.heightPx} \xB7 \u043F\u043E\u043B\u0435 ${format.safePx}px \xB7 ${format.fileKind}`;
  }
  function readAi() {
    const size = aiSize.value === "1K" || aiSize.value === "4K" ? aiSize.value : "2K";
    const anchor = aiAnchor.value === "start" || aiAnchor.value === "end" ? aiAnchor.value : "center";
    const apiMode = aiMode.value === "generateContent" ? "generateContent" : "interactions";
    return {
      enabled: aiEnabled.checked,
      apiKey: aiKey.value.trim(),
      model: aiModel.value.trim() || DEFAULT_AI.model,
      size,
      anchor,
      keep: aiKeep.checked,
      extra: aiExtra.value.trim(),
      apiMode,
      baseUrl: aiBase.value.trim() || DEFAULT_AI.baseUrl
    };
  }
  function applyAi(ai) {
    applyingAi = true;
    aiEnabled.checked = ai.enabled;
    aiKey.value = ai.apiKey;
    aiModel.value = ai.model;
    aiSize.value = ai.size;
    aiAnchor.value = ai.anchor;
    aiKeep.checked = ai.keep;
    aiExtra.value = ai.extra;
    aiMode.value = ai.apiMode;
    aiBase.value = ai.baseUrl;
    applyingAi = false;
  }
  function setBusy(busy) {
    generate.disabled = busy || masters.length === 0;
    stop.disabled = !busy;
  }
  function logLine(text) {
    logBox.textContent += (logBox.textContent ? "\n" : "") + text;
    logBox.scrollTop = logBox.scrollHeight;
  }
  async function replyImage(message) {
    try {
      const bytes = await outpaintImage(message.bytes, message.ratio, message.settings);
      send({ type: "gen-result", id: message.id, bytes });
    } catch (error) {
      send({
        type: "gen-result",
        id: message.id,
        error: error instanceof Error ? error.message : String(error)
      });
    }
  }
  function setStatus(text, bad = false) {
    status.textContent = text;
    status.classList.toggle("bad", bad);
  }
  function send(message) {
    parent.postMessage({ pluginMessage: message }, "*");
  }
  function must(id) {
    const node = document.getElementById(id);
    if (!node) throw new Error(`\u041D\u0435\u0442 \u044D\u043B\u0435\u043C\u0435\u043D\u0442\u0430 ${id}`);
    return node;
  }
  function escapeHtml(value) {
    return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
})();
