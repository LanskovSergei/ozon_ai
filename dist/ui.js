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
  function readFilmGenerator(value, legacySeedance = false) {
    if (value === "off" || value === "seedance" || value === "seedream" || value === "recraft" || value === "flux") return value;
    if (value == null || value === "") return legacySeedance ? "seedance" : "off";
    return "off";
  }
  function sameBase(left, right) {
    return left.trim().replace(/\/+$/, "").toLowerCase() === right.trim().replace(/\/+$/, "").toLowerCase();
  }
  function baseUrlFieldValue(baseUrl) {
    const typed = baseUrl.trim();
    if (!typed || sameBase(typed, DEFAULT_AI.baseUrl)) return "";
    return typed;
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

  // src/shared/brand.ts
  var OFFER_TITLE = "\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430 \u0441 \u043B\u044C\u0433\u043E\u0442\u043D\u044B\u043C \u043F\u0435\u0440\u0438\u043E\u0434\u043E\u043C";
  var DISCLAIMER_ENTITY = "\u041E\u041E\u041E \xAB\u041E\u0417\u041E\u041D \u0411\u0410\u041D\u041A\xBB";
  var DISCLAIMER_WARNING = "\u041E\u0426\u0415\u041D\u0418\u0412\u0410\u0419\u0422\u0415 \u0421\u0412\u041E\u0418 \u0424\u0418\u041D\u0410\u041D\u0421\u041E\u0412\u042B\u0415 \u0412\u041E\u0417\u041C\u041E\u0416\u041D\u041E\u0421\u0422\u0418 \u0418 \u0420\u0418\u0421\u041A\u0418.";
  var DISCLAIMER_BODY = "\u041B\u044C\u0433\u043E\u0442\u043D\u044B\u0439 \u043F\u0435\u0440\u0438\u043E\u0434 \u0434\u043E 140 \u0434\u043D\u0435\u0439 \u043F\u0440\u0435\u0434\u043E\u0441\u0442\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u0417\u0430\u0435\u043C\u0449\u0438\u043A\u0443 \u043D\u0430 \u043F\u043E\u043A\u0443\u043F\u043A\u0438 \u0442\u043E\u0432\u0430\u0440\u043E\u0432 \u043D\u0430 Ozon \u043F\u0440\u0438 \u043D\u0430\u043B\u0438\u0447\u0438\u0438 \u0441\u043E\u043E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0443\u044E\u0449\u0435\u0439 \u0438\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u043E\u043D\u043D\u043E\u0439 \u043F\u043B\u0430\u0448\u043A\u0438 \u0438 \u043F\u0440\u0438 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u0438 \u0417\u0430\u0435\u043C\u0449\u0438\u043A\u043E\u043C \u0443\u0441\u043B\u043E\u0432\u0438\u0439, \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u043D\u044B\u0445 \u0432 \u041E\u0431\u0449\u0438\u0445 \u0443\u0441\u043B\u043E\u0432\u0438\u044F\u0445 \u043F\u043E\u0442\u0440\u0435\u0431\u0438\u0442\u0435\u043B\u044C\u0441\u043A\u043E\u0433\u043E \u043A\u0440\u0435\u0434\u0438\u0442\u0430 \xAB\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F Ozon \u041A\u0430\u0440\u0442\u0430\xBB. \u041F\u043E\u0442\u0440\u0435\u0431\u0438\u0442\u0435\u043B\u044C\u0441\u043A\u0438\u0439 \u043A\u0440\u0435\u0434\u0438\u0442 \xAB\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F Ozon \u041A\u0430\u0440\u0442\u0430\xBB \u043F\u0440\u0435\u0434\u043E\u0441\u0442\u0430\u0432\u043B\u044F\u0435\u0442 \u041E\u041E\u041E \xAB\u041E\u0417\u041E\u041D \u0411\u0430\u043D\u043A\xBB. \u0418\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u044F \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0442\u0435\u043B\u044C\u043D\u0430 \u043D\u0430 01.08.2026 \u0438 \u043C\u043E\u0436\u0435\u0442 \u0431\u044B\u0442\u044C \u0438\u0437\u043C\u0435\u043D\u0435\u043D.";
  var DISCLAIMER = [DISCLAIMER_ENTITY, DISCLAIMER_WARNING, DISCLAIMER_BODY].join("\n");
  var AGE_MARK = "18+";
  function disclaimerText(channel) {
    if (channel === "digital") return [DISCLAIMER_WARNING, DISCLAIMER_BODY].join("\n");
    return DISCLAIMER;
  }

  // src/shared/layout.ts
  var AGE_TO_LEGAL = 1.75;

  // src/shared/masters.ts
  var SELECT_MASTERS_COPY = "\u0412\u044B\u0434\u0435\u043B\u044F\u0442\u044C \u043D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u043D\u0443\u0436\u043D\u043E. \u041F\u043B\u0430\u0433\u0438\u043D \u0438\u0449\u0435\u0442 KV_Trail \u0438 KV_Trail1 \u043D\u0430 \u0432\u0441\u0435\u0445 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0430\u0445 \u0444\u0430\u0439\u043B\u0430. \u0421\u043B\u0430\u0439\u0434\u044B \xABSlide 16:9\xBB \u2014 \u0441\u0445\u0435\u043C\u0430 \u0441\u0435\u0442\u043A\u0438, \u0438\u0445 \u0432\u044B\u0434\u0435\u043B\u044F\u0442\u044C \u043D\u0435 \u043D\u0443\u0436\u043D\u043E.";
  var NO_CONTRACTOR_MASTERS = "\u0412 \u044D\u0442\u043E\u043C \u0444\u0430\u0439\u043B\u0435 \u043D\u0435\u0442 KV_Trail \u0438 KV_Trail1. \u041E\u0442\u043A\u0440\u043E\u0439\u0442\u0435 \u0444\u0430\u0439\u043B \xAB\u0418\u0441\u0445\u043E\u0434\u043D\u0438\u043A\u0438 \u0434\u043B\u044F \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A\u043E\u0432\xBB \u0438 \u0437\u0430\u043F\u0443\u0441\u0442\u0438\u0442\u0435 \u043F\u043B\u0430\u0433\u0438\u043D \u0442\u0430\u043C. \u041F\u0443\u0441\u0442\u043E\u0439 \u0445\u043E\u043B\u0441\u0442 \u044D\u0442\u0438 \u043C\u0430\u0441\u0442\u0435\u0440\u0430 \u043D\u0435 \u0441\u043E\u0437\u0434\u0430\u0451\u0442.";
  function normalize(name) {
    return name.trim().toLowerCase().replace(/ё/g, "\u0435").replace(/\s+/g, " ");
  }
  function isLayoutDiagram(name) {
    return normalize(name).startsWith("slide 16:9");
  }
  function diagramRefusal(name) {
    return `\xAB${name}\xBB \u2014 \u044D\u0442\u043E \u0441\u0445\u0435\u043C\u0430 \u0441\u0435\u0442\u043A\u0438, \u0430 \u043D\u0435 \u043C\u0430\u0441\u0442\u0435\u0440. \u0412\u044B\u0434\u0435\u043B\u0438\u0442\u0435 KV_Trail \u0438\u043B\u0438 KV_Trail1.`;
  }
  function selectionBlockReason(scope2, names) {
    if (scope2 === "selection") {
      const diagram = names.find((name) => isLayoutDiagram(name));
      if (diagram) return diagramRefusal(diagram);
    }
    if (scope2 === "missing") return NO_CONTRACTOR_MASTERS;
    return null;
  }

  // src/shared/aiFilm.ts
  var AI_FILM_SECTION = "AI-\u0440\u043E\u043B\u0438\u043A \xB7 \u0438\u0433\u0440\u0430\u0442\u044C";
  var AI_PLAY_GESTURE = "\u0412\u044B\u0434\u0435\u043B\u0438\u0442\u0435 \u043A\u0430\u0434\u0440 \xABAI-\u0440\u043E\u043B\u0438\u043A \xB7 Motion\xBB \u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 Play \u043D\u0430 \u0442\u0430\u0439\u043C\u043B\u0430\u0439\u043D\u0435 Motion.";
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
  function filmProgressText(done, total) {
    return `\u041A\u0430\u0434\u0440\u044B AI-\u0440\u043E\u043B\u0438\u043A\u0430: Nano Banana \u0440\u0438\u0441\u0443\u0435\u0442 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F, \u0433\u043E\u0442\u043E\u0432\u043E ${done} \u0438\u0437 ${total}. \u042D\u0442\u043E \u043C\u043E\u0436\u0435\u0442 \u0437\u0430\u043D\u044F\u0442\u044C \u043D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u043E \u043C\u0438\u043D\u0443\u0442.`;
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
    const contractor2 = blank(record.contractor) ? void 0 : String(record.contractor).trim();
    return __spreadProps(__spreadValues({
      id,
      channel,
      title,
      sizeLabel
    }, channel === "digital" && contractor2 ? { contractor: contractor2 } : {}), {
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
  function filesFor(format, campaign2, contractor2) {
    const name = sanitizeFilePart(campaign2);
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
    const owner = sanitizeFilePart(format.contractor || contractor2);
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
    ooh: "\u041F\u0430\u043F\u043A\u0430 \u2014 \u0440\u0430\u0437\u043C\u0435\u0440 \u043C\u0430\u043A\u0435\u0442\u0430. \u0414\u0432\u0430 \u0444\u0430\u0439\u043B\u0430: \u0440\u0430\u0437\u043C\u0435\u0440_\u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435_jpg (preview, JPG \u0438\u0437 Figma) \u0438 \u0440\u0430\u0437\u043C\u0435\u0440_\u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435_tiff (\u0438\u043C\u044F TIFF, \u043A\u043E\u0442\u043E\u0440\u044B\u0439 \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u044E\u0442 \u0438\u0437 Figma; \u043F\u043B\u0430\u0433\u0438\u043D \u0431\u0430\u0439\u0442\u044B TIFF \u043D\u0435 \u043F\u0438\u0448\u0435\u0442). \u041A\u0430\u0434\u0440 \u0432 \u043F\u0438\u043A\u0441\u0435\u043B\u044F\u0445 \u0441\u0447\u0438\u0442\u0430\u0435\u0442\u0441\u044F \u0438\u0437 \u043C\u0438\u043B\u043B\u0438\u043C\u0435\u0442\u0440\u043E\u0432 \u0438 dpi \u043B\u0438\u0441\u0442\u0430 \xAB\u0422\u0422_\u0421\u0442\u0430\u0442\u0438\u043A\u0430\xBB.",
    dooh: "\u041F\u0430\u043F\u043A\u0430 \u2014 \u0440\u0430\u0437\u043C\u0435\u0440 \u0440\u043E\u043B\u0438\u043A\u0430 \u0432 \u043F\u0438\u043A\u0441\u0435\u043B\u044F\u0445. \u0424\u0430\u0439\u043B: \u0440\u0430\u0437\u043C\u0435\u0440_\u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435_mp4. \u041F\u043B\u0430\u0433\u0438\u043D \u043F\u0438\u0448\u0435\u0442 \u043A\u0430\u0434\u0440, \u043D\u0435 MP4. \u0418\u0441\u0445\u043E\u0434\u043D\u0438\u043A \u0434\u0432\u0438\u0436\u0435\u043D\u0438\u044F \u2014 Master_KK-140day, \u0435\u0433\u043E \u0432 \u0440\u0435\u043F\u043E\u0437\u0438\u0442\u043E\u0440\u0438\u0439 \u043D\u0435 \u043A\u043B\u0430\u0434\u0451\u043C.",
    digital: "\u041F\u0430\u043F\u043A\u0430 \u2014 \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A (\u043F\u043B\u043E\u0449\u0430\u0434\u043A\u0430 \u0438\u0437 \u043C\u0435\u0434\u0438\u0430\u043F\u043B\u0430\u043D\u0430: VK, Avito, Scanners\u2026). \u0424\u0430\u0439\u043B: \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A_\u0440\u0430\u0437\u043C\u0435\u0440. \u0420\u0430\u0437\u043C\u0435\u0440 \u2014 \u043F\u0438\u043A\u0441\u0435\u043B\u0438, \u043D\u0435 \u0432\u0435\u0441. \u0423 digital-\u0431\u0430\u043D\u043D\u0435\u0440\u0430 \u0438\u0437 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430 \u0443\u0431\u0440\u0430\u043D\u0430 \u043F\u0435\u0440\u0432\u0430\u044F \u0441\u0442\u0440\u043E\u043A\u0430 \xAB\u041E\u041E\u041E \xAB\u041E\u0417\u041E\u041D \u0411\u0410\u041D\u041A\xBB.",
    ai: "\u0420\u043E\u043B\u0438\u043A 9:16, 1080\xD71920, 5 \u0441 (\u0432 \u0422\u0422 \u0434\u043E 10 \u0441 \u0438 50 \u041C\u0411). \u041A\u0430\u0440\u0442\u0438\u043D\u043A\u0430 \u2014 \u0441\u043B\u043E\u0438 KV_Trail / KV_Trail1, \u043E\u043D\u0438 \u0434\u0432\u0438\u0433\u0430\u044E\u0442\u0441\u044F \u043C\u0435\u0436\u0434\u0443 \u0448\u043E\u0442\u0430\u043C\u0438. Nano Banana \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u0430. \u041D\u0430 \u044D\u043A\u0440\u0430\u043D\u0435 \xAB\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430\xBB \u0438 \xAB\u0434\u043E 140 \u0434\u043D\u0435\u0439\xBB. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u043D\u0435 \u0441\u0442\u0430\u0432\u0438\u043C. \u0420\u043E\u043B\u0438\u043A \u043D\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435 \xAB\u0420\u0435\u0441\u0430\u0439\u0437\u044B\xBB: \u0432\u044B\u0434\u0435\u043B\u0438\u0442\u0435 \u043A\u0430\u0434\u0440 \xABAI-\u0440\u043E\u043B\u0438\u043A \xB7 Motion\xBB \u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 Play \u043D\u0430 \u0442\u0430\u0439\u043C\u043B\u0430\u0439\u043D\u0435 Motion."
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
      const prompt = PROMPT + (settings.extra ? ` Additional requirement: ${settings.extra}` : "");
      const generated = await callModel(settings, prompt, ratio, encoded);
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
  async function generateStill(prompt, ratio, settings, reference) {
    const encoded = reference ? bytesToBase64(reference) : void 0;
    const generated = await callModel(settings, prompt, ratio, encoded);
    if (generated.mime === "image/png" || generated.mime === "image/jpeg") return decodeBase64(generated.data);
    return rasterize(generated);
  }
  function bytesToBase64(bytes) {
    let binary = "";
    const chunk = 8192;
    for (let index = 0; index < bytes.length; index += chunk) {
      binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
    }
    return btoa(binary);
  }
  async function rasterize(image) {
    const loaded = await loadImage(`data:${image.mime};base64,${image.data}`);
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, loaded.width);
    canvas.height = Math.max(1, loaded.height);
    const context = canvas.getContext("2d");
    if (!context) throw new Error("\u043D\u0435\u0442 \u0445\u043E\u043B\u0441\u0442\u0430");
    context.drawImage(loaded, 0, 0);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("\u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043E\u0431\u0440\u0430\u0442\u044C \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u0435");
    return new Uint8Array(await blob.arrayBuffer());
  }
  function decodeBase64(data) {
    const clean = data.replace(/\s+/g, "");
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    if (bytes.length < 32) throw new Error("\u043F\u0443\u0441\u0442\u043E\u0439 \u043E\u0442\u0432\u0435\u0442 \u043C\u043E\u0434\u0435\u043B\u0438");
    return bytes;
  }
  var waiting = /* @__PURE__ */ new Map();
  var fetchSeq = 0;
  function settleGeminiFetch(id, error, data, mime) {
    const pending = waiting.get(id);
    if (!pending) return;
    waiting.delete(id);
    if (error || !data) pending.reject(new Error(error || "\u043F\u0443\u0441\u0442\u043E\u0439 \u043E\u0442\u0432\u0435\u0442 \u043C\u043E\u0434\u0435\u043B\u0438"));
    else pending.resolve({ data, mime: mime || "image/png" });
  }
  function callModel(settings, prompt, ratio, imageBase64) {
    const id = ++fetchSeq;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        waiting.delete(id);
        reject(new Error("\u0442\u0430\u0439\u043C\u0430\u0443\u0442 \u0437\u0430\u043F\u0440\u043E\u0441\u0430"));
      }, 25e4);
      waiting.set(id, {
        resolve: (image) => {
          clearTimeout(timer);
          resolve(image);
        },
        reject: (error) => {
          clearTimeout(timer);
          reject(error);
        }
      });
      parent.postMessage({ pluginMessage: { type: "gemini-fetch", id, prompt, ratio, settings, imageBase64 } }, "*");
    });
  }

  // src/ui/ui.ts
  var GROUPS = [
    { channel: "ooh", title: "OOH \xB7 \u0441\u0442\u0430\u0442\u0438\u043A\u0430", meta: "TIFF \u0438 JPG-\u043F\u0440\u0435\u0432\u044C\u044E, \u043B\u0438\u0441\u0442 \xAB\u0422\u0422_\u0421\u0442\u0430\u0442\u0438\u043A\u0430\xBB" },
    { channel: "dooh", title: "DOOH \xB7 \u0446\u0438\u0444\u0440\u0430", meta: "\u043A\u0430\u0434\u0440 \u043F\u043E\u0434 MP4; Play \u043D\u0430 \u0442\u0430\u0439\u043C\u043B\u0430\u0439\u043D\u0435 Motion \u0434\u0435\u0440\u0436\u0438\u0442 \u0434\u043B\u0438\u0442\u0435\u043B\u044C\u043D\u043E\u0441\u0442\u044C" },
    { channel: "digital", title: "Digital", meta: "\u043F\u0430\u043F\u043A\u0430 \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A\u0430, \u0431\u0435\u0437 \u043F\u0435\u0440\u0432\u043E\u0439 \u0441\u0442\u0440\u043E\u043A\u0438 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430" },
    { channel: "ai", title: "AI-\u0440\u043E\u043B\u0438\u043A", meta: "5 \u0441 \u0438\u0437 \u043C\u0430\u043A\u0435\u0442\u0430 Master_KK-140day \u043D\u0430 \xAB\u0420\u0435\u0441\u0430\u0439\u0437\u044B\xBB: Play \u043D\u0430 \u0442\u0430\u0439\u043C\u043B\u0430\u0439\u043D\u0435 Motion. \u0413\u0435\u043D\u0435\u0440\u0430\u0446\u0438\u044F \u043F\u043E \u0443\u043C\u043E\u043B\u0447\u0430\u043D\u0438\u044E \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u0430" }
  ];
  var NEED_FORMATS = "\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u0435 \u0445\u043E\u0442\u044F \u0431\u044B \u043E\u0434\u0438\u043D \u0444\u043E\u0440\u043C\u0430\u0442 \u043D\u0430 \u0432\u043A\u043B\u0430\u0434\u043A\u0435 \xAB\u0424\u043E\u0440\u043C\u0430\u0442\u044B\xBB.";
  var formats = STARTER_FORMATS.map((format) => __spreadValues({}, format));
  var selected = new Set(formats.filter((format) => format.defaultOn).map((format) => format.id));
  var overrides = {};
  var masters = [];
  var issues = [];
  var applyingAi = false;
  var busy = false;
  var selectionKnown = false;
  var scope = "pending";
  var origin = "";
  var shownBlock = "";
  var shownInfo = "";
  var qaRan = false;
  var statusCore = "";
  var statusTail = "";
  var statusWarnings = 0;
  var buildProgress = "";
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
  var aiFilm = must("ai-film");
  var aiSeedance = must("ai-seedance");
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

