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
      fileKind: "tiff",
      disclaimer: "required",
      defaultOn: (_a = args.defaultOn) != null ? _a : false,
      hint: args.hint,
      widthMm: args.printW,
      heightMm: args.printH,
      dpi: args.dpi,
      disclaimerMinPx: disclaimerMinPx || void 0
    };
  }
  function motion(args) {
    var _a, _b, _c, _d;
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
      fileKind: "mp4",
      disclaimer: args.disclaimer,
      defaultOn: (_d = args.defaultOn) != null ? _d : false,
      hint: args.hint,
      durationSec: args.durationSec,
      maxKb: args.maxKb,
      disclaimerMinPx
    };
  }
  function banner(args) {
    var _a, _b, _c, _d, _e;
    return {
      id: args.id,
      channel: "digital",
      title: args.title,
      sizeLabel: (_a = args.sizeLabel) != null ? _a : `${args.width}x${args.height}`,
      widthPx: args.width,
      heightPx: args.height,
      safePx: (_b = args.safePx) != null ? _b : 0,
      fileKind: (_c = args.fileKind) != null ? _c : "jpg",
      disclaimer: (_d = args.disclaimer) != null ? _d : "required",
      defaultOn: (_e = args.defaultOn) != null ? _e : false,
      hint: args.hint,
      maxKb: args.maxKb,
      maxTextShare: args.maxTextShare,
      adLabel: args.adLabel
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
      sizeLabel: "5700x2900",
      hint: "\u0417\u0430\u043F\u0435\u0447\u0430\u0442\u043A\u0430 5700\xD72900 \u043C\u043C, \u0438\u043D\u0444\u043E\u043F\u043E\u043B\u0435 5600\xD72800 \u043C\u043C, \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 35 \u043C\u043C, 60 dpi, TIFF."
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
    })
  ];
  var DOOH = [
    motion({ channel: "dooh", id: "dooh-dbs-2160x3840", title: "DBS 0,81\xD71,44", width: 2160, height: 3840, durationSec: 5, disclaimer: "required", disclaimerPx: 25, defaultOn: true, hint: "2160\xD73840, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 25 px." }),
    motion({ channel: "dooh", id: "dooh-dcf-416x572", title: "DCF 1,2\xD71,8 416\xD7572", width: 416, height: 572, durationSec: 5, disclaimer: "required", disclaimerPx: 10, hint: "416\xD7572, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 10 px." }),
    motion({ channel: "dooh", id: "dooh-dcf-512x704", title: "DCF 1,2\xD71,8 512\xD7704", width: 512, height: 704, durationSec: 5, disclaimer: "required", disclaimerPx: 8, hint: "512\xD7704, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 8 px." }),
    motion({ channel: "dooh", id: "dooh-dss-1248x416", title: "DSS 15\xD75 1248\xD7416", width: 1248, height: 416, durationSec: 5, disclaimer: "required", disclaimerPx: 10, hint: "1248\xD7416, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 10 px." }),
    motion({ channel: "dooh", id: "dooh-dss-900x300", title: "DSS 15\xD75 900\xD7300", width: 900, height: 300, durationSec: 5, disclaimer: "required", hint: "900\xD7300, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u043D\u0435 \u043C\u0435\u043D\u044C\u0448\u0435 5% \u043F\u043B\u043E\u0449\u0430\u0434\u0438." }),
    motion({ channel: "dooh", id: "dooh-dcb-440x320", title: "DCB 3,7\xD72,7 440\xD7320", width: 440, height: 320, durationSec: 5, disclaimer: "required", disclaimerPx: 7, hint: "440\xD7320, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 7 px." }),
    motion({ channel: "dooh", id: "dooh-dcb-770x562", title: "DCB 3,7\xD72,7 770\xD7562", width: 770, height: 562, durationSec: 5, disclaimer: "required", disclaimerPx: 9, hint: "770\xD7562, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 9 px." }),
    motion({ channel: "dooh", id: "dooh-dcb-960x720", title: "DCB 3,7\xD72,7 960\xD7720", width: 960, height: 720, durationSec: 5, disclaimer: "required", disclaimerPx: 9, hint: "960\xD7720, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 9 px." }),
    motion({ channel: "dooh", id: "dooh-dcb-768x544", title: "DCB 4\xD73 768\xD7544", width: 768, height: 544, durationSec: 5, disclaimer: "required", disclaimerPx: 8, hint: "768\xD7544, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 8 px." }),
    motion({ channel: "dooh", id: "dooh-dbb-1152x576", title: "DBB 6\xD73 1152\xD7576", width: 1152, height: 576, durationSec: 5, disclaimer: "required", hint: "1152\xD7576, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u043D\u0435 \u043C\u0435\u043D\u044C\u0448\u0435 5% \u043F\u043B\u043E\u0449\u0430\u0434\u0438." }),
    motion({ channel: "dooh", id: "dooh-dbb-1440x720-5", title: "DBB 6\xD73 1440\xD7720 \xB7 5 \u0441", width: 1440, height: 720, durationSec: 5, disclaimer: "required", disclaimerPx: 20, sizeLabel: "1440x720_5s", defaultOn: true, hint: "1440\xD7720, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 20 px." }),
    motion({ channel: "dooh", id: "dooh-dbb-540x270", title: "DBB 6\xD73 540\xD7270", width: 540, height: 270, durationSec: 5, disclaimer: "required", disclaimerPx: 7, hint: "540\xD7270, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 7 px." }),
    motion({ channel: "dooh", id: "dooh-dbb-592x304", title: "DBB 6\xD73 592\xD7304", width: 592, height: 304, durationSec: 5, disclaimer: "required", disclaimerPx: 9, hint: "592\xD7304, 5 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 9 px." }),
    motion({ channel: "dooh", id: "dooh-dbb-720x360-5", title: "DBB 6\xD73 720\xD7360 \xB7 5 \u0441", width: 720, height: 360, durationSec: 5, disclaimer: "required", disclaimerPx: 30, sizeLabel: "720x360_5s", hint: "720\xD7360, 5 \u0441. \u0412 \u0422\u0422 \u0442\u0430\u043A\u0436\u0435 AVI. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 30 px." }),
    motion({
      channel: "dooh",
      id: "dooh-dbb-1000x500",
      title: "DBB 6\xD73 1000\xD7500",
      width: 1e3,
      height: 500,
      durationSec: 10,
      disclaimer: "required",
      disclaimerPx: 12,
      safePx: 100,
      hint: "1000\xD7500, \u0432 \u0441\u043A\u043E\u0431\u043A\u0430\u0445 \u0422\u0422 800\xD7400. 10 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 12 px."
    }),
    motion({ channel: "dooh", id: "dooh-dbb-1440x720-10", title: "DBB 6\xD73 1440\xD7720 \xB7 10 \u0441", width: 1440, height: 720, durationSec: 10, disclaimer: "required", disclaimerPx: 20, sizeLabel: "1440x720_10s", hint: "1440\xD7720, 10 \u0441, H.264. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 20 px." }),
    motion({ channel: "dooh", id: "dooh-dbb-576x288", title: "DBB 6\xD73 576\xD7288", width: 576, height: 288, durationSec: 10, disclaimer: "required", disclaimerPx: 30, hint: "576\xD7288, 10 \u0441. \u0412 \u0422\u0422 \u0441\u0442\u0440\u043E\u043A\u0430 \u043F\u043E\u043C\u0435\u0447\u0435\u043D\u0430 \xAB\u043C\u043E\u0436\u043D\u043E \u043F\u0440\u043E\u043F\u0443\u0441\u0442\u0438\u0442\u044C\xBB. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 30 px." }),
    motion({ channel: "dooh", id: "dooh-dbb-720x360-10", title: "DBB 6\xD73 720\xD7360 \xB7 10 \u0441", width: 720, height: 360, durationSec: 10, disclaimer: "required", disclaimerPx: 30, sizeLabel: "720x360_10s", hint: "720\xD7360, 10 \u0441. \u0412 \u0422\u0422 \u0442\u0430\u043A\u0436\u0435 AVI. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 30 px." })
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
    banner({ id: "dig-vk-256x256", title: "VK \u0438\u043A\u043E\u043D\u043A\u0430", width: 256, height: 256, maxKb: 1024, hint: "\u0418\u043A\u043E\u043D\u043A\u0430 256\xD7256, \u043D\u0435 \u0431\u0430\u043D\u043D\u0435\u0440. JPG \u0438\u043B\u0438 PNG." }),
    banner({ id: "dig-avito-n-600x1200", title: "Avito \u043D\u0430\u0442\u0438\u0432 1:2", width: 600, height: 1200, maxKb: 2048, hint: "\u041D\u0430\u0442\u0438\u0432\u043D\u044B\u0439 \u0431\u0430\u043D\u043D\u0435\u0440. JPG \u0438\u043B\u0438 PNG." }),
    banner({ id: "dig-avito-n-472x628", title: "Avito \u043D\u0430\u0442\u0438\u0432 3:4", width: 472, height: 628, maxKb: 2048, hint: "\u041D\u0430\u0442\u0438\u0432\u043D\u044B\u0439 \u0431\u0430\u043D\u043D\u0435\u0440. JPG \u0438\u043B\u0438 PNG." }),
    banner({ id: "dig-avito-n-720x240", title: "Avito \u043D\u0430\u0442\u0438\u0432 3:1", width: 720, height: 240, maxKb: 2048, hint: "\u041D\u0430\u0442\u0438\u0432\u043D\u044B\u0439 \u0431\u0430\u043D\u043D\u0435\u0440. JPG \u0438\u043B\u0438 PNG." }),
    banner({ id: "dig-avito-logo-50x50", title: "Avito \u043B\u043E\u0433\u043E\u0442\u0438\u043F", width: 50, height: 50, maxKb: 250, hint: "\u041B\u043E\u0433\u043E\u0442\u0438\u043F \u043F\u043B\u043E\u0449\u0430\u0434\u043A\u0438 50\xD750, \u043D\u0435 \u0431\u0430\u043D\u043D\u0435\u0440. JPEG \u0438\u043B\u0438 PNG, \u0434\u043E 250 \u041A\u0411." }),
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
    banner({ id: "dig-gnezdo-400x400", title: "Gnezdo \u0422\u0413\u0411", width: 400, height: 400, maxKb: 200, hint: "\u041D\u0435 \u043C\u0435\u043D\u044C\u0448\u0435 400\xD7400. JPEG, PNG \u0438\u043B\u0438 WEBP.", adLabel: AD_LABEL }),
    banner({
      id: "dig-rent-400x300",
      title: "Native Rent 4:3",
      width: 400,
      height: 300,
      maxKb: 400,
      disclaimer: "omit",
      safePx: 30,
      hint: "\u041D\u0435 \u043C\u0435\u043D\u044C\u0448\u0435 400\xD7300, \u0433\u043E\u0440\u0438\u0437\u043E\u043D\u0442\u0430\u043B\u044C. \u0412 \u0422\u0422 \u0443 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430 \u043F\u0440\u043E\u0447\u0435\u0440\u043A. \u0417\u043D\u0430\u0447\u0438\u043C\u043E\u0435 \u0432 \u0446\u0435\u043D\u0442\u0440\u0435: \u0441\u0432\u0435\u0440\u0445\u0443 \u0438 \u0441\u043D\u0438\u0437\u0443 \u043C\u043E\u0436\u0435\u0442 \u0441\u0440\u0435\u0437\u0430\u0442\u044C\u0441\u044F \u0434\u043E 10%, \u043F\u043E \u0431\u043E\u043A\u0430\u043C \u043D\u0435\u0442.",
      adLabel: AD_LABEL
    }),
    banner({ id: "dig-scan-240x400", title: "Scanners 240\xD7400", width: 240, height: 400, maxKb: 300, sizeLabel: "240x400_scanners", hint: "PNG, GIF, JPG \u0438\u043B\u0438 SVG.", adLabel: AD_LABEL }),
    banner({ id: "dig-scan-300x250", title: "Scanners 300\xD7250", width: 300, height: 250, maxKb: 300, sizeLabel: "300x250_scanners", hint: "PNG, GIF, JPG \u0438\u043B\u0438 SVG.", adLabel: AD_LABEL }),
    banner({ id: "dig-scan-250x250", title: "Scanners 250\xD7250", width: 250, height: 250, maxKb: 300, sizeLabel: "250x250_scanners", hint: "PNG, GIF, JPG \u0438\u043B\u0438 SVG.", adLabel: AD_LABEL }),
    banner({ id: "dig-scan-120x600", title: "Scanners 120\xD7600", width: 120, height: 600, maxKb: 300, sizeLabel: "120x600_scanners", hint: "PNG, GIF, JPG \u0438\u043B\u0438 SVG.", adLabel: AD_LABEL }),
    banner({ id: "dig-scan-728x90", title: "Scanners 728\xD790", width: 728, height: 90, maxKb: 300, defaultOn: true, hint: "PNG, GIF, JPG \u0438\u043B\u0438 SVG.", adLabel: AD_LABEL })
  ];
  var AI = [
    motion({
      channel: "ai",
      id: "ai-9x16",
      title: "AI-\u0440\u043E\u043B\u0438\u043A 9:16",
      width: 1080,
      height: 1920,
      durationSec: 10,
      maxKb: 51200,
      disclaimer: "omit",
      defaultOn: true,
      hint: "1080\xD71920, \u0434\u043E 10 \u0441, \u0434\u043E 50 \u041C\u0411. \u0420\u0430\u0441\u043A\u0430\u0434\u0440\u043E\u0432\u043A\u0430 \u0438\u0437 \u0447\u0435\u0442\u044B\u0440\u0451\u0445 \u0448\u043E\u0442\u043E\u0432, \u0441\u0443\u0431\u0442\u0438\u0442\u0440\u044B \u0438 \u0437\u0430\u043A\u0430\u0434\u0440\u043E\u0432\u044B\u0439 \u0433\u043E\u043B\u043E\u0441. \u0421\u0446\u0435\u043D\u0430\u0440\u0438\u0439 \u2014 \u0441\u0442\u0440\u0430\u0445\u043E\u0432\u043A\u0430 \u043E\u0442 \u043C\u043E\u0448\u0435\u043D\u043D\u0438\u0447\u0435\u0441\u0442\u0432\u0430 \u0432 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0438, \u043D\u0435 \u043E\u0444\u0444\u0435\u0440 \xAB140 \u0434\u043D\u0435\u0439\xBB. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u043D\u0435 \u0441\u0442\u0430\u0432\u0438\u0442\u0441\u044F. MP4 \u0441\u043E\u0431\u0438\u0440\u0430\u0435\u0442 scripts/assemble-ai-film.mjs."
    })
  ];
  var STARTER_FORMATS = [...OOH, ...DOOH, ...DIGITAL, ...AI];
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
    if (height <= 120 || height <= 250 && ratio >= 4) return "strip";
    if (ratio <= 0.45) return "skyscraper";
    if (ratio >= 1.2) return "landscape";
    if (ratio <= 0.85) return "portrait";
    return "square";
  }
  var SAME_RATIO_GAP = 0.04;
  function needsReflow(masterW, masterH, targetW, targetH) {
    if (masterW <= 0 || masterH <= 0 || targetW <= 0 || targetH <= 0) return false;
    return Math.abs(Math.log(targetW / targetH / (masterW / masterH))) > SAME_RATIO_GAP;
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
    const k = Math.min(zone.w / blockW, zone.h / blockH);
    const usedW = blockW * k;
    const usedH = blockH * k;
    const originX = anchor === "center" ? zone.x + (zone.w - usedW) / 2 : zone.x;
    const originY = anchor === "center" ? zone.y + (zone.h - usedH) / 2 : zone.y;
    return items.map((item) => ({
      k: Math.max(0.01, k),
      x: originX + (item.x - minX) * k,
      y: originY + (item.y - minY) * k
    }));
  }
  function edgeMarginPx(logoHeight, stacked) {
    if (!(logoHeight > 0)) return 0;
    return Math.round(logoHeight * (stacked ? 1 / 3 : 1));
  }
  function shiftLogoBlock(boxes, frameW, frameH, safePx) {
    if (boxes.length === 0 || frameW <= 0 || frameH <= 0) return boxes.map((box) => ({ x: box.x, y: box.y }));
    const primary = boxes.reduce((best, box) => box.w * box.h > best.w * best.h ? box : best);
    const inset = Math.max(0, safePx, edgeMarginPx(primary.h, primary.h > primary.w));
    const minX = Math.min(...boxes.map((box) => box.x));
    const minY = Math.min(...boxes.map((box) => box.y));
    const maxR = Math.max(...boxes.map((box) => box.x + box.w));
    const maxB = Math.max(...boxes.map((box) => box.y + box.h));
    let dx = inset - minX;
    if (maxR + dx > frameW) dx -= maxR + dx - frameW;
    if (minX + dx < 0) dx = -minX;
    let dy = minY < inset ? inset - minY : 0;
    if (maxB + dy > frameH) dy -= maxB + dy - frameH;
    if (minY + dy < 0) dy = -minY;
    return boxes.map((box) => ({ x: box.x + dx, y: box.y + dy }));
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
  var SPLIT_RATIO = 1.4;
  function compositionOf(width, height) {
    if (aspectOf(width, height) === "strip") return "row";
    if (width / height > SPLIT_RATIO) return "split";
    return "stack";
  }
  function planFrame(input, statedLegalPx = 0) {
    const W = Math.max(1, input.width);
    const H = Math.max(1, input.height);
    const composition = compositionOf(W, H);
    const aspect = Math.max(0.3, Math.min(12, input.logoAspect > 0 ? input.logoAspect : 4));
    const marginShare = input.stackedLogo ? 1 / 3 : 1;
    const safe = Math.max(0, input.safePx);
    let logoH;
    if (composition === "row") {
      logoH = input.stackedLogo ? H * 0.6 : H / 3;
      logoH = Math.min(logoH, W * 0.18 / aspect);
    } else if (composition === "split") {
      logoH = Math.min(W * (input.stackedLogo ? 0.1 : 0.2) / aspect, H * (input.stackedLogo ? 0.2 : 0.1));
    } else {
      logoH = Math.min(W * (input.stackedLogo ? 0.22 : 0.36) / aspect, H * (input.stackedLogo ? 0.12 : 0.07));
      logoH = Math.min(logoH, W / (aspect + 2 * marginShare));
    }
    logoH = Math.max(4, logoH);
    const logoW = logoH * aspect;
    const short = Math.min(W, H);
    const margin = Math.round(Math.max(safe, Math.min(logoH * marginShare, short * 0.14)));
    const gap = Math.max(4, Math.round(composition === "row" ? logoH * 0.5 : Math.max(margin * 0.5, logoH * 0.5)));
    const marginV = composition === "row" ? Math.round(Math.max(safe, H * 0.08, 2)) : margin;
    const logo = {
      x: margin,
      y: composition === "row" ? Math.max(marginV, (H - logoH) / 2) : margin,
      w: logoW,
      h: logoH
    };
    const age = { x: W - margin - input.ageW, y: composition === "row" ? marginV : margin };
    const floor = (zoneW) => Math.max(
      Math.ceil(W * H * DISCLAIMER_MIN_AREA / Math.max(1, zoneW)),
      Math.round(statedLegalPx)
    );
    if (composition === "row") {
      const textX = logo.x + logo.w + gap * 1.5;
      const rest = Math.max(10, W - margin - textX);
      const textW2 = rest * (input.legal ? 0.32 : 0.5);
      const legalW = input.legal ? rest * 0.36 : 0;
      const fixedH = H - marginV * 2;
      return {
        composition,
        margin,
        gap,
        logo,
        age,
        text: { x: textX, y: marginV, w: textW2, h: fixedH },
        legal: input.legal ? { x: textX + textW2 + gap, w: legalW, bottom: marginV + fixedH, minH: fixedH, maxH: fixedH, fixedY: marginV, fixedH } : null
      };
    }
    if (composition === "split") {
      const colW = (W - margin * 2 - gap) * 0.46;
      const textY2 = logo.y + logo.h + gap;
      return {
        composition,
        margin,
        gap,
        logo,
        age,
        text: { x: margin, y: textY2, w: colW, h: H * (input.textShare ? 0.24 : 0.4) },
        legal: input.legal ? { x: margin, w: colW, bottom: H - margin, minH: floor(colW), maxH: H * 0.45 } : null
      };
    }
    const textY = logo.y + logo.h + gap;
    const textW = W - margin * 2;
    return {
      composition,
      margin,
      gap,
      logo,
      age,
      text: { x: margin, y: textY, w: textW, h: H * (input.textShare ? 0.12 : 0.2) },
      legal: input.legal ? { x: margin, w: textW, bottom: H - margin, minH: floor(textW), maxH: H * 0.3 } : null
    };
  }
  function visualZone(plan, width, height, textBottom, textRight, legalTop, legalRight, topRightBottom) {
    const { margin, gap } = plan;
    if (plan.composition === "row") {
      const x = Math.max(textRight, legalRight != null ? legalRight : textRight) + gap;
      return { zone: { x, y: plan.text.y, w: Math.max(1, width - margin - x), h: plan.text.h }, open: { l: false, r: true, t: true, b: true } };
    }
    if (plan.composition === "split") {
      const x = plan.text.x + plan.text.w + gap * 2;
      const y2 = topRightBottom + gap;
      return {
        zone: { x, y: y2, w: Math.max(1, width - margin - x), h: Math.max(1, height - margin - y2) },
        open: { l: false, r: true, t: true, b: true }
      };
    }
    const y = textBottom + gap;
    const bottom = (legalTop != null ? legalTop : height - margin) - gap;
    return {
      zone: { x: margin, y, w: Math.max(1, width - margin * 2), h: Math.max(1, bottom - y) },
      open: { l: true, r: true, t: false, b: true }
    };
  }
  function trimUnderText(visible, text) {
    if (!text || text.w <= 0 || text.h <= 0) return visible;
    const dx = visible.x + visible.w / 2 - (text.x + text.w / 2);
    const dy = visible.y + visible.h / 2 - (text.y + text.h / 2);
    if (Math.abs(dy) / visible.h >= Math.abs(dx) / visible.w) {
      if (dy <= 0) return visible;
      const cut2 = Math.min(text.y + text.h, visible.y + visible.h) - visible.y;
      if (cut2 <= 0 || cut2 > visible.h * 0.4) return visible;
      return { x: visible.x, y: visible.y + cut2, w: visible.w, h: visible.h - cut2 };
    }
    if (dx <= 0) return visible;
    const cut = Math.min(text.x + text.w, visible.x + visible.w) - visible.x;
    if (cut <= 0 || cut > visible.w * 0.4) return visible;
    return { x: visible.x + cut, y: visible.y, w: visible.w - cut, h: visible.h };
  }
  var BLEED_SLACK = 1.3;
  function placeVisual(visible, bleed, zone, open, frameW, frameH) {
    const eff = { l: bleed.l && open.l, r: bleed.r && open.r, t: bleed.t && open.t, b: bleed.b && open.b };
    const left = eff.l ? 0 : zone.x;
    const right = eff.r ? frameW : zone.x + zone.w;
    const top = eff.t ? 0 : zone.y;
    const bottom = eff.b ? frameH : zone.y + zone.h;
    const zw = Math.max(1, right - left);
    const zh = Math.max(1, bottom - top);
    const vw = Math.max(1, visible.w);
    const vh = Math.max(1, visible.h);
    const kW = zw / vw * (eff.l && eff.r ? BLEED_SLACK : 1);
    const kH = zh / vh * (eff.t && eff.b ? BLEED_SLACK : 1);
    const k = Math.max(0.01, Math.min(kW, kH));
    const w = vw * k;
    const h = vh * k;
    const along = (start, size, used, lead, trail) => {
      if (used <= size) {
        if (lead && !trail) return start;
        if (trail && !lead) return start + size - used;
        return start + (size - used) / 2;
      }
      if (lead && !trail) return start + size - used;
      return start;
    };
    return {
      k,
      x: along(left, zw, w, eff.l, eff.r),
      y: along(top, zh, h, eff.t, eff.b),
      clip: { x: left, y: top, w: zw, h: zh }
    };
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
    return {
      headline: { max: clamp(short * 0.11, 14), min: clamp(short * 0.045, 10) },
      subhead: { max: clamp(short * 0.055, 11), min: clamp(short * 0.026, 8) },
      cta: { max: clamp(short * 0.045, 11), min: clamp(short * 0.024, 9) },
      disclaimer: { max: clamp(short * 0.02, 7), min: clamp(short * 0.011, 6) }
    };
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
  function visualSize(node) {
    const turned = Math.abs(Math.round((("rotation" in node ? node.rotation : 0) || 0) / 90)) % 2 === 1;
    return turned ? { width: node.height, height: node.width } : { width: node.width, height: node.height };
  }
  function boxOf(node, frame) {
    const box = node.absoluteBoundingBox;
    const origin = frame.absoluteTransform;
    if (!box) return { x: node.x, y: node.y, w: node.width, h: node.height };
    return { x: box.x - origin[0][2], y: box.y - origin[1][2], w: box.width, h: box.height };
  }
  function renderBoxOf(node, frame) {
    const box = "absoluteRenderBounds" in node ? node.absoluteRenderBounds : null;
    if (!box) return boxOf(node, frame);
    const origin = frame.absoluteTransform;
    return { x: box.x - origin[0][2], y: box.y - origin[1][2], w: box.width, h: box.height };
  }
  function moveBoxTo(node, frame, x, y) {
    const now = boxOf(node, frame);
    node.x += x - now.x;
    node.y += y - now.y;
  }
  function flattenRotation(frame) {
    if (Math.abs(frame.rotation) < 0.01) return frame;
    const parent = frame.parent;
    const bounds = frame.absoluteBoundingBox;
    if (!parent || !bounds) return frame;
    const abs = frame.absoluteTransform;
    const flat = figma.createFrame();
    parent.appendChild(flat);
    flat.name = frame.name;
    flat.resizeWithoutConstraints(Math.max(1, bounds.width), Math.max(1, bounds.height));
    const parentAbs = "absoluteTransform" in parent ? parent.absoluteTransform : [[1, 0, 0], [0, 1, 0]];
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
      const t = child.absoluteTransform;
      flat.appendChild(child);
      child.relativeTransform = [
        [t[0][0], t[0][1], t[0][2] - bounds.x],
        [t[1][0], t[1][1], t[1][2] - bounds.y]
      ];
    }
    frame.remove();
    return flat;
  }
  function isLogoMark(name) {
    return /heart/i.test(name);
  }
  function prepareCopy(frame) {
    const flat = flattenRotation(frame);
    for (const child of [...flat.children]) {
      if (child.type !== "GROUP" || roleFromName(child.name) !== "logo") continue;
      if (!child.children.some((inner) => isLogoMark(inner.name))) continue;
      figma.ungroup(child);
    }
    for (const child of flat.children) {
      if (child.type !== "TEXT") continue;
      const role = roleFromName(child.name);
      if (role !== "headline" && role !== "subhead" && role !== "cta") continue;
      collapseSpaces(child);
    }
    return flat;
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
          note: deliveryNote(
            format,
            "\u041A\u0430\u0434\u0440 \u0437\u0430\u0434\u0430\u0451\u0442 \u0440\u0430\u0437\u043C\u0435\u0440 \u0440\u043E\u043B\u0438\u043A\u0430. \u041F\u043B\u0430\u0433\u0438\u043D \u043D\u0435 \u044D\u043A\u0441\u043F\u043E\u0440\u0442\u0438\u0440\u0443\u0435\u0442 MP4: \u0440\u043E\u043B\u0438\u043A \u0441\u043E\u0431\u0438\u0440\u0430\u0435\u0442\u0441\u044F \u0438\u0437 Master_KK-140day_1920\u04451080 \u0438\u043B\u0438 Master_KK-140day_1080\u04451920, \u043F\u0440\u043E\u0435\u043A\u0442 After Effects \xAB\u0424\u0420\u041A \u0430\u0432\u0433\u0443\u0441\u0442\xBB. \u042D\u0442\u0438 \u0444\u0430\u0439\u043B\u044B \u0432 \u0440\u0435\u043F\u043E\u0437\u0438\u0442\u043E\u0440\u0438\u0439 \u043D\u0435 \u043A\u043B\u0430\u0434\u0443\u0442\u0441\u044F."
          )
        }
      ];
    }
    if (format.channel === "ai") {
      return [
        {
          folder: size,
          filename: `${size}_${name}_mp4.mp4`,
          kind: "ai-mp4",
          note: deliveryNote(
            format,
            "\u0411\u0435\u0437 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430 \u0438 \u043C\u0430\u0440\u043A\u0438\u0440\u043E\u0432\u043A\u0438. \u0421\u0443\u0431\u0442\u0438\u0442\u0440\u044B \u0438 \u0437\u0430\u043A\u0430\u0434\u0440\u043E\u0432\u044B\u0439 \u0433\u043E\u043B\u043E\u0441. \u0421\u0446\u0435\u043D\u0430\u0440\u0438\u0439 \u2014 \u0441\u0442\u0440\u0430\u0445\u043E\u0432\u043A\u0430 \u043E\u0442 \u043C\u043E\u0448\u0435\u043D\u043D\u0438\u0447\u0435\u0441\u0442\u0432\u0430 \u0432 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0438, \u043D\u0435 \u043E\u0444\u0444\u0435\u0440 \xAB140 \u0434\u043D\u0435\u0439\xBB. \u041F\u043B\u0430\u0433\u0438\u043D \u043A\u043B\u0430\u0434\u0451\u0442 \u0440\u0430\u0441\u043A\u0430\u0434\u0440\u043E\u0432\u043A\u0443. MP4 \u0441\u043E\u0431\u0438\u0440\u0430\u0435\u0442 node scripts/assemble-ai-film.mjs."
          )
        }
      ];
    }
    const owner = sanitizeFilePart(contractor);
    const base = format.fileKind === "gif" || format.fileKind === "html" ? "\u041A\u0430\u0434\u0440 \u2014 \u0438\u0441\u0445\u043E\u0434\u043D\u0438\u043A. HTML \u0438 GIF \u0441\u043E\u0431\u0438\u0440\u0430\u044E\u0442\u0441\u044F \u043E\u0442\u0434\u0435\u043B\u044C\u043D\u043E, \u0432 \u0438\u043C\u0435\u043D\u0438 \u0440\u0430\u0437\u043C\u0435\u0440, \u043D\u0435 \u0432\u0435\u0441." : "";
    const note = deliveryNote(format, base).trim();
    return [
      {
        folder: owner,
        filename: `${owner}_${size}.${format.fileKind}`,
        kind: "digital",
        note: note || void 0
      }
    ];
  }
  function layerNameFor(files) {
    var _a;
    const primary = (_a = files.find((file) => file.kind !== "print-tiff")) != null ? _a : files[0];
    return primary.filename.replace(/\.[^.]+$/, "");
  }

  // src/shared/aiFilm.ts
  var AI_FILM_JSON = `
{
  "width": 1080,
  "height": 1920,
  "maxSec": 10,
  "maxMb": 50,
  "character": "the same young woman in every shot: about 25, shoulder-length chestnut hair, warm friendly face, chunky bright blue (#005AFF) knitted sweater",
  "style": "stylized 3D animated feature film look, soft matte plastic and glass materials, natural soft daylight, bright positive mood, Ozon Bank palette: primary blue #005AFF with pink #FF0078 and lime #9BF050 accents, vertical 9:16",
  "negative": "neon lighting, dark moody scene, text, letters, watermark, logos, credit card, extra fingers, deformed hands, distorted face, flicker, morphing",
  "logoFromSec": 8.6,
  "shots": [
    {
      "index": 1,
      "durationSec": 2.6,
      "angle": "\u0421\u0440\u0435\u0434\u043D\u0438\u0439 \u043F\u043B\u0430\u043D, \u0441\u0442\u0430\u0442\u0438\u0447\u043D\u0430\u044F \u043A\u0430\u043C\u0435\u0440\u0430, \u0433\u043E\u0441\u0442\u0438\u043D\u0430\u044F",
      "action": "\u0414\u0435\u0432\u0443\u0448\u043A\u0430 \u0441\u0438\u0434\u0438\u0442 \u0432 \u0443\u044E\u0442\u043D\u043E\u043C \u0434\u043E\u043C\u0435 \u0438 \u0441\u0442\u0440\u043E\u0438\u0442 \u0433\u043E\u0440\u043E\u0447\u043A\u0443 \u0438\u0437 \u0431\u0443\u043C\u0430\u0436\u043D\u044B\u0445 \u043A\u0443\u043F\u044E\u0440.",
      "prompt": "She sits on a soft rug by a low wooden coffee table in a cozy bright living room and carefully places the last paper banknote on top of a small neat pyramid of banknotes, gentle smile. Banknotes are plain, no readable numbers. Medium shot, static camera."
    },
    {
      "index": 2,
      "durationSec": 1.2,
      "angle": "\u041A\u0440\u0443\u043F\u043D\u044B\u0439 \u043F\u043B\u0430\u043D \u0440\u0443\u043A\u0438, \u0441\u0431\u043E\u043A\u0443",
      "action": "\u0414\u043E\u0441\u0442\u0430\u0451\u0442 \u0432\u043E\u043B\u0448\u0435\u0431\u043D\u0443\u044E \u043F\u0430\u043B\u043E\u0447\u043A\u0443 \u0438 \u0432\u0437\u043C\u0430\u0445\u0438\u0432\u0430\u0435\u0442 \u0435\u044E.",
      "prompt": "Close-up of her hand pulling a slim wooden magic wand from behind her back and flicking it, small pink and lime sparkles. Side angle, shallow depth of field."
    },
    {
      "index": 3,
      "durationSec": 1.8,
      "angle": "\u041D\u0438\u0436\u043D\u0438\u0439 \u0440\u0430\u043A\u0443\u0440\u0441, \u043A\u0430\u043C\u0435\u0440\u0430 \u043F\u043E\u0434\u043D\u0438\u043C\u0430\u0435\u0442\u0441\u044F",
      "action": "\u041D\u0430\u0434 \u043D\u0435\u0439 \u0438 \u0434\u0435\u043D\u044C\u0433\u0430\u043C\u0438 \u043E\u0431\u0440\u0430\u0437\u0443\u0435\u0442\u0441\u044F \u0437\u0430\u0449\u0438\u0442\u043D\u044B\u0439 \u043A\u0443\u043F\u043E\u043B.",
      "prompt": "Low angle, camera slowly tilting up: a transparent glass protective dome with a soft blue #005AFF sheen grows over her and the banknote pyramid, blue light on her face, cozy room around."
    },
    {
      "index": 4,
      "durationSec": 2.4,
      "angle": "\u041E\u0431\u0449\u0438\u0439 \u043F\u043B\u0430\u043D \u0441\u043D\u0430\u0440\u0443\u0436\u0438 \u043A\u0443\u043F\u043E\u043B\u0430, \u0444\u0438\u0440\u043C\u0435\u043D\u043D\u044B\u0439 \u0441\u0438\u043D\u0438\u0439 \u0433\u0440\u0430\u0434\u0438\u0435\u043D\u0442",
      "action": "\u041E \u043A\u0443\u043F\u043E\u043B \u0440\u0430\u0437\u0431\u0438\u0432\u0430\u044E\u0442\u0441\u044F \u043C\u043E\u043B\u043D\u0438\u0438, \u0437\u0432\u043E\u043D\u043A\u0438 \u0438 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F.",
      "prompt": "Wide shot from outside the glass dome against a soft blue-to-light-blue gradient: matte plastic lightning bolts, glossy pink phone-call icons and lime chat bubbles fly in and shatter against the dome into sparks, she stays calm inside. No text on the bubbles."
    },
    {
      "index": 5,
      "durationSec": 1.8,
      "angle": "\u041A\u0440\u0443\u043F\u043D\u044B\u0439 \u043F\u043B\u0430\u043D \u043B\u0438\u0446\u0430, \u043D\u0430\u0435\u0437\u0434; \u043F\u044D\u043A\u0448\u043E\u0442",
      "action": "\u0423\u043B\u044B\u0431\u0430\u0435\u0442\u0441\u044F, \u043F\u043E\u044F\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u043B\u043E\u0433\u043E\u0442\u0438\u043F Ozon \u0411\u0430\u043D\u043A\u0430.",
      "prompt": "Close-up of her face inside the dome, she smiles and winks at the camera, slow push-in, background softly fills with blue #005AFF. Leave the left half of the lower frame clear for the logo.",
      "lockup": "Ozon \u0411\u0430\u043D\u043A"
    }
  ],
  "cues": [
    { "startSec": 0.2, "endSec": 2.6, "text": "\u041F\u0440\u0438\u044F\u0442\u043D\u043E \u043E\u0442\u043A\u043B\u0430\u0434\u044B\u0432\u0430\u0442\u044C \u0434\u0435\u043D\u044C\u0433\u0438 \u043D\u0430 \u043F\u043B\u0430\u043D\u044B \u0438 \u043C\u0435\u0447\u0442\u044B." },
    { "startSec": 2.9, "endSec": 5.6, "text": "\u0410 \u0435\u0449\u0451 \u043F\u0440\u0438\u044F\u0442\u043D\u043E \u0437\u043D\u0430\u0442\u044C, \u0447\u0442\u043E \u0434\u0435\u043D\u044C\u0433\u0438 \u043F\u043E\u0434 \u0437\u0430\u0449\u0438\u0442\u043E\u0439 \u043E\u0442 \u043C\u043E\u0448\u0435\u043D\u043D\u0438\u043A\u043E\u0432." },
    { "startSec": 5.7, "endSec": 8.0, "text": "\u0412 \u044D\u0442\u043E\u043C \u043F\u043E\u043C\u043E\u0436\u0435\u0442 \u0441\u0442\u0440\u0430\u0445\u043E\u0432\u043A\u0430 \u0432 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0438 Ozon \u0411\u0430\u043D\u043A\u0430." },
    { "startSec": 8.1, "endSec": 9.7, "text": "\u0410 \u043F\u0430\u043B\u043E\u0447\u043A\u0430 \u2014 \u044D\u0442\u043E \u0442\u0430\u043A, \u0434\u043B\u044F \u043A\u0440\u0430\u0441\u043E\u0442\u044B." }
  ]
}
`;
  var AI_FILM = JSON.parse(AI_FILM_JSON);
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
  function shotSubtitle(shot, film = AI_FILM) {
    var _a;
    const start = shotStartSec(shot, film.shots);
    const mid = start + shot.durationSec / 2;
    const cue = (_a = film.cues.find((item) => item.startSec <= mid && mid < item.endSec)) != null ? _a : film.cues.find((item) => item.startSec < start + shot.durationSec && item.endSec > start);
    return cue ? cue.text : "";
  }
  function durationToken(sec) {
    const rounded = Math.round(sec * 10) / 10;
    return `${rounded.toFixed(1)}s`;
  }
  function shotFrameName(stem, shot) {
    return `${stem}_${String(shot.index).padStart(2, "0")}_${durationToken(shot.durationSec)}`;
  }
  function clock(sec) {
    const total = Math.max(0, Math.round(sec * 1e3));
    const minutes = Math.floor(total / 6e4);
    const seconds = Math.floor(total % 6e4 / 1e3);
    const tenth = Math.floor(total % 1e3 / 100);
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${tenth}`;
  }
  function shotListText(deliveryFile, film = AI_FILM) {
    const lines = [
      `\u0424\u0430\u0439\u043B \u0441\u0434\u0430\u0447\u0438: ${deliveryFile}`,
      `1080\xD71920, ${totalDurationSec(film.shots)} \u0441, \u0434\u043E 50 \u041C\u0411. \u0421\u0443\u0431\u0442\u0438\u0442\u0440\u044B \u0438 \u0433\u043E\u043B\u043E\u0441 \u0437\u0430 \u043A\u0430\u0434\u0440\u043E\u043C. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430 \u043D\u0435\u0442.`,
      "",
      "\u0428\u041E\u0422\u042B (\u0432\u0438\u0434\u0435\u043E\u043C\u043E\u0434\u0435\u043B\u044C, image-to-video: \u043A\u0430\u0434\u0440 \u0438\u0437 Figma \u043A\u0430\u043A \u0441\u0442\u0430\u0440\u0442\u043E\u0432\u044B\u0439)"
    ];
    for (const shot of film.shots) {
      const start = shotStartSec(shot, film.shots);
      lines.push(`${String(shot.index).padStart(2, "0")} \xB7 ${clock(start)}\u2013${clock(start + shot.durationSec)} \xB7 ${shot.angle}`);
      lines.push(shot.action);
      lines.push("");
    }
    lines.push("\u0413\u041E\u041B\u041E\u0421 \u0417\u0410 \u041A\u0410\u0414\u0420\u041E\u041C (\u0441\u043F\u043E\u043A\u043E\u0439\u043D\u044B\u0439 \u0442\u0435\u043C\u043F, \u0431\u0435\u0437 \u0443\u0441\u043A\u043E\u0440\u0435\u043D\u0438\u044F)");
    for (const cue of film.cues) lines.push(`${clock(cue.startSec)}\u2013${clock(cue.endSec)} ${cue.text}`);
    lines.push("");
    lines.push(`\u041B\u043E\u0433\u043E\u0442\u0438\u043F \u2014 \u0444\u0430\u0439\u043B\u043E\u043C \u043F\u0440\u0438 \u0441\u0431\u043E\u0440\u043A\u0435, \u0441 ${film.logoFromSec} \u0441. \u041C\u043E\u0434\u0435\u043B\u044C \u043B\u043E\u0433\u043E\u0442\u0438\u043F \u043D\u0435 \u0440\u0438\u0441\u0443\u0435\u0442.`);
    lines.push(`node scripts/assemble-ai-film.mjs --shots <\u043F\u0430\u043F\u043A\u0430 01.mp4\u201305.mp4> --audio <\u0433\u043E\u043B\u043E\u0441.wav> --logo <logo.png> --out 1080x1920/${deliveryFile}`);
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
  function buildAiStoryboard(format, campaign, contractor) {
    const files = filesFor(format, campaign, contractor);
    const delivery = files[0];
    const stem = layerNameFor(files);
    const frames = AI_FILM.shots.map((shot) => drawShot(format, shot, stem, delivery.filename));
    frames.push(drawShotList(stem, delivery.filename));
    return frames;
  }
  function drawShot(format, shot, stem, deliveryFile) {
    const width = format.widthPx;
    const height = format.heightPx;
    const sx = width / AI_FILM.width;
    const sy = height / AI_FILM.height;
    const scale = Math.min(sx, sy);
    const light = shot.index === 1 || shot.index === 3;
    const frame = figma.createFrame();
    figma.currentPage.appendChild(frame);
    frame.resize(width, height);
    frame.clipsContent = true;
    frame.name = shotFrameName(stem, shot);
    frame.fills = [{ type: "SOLID", color: rgb(background(shot.index)) }];
    frame.exportSettings = [{ format: "PNG", contentsOnly: true, suffix: "" }];
    frame.setPluginData("pack", "frame");
    frame.setPluginData("formatId", format.id);
    frame.setPluginData("mode", "storyboard");
    frame.setPluginData("sourceMaster", "ai-brief");
    frame.setPluginData("hasArt", "1");
    frame.setPluginData("layerName", frame.name);
    frame.setPluginData("deliveryFile", deliveryFile);
    frame.setPluginData("shot", String(shot.index));
    frame.setPluginData("durationSec", String(shot.durationSec));
    frame.setPluginData("angle", shot.angle);
    frame.setPluginData("prompt", shot.prompt);
    frame.setPluginData("spec", JSON.stringify({
      id: format.id,
      channel: format.channel,
      title: format.title,
      widthPx: format.widthPx,
      heightPx: format.heightPx,
      safePx: format.safePx,
      disclaimer: "omit",
      sizeLabel: format.sizeLabel
    }));
    const ink = light ? rgb(BRAND_COLORS.blueDark) : WHITE;
    paintBeat(frame, shot, sx, sy);
    placeText(frame, "shot-time", `${String(shot.index).padStart(2, "0")} \xB7 ${shot.durationSec.toFixed(1)} \u0441 \xB7 ${shot.angle}`, {
      x: n(72, sx),
      y: n(64, sy),
      width: width - n(144, sx),
      maxHeight: n(72, sy),
      size: n(42, scale),
      min: 16,
      color: ink,
      bold: true
    });
    placeText(frame, "action", shot.action, {
      x: n(72, sx),
      y: n(160, sy),
      width: width - n(144, sx),
      maxHeight: n(220, sy),
      size: n(40, scale),
      min: 16,
      color: ink
    });
    placeText(frame, "shot-prompt", `\u041F\u0440\u043E\u043C\u043F\u0442 \u0434\u043B\u044F \u0432\u0438\u0434\u0435\u043E\u043C\u043E\u0434\u0435\u043B\u0438 (+ \u0433\u0435\u0440\u043E\u0438\u043D\u044F \u0438 \u0441\u0442\u0438\u043B\u044C \u0438\u0437 \u0441\u0446\u0435\u043D\u0430\u0440\u0438\u044F): ${shot.prompt}`, {
      x: n(72, sx),
      y: n(1320, sy),
      width: width - n(144, sx),
      maxHeight: n(200, sy),
      size: n(22, scale),
      min: 12,
      color: light ? rgb(BRAND_COLORS.blue) : rgb(BRAND_COLORS.blueCalm)
    });
    const bar = figma.createRectangle();
    bar.name = "subtitle-bar";
    bar.resize(width - n(96, sx), n(250, sy));
    bar.cornerRadius = n(28, scale);
    bar.fills = [{ type: "SOLID", color: light ? rgb(BRAND_COLORS.blue) : WHITE }];
    frame.appendChild(bar);
    bar.x = n(48, sx);
    bar.y = height - n(310, sy);
    const subtitle = shotSubtitle(shot);
    bar.visible = subtitle.length > 0;
    placeText(frame, "subtitle", subtitle || " ", {
      x: n(80, sx),
      y: height - n(286, sy),
      width: width - n(160, sx),
      maxHeight: n(210, sy),
      size: n(40, scale),
      min: 16,
      color: light ? WHITE : rgb(BRAND_COLORS.blueDark),
      bold: true,
      align: "CENTER"
    });
    return frame;
  }
  function drawShotList(stem, deliveryFile) {
    const frame = figma.createFrame();
    figma.currentPage.appendChild(frame);
    frame.resize(840, 1920);
    frame.clipsContent = true;
    frame.name = `${stem}_shotlist`;
    frame.fills = [{ type: "SOLID", color: rgb(BRAND_COLORS.blueCalm) }];
    frame.setPluginData("pack", "shotlist");
    frame.setPluginData("deliveryFile", deliveryFile);
    placeText(frame, "shot-list", shotListText(deliveryFile), {
      x: 48,
      y: 48,
      width: 744,
      maxHeight: 1824,
      size: 28,
      min: 14,
      color: rgb(BRAND_COLORS.blueDark)
    });
    return frame;
  }
  function paintBeat(frame, shot, sx, sy) {
    var _a;
    const ox = n(140, sx);
    const oy = n(420, sy);
    if (shot.index === 1) paintHome(frame, ox, oy, sx, sy);
    else if (shot.index === 2) paintWand(frame, ox, oy, sx, sy);
    else if (shot.index === 3) paintDome(frame, ox, oy, sx, sy);
    else if (shot.index === 4) paintShield(frame, ox, oy, sx, sy);
    else paintLockup(frame, (_a = shot.lockup) != null ? _a : "Ozon \u0411\u0430\u043D\u043A", sx, sy);
  }
  function paintHome(frame, ox, oy, sx, sy) {
    rect(frame, "\u043F\u043E\u043B", ox, oy + n(520, sy), n(800, sx), n(36, sy), rgb(BRAND_COLORS.blueSoft), n(8, sx));
    figure(frame, ox + n(40, sx), oy, sx, sy);
    cash(frame, ox + n(420, sx), oy + n(340, sy), sx, sy);
  }
  function paintWand(frame, ox, oy, sx, sy) {
    rect(frame, "\u0440\u0443\u043A\u0430", ox + n(120, sx), oy + n(260, sy), n(360, sx), n(170, sy), rgb(BRAND_COLORS.blueLight), n(80, sx));
    const wand = rect(frame, "\u043F\u0430\u043B\u043E\u0447\u043A\u0430", ox + n(420, sx), oy + n(40, sy), n(30, sx), n(380, sy), rgb(BRAND_COLORS.magenta), n(12, sx));
    wand.rotation = -38;
    ellipse(frame, "\u0438\u0441\u043A\u0440\u0430", ox + n(620, sx), oy + n(20, sy), n(48, sx), n(48, sy), rgb(BRAND_COLORS.greenLight));
    ellipse(frame, "\u0438\u0441\u043A\u0440\u0430", ox + n(700, sx), oy + n(110, sy), n(30, sx), n(30, sy), rgb(BRAND_COLORS.magentaLight));
  }
  function paintDome(frame, ox, oy, sx, sy) {
    ring(frame, "\u043A\u0443\u043F\u043E\u043B", ox + n(40, sx), oy + n(20, sy), n(720, sx), n(560, sy), rgb(BRAND_COLORS.blue), n(16, sx));
    figure(frame, ox + n(180, sx), oy + n(120, sy), sx, sy);
    cash(frame, ox + n(460, sx), oy + n(400, sy), sx, sy);
  }
  function paintShield(frame, ox, oy, sx, sy) {
    ring(frame, "\u043A\u0443\u043F\u043E\u043B", ox + n(80, sx), oy + n(40, sy), n(640, sx), n(500, sy), rgb(BRAND_COLORS.blueLight), n(18, sx));
    figure(frame, ox + n(220, sx), oy + n(100, sy), sx, sy);
    bolt(frame, ox + n(20, sx), oy + n(30, sy), 28, sx, sy);
    bolt(frame, ox + n(620, sx), oy + n(10, sy), -36, sx, sy);
    bubble(frame, ox + n(30, sx), oy + n(280, sy), sx, sy);
    bubble(frame, ox + n(650, sx), oy + n(240, sy), sx, sy);
    bubble(frame, ox + n(600, sx), oy + n(420, sy), sx, sy);
  }
  function paintLockup(frame, lockup, sx, sy) {
    ellipse(frame, "\u043B\u0438\u0446\u043E", n(390, sx), n(460, sy), n(300, sx), n(300, sy), rgb(BRAND_COLORS.blueLight));
    ellipse(frame, "\u0433\u043B\u0430\u0437", n(470, sx), n(560, sy), n(36, sx), n(36, sy), WHITE);
    ellipse(frame, "\u0433\u043B\u0430\u0437", n(580, sx), n(560, sy), n(36, sx), n(36, sy), WHITE);
    const smile = figma.createEllipse();
    smile.name = "\u0443\u043B\u044B\u0431\u043A\u0430";
    smile.resize(n(120, sx), n(70, sy));
    smile.fills = [];
    smile.strokes = [{ type: "SOLID", color: WHITE }];
    smile.strokeWeight = Math.max(4, n(10, sx));
    smile.strokeAlign = "CENTER";
    frame.appendChild(smile);
    smile.x = n(480, sx);
    smile.y = n(620, sy);
    placeText(frame, "lockup", `${lockup} \u2014 \u043B\u043E\u0433\u043E\u0442\u0438\u043F \u0444\u0430\u0439\u043B\u043E\u043C`, {
      x: n(96, sx),
      y: n(860, sy),
      width: frame.width - n(192, sx),
      maxHeight: n(220, sy),
      size: n(72, Math.min(sx, sy)),
      min: 24,
      color: WHITE,
      bold: true,
      align: "LEFT"
    });
  }
  function figure(frame, x, y, sx, sy) {
    ellipse(frame, "\u0433\u043E\u043B\u043E\u0432\u0430", x + n(70, sx), y, n(180, sx), n(180, sy), rgb(BRAND_COLORS.blue));
    rect(frame, "\u0444\u0438\u0433\u0443\u0440\u0430", x + n(40, sx), y + n(160, sy), n(240, sx), n(340, sy), rgb(BRAND_COLORS.blue), n(80, sx));
  }
  function cash(frame, x, y, sx, sy) {
    for (let index = 0; index < 5; index += 1) {
      rect(
        frame,
        "\u043A\u0443\u043F\u044E\u0440\u0430",
        x,
        y - n(index * 26, sy),
        n(250, sx),
        n(64, sy),
        rgb(index % 2 === 0 ? BRAND_COLORS.green : BRAND_COLORS.greenLight),
        n(8, sx)
      );
    }
  }
  function bolt(frame, x, y, rotation, sx, sy) {
    const node = rect(frame, "\u043C\u043E\u043B\u043D\u0438\u044F", x, y, n(28, sx), n(180, sy), rgb(BRAND_COLORS.greenLight), n(8, sx));
    node.rotation = rotation;
  }
  function bubble(frame, x, y, sx, sy) {
    rect(frame, "\u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u0435", x, y, n(150, sx), n(84, sy), rgb(BRAND_COLORS.magenta), n(24, sx));
  }
  function rect(parent, name, x, y, width, height, color, radius) {
    const node = figma.createRectangle();
    node.name = name;
    node.resize(Math.max(1, width), Math.max(1, height));
    node.cornerRadius = radius;
    node.fills = [{ type: "SOLID", color }];
    parent.appendChild(node);
    node.x = x;
    node.y = y;
    return node;
  }
  function ellipse(parent, name, x, y, width, height, color) {
    const node = figma.createEllipse();
    node.name = name;
    node.resize(Math.max(1, width), Math.max(1, height));
    node.fills = [{ type: "SOLID", color }];
    parent.appendChild(node);
    node.x = x;
    node.y = y;
    return node;
  }
  function ring(parent, name, x, y, width, height, color, weight) {
    const node = figma.createEllipse();
    node.name = name;
    node.resize(Math.max(1, width), Math.max(1, height));
    node.fills = [];
    node.strokes = [{ type: "SOLID", color }];
    node.strokeWeight = Math.max(2, weight);
    node.strokeAlign = "CENTER";
    parent.appendChild(node);
    node.x = x;
    node.y = y;
    return node;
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
  function background(index) {
    if (index === 1 || index === 3) return BRAND_COLORS.blueCalm;
    if (index === 4) return BRAND_COLORS.blueLight;
    return BRAND_COLORS.blue;
  }
  function rgb(hex) {
    const raw = hex.replace("#", "");
    return {
      r: Number.parseInt(raw.slice(0, 2), 16) / 255,
      g: Number.parseInt(raw.slice(2, 4), 16) / 255,
      b: Number.parseInt(raw.slice(4, 6), 16) / 255
    };
  }
  function n(value, scale) {
    return Math.round(value * scale);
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

  // src/shared/masters.ts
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

  // src/plugin/masters.ts
  async function findContractorMasters() {
    const found = [];
    for (const page of figma.root.children) {
      if (page.type !== "PAGE") continue;
      await page.loadAsync();
      const nodes = page.findAll((child) => isMasterNode(child));
      for (const node of nodes) {
        if (contractorMasterKind(node.name)) found.push(node);
      }
    }
    return chooseContractorMasters(found);
  }
  async function resolveMasters(selected) {
    const notes = [];
    const diagram = selected.find((node) => isLayoutDiagram(node.name));
    if (diagram) throw new Error(diagramRefusal(diagram.name));
    const usable = selected.filter((node) => node.getPluginData("fallback") !== "1" && !isFallbackMasterName(node.name));
    const picked = usable.filter((node) => contractorMasterKind(node.name));
    if (picked.length > 0) {
      const fromFile2 = await findContractorMasters();
      const masters = chooseContractorMasters([...picked, ...fromFile2], new Set(picked));
      const extras = usable.filter((node) => !contractorMasterKind(node.name));
      const added = masters.filter((node) => !picked.includes(node));
      if (added.length > 0) {
        notes.push(`\u0418\u0437 \u0444\u0430\u0439\u043B\u0430 \u0434\u043E\u0431\u0430\u0432\u043B\u0435\u043D\u044B \u043C\u0430\u0441\u0442\u0435\u0440\u0430: ${added.map((node) => node.name).join(", ")}.`);
      }
      return { masters: [...masters, ...extras], notes };
    }
    if (usable.length > 0) {
      notes.push("\u0414\u043B\u044F \u043E\u0444\u0444\u0435\u0440\u0430 \xAB\u0434\u043E 140 \u0434\u043D\u0435\u0439\xBB \u0432\u044B\u0434\u0435\u043B\u0438\u0442\u0435 KV_Trail \u0438 KV_Trail1 \u0438\u0437 \u0444\u0430\u0439\u043B\u0430 \xAB\u0418\u0441\u0445\u043E\u0434\u043D\u0438\u043A\u0438 \u0434\u043B\u044F \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A\u043E\u0432\xBB. \u0421\u043B\u0430\u0439\u0434\u044B \xABSlide 16:9\xBB \u2014 \u0441\u0445\u0435\u043C\u0430 \u0441\u0435\u0442\u043A\u0438, \u043D\u0435 \u043C\u0430\u0441\u0442\u0435\u0440.");
      return { masters: usable, notes };
    }
    const fromFile = await findContractorMasters();
    if (fromFile.length > 0) {
      notes.push("\u0427\u0435\u0440\u043D\u043E\u0432\u0438\u043A \u043D\u0435 \u0438\u0441\u043F\u043E\u043B\u044C\u0437\u0443\u0435\u0442\u0441\u044F: \u0441\u0431\u043E\u0440\u043A\u0430 \u0438\u0434\u0451\u0442 \u0441 KV_Trail \u0438 KV_Trail1 \u0438\u0437 \u0444\u0430\u0439\u043B\u0430.");
      return { masters: fromFile, notes };
    }
    if (selected.length > 0) {
      notes.push("\u042D\u0442\u043E \u0447\u0435\u0440\u043D\u043E\u0432\u0438\u043A, \u043D\u0435 \u043C\u0430\u0441\u0442\u0435\u0440 \u0438\u0437 \xAB\u0418\u0441\u0445\u043E\u0434\u043D\u0438\u043A\u0438 \u0434\u043B\u044F \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A\u043E\u0432\xBB. \u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u0444\u0430\u0439\u043B \u0438 \u0432\u044B\u0434\u0435\u043B\u0438\u0442\u0435 KV_Trail \u0438 KV_Trail1.");
      return { masters: selected, notes };
    }
    return { masters: [], notes };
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
    ai: "AI-\u0440\u043E\u043B\u0438\u043A"
  };
  var cancelled = false;
  function cancelGeneration() {
    cancelled = true;
  }
  async function generatePack(request) {
    var _a, _b, _c;
    cancelled = false;
    const campaign = request.campaign.trim();
    const contractor = request.contractor.trim();
    if (!campaign) throw new Error("\u041D\u0443\u0436\u043D\u043E \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435 \u043C\u0430\u043A\u0435\u0442\u0430");
    if (request.formats.length === 0) throw new Error("\u0412\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0445\u043E\u0442\u044F \u0431\u044B \u043E\u0434\u0438\u043D \u0444\u043E\u0440\u043C\u0430\u0442");
    if (request.formats.some((format) => format.channel === "digital") && !contractor) {
      throw new Error("\u0414\u043B\u044F digital \u043D\u0443\u0436\u043D\u043E \u0438\u043C\u044F \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A\u0430: \u043E\u043D\u043E \u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u0441\u044F \u043F\u0430\u043F\u043A\u043E\u0439 \u0438 \u043F\u0440\u0435\u0444\u0438\u043A\u0441\u043E\u043C \u0444\u0430\u0439\u043B\u0430");
    }
    const needsMaster = request.formats.some((format) => format.channel !== "ai");
    const masters = [];
    const notes = [];
    if (needsMaster) {
      const selected = [];
      for (const id of request.masterIds) {
        const node = await figma.getNodeByIdAsync(id);
        if (node && node.type !== "DOCUMENT" && node.type !== "PAGE" && isMasterNode(node)) selected.push(node);
      }
      const resolved = await resolveMasters(selected);
      masters.push(...resolved.masters);
      notes.push(...resolved.notes);
      if (masters.length === 0) {
        throw new Error("\u0412\u044B\u0434\u0435\u043B\u0438\u0442\u0435 KV_Trail \u0438 KV_Trail1 \u0438\u0437 \u0444\u0430\u0439\u043B\u0430 \xAB\u0418\u0441\u0445\u043E\u0434\u043D\u0438\u043A\u0438 \u0434\u043B\u044F \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A\u043E\u0432\xBB");
      }
    }
    const named = masters.some((master) => master.children.some((child) => roleFromName(child.name)));
    await loadTreeFonts(masters);
    await loadBrandFonts();
    const page = await ensurePage();
    clearPack(page);
    page.setPluginData("campaign", campaign);
    page.setPluginData("contractor", contractor);
    const warnings = [...notes];
    if (needsMaster && !named) {
      warnings.push("\u0421\u043B\u043E\u0438 \u043D\u0435 \u043D\u0430\u0437\u0432\u0430\u043D\u044B. \u041C\u0430\u0441\u0448\u0442\u0430\u0431 \u0438 \u0434\u043E\u0440\u0438\u0441\u043E\u0432\u043A\u0430 \u0441\u0440\u0430\u0431\u043E\u0442\u0430\u044E\u0442, \u043D\u043E \u043F\u0440\u043E\u0432\u0435\u0440\u043A\u0430 \u043D\u0435 \u043E\u0442\u043B\u0438\u0447\u0438\u0442 \u043B\u043E\u0433\u043E\u0442\u0438\u043F \u043E\u0442 \u0444\u043E\u043D\u0430. \u041D\u0430\u0437\u043E\u0432\u0438\u0442\u0435 \u0441\u043B\u043E\u0438 \u0438\u043B\u0438 \u043F\u043E\u043C\u0435\u0442\u044C\u0442\u0435 #bg \u0438 #fix.");
    }
    const grouped = /* @__PURE__ */ new Map();
    const completed = [];
    const cache = /* @__PURE__ */ new Map();
    let count = 0;
    let painted = 0;
    let notedKey = false;
    let notedAi = false;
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
          warnings.push("AI-\u0440\u043E\u043B\u0438\u043A \u2014 \u0440\u0430\u0441\u043A\u0430\u0434\u0440\u043E\u0432\u043A\u0430 1080\xD71920, \u043F\u044F\u0442\u044C \u0448\u043E\u0442\u043E\u0432 \u0441 \u0440\u0430\u0437\u043D\u044B\u043C\u0438 \u0440\u0430\u043A\u0443\u0440\u0441\u0430\u043C\u0438, 9,8 \u0441, \u0431\u0435\u0437 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430. \u041A\u0430\u0434\u0440\u044B \u2014 \u0441\u0442\u0430\u0440\u0442\u043E\u0432\u044B\u0435 \u0434\u043B\u044F \u0432\u0438\u0434\u0435\u043E\u043C\u043E\u0434\u0435\u043B\u0438, \u043D\u0435 \u0444\u0438\u043D\u0430\u043B\u044C\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0430. MP4 \u0441\u043E\u0431\u0438\u0440\u0430\u0435\u0442 scripts/assemble-ai-film.mjs \u0438\u0437 \u0432\u0438\u0434\u0435\u043E-\u0448\u043E\u0442\u043E\u0432, \u0437\u0430\u043F\u0438\u0441\u0438 \u0434\u0438\u043A\u0442\u043E\u0440\u0430 \u0438 \u0444\u0430\u0439\u043B\u0430 \u043B\u043E\u0433\u043E\u0442\u0438\u043F\u0430.");
        }
        if (spec.widthPx !== 1080 || spec.heightPx !== 1920) {
          warnings.push(`${label}: \u0432 \u0422\u0417 \u043A\u0430\u0434\u0440 1080\xD71920. \u0420\u0430\u0441\u043A\u0430\u0434\u0440\u043E\u0432\u043A\u0430 \u0441\u043E\u0431\u0440\u0430\u043D\u0430 \u0432 \u0440\u0430\u0437\u043C\u0435\u0440\u0435 \u0444\u043E\u0440\u043C\u0430\u0442\u0430, \u0441\u043A\u0440\u0438\u043F\u0442 \u043F\u0440\u0438 \u0441\u0431\u043E\u0440\u043A\u0435 \u043F\u0440\u0438\u0432\u043E\u0434\u0438\u0442 PNG \u043A 1080\xD71920.`);
        }
        const board = buildAiStoryboard(spec, campaign, contractor);
        const list = (_a = grouped.get(spec.channel)) != null ? _a : [];
        list.push(...board);
        grouped.set(spec.channel, list);
        completed.push(spec.id);
        const shots = board.filter((node) => node.getPluginData("pack") === "frame").length;
        count += shots;
        figma.ui.postMessage({ type: "progress", done: completed.length, total: request.formats.length });
        postLog(`${label}: \u0440\u0430\u0441\u043A\u0430\u0434\u0440\u043E\u0432\u043A\u0430, ${shots} \u0448\u043E\u0442\u043E\u0432`);
        continue;
      }
      const master = chooseMaster(masters, spec.widthPx, spec.heightPx);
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
            const text = error instanceof Error ? error.message : String(error);
            warnings.push(`${label}: ${text}. \u041A\u0430\u0434\u0440 \u0441\u043E\u0431\u0440\u0430\u043D \u0431\u0435\u0437 \u0434\u043E\u0440\u0438\u0441\u043E\u0432\u043A\u0438.`);
            postLog(`${label}: ${text}`);
          }
        }
        imageHash = (_b = cache.get(key)) != null ? _b : null;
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
    if (made.length > 0) {
      figma.currentPage.selection = made;
      figma.viewport.scrollAndZoomIntoView(made);
    }
    return { count, warnings, painted };
  }
  function chooseMaster(masters, width, height) {
    const seen = masters.map((node) => __spreadValues({ node }, visualSize(node)));
    const composition = compositionOf(width, height);
    const wantPortrait = composition === "stack";
    const family = seen.filter((item) => item.height > item.width === wantPortrait);
    return pickMaster(family.length > 0 ? family : seen, width, height).node;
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
      if (isProtectedVisual(node.name) && hasImage(node)) return true;
      if ("children" in node) return node.children.some((child) => visit(child));
      return false;
    };
    return visit(master);
  }
  function plateHasArt(master) {
    if ("fills" in master && Array.isArray(master.fills)) {
      if (master.fills.some((paint) => paint.type === "IMAGE" && paint.visible !== false)) return true;
    }
    return master.children.some((child) => isPlate(facts(child, master.width, master.height)) && hasImage(child));
  }
  async function exportPlate(master) {
    const raw = duplicate(master);
    figma.currentPage.appendChild(raw);
    raw.x = -2e5;
    raw.y = -2e5;
    const copy = prepareCopy(raw);
    try {
      for (const child of [...copy.children]) {
        if (!isPlate(facts(child, copy.width, copy.height))) child.remove();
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
    const raw = duplicate(master);
    figma.currentPage.appendChild(raw);
    const frame = prepareCopy(raw);
    try {
      replaceMissingFonts(frame, format, warnings);
      const masterW = frame.width;
      const masterH = frame.height;
      const items = frame.children.map((child) => {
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
      frame.setPluginData("layerName", frame.name);
      frame.setPluginData("spec", JSON.stringify({
        id: format.id,
        channel: format.channel,
        title: format.title,
        widthPx: format.widthPx,
        heightPx: format.heightPx,
        safePx: format.safePx,
        disclaimer: format.disclaimer,
        sizeLabel: format.sizeLabel,
        maxTextShare: format.maxTextShare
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
      const age = createAgeMark(format, photo);
      if (reflow) composeFrame(frame, format, pending2, age, photo, masterW, masterH, warnings);
      else adaptFrame(frame, format, pending2, age, photo, masterW, masterH, warnings);
      if (format.maxTextShare && format.maxTextShare > 0) keepTextShare(frame, format.maxTextShare);
      addGuide(frame, format);
      return frame;
    } catch (error) {
      frame.remove();
      throw error;
    }
  }
  var TEXT_ROLES = ["headline", "subhead", "cta"];
  function composeFrame(frame, format, pending2, age, photo, masterW, masterH, warnings) {
    var _a, _b, _c;
    const W = format.widthPx;
    const H = format.heightPx;
    const masterText = pending2.filter((item) => item.role === "headline" || item.role === "subhead" || item.role === "cta" || item.role === "logo" && !isLogoMark(item.node.name));
    const textInMaster = masterText.length > 0 ? unionBox(masterText.map((item) => renderBoxOf(item.node, frame))) : null;
    const logos = pending2.filter((item) => item.role === "logo" && !isLogoMark(item.node.name));
    const marks = pending2.filter((item) => item.role === "logo" && isLogoMark(item.node.name));
    const logoBlock = logos.length > 0 ? unionBox(logos.map((item) => item.box)) : null;
    const plan = planFrame({
      width: W,
      height: H,
      safePx: format.safePx,
      logoAspect: logoBlock ? logoBlock.w / logoBlock.h : 4,
      stackedLogo: largestIsStacked(logos.map((item) => item.box)),
      ageW: age.width,
      ageH: age.height,
      legal: format.disclaimer === "required",
      textShare: format.maxTextShare
    }, (_a = format.disclaimerMinPx) != null ? _a : 0);
    const limits = typeLimits(W, H, plan.composition);
    const settled = /* @__PURE__ */ new Set();
    const fail = (item, error) => {
      warnings.push(`${format.title}: \u0441\u043B\u043E\u0439 \xAB${item.node.name}\xBB \u043D\u0435 \u0441\u0434\u0432\u0438\u043D\u0443\u043B\u0441\u044F (${error instanceof Error ? error.message : String(error)})`);
    };
    if (logos.length > 0) {
      const fitted = fitCluster(logos.map((item) => item.box), plan.logo, "start");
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
    const lineY = plan.logo.y + plan.logo.h / 2;
    let cursorRight = W - plan.margin;
    for (const item of marks) {
      try {
        const size = plan.logo.h * 0.85;
        const k = size / Math.max(1, Math.max(item.box.w, item.box.h));
        scaleLayer(item.node, k);
        const box = boxOf(item.node, frame);
        moveBoxTo(item.node, frame, cursorRight - box.w, lineY - box.h / 2);
        cursorRight -= box.w + plan.gap * 0.6;
        tag(item.node, "logo", box.w, box.h);
        settled.add(item.node);
      } catch (error) {
        fail(item, error);
      }
    }
    frame.appendChild(age);
    if (marks.length > 0) {
      age.x = cursorRight - age.width;
      age.y = lineY - age.height / 2;
    } else {
      age.x = plan.age.x;
      age.y = plan.composition === "row" ? plan.age.y : Math.max(plan.age.y, lineY - age.height / 2);
    }
    const topRightBottom = Math.max(age.y + age.height, ...marks.map((item) => item.node.y + item.node.height));
    const text = placeTexts(pending2, plan.text, limits, plan.composition === "row", settled, format, warnings);
    let legal = null;
    if (plan.legal) {
      legal = createDisclaimer(plan.legal, format, limits.disclaimer, text.size, photo);
      frame.appendChild(legal);
    }
    let beforeVisual = legal ? legal.x + legal.width : text.right;
    if (plan.composition === "row" && marks.length === 0) {
      age.x = beforeVisual + plan.gap * 0.6;
      age.y = plan.text.y;
      beforeVisual = age.x + age.width;
    }
    const { zone, open } = visualZone(
      plan,
      W,
      H,
      text.bottom,
      text.right,
      legal ? legal.y : null,
      plan.composition === "row" ? beforeVisual : legal ? legal.x + legal.width : null,
      topRightBottom
    );
    const visuals = pending2.filter((item) => item.role === "visual" && !settled.has(item.node));
    if (visuals.length > 0) {
      const group = unionBox(visuals.map((item) => item.box));
      const shown = (_b = intersect(group, { x: 0, y: 0, w: masterW, h: masterH })) != null ? _b : group;
      const seen = trimUnderText(shown, textInMaster);
      const bleed = {
        l: group.x < -1 && shown.x <= 1,
        r: group.x + group.w > masterW + 1 && shown.x + shown.w >= masterW - 1,
        t: group.y < -1 && shown.y <= 1,
        b: group.y + group.h > masterH + 1 && shown.y + shown.h >= masterH - 1
      };
      const fit = placeVisual(seen, bleed, zone, open, W, H);
      const clip = figma.createFrame();
      clip.name = "KV-crop";
      clip.fills = [];
      clip.clipsContent = true;
      frame.insertChild(firstContentIndex(frame), clip);
      clip.x = fit.clip.x;
      clip.y = fit.clip.y;
      clip.resizeWithoutConstraints(Math.max(1, fit.clip.w), Math.max(1, fit.clip.h));
      for (const item of visuals) {
        try {
          scaleLayer(item.node, fit.k);
          clip.appendChild(item.node);
          moveBoxTo(item.node, frame, fit.x + (item.box.x - seen.x) * fit.k, fit.y + (item.box.y - seen.y) * fit.k);
          settled.add(item.node);
        } catch (error) {
          fail(item, error);
        }
      }
      tag(clip, "visual", clip.width, clip.height);
    }
    for (const item of pending2) {
      if (settled.has(item.node)) continue;
      try {
        const placed = placeLayer(item.box, masterW, masterH, W, H, !item.plate, item.plate ? 0 : format.safePx);
        placeScaled(item, frame, placed);
        if (item.plate) item.node.setPluginData("plate", "1");
        const slot = (_c = item.role) != null ? _c : item.plate ? hasImage(item.node) ? "visual" : "bg" : null;
        if (slot) tag(item.node, slot, item.node.width, item.node.height);
      } catch (error) {
        fail(item, error);
      }
    }
    if (legal) frame.appendChild(legal);
    frame.appendChild(age);
  }
  function placeScaled(item, frame, placed) {
    scaleLayer(item.node, placed.k);
    moveBoxTo(item.node, frame, placed.x, placed.y);
  }
  function firstContentIndex(frame) {
    let index = 0;
    frame.children.forEach((child, position) => {
      if (child.getPluginData("plate") === "1" || child.getPluginData("slot") === "bg") index = position + 1;
    });
    return index;
  }
  function intersect(a, b) {
    const x = Math.max(a.x, b.x);
    const y = Math.max(a.y, b.y);
    const r = Math.min(a.x + a.w, b.x + b.w);
    const bottom = Math.min(a.y + a.h, b.y + b.h);
    if (r <= x || bottom <= y) return null;
    return { x, y, w: r - x, h: bottom - y };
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
            const size = fitKeepingStyle(item.node, zone.w, budget, cap, Math.min(lim.min, cap));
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
    const sx = W / Math.max(1, masterW);
    const sy = H / Math.max(1, masterH);
    const k = Math.sqrt(sx * sy);
    const safe = safeBounds(W, H, format.safePx);
    const logos = [];
    for (const item of pending2) {
      try {
        placeScaled(item, frame, { k, x: item.box.x * sx, y: item.box.y * sy });
        if (item.node.type === "TEXT" && item.role) {
          const room = safe.x + safe.w - item.node.x;
          if (item.node.width > room) hugText(item.node, Math.max(4, room));
        }
        if (item.role === "logo") logos.push(item.node);
        if (item.plate) item.node.setPluginData("plate", "1");
        const slot = (_a = item.role) != null ? _a : item.plate ? hasImage(item.node) ? "visual" : "bg" : null;
        if (slot) tag(item.node, slot, item.node.width, item.node.height);
      } catch (error) {
        warnings.push(`${format.title}: \u0441\u043B\u043E\u0439 \xAB${item.node.name}\xBB \u043D\u0435 \u0441\u0434\u0432\u0438\u043D\u0443\u043B\u0441\u044F (${error instanceof Error ? error.message : String(error)})`);
      }
    }
    if (logos.length > 0) {
      const block2 = unionBox(logos.map((node) => boxOf(node, frame)));
      if (block2.x < safe.x - 1 || block2.y < safe.y - 1 || block2.x + block2.w > safe.x + safe.w + 1) {
        const shifted = shiftLogoBlock(logos.map((node) => boxOf(node, frame)), W, H, format.safePx);
        logos.forEach((node, index) => moveBoxTo(node, frame, shifted[index].x, shifted[index].y));
      }
    }
    const words = logos.filter((node) => !isLogoMark(node.name));
    const block = words.length > 0 ? unionBox(words.map((node) => boxOf(node, frame))) : null;
    const inset = Math.max(format.safePx, block ? Math.min(block.x, W * 0.08) : 0);
    const limits = typeLimits(W, H);
    if (format.disclaimer === "required") {
      const zone = {
        x: inset,
        w: W - inset * 2,
        bottom: safe.y + safe.h - Math.max(0, inset - format.safePx) * 0.5,
        minH: Math.max(Math.ceil(W * H * 0.05 / Math.max(1, W - inset * 2)), (_b = format.disclaimerMinPx) != null ? _b : 0),
        maxH: safe.h * 0.3
      };
      const legal = createDisclaimer(zone, format, limits.disclaimer, headlineSizeOf(pending2), photo);
      frame.appendChild(legal);
      for (const item of pending2) {
        const node = item.node;
        if (!node.parent || item.plate || item.role === "visual" || item.role === "bg") continue;
        const box = boxOf(node, frame);
        if (box.y + box.h > legal.y) moveBoxTo(node, frame, box.x, Math.max(safe.y, legal.y - box.h - 2));
      }
    }
    frame.appendChild(age);
    const marks = logos.filter((node) => isLogoMark(node.name)).map((node) => boxOf(node, frame));
    const lineY = block ? block.y + block.h / 2 : safe.y + age.height / 2;
    const rightEdge = marks.length > 0 ? Math.min(...marks.map((box) => box.x)) - Math.max(4, Math.round(age.height * 0.4)) : W - inset;
    age.x = Math.max(safe.x, rightEdge - age.width);
    age.y = Math.max(safe.y, lineY - age.height / 2);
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
  function replaceMissingFonts(frame, format, warnings) {
    const missing = frame.findAll((node) => node.type === "TEXT" && node.hasMissingFont);
    for (const node of missing) {
      try {
        node.fontName = uiFont("Bold");
      } catch (e) {
      }
    }
    if (missing.length > 0) {
      warnings.push(`${format.title}: \u0448\u0440\u0438\u0444\u0442\u0430 \u043C\u0430\u0441\u0442\u0435\u0440\u0430 \u043D\u0435\u0442 \u0432 \u044D\u0442\u043E\u0439 Figma, \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A \u043D\u0430\u0431\u0440\u0430\u043D ${uiFont("Bold").family}. \u0423\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u0435 GT Eesti Pro Display \u0438 \u0441\u043E\u0431\u0435\u0440\u0438\u0442\u0435 \u0437\u0430\u043D\u043E\u0432\u043E.`);
    }
  }
  function hideNestedDisclaimer(frame) {
    for (const node of frame.findAll((child) => roleFromName(child.name) === "disclaimer")) {
      node.visible = false;
    }
  }
  function exportKind(format) {
    if (format.channel === "ooh" || format.fileKind === "jpg") return "JPG";
    return "PNG";
  }
  function createDisclaimer(zone, format, limit, headlineSize, photo) {
    var _a, _b, _c;
    const pad = photo ? Math.max(2, Math.round(limit.min * 0.6)) : 0;
    const wrap = figma.createFrame();
    wrap.name = "disclaimer";
    wrap.clipsContent = true;
    wrap.fills = photo ? [{ type: "SOLID", color: hexColor(BRAND_COLORS.blueDark), opacity: 0.6 }] : [];
    const text = figma.createText();
    text.name = "disclaimer-text";
    text.fontName = uiFont("Regular");
    text.characters = disclaimerText(format.channel);
    text.fills = [{ type: "SOLID", color: { r: 1, g: 1, b: 1 } }];
    wrap.appendChild(text);
    const innerW = Math.max(4, zone.w - pad * 2);
    const max = Math.max(limit.min, headlineSize > 0 ? Math.min(limit.max, Math.floor(headlineSize * 0.45)) : limit.max);
    const floor = ((_a = zone.fixedH) != null ? _a : zone.minH) - pad * 2;
    let size = fitText(text, innerW, Math.max(4, floor), max, limit.min);
    if (text.height > floor + 0.5 && zone.fixedH == null) {
      size = fitText(text, innerW, Math.max(4, zone.maxH - pad * 2), max, limit.min);
    }
    const bold = uiFont("Bold");
    for (const range of legalBoldRanges(text.characters)) {
      if (range.end > range.start) text.setRangeFontName(range.start, range.end, bold);
    }
    const room = zone.fixedH != null ? zone.fixedH - pad * 2 : Math.max(floor, Math.min(zone.maxH - pad * 2, text.height));
    while (text.height > room + 0.5 && size > limit.min) {
      size = Math.max(limit.min, size - 0.5);
      text.fontSize = size;
    }
    const band = Math.max((_b = zone.fixedH) != null ? _b : Math.max(zone.minH, Math.min(zone.maxH, text.height + pad * 2)), 4);
    wrap.resize(Math.max(4, zone.w), band);
    text.x = pad;
    text.y = zone.fixedH != null ? Math.max(0, (band - text.height) / 2) : Math.max(0, band - pad - text.height);
    wrap.x = zone.x;
    wrap.y = (_c = zone.fixedY) != null ? _c : zone.bottom - band;
    tag(wrap, "disclaimer", zone.w, band);
    return wrap;
  }
  function hexColor(hex) {
    const value = parseInt(hex.replace("#", ""), 16);
    return { r: (value >> 16 & 255) / 255, g: (value >> 8 & 255) / 255, b: (value & 255) / 255 };
  }
  function createAgeMark(format, photo) {
    const short = Math.min(format.widthPx, format.heightPx);
    const row = compositionOf(format.widthPx, format.heightPx) === "row";
    const text = figma.createText();
    text.name = "age-mark";
    text.fontName = uiFont("Bold");
    text.characters = AGE_MARK;
    text.fontSize = Math.max(8, Math.round(row ? format.heightPx * 0.16 : short * 0.03));
    text.fills = [{ type: "SOLID", color: { r: 1, g: 1, b: 1 } }];
    text.textAutoResize = "WIDTH_AND_HEIGHT";
    const pad = photo ? Math.max(3, Math.round(text.fontSize * 0.4)) : 0;
    const badge = figma.createFrame();
    badge.name = "age-mark";
    badge.fills = photo ? [{ type: "SOLID", color: hexColor(BRAND_COLORS.blueDark), opacity: 0.6 }] : [];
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
  function postLog(text) {
    figma.ui.postMessage({ type: "log", text });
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
  function proofIssues(text) {
    const issues = [];
    if (PLACEHOLDER.test(text)) issues.push("\u0412 \u0442\u0435\u043A\u0441\u0442\u0435 \u0437\u0430\u0433\u043B\u0443\u0448\u043A\u0430");
    if (/[ \t]{2,}/.test(text)) issues.push("\u0412 \u0442\u0435\u043A\u0441\u0442\u0435 \u0434\u0432\u043E\u0439\u043D\u043E\u0439 \u043F\u0440\u043E\u0431\u0435\u043B");
    return issues;
  }
  function offerMissing(text) {
    return !/льгот/i.test(text) && !/140/.test(text);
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
    const fail = (text, node = frame) => issues.push(issue("error", spec, node, text));
    const warn = (text, node = frame) => issues.push(issue("warn", spec, node, text));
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
    if (spec.disclaimer === "required" && legalText && !disclaimerMatches(legalText.characters, spec.channel)) {
      fail("\u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u043D\u0435 \u0441\u043E\u0432\u043F\u0430\u0434\u0430\u0435\u0442 \u0441 \u0442\u0435\u043A\u0441\u0442\u043E\u043C \u0431\u0440\u0438\u0444\u0430", legalText);
    }
    if (spec.disclaimer === "required") {
      const bar = legalNodes[0];
      if (bar && bar.width * bar.height < frame.width * frame.height * 0.05 - 1) {
        fail("\u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u0437\u0430\u043D\u0438\u043C\u0430\u0435\u0442 \u043C\u0435\u043D\u044C\u0448\u0435 5% \u043F\u043B\u043E\u0449\u0430\u0434\u0438 \u043A\u0430\u0434\u0440\u0430", bar);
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
    if (logo && distorted(logo)) warn("\u0424\u043E\u0440\u043C\u0430 \u043B\u043E\u0433\u043E\u0442\u0438\u043F\u0430 \u0438\u0441\u043A\u0430\u0436\u0435\u043D\u0430: \u043C\u0430\u0441\u0448\u0442\u0430\u0431 \u043F\u043E \u043E\u0441\u044F\u043C \u0440\u0430\u0437\u043D\u044B\u0439", logo);
    if (logo && "effects" in logo && Array.isArray(logo.effects)) {
      const shadow = logo.effects.some((effect) => effect.visible !== false && effect.type === "DROP_SHADOW");
      if (shadow) warn("\u0423 \u043B\u043E\u0433\u043E\u0442\u0438\u043F\u0430 \u0442\u0435\u043D\u044C \u2014 \u0431\u0440\u0435\u043D\u0434\u0431\u0443\u043A \u044D\u0442\u043E \u0437\u0430\u043F\u0440\u0435\u0449\u0430\u0435\u0442", logo);
    }
    const proof = /* @__PURE__ */ new Set();
    const offerParts = [];
    for (const node of frame.findAll((child) => child.type === "TEXT")) {
      const text = node;
      if (inherited(text, "slot") === "disclaimer") continue;
      offerParts.push(text.characters);
      for (const message of proofIssues(text.characters)) proof.add(message);
    }
    for (const message of proof) fail(message);
    if (spec.channel !== "ai" && frame.getPluginData("hasArt") !== "1" && offerParts.length > 0 && offerMissing(offerParts.join("\n"))) {
      warn("\u0412 \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043A\u0435 \u0438 \u043F\u043E\u0434\u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043A\u0435 \u043D\u0435\u0442 \u043C\u0430\u0440\u043A\u0435\u0440\u0430 \u043E\u0444\u0444\u0435\u0440\u0430: \xAB\u043B\u044C\u0433\u043E\u0442\xBB \u0438\u043B\u0438 \xAB140\xBB");
    }
    if (spec.maxTextShare && spec.maxTextShare > 0 && textShareOf(frame) > spec.maxTextShare) {
      warn(`\u0422\u0435\u043A\u0441\u0442 \u0437\u0430\u043D\u0438\u043C\u0430\u0435\u0442 \u0431\u043E\u043B\u044C\u0448\u0435 ${Math.round(spec.maxTextShare * 100)}% \u043F\u043B\u043E\u0449\u0430\u0434\u0438 \u2014 \u043B\u0438\u043C\u0438\u0442 VK Ads`);
    }
    return issues;
  }
  var OVERLAP_SLOTS = ["logo", "headline", "subhead", "cta", "visual", "disclaimer", "age"];
  var SLOT_LABEL = __spreadProps(__spreadValues({}, ROLE_LABEL), { age: "18+" });
  function overlaps(frame) {
    var _a, _b;
    const full = frame.width * frame.height * 0.8;
    const blocks = frame.children.filter((child) => child.visible && OVERLAP_SLOTS.includes(child.getPluginData("slot")) && child.getPluginData("plate") !== "1" && child.width * child.height < full);
    const found = [];
    for (let i = 0; i < blocks.length; i += 1) {
      for (let j = i + 1; j < blocks.length; j += 1) {
        const a = blocks[i];
        const b = blocks[j];
        const slotA = a.getPluginData("slot");
        const slotB = b.getPluginData("slot");
        if (slotA === slotB) continue;
        if (overlayAllowed(a, slotA, slotB) || overlayAllowed(b, slotB, slotA)) continue;
        const boxA = { x: a.x, y: a.y, w: a.width, h: a.height };
        const boxB = { x: b.x, y: b.y, w: b.width, h: b.height };
        const share = Math.max(overlapRatio(boxA, boxB), overlapRatio(boxB, boxA));
        if (share > 0.03) {
          const front = slotA === "visual" ? b : a;
          found.push({ text: `\xAB${(_a = SLOT_LABEL[slotA]) != null ? _a : slotA}\xBB \u043D\u0430\u0435\u0437\u0436\u0430\u0435\u0442 \u043D\u0430 \xAB${(_b = SLOT_LABEL[slotB]) != null ? _b : slotB}\xBB`, node: front });
        }
      }
    }
    return found;
  }
  function overlayAllowed(node, slot, other) {
    if (other !== "visual") return false;
    return slot === "disclaimer" || slot === "age" || /heart/i.test(node.name);
  }
  function distorted(node) {
    if (!("relativeTransform" in node)) return false;
    const transform = node.relativeTransform;
    const sx = Math.hypot(transform[0][0], transform[1][0]);
    const sy = Math.hypot(transform[0][1], transform[1][1]);
    if (sx <= 1e-3 || sy <= 1e-3) return false;
    return Math.abs(sx - sy) / Math.max(sx, sy) > 0.08;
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
        if (running) {
          post({ type: "error", message: "\u0421\u0431\u043E\u0440\u043A\u0430 \u0443\u0436\u0435 \u0438\u0434\u0451\u0442. \u041D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u0421\u0442\u043E\u043F\xBB, \u0447\u0442\u043E\u0431\u044B \u043F\u0440\u0435\u0440\u0432\u0430\u0442\u044C." });
          return;
        }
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
        const note = await useContractorMasters();
        figma.notify(note);
        post({ type: "log", text: note });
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
      const text = error instanceof Error ? error.message : String(error);
      post({ type: "error", message: text });
      figma.notify(text, { error: true });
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
