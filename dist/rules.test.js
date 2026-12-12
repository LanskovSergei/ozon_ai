"use strict";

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
  const normalized = name.trim().toLowerCase().replace(/ё/g, "\u0435");
  const token = normalized.split(/[\s/_|#.:-]+/)[0] ?? normalized;
  for (const role of ROLES) {
    if (ALIASES[role].some((alias) => alias === normalized || alias === token)) return role;
  }
  return null;
}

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
var OFFER_TITLE = "\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430 \u0441 \u043B\u044C\u0433\u043E\u0442\u043D\u044B\u043C \u043F\u0435\u0440\u0438\u043E\u0434\u043E\u043C";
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
function offerMissing(text) {
  return !/льгот/i.test(text) && !/140/.test(text);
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
function rowsFromText(text) {
  const trimmed = text.trim();
  if (!trimmed) throw new Error("\u041F\u0443\u0441\u0442\u043E\u0439 \u0441\u043F\u0438\u0441\u043E\u043A");
  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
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
    channel: channel ?? "",
    title: title ?? "",
    widthPx: width ?? "",
    heightPx: height ?? "",
    safePx: safe ?? "",
    fileKind: fileKind ?? "",
    disclaimer: disclaimer ?? "",
    sizeLabel: sizeLabel ?? "",
    defaultOn: defaultOn ?? ""
  };
}
function parseRow(row, line) {
  if (!row || typeof row !== "object") throw new Error(`\u0421\u0442\u0440\u043E\u043A\u0430 ${line}: \u043D\u0443\u0436\u0435\u043D \u043E\u0431\u044A\u0435\u043A\u0442`);
  const record = row;
  const channel = readChannel(record.channel, line);
  const widthPx = readPositive(record.widthPx ?? record.width, line, "\u0448\u0438\u0440\u0438\u043D\u0430");
  const heightPx = readPositive(record.heightPx ?? record.height, line, "\u0432\u044B\u0441\u043E\u0442\u0430");
  const safePx = readNonNegative(record.safePx ?? record.safe ?? 0, line);
  const fileKind = readKind(blank(record.fileKind) ? blank(record.kind) ? defaultKind(channel) : record.kind : record.fileKind, line);
  const disclaimer = readMode(
    blank(record.disclaimer) ? channel === "ai" ? "omit" : "required" : record.disclaimer,
    line
  );
  const title = String(record.title ?? `${widthPx}x${heightPx}`).trim();
  if (!title) throw new Error(`\u0421\u0442\u0440\u043E\u043A\u0430 ${line}: \u043D\u0435\u0442 \u043D\u0430\u0437\u0432\u0430\u043D\u0438\u044F`);
  const sizeLabel = String(record.sizeLabel ?? `${widthPx}x${heightPx}`).trim() || `${widthPx}x${heightPx}`;
  const id = String(record.id ?? `${channel}-${sizeLabel}-${line}`).trim();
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
  const key = String(value ?? "").trim().toLowerCase().replace(/ё/g, "\u0435");
  const channel = CHANNEL_ALIASES[key];
  if (!channel || !CHANNELS.includes(channel)) {
    throw new Error(`\u0421\u0442\u0440\u043E\u043A\u0430 ${line}: \u043A\u0430\u043D\u0430\u043B \xAB${value}\xBB \u2014 \u043D\u0443\u0436\u0435\u043D ooh, dooh, digital \u0438\u043B\u0438 ai`);
  }
  return channel;
}
function readKind(value, line) {
  const key = String(value ?? "").trim().toLowerCase();
  const kind = KIND_ALIASES[key];
  if (!kind || !KINDS.includes(kind)) throw new Error(`\u0421\u0442\u0440\u043E\u043A\u0430 ${line}: \u0444\u043E\u0440\u043C\u0430\u0442 \u0444\u0430\u0439\u043B\u0430 \xAB${value}\xBB \u043D\u0435 \u043F\u043E\u0434\u0434\u0435\u0440\u0436\u0438\u0432\u0430\u0435\u0442\u0441\u044F`);
  return kind;
}
function readMode(value, line) {
  const key = String(value ?? "").trim().toLowerCase();
  if (key === "omit" || key === "\u043D\u0435\u0442" || key === "\u0431\u0435\u0437") return "omit";
  if (key === "required" || key === "\u0434\u0430" || key === "") return "required";
  if (!MODES.includes(key)) {
    throw new Error(`\u0421\u0442\u0440\u043E\u043A\u0430 ${line}: \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \xAB${value}\xBB \u2014 required \u0438\u043B\u0438 omit`);
  }
  return key;
}
function readPositive(value, line, label) {
  const number = Number(String(value ?? "").replace(",", "."));
  if (!Number.isFinite(number) || number <= 0 || Math.round(number) !== number) {
    throw new Error(`\u0421\u0442\u0440\u043E\u043A\u0430 ${line}: ${label} \u0434\u043E\u043B\u0436\u043D\u0430 \u0431\u044B\u0442\u044C \u0446\u0435\u043B\u044B\u043C \u0447\u0438\u0441\u043B\u043E\u043C \u0431\u043E\u043B\u044C\u0448\u0435 \u043D\u0443\u043B\u044F`);
  }
  return number;
}
function readNonNegative(value, line) {
  const number = Number(String(value ?? "").replace(",", "."));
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

// src/shared/layout.ts
function aspectOf(width, height) {
  const ratio = width / height;
  if (height <= 120 || height <= 250 && ratio >= 4) return "strip";
  if (ratio <= 0.45) return "skyscraper";
  if (ratio >= 1.2) return "landscape";
  if (ratio <= 0.85) return "portrait";
  return "square";
}
var RECIPES = {
  landscape: {
    logo: { x: 0, y: 0, w: 0.2, h: 0.12 },
    headline: { x: 0, y: 0.14, w: 0.52, h: 0.34 },
    subhead: { x: 0, y: 0.5, w: 0.5, h: 0.16 },
    cta: { x: 0, y: 0.68, w: 0.3, h: 0.1 },
    visual: { x: 0.56, y: 0, w: 0.44, h: 0.78 },
    disclaimer: { x: 0, y: 0.8, w: 1, h: 0.2 }
  },
  portrait: {
    logo: { x: 0, y: 0, w: 0.42, h: 0.08 },
    headline: { x: 0, y: 0.09, w: 1, h: 0.16 },
    subhead: { x: 0, y: 0.26, w: 1, h: 0.08 },
    visual: { x: 0.08, y: 0.35, w: 0.84, h: 0.38 },
    cta: { x: 0.2, y: 0.74, w: 0.6, h: 0.06 },
    disclaimer: { x: 0, y: 0.82, w: 1, h: 0.18 }
  },
  square: {
    logo: { x: 0, y: 0, w: 0.36, h: 0.1 },
    headline: { x: 0, y: 0.12, w: 0.54, h: 0.28 },
    subhead: { x: 0, y: 0.42, w: 0.52, h: 0.14 },
    cta: { x: 0, y: 0.58, w: 0.4, h: 0.1 },
    visual: { x: 0.58, y: 0.1, w: 0.42, h: 0.58 },
    disclaimer: { x: 0, y: 0.78, w: 1, h: 0.22 }
  },
  strip: {
    logo: { x: 0, y: 0, w: 0.14, h: 0.6 },
    headline: { x: 0.16, y: 0, w: 0.5, h: 0.34 },
    subhead: { x: 0.16, y: 0.36, w: 0.5, h: 0.24 },
    visual: { x: 0.68, y: 0, w: 0.32, h: 0.6 },
    disclaimer: { x: 0, y: 0.64, w: 1, h: 0.36 }
  },
  skyscraper: {
    logo: { x: 0.08, y: 0, w: 0.84, h: 0.07 },
    headline: { x: 0.04, y: 0.09, w: 0.92, h: 0.16 },
    subhead: { x: 0.04, y: 0.26, w: 0.92, h: 0.09 },
    visual: { x: 0.06, y: 0.37, w: 0.88, h: 0.32 },
    cta: { x: 0.1, y: 0.71, w: 0.8, h: 0.07 },
    disclaimer: { x: 0.02, y: 0.8, w: 0.96, h: 0.2 }
  }
};
function layoutBoxes(aspect, legal) {
  const source = RECIPES[aspect];
  const boxes = {};
  for (const role of Object.keys(source)) {
    const box = source[role];
    if (!box) continue;
    if (!legal && role === "disclaimer") continue;
    boxes[role] = { ...box };
  }
  return boxes;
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
var RULES = {
  ooh: "\u041F\u0430\u043F\u043A\u0430 \u2014 \u0440\u0430\u0437\u043C\u0435\u0440 \u043C\u0430\u043A\u0435\u0442\u0430. \u0414\u0432\u0430 \u0444\u0430\u0439\u043B\u0430: \u0440\u0430\u0437\u043C\u0435\u0440_\u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435_jpg \u0438 \u0440\u0430\u0437\u043C\u0435\u0440_\u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435_tiff.",
  dooh: "\u041F\u0430\u043F\u043A\u0430 \u2014 \u0440\u0430\u0437\u043C\u0435\u0440 \u0440\u043E\u043B\u0438\u043A\u0430 \u0432 \u043F\u0438\u043A\u0441\u0435\u043B\u044F\u0445. \u0424\u0430\u0439\u043B: \u0440\u0430\u0437\u043C\u0435\u0440_\u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435_mp4.",
  digital: "\u041F\u0430\u043F\u043A\u0430 \u2014 \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A. \u0424\u0430\u0439\u043B: \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A_\u0440\u0430\u0437\u043C\u0435\u0440. \u0420\u0430\u0437\u043C\u0435\u0440 \u2014 \u0433\u0430\u0431\u0430\u0440\u0438\u0442\u044B, \u043D\u0435 \u0432\u0435\u0441.",
  ai: "\u041E\u0434\u0438\u043D \u0440\u043E\u043B\u0438\u043A \u043F\u043E \u0422\u0417. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u0438 \u043C\u0430\u0440\u043A\u0438\u0440\u043E\u0432\u043A\u0443 \u043D\u0435 \u0434\u043E\u0431\u0430\u0432\u043B\u044F\u0435\u043C."
};
function buildManifest(formats, campaign, contractor) {
  const files = formats.flatMap((format) => filesFor(format, campaign, contractor));
  return {
    offer: OFFER_TITLE,
    campaign: campaign.trim(),
    contractor: contractor.trim(),
    rules: RULES,
    files
  };
}

// test/rules.test.ts
var failed = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`ok ${name}`);
  } catch (error) {
    failed += 1;
    console.error(`FAIL ${name}`);
    console.error(error);
  }
}
function eq(actual, expected) {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) throw new Error(`${left}
!=
${right}`);
}
test("ooh names follow the brief", () => {
  const city = STARTER_FORMATS.find((format) => format.id === "ooh-city");
  if (!city) throw new Error("no city format");
  eq(filesFor(city, "\u043A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430", ""), [
    { folder: "1200x1800", filename: "1200x1800_\u043A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F_\u043A\u0430\u0440\u0442\u0430_jpg.jpg", kind: "preview-jpg" },
    {
      folder: "1200x1800",
      filename: "1200x1800_\u043A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F_\u043A\u0430\u0440\u0442\u0430_tiff.tiff",
      kind: "print-tiff",
      note: "\u0422\u043E\u0442 \u0436\u0435 \u043A\u0430\u0434\u0440. Figma \u043E\u0442\u0434\u0430\u0451\u0442 JPG-\u043F\u0440\u0435\u0432\u044C\u044E, \u0432 \u0441\u0434\u0430\u0447\u0443 \u043A\u043B\u0430\u0434\u0451\u0442\u0441\u044F TIFF."
    }
  ]);
  eq(city.widthPx, mmToPx(1200, 30));
  eq(city.heightPx, mmToPx(1800, 30));
});
test("dooh folder is the pixel size", () => {
  const screen2 = STARTER_FORMATS.find((format) => format.id === "dooh-fhd");
  if (!screen2) throw new Error("no dooh");
  const [file] = filesFor(screen2, "\u043A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F-\u043A\u0430\u0440\u0442\u0430", "");
  eq(file.folder, "1920x1080");
  eq(file.filename, "1920x1080_\u043A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F-\u043A\u0430\u0440\u0442\u0430_mp4.mp4");
});
test("digital name is contractor and size, not weight", () => {
  const banner = STARTER_FORMATS.find((format) => format.id === "d-300x250");
  if (!banner) throw new Error("no banner");
  const [file] = filesFor(banner, "\u0447\u0442\u043E \u0443\u0433\u043E\u0434\u043D\u043E", "\u041C\u0430\u0441\u0442\u0435\u0440\u0441\u043A\u0430\u044F");
  eq(file.folder, "\u041C\u0430\u0441\u0442\u0435\u0440\u0441\u043A\u0430\u044F");
  eq(file.filename, "\u041C\u0430\u0441\u0442\u0435\u0440\u0441\u043A\u0430\u044F_300x250.jpg");
});
test("ai file carries no disclaimer", () => {
  const ai = STARTER_FORMATS.find((format) => format.id === "ai-fhd");
  if (!ai) throw new Error("no ai");
  eq(ai.disclaimer, "omit");
  const [file] = filesFor(ai, "\u0440\u043E\u043B\u0438\u043A", "");
  if (!file.note || !file.note.includes("\u0411\u0435\u0437 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430")) throw new Error(file.note);
});
test("sanitize strips path characters", () => {
  eq(sanitizeFilePart(" a/b:c "), "abc");
});
test("disclaimer keeps the brief wording", () => {
  const loose = DISCLAIMER.replace("\u0411\u0410\u041D\u041A\xBB", "\u0411\u0410\u041D\u041A\xBB  ");
  if (!disclaimerMatches(loose)) throw new Error("extra spaces should not change the legal text");
  if (disclaimerMatches(DISCLAIMER.replace("\u041E\u0417\u041E\u041D \u0411\u0410\u041D\u041A", "\u041E\u0437\u043E\u043D \u0411\u0430\u043D\u043A"))) throw new Error("case should matter");
  if (!DISCLAIMER.includes("01.08.2026") || !DISCLAIMER.includes("140 \u0434\u043D\u0435\u0439")) throw new Error("offer facts missing");
});
test("hierarchy and safe zone", () => {
  eq(readingOrderIssues({ headline: 40, subhead: 20, disclaimer: 10 }), []);
  if (readingOrderIssues({ headline: 12, subhead: 18 }).length === 0) throw new Error("order");
  if (!outsideSafe({ x: 2, y: 10, w: 20, h: 20 }, { w: 100, h: 100 }, 8)) throw new Error("inset");
  if (outsideSafe({ x: 8, y: 8, w: 84, h: 84 }, { w: 100, h: 100 }, 8)) throw new Error("inside");
});
test("offer marker and role names", () => {
  if (!offerMissing("\u0421\u043A\u0438\u0434\u043A\u0430 \u043D\u0430 \u0434\u043E\u0441\u0442\u0430\u0432\u043A\u0443")) throw new Error("should miss");
  if (offerMissing("140 \u0434\u043D\u0435\u0439")) throw new Error("140 is the offer");
  eq(roleFromName("\u0417\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A 1"), "headline");
  eq(roleFromName("\u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440"), "disclaimer");
  eq(roleFromName("\u0444\u043E\u043D"), "bg");
});
test("aspect and layout stay inside the safe box", () => {
  const aspects = ["landscape", "portrait", "square", "strip", "skyscraper"];
  eq(aspectOf(728, 90), "strip");
  eq(aspectOf(160, 600), "skyscraper");
  eq(aspectOf(1920, 1080), "landscape");
  eq(aspectOf(1080, 1920), "portrait");
  eq(aspectOf(1080, 1080), "square");
  for (const aspect of aspects) {
    for (const legal of [true, false]) {
      const boxes = layoutBoxes(aspect, legal);
      if (legal && !boxes.disclaimer) throw new Error(`${aspect} needs disclaimer`);
      if (!legal && boxes.disclaimer) throw new Error(`${aspect} should drop disclaimer`);
      for (const box of Object.values(boxes)) {
        if (!box) continue;
        if (box.x < 0 || box.y < 0 || box.x + box.w > 1.001 || box.y + box.h > 1.001) {
          throw new Error(`${aspect} ${JSON.stringify(box)}`);
        }
      }
    }
  }
});
test("csv media plan replaces the starter list", () => {
  const parsed = parseFormats("digital;\u0411\u0430\u043D\u043D\u0435\u0440;300;250;12;jpg;required;300x250\nai;\u0420\u043E\u043B\u0438\u043A;1920;1080;40;mp4;omit;1920x1080");
  eq(parsed.length, 2);
  eq(parsed[0].channel, "digital");
  eq(parsed[1].disclaimer, "omit");
  const manifest = buildManifest(parsed, "\u043A\u0430\u0440\u0442\u0430", "\u0410\u0433\u0435\u043D\u0442\u0441\u0442\u0432\u043E");
  eq(manifest.files[0].filename, "\u0410\u0433\u0435\u043D\u0442\u0441\u0442\u0432\u043E_300x250.jpg");
});
test("two masters: closest aspect, portrait on a tie", () => {
  const wide = { name: "h", width: 1920, height: 1080 };
  const tall = { name: "v", width: 1080, height: 1920 };
  eq(pickMaster([wide, tall], 1200, 628).name, "h");
  eq(pickMaster([wide, tall], 1080, 1920).name, "v");
  eq(pickMaster([wide, tall], 1080, 1080).name, "v");
});
test("close aspects skip outpaint, distant ones use 9:16 or 8:1", () => {
  const wide = outpaintPlan(1920, 1080, 1200, 628, "gemini-nano-banana-2.1");
  if (wide.needed) throw new Error("1200\xD7628 is close to 16:9");
  const board = outpaintPlan(1920, 1080, 6e3, 3e3, "gemini-nano-banana-2.1");
  if (board.needed) throw new Error("6\xD73 billboard stays a scale");
  const portrait = outpaintPlan(1920, 1080, 1080, 1920, "gemini-nano-banana-2.1");
  if (!portrait.needed || portrait.ratio !== "9:16") throw new Error(JSON.stringify(portrait));
  const strip = outpaintPlan(1920, 1080, 728, 90, "gemini-nano-banana-2.1");
  if (!strip.needed || strip.ratio !== "8:1") throw new Error(JSON.stringify(strip));
});
test("logo stays live, key visual is the plate", () => {
  const frame = { masterW: 1920, masterH: 1080 };
  if (isPlate({ name: "logo", type: "RECTANGLE", w: 200, h: 80, hasImage: true, ...frame })) {
    throw new Error("small logo image must stay a layer");
  }
  if (!isPlate({ name: "photo", type: "RECTANGLE", w: 1400, h: 900, hasImage: true, ...frame })) {
    throw new Error("large image is the plate");
  }
  if (isPlate({ name: "map #fix", type: "RECTANGLE", w: 1400, h: 900, hasImage: true, ...frame })) {
    throw new Error("#fix wins");
  }
  if (!isPlate({ name: "back #bg", type: "TEXT", w: 40, h: 20, hasImage: false, ...frame })) {
    throw new Error("#bg wins");
  }
  if (isPlate({ name: "\u0417\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A", type: "TEXT", w: 800, h: 200, hasImage: false, ...frame })) {
    throw new Error("headline is live");
  }
});
test("top-left layer stays leading and inside the inset", () => {
  const placed = placeLayer({ x: 10, y: 20, w: 200, h: 80 }, 1920, 1080, 1200, 628, true, 24);
  if (placed.x < 24 || placed.y < 24) throw new Error(JSON.stringify(placed));
  if (placed.x > 400 || placed.y > 300) throw new Error("drifted from the leading edge");
  const trailing = placeLayer({ x: 1600, y: 40, w: 240, h: 100 }, 1920, 1080, 1200, 628, true, 16);
  if (trailing.x < 500) throw new Error(JSON.stringify(trailing));
});
test("broken channel is rejected", () => {
  let threw = false;
  try {
    parseFormats("poster;X;100;100;0;jpg;required;100x100");
  } catch {
    threw = true;
  }
  if (!threw) throw new Error("expected a parse error");
});
if (failed > 0) throw new Error(`${failed} failed`);