${DISCLAIMER}

Digital, \u0431\u0435\u0437 \u043F\u0435\u0440\u0432\u043E\u0439 \u0441\u0442\u0440\u043E\u043A\u0438:
${disclaimerText("digital")}

\u0412\u043E\u0437\u0440\u0430\u0441\u0442\u043D\u0430\u044F \u043E\u0442\u043C\u0435\u0442\u043A\u0430: ${AGE_MARK}`;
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
  for (const node of [aiEnabled, aiFilm, aiSeedance, aiKey, aiModel, aiSize, aiAnchor, aiKeep, aiExtra, aiMode, aiBase]) {
    node.addEventListener("change", () => {
      if (!applyingAi) send({ type: "save-ai", ai: readAi() });
    });
  }
  aiKey.addEventListener("input", () => {
    if (!applyingAi) send({ type: "save-ai", ai: readAi() });
  });
  must("template").addEventListener("click", () => send({ type: "template" }));
  must("copy").addEventListener("click", copyManifest);
  must("geometry").addEventListener("click", () => send({ type: "geometry" }));
  must("apply-formats").addEventListener("click", applyCustom);
  must("reset-formats").addEventListener("click", () => send({ type: "reset-formats" }));
  guides.addEventListener("change", () => send({ type: "guides", visible: guides.checked }));
  applyAi(DEFAULT_AI);
  renderFormats();
  renderSlots();
  renderTree();
  renderQa();
  window.onmessage = (event) => {
    var _a, _b, _c;
    const message = event.data.pluginMessage;
    if (!message) return;
    if (message.type === "init") {
      if (message.ai) applyAi(keepTypedKey(message.ai));
      formats = ((_a = message.formats) != null ? _a : STARTER_FORMATS).map((format) => __spreadValues({}, format));
      selected = new Set(formats.filter((format) => format.defaultOn).map((format) => format.id));
      overrides = {};
      renderFormats();
      renderTree();
      return;
    }
    if (message.type === "selection") {
      selectionKnown = true;
      masters = message.masters;
      scope = message.scope;
      origin = (_b = message.origin) != null ? _b : "";
      renderSlots();
      return;
    }
    if (message.type === "progress") {
      buildProgress = `\u0421\u0431\u043E\u0440\u043A\u0430 ${message.done} \u0438\u0437 ${message.total}`;
      setStatus(buildProgress);
      return;
    }
    if (message.type === "film-progress") {
      const film = filmProgressText(message.done, message.total);
      setStatus(buildProgress ? `${buildProgress}. ${film}` : film);
      return;
    }
    if (message.type === "log") {
      logLine(message.text);
      if (/Seedance|Seedream|Recraft|Flux/.test(message.text)) {
        setStatus(message.text, /HTTP |не вставлен|не отправлен|не вызывался|не скачивает/.test(message.text));
      }
      return;
    }
    if (message.type === "generated") {
      if (message.source) logLine(message.source);
      for (const warning of message.warnings) logLine(warning);
      if (message.playback) logLine(message.playback);
      const painted = message.painted > 0 ? ` \u0424\u043E\u043D\u043E\u0432 \u0434\u043E\u0440\u0438\u0441\u043E\u0432\u0430\u043D\u043E: ${message.painted}.` : "";
      const notes = ((_c = message.notes) != null ? _c : []).join(" ");
      const note = notes ? ` ${notes}` : "";
      const from = message.source ? `${message.source} ` : "";
      statusWarnings = message.warnings.length;
      statusCore = `${from}\u0421\u043E\u0431\u0440\u0430\u043D\u043E \u043A\u0430\u0434\u0440\u043E\u0432: ${message.count}.${painted}${note}`;
      statusTail = message.playback ? ` ${message.playback}` : "";
      publishPackStatus(statusWarnings);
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
    if (message.type === "gen-still") {
      void replyStill(message);
      return;
    }
    if (message.type === "gemini-image") {
      settleGeminiFetch(message.id, message.error, message.data, message.mime);
      return;
    }
    if (message.type === "geometry") {
      void copyText(message.json, `\u041E\u0442\u0447\u0451\u0442 \u043E \u0433\u0435\u043E\u043C\u0435\u0442\u0440\u0438\u0438 \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D, ${Math.ceil(message.json.length / 1024)} \u041A\u0411`);
      return;
    }
    if (message.type === "qa") {
      issues = message.issues;
      qaRan = true;
      renderQa();
      publishPackStatus(statusWarnings + issues.filter((item) => !item.text.startsWith("\u0424\u043E\u0440\u043C\u0430\u0442 \u0432\u043C\u0435\u0449\u0430\u0435\u0442 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443")).length);
      showTab(issues.length > 0 ? "qa" : "ship");
      return;
    }
    if (message.type === "error") setStatus(message.message, true);
  };
  function blockReason() {
    return selectionBlockReason(scope, masters.map((item) => item.name));
  }
  function refuse(text) {
    setStatus(text, true);
    logLine(text);
  }
  function syncBlockStatus() {
    var _a, _b;
    if (!selectionKnown || busy) return;
    const note = (_a = blockReason()) != null ? _a : "";
    const current = (_b = status.textContent) != null ? _b : "";
    const showingBlock = shownBlock !== "" && current === shownBlock;
    const showingInfo = shownInfo !== "" && current === shownInfo;
    if (note) {
      if (current === "" || showingBlock || showingInfo) setStatus(note, true);
      shownBlock = note;
      shownInfo = "";
      return;
    }
    if (origin) {
      if (current === "" || showingBlock || showingInfo) setStatus(origin, false);
      shownInfo = origin;
      shownBlock = "";
      return;
    }
    if (showingBlock || showingInfo) setStatus("");
    shownBlock = "";
    shownInfo = "";
  }
  function onGenerate() {
    if (busy) {
      refuse("\u0421\u0431\u043E\u0440\u043A\u0430 \u0443\u0436\u0435 \u0438\u0434\u0451\u0442. \u041D\u0430\u0436\u043C\u0438\u0442\u0435 \xAB\u0421\u0442\u043E\u043F\xBB, \u0447\u0442\u043E\u0431\u044B \u043F\u0440\u0435\u0440\u0432\u0430\u0442\u044C.");
      return;
    }
    const diagram = scope === "selection" ? masters.find((item) => isLayoutDiagram(item.name)) : void 0;
    if (diagram) {
      refuse(diagramRefusal(diagram.name));
      return;
    }
    const chosen = chosenFormats();
    if (chosen.length === 0) {
      refuse(NEED_FORMATS);
      showTab("formats");
      return;
    }
    if (masters.length > 0 && chosen.some((format) => format.channel === "digital" && !format.contractor) && contractor.value.trim() === "") {
      refuse("\u0414\u043B\u044F digital \u043D\u0443\u0436\u043D\u043E \u0438\u043C\u044F \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A\u0430.");
      showTab("master");
      return;
    }
    logBox.textContent = "";
    buildProgress = "";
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
    const diagram = scope === "selection" ? masters.find((item) => isLayoutDiagram(item.name)) : void 0;
    syncBlockStatus();
    selection.classList.toggle("bad", Boolean(diagram) || scope === "missing");
    if (diagram) {
      selection.textContent = diagramRefusal(diagram.name);
      slots.innerHTML = "";
      return;
    }
    if (masters.length === 0) {
      selection.textContent = scope === "missing" ? NO_CONTRACTOR_MASTERS : SELECT_MASTERS_COPY;
      slots.innerHTML = "";
      return;
    }
    selection.innerHTML = masters.map((item) => {
      const page = item.page ? ` \xB7 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0430 \xAB${escapeHtml(item.page)}\xBB` : "";
      return `<strong>${escapeHtml(item.name)}</strong> \u2014 ${item.width}\xD7${item.height}${page}`;
    }).join("<br>");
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
  function publishPackStatus(remarkCount) {
    if (!statusCore) return;
    setStatus(`${statusCore} \u0417\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u044F: ${remarkCount}.${statusTail}`);
  }
  function renderQa() {
    if (issues.length === 0) {
      qaList.innerHTML = qaRan ? `<div class="hint">\u0417\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u0439 \u043D\u0435\u0442.</div>` : `<div class="hint">\u041F\u043E\u0441\u043B\u0435 \u0441\u0431\u043E\u0440\u043A\u0438 \u0437\u0434\u0435\u0441\u044C \u043F\u043E\u044F\u0432\u044F\u0442\u0441\u044F \u043E\u0448\u0438\u0431\u043A\u0438 \u043E\u0445\u0440\u0430\u043D\u043D\u044B\u0445 \u043F\u043E\u043B\u0435\u0439, \u0438\u0435\u0440\u0430\u0440\u0445\u0438\u0438, \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430 \u0438 \u043F\u043E\u043B\u043D\u043E\u0442\u044B \u043F\u0430\u043A\u0435\u0442\u0430.</div>`;
      return;
    }
    qaList.innerHTML = issues.map((item, index) => {
      const info = item.text.startsWith("\u0424\u043E\u0440\u043C\u0430\u0442 \u0432\u043C\u0435\u0449\u0430\u0435\u0442 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443");
      const tag = item.level === "error" ? "\u041E\u0448\u0438\u0431\u043A\u0430" : info ? "\u0421\u043F\u0440\u0430\u0432\u043A\u0430" : "\u0417\u0430\u043C\u0435\u0447\u0430\u043D\u0438\u0435";
      const tone = info ? "info" : item.level;
      return `<button class="issue ${tone}" type="button" data-index="${index}">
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
  async function copyText(text, ok) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(ok);
    } catch (e) {
      setStatus("\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u0442\u044C. \u0412\u044B\u0434\u0435\u043B\u0438\u0442\u0435 \u0442\u0435\u043A\u0441\u0442 \u0438 \u0441\u043A\u043E\u043F\u0438\u0440\u0443\u0439\u0442\u0435 \u0435\u0433\u043E \u0432\u0440\u0443\u0447\u043D\u0443\u044E.", true);
    }
  }
  async function copyManifest() {
    const manifest = buildManifest(chosenFormats(), campaign.value, contractor.value);
    await copyText(JSON.stringify(manifest, null, 2), "\u041C\u0430\u043D\u0438\u0444\u0435\u0441\u0442 \u0441\u043A\u043E\u043F\u0438\u0440\u043E\u0432\u0430\u043D");
  }
  function showTab(name) {
    document.querySelectorAll(".tab").forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.tab === name);
    });
    document.querySelectorAll(".panel").forEach((panel) => {
      panel.classList.toggle("active", panel.id === `tab-${name}`);
    });
  }
  function safeLabel(format) {
    const left = format.safeLeftPx;
    const right = format.safeRightPx;
    const top = format.safeTopPx;
    const bottom = format.safeBottomPx;
    if (left == null && right == null && top == null && bottom == null) return `\u043F\u043E\u043B\u0435 ${format.safePx}px`;
    const l = left != null ? left : 0;
    const r = right != null ? right : l;
    const t = top != null ? top : 0;
    const b = bottom != null ? bottom : t;
    if (l === r && t === b && l === t) return `\u043F\u043E\u043B\u0435 ${l}px`;
    if (l === r && t === b) return `\u043F\u043E\u043B\u0435 ${l}px \u043F\u043E \u0431\u043E\u043A\u0430\u043C, ${t}px \u0441\u0432\u0435\u0440\u0445\u0443 \u0438 \u0441\u043D\u0438\u0437\u0443`;
    return `\u043F\u043E\u043B\u0435 \u0441\u043B\u0435\u0432\u0430 ${l}, \u0441\u043F\u0440\u0430\u0432\u0430 ${r}, \u0441\u0432\u0435\u0440\u0445\u0443 ${t}, \u0441\u043D\u0438\u0437\u0443 ${b}`;
  }
  function meta(format) {
    const bits = [];
    if (format.channel === "ooh") {
      bits.push(`${format.sizeLabel} \u043C\u043C`, `\u043A\u0430\u0434\u0440 ${format.widthPx}\xD7${format.heightPx}`, safeLabel(format));
      if (format.dpi) bits.push(`${format.dpi} dpi`);
    } else {
      bits.push(`${format.widthPx}\xD7${format.heightPx}`, safeLabel(format), format.fileKind);
    }
    if (format.durationSec) bits.push(`${format.durationSec} \u0441`);
    if (format.maxKb) bits.push(format.maxKb % 1024 === 0 ? `\u0434\u043E ${format.maxKb / 1024} \u041C\u0411` : `\u0434\u043E ${format.maxKb} \u041A\u0411`);
    return bits.join(" \xB7 ");
  }
  function readAi() {
    const size = aiSize.value === "1K" || aiSize.value === "4K" ? aiSize.value : "2K";
    const anchor = aiAnchor.value === "start" || aiAnchor.value === "end" ? aiAnchor.value : "center";
    const apiMode = aiMode.value === "generateContent" ? "generateContent" : "interactions";
    const generator = readFilmGenerator(aiSeedance.value, false);
    return {
      enabled: aiEnabled.checked,
      filmStills: aiFilm.checked,
      seedance: generator === "seedance",
      generator,
      apiKey: aiKey.value.trim(),
      model: aiModel.value.trim() || DEFAULT_AI.model,
      size,
      anchor,
      keep: aiKeep.checked,
      extra: aiExtra.value.trim(),
      apiMode,
      baseUrl: aiBase.value.trim(),
      rev: AI_SETTINGS_REV
    };
  }
  function keepTypedKey(ai) {
    const typed = aiKey.value.trim();
    if (ai.apiKey.trim() || !typed) return ai;
    return __spreadProps(__spreadValues({}, ai), { apiKey: typed });
  }
  function generatorValue(value) {
    if (value === "seedance" || value === "seedream" || value === "recraft" || value === "flux") return value;
    return "off";
  }
  function applyAi(ai) {
    applyingAi = true;
    aiEnabled.checked = ai.enabled;
    aiFilm.checked = ai.filmStills;
    aiSeedance.value = generatorValue(ai.generator);
    aiKey.value = ai.apiKey;
    aiModel.value = ai.model;
    aiSize.value = ai.size;
    aiAnchor.value = ai.anchor;
    aiKeep.checked = ai.keep;
    aiExtra.value = ai.extra;
    aiMode.value = ai.apiMode;
    aiBase.value = baseUrlFieldValue(ai.baseUrl);
    applyingAi = false;
  }
  function setBusy(next) {
    busy = next;
    generate.disabled = next;
    stop.disabled = !next;
    if (!next) syncBlockStatus();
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
  async function replyStill(message) {
    try {
      const bytes = await generateStill(message.prompt, message.ratio, message.settings, message.reference);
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
