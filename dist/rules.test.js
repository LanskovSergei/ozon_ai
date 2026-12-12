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
  const normalized = normalize(name);
  if (!normalized) return null;
  if (isProtectedVisual(normalized)) return "visual";
  for (const [role, phrase] of PHRASES) {
    if (normalized === phrase || normalized.startsWith(`${phrase} `) || normalized.startsWith(`${phrase}_`)) {
      return role;
    }
  }
  const token = normalized.split(/[\s/_|#.:-]+/)[0] ?? normalized;
  for (const role of ROLES) {
    if (ALIASES[role].some((alias) => alias === normalized || alias === token)) return role;
  }
  return null;
}
function roleOf(name, box, frame, type, hasImage) {
  const named = roleFromName(name);
  if (named) return named;
  if (!box || !frame || frame.w <= 0 || frame.h <= 0) return null;
  if (type === "TEXT" || hasImage) return null;
  const full = box.x <= frame.w * 0.03 && box.y <= frame.h * 0.03 && box.x + box.w >= frame.w * 0.97 && box.y + box.h >= frame.h * 0.97;
  return full ? "bg" : null;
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
  return { x: layer.x ?? 0, y: layer.y ?? 0, w: layer.w, h: layer.h };
}

// src/shared/brand.ts
var OFFER_TITLE = "\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430 \u0441 \u043B\u044C\u0433\u043E\u0442\u043D\u044B\u043C \u043F\u0435\u0440\u0438\u043E\u0434\u043E\u043C";
var DISCLAIMER_ENTITY = "\u041E\u041E\u041E \xAB\u041E\u0417\u041E\u041D \u0411\u0410\u041D\u041A\xBB";
var DISCLAIMER_WARNING = "\u041E\u0426\u0415\u041D\u0418\u0412\u0410\u0419\u0422\u0415 \u0421\u0412\u041E\u0418 \u0424\u0418\u041D\u0410\u041D\u0421\u041E\u0412\u042B\u0415 \u0412\u041E\u0417\u041C\u041E\u0416\u041D\u041E\u0421\u0422\u0418 \u0418 \u0420\u0418\u0421\u041A\u0418.";
var DISCLAIMER_BODY = "\u041B\u044C\u0433\u043E\u0442\u043D\u044B\u0439 \u043F\u0435\u0440\u0438\u043E\u0434 \u0434\u043E 140 \u0434\u043D\u0435\u0439 \u043F\u0440\u0435\u0434\u043E\u0441\u0442\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u0417\u0430\u0435\u043C\u0449\u0438\u043A\u0443 \u043D\u0430 \u043F\u043E\u043A\u0443\u043F\u043A\u0438 \u0442\u043E\u0432\u0430\u0440\u043E\u0432 \u043D\u0430 Ozon \u043F\u0440\u0438 \u043D\u0430\u043B\u0438\u0447\u0438\u0438 \u0441\u043E\u043E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0443\u044E\u0449\u0435\u0439 \u0438\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u043E\u043D\u043D\u043E\u0439 \u043F\u043B\u0430\u0448\u043A\u0438 \u0438 \u043F\u0440\u0438 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u0438 \u0417\u0430\u0435\u043C\u0449\u0438\u043A\u043E\u043C \u0443\u0441\u043B\u043E\u0432\u0438\u0439, \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u043D\u044B\u0445 \u0432 \u041E\u0431\u0449\u0438\u0445 \u0443\u0441\u043B\u043E\u0432\u0438\u044F\u0445 \u043F\u043E\u0442\u0440\u0435\u0431\u0438\u0442\u0435\u043B\u044C\u0441\u043A\u043E\u0433\u043E \u043A\u0440\u0435\u0434\u0438\u0442\u0430 \xAB\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F Ozon \u041A\u0430\u0440\u0442\u0430\xBB. \u041F\u043E\u0442\u0440\u0435\u0431\u0438\u0442\u0435\u043B\u044C\u0441\u043A\u0438\u0439 \u043A\u0440\u0435\u0434\u0438\u0442 \xAB\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F Ozon \u041A\u0430\u0440\u0442\u0430\xBB \u043F\u0440\u0435\u0434\u043E\u0441\u0442\u0430\u0432\u043B\u044F\u0435\u0442 \u041E\u041E\u041E \xAB\u041E\u0417\u041E\u041D \u0411\u0430\u043D\u043A\xBB. \u0418\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u044F \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0442\u0435\u043B\u044C\u043D\u0430 \u043D\u0430 01.08.2026 \u0438 \u043C\u043E\u0436\u0435\u0442 \u0431\u044B\u0442\u044C \u0438\u0437\u043C\u0435\u043D\u0435\u043D.";
var DISCLAIMER = [DISCLAIMER_ENTITY, DISCLAIMER_WARNING, DISCLAIMER_BODY].join("\n");
var DISCLAIMER_MIN_AREA = 0.05;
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
var AD_LABEL = "\u0420\u0435\u043A\u043B\u0430\u043C\u0430. \u0420\u0435\u043A\u043B\u0430\u043C\u043E\u0434\u0430\u0442\u0435\u043B\u044C: \u041E\u041E\u041E \xAB\u041E\u0417\u041E\u041D \u0411\u0430\u043D\u043A\xBB, \u0418\u041D\u041D 9703077050";
function printFormat(args) {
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
    defaultOn: args.defaultOn ?? false,
    hint: args.hint,
    widthMm: args.printW,
    heightMm: args.printH,
    dpi: args.dpi,
    disclaimerMinPx: disclaimerMinPx || void 0
  };
}
function motion(args) {
  const area = args.disclaimer === "required" ? Math.ceil(args.height * 0.05) : 0;
  const stated = args.disclaimerPx ?? 0;
  const disclaimerMinPx = args.disclaimer === "required" ? Math.max(stated, area) : void 0;
  return {
    id: args.id,
    channel: args.channel,
    title: args.title,
    sizeLabel: args.sizeLabel ?? `${args.width}x${args.height}`,
    widthPx: args.width,
    heightPx: args.height,
    safePx: args.safePx ?? (stated > 0 ? stated : area),
    fileKind: "mp4",
    disclaimer: args.disclaimer,
    defaultOn: args.defaultOn ?? false,
    hint: args.hint,
    durationSec: args.durationSec,
    maxKb: args.maxKb,
    disclaimerMinPx
  };
}
function banner(args) {
  return {
    id: args.id,
    channel: "digital",
    title: args.title,
    sizeLabel: args.sizeLabel ?? `${args.width}x${args.height}`,
    widthPx: args.width,
    heightPx: args.height,
    safePx: args.safePx ?? 0,
    fileKind: args.fileKind ?? "jpg",
    disclaimer: args.disclaimer ?? "required",
    defaultOn: args.defaultOn ?? false,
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
    const x = Math.max(textRight, legalRight ?? textRight) + gap;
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
  const bottom = (legalTop ?? height - margin) - gap;
  return {
    zone: { x: margin, y, w: Math.max(1, width - margin * 2), h: Math.max(1, bottom - y) },
    open: { l: true, r: true, t: false, b: true }
  };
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
  const candidatePick = preferred?.has(candidate) ? 1 : 0;
  const currentPick = preferred?.has(current) ? 1 : 0;
  if (candidatePick !== currentPick) return candidatePick > currentPick;
  return masterScore(candidate) > masterScore(current);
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
function fullPrompt(shot, film = AI_FILM) {
  return `${shot.prompt} Character: ${film.character}. Style: ${film.style}. Avoid: ${film.negative}.`;
}
function shotSubtitle(shot, film = AI_FILM) {
  const start = shotStartSec(shot, film.shots);
  const mid = start + shot.durationSec / 2;
  const cue = film.cues.find((item) => item.startSec <= mid && mid < item.endSec) ?? film.cues.find((item) => item.startSec < start + shot.durationSec && item.endSec > start);
  return cue ? cue.text : "";
}
function durationToken(sec) {
  const rounded = Math.round(sec * 10) / 10;
  return `${rounded.toFixed(1)}s`;
}
function shotFrameName(stem, shot) {
  return `${stem}_${String(shot.index).padStart(2, "0")}_${durationToken(shot.durationSec)}`;
}
function voiceoverText(cues = AI_FILM.cues) {
  return cues.map((cue) => cue.text.trim()).filter(Boolean).join("\n");
}
function wordsPerSecond(cue) {
  const words = cue.text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
  return words / Math.max(0.1, cue.endSec - cue.startSec);
}
function srtStamp(ms) {
  const total = Math.max(0, Math.round(ms));
  const hours = Math.floor(total / 36e5);
  const minutes = Math.floor(total % 36e5 / 6e4);
  const seconds = Math.floor(total % 6e4 / 1e3);
  const millis = total % 1e3;
  const pad = (value, width = 2) => String(value).padStart(width, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)},${pad(millis, 3)}`;
}
function toSrt(cues = AI_FILM.cues) {
  const blocks = cues.filter((cue) => cue.text.trim()).map((cue, index) => `${index + 1}
${srtStamp(cue.startSec * 1e3)} --> ${srtStamp(cue.endSec * 1e3)}
${cue.text.trim()}
`);
  return `${blocks.join("\n")}
`;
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
var RULES = {
  ooh: "\u041F\u0430\u043F\u043A\u0430 \u2014 \u0440\u0430\u0437\u043C\u0435\u0440 \u043C\u0430\u043A\u0435\u0442\u0430. \u0414\u0432\u0430 \u0444\u0430\u0439\u043B\u0430: \u0440\u0430\u0437\u043C\u0435\u0440_\u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435_jpg \u0438 \u0440\u0430\u0437\u043C\u0435\u0440_\u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435_tiff. \u041A\u0430\u0434\u0440 \u0432 \u043F\u0438\u043A\u0441\u0435\u043B\u044F\u0445 \u0441\u0447\u0438\u0442\u0430\u0435\u0442\u0441\u044F \u0438\u0437 \u043C\u0438\u043B\u043B\u0438\u043C\u0435\u0442\u0440\u043E\u0432 \u0438 dpi \u043B\u0438\u0441\u0442\u0430 \xAB\u0422\u0422_\u0421\u0442\u0430\u0442\u0438\u043A\u0430\xBB.",
  dooh: "\u041F\u0430\u043F\u043A\u0430 \u2014 \u0440\u0430\u0437\u043C\u0435\u0440 \u0440\u043E\u043B\u0438\u043A\u0430 \u0432 \u043F\u0438\u043A\u0441\u0435\u043B\u044F\u0445. \u0424\u0430\u0439\u043B: \u0440\u0430\u0437\u043C\u0435\u0440_\u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435_mp4. \u041F\u043B\u0430\u0433\u0438\u043D \u043F\u0438\u0448\u0435\u0442 \u043A\u0430\u0434\u0440, \u043D\u0435 MP4. \u0418\u0441\u0445\u043E\u0434\u043D\u0438\u043A \u0434\u0432\u0438\u0436\u0435\u043D\u0438\u044F \u2014 Master_KK-140day, \u0435\u0433\u043E \u0432 \u0440\u0435\u043F\u043E\u0437\u0438\u0442\u043E\u0440\u0438\u0439 \u043D\u0435 \u043A\u043B\u0430\u0434\u0451\u043C.",
  digital: "\u041F\u0430\u043F\u043A\u0430 \u2014 \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A. \u0424\u0430\u0439\u043B: \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A_\u0440\u0430\u0437\u043C\u0435\u0440. \u0420\u0430\u0437\u043C\u0435\u0440 \u2014 \u0433\u0430\u0431\u0430\u0440\u0438\u0442\u044B, \u043D\u0435 \u0432\u0435\u0441. \u0423 digital-\u0431\u0430\u043D\u043D\u0435\u0440\u0430 \u0438\u0437 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430 \u0443\u0431\u0440\u0430\u043D\u0430 \u043F\u0435\u0440\u0432\u0430\u044F \u0441\u0442\u0440\u043E\u043A\u0430 \xAB\u041E\u041E\u041E \xAB\u041E\u0417\u041E\u041D \u0411\u0410\u041D\u041A\xBB.",
  ai: "\u0420\u043E\u043B\u0438\u043A 9:16, 1080\xD71920, \u0434\u043E 10 \u0441 \u0438 50 \u041C\u0411, \u0441 \u0441\u0443\u0431\u0442\u0438\u0442\u0440\u0430\u043C\u0438 \u0438 \u0433\u043E\u043B\u043E\u0441\u043E\u043C. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u043D\u0435 \u0441\u0442\u0430\u0432\u0438\u043C. \u0421\u0446\u0435\u043D\u0430\u0440\u0438\u0439 \u043F\u0440\u043E \u0441\u0442\u0440\u0430\u0445\u043E\u0432\u043A\u0443 \u043E\u0442 \u043C\u043E\u0448\u0435\u043D\u043D\u0438\u0447\u0435\u0441\u0442\u0432\u0430, \u043D\u0435 \u043F\u0440\u043E 140 \u0434\u043D\u0435\u0439. \u041F\u043B\u0430\u0433\u0438\u043D \u043A\u043B\u0430\u0434\u0451\u0442 \u0440\u0430\u0441\u043A\u0430\u0434\u0440\u043E\u0432\u043A\u0443, MP4 \u0441\u043E\u0431\u0438\u0440\u0430\u0435\u0442 scripts/assemble-ai-film.mjs."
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
test("ooh names follow the static sheet", () => {
  const city = STARTER_FORMATS.find((format) => format.id === "ooh-cf-1200x1760");
  if (!city) throw new Error("no city format");
  eq(filesFor(city, "\u043A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430", ""), [
    { folder: "1200x1760", filename: "1200x1760_\u043A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F_\u043A\u0430\u0440\u0442\u0430_jpg.jpg", kind: "preview-jpg" },
    {
      folder: "1200x1760",
      filename: "1200x1760_\u043A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F_\u043A\u0430\u0440\u0442\u0430_tiff.tiff",
      kind: "print-tiff",
      note: "\u0422\u043E\u0442 \u0436\u0435 \u043A\u0430\u0434\u0440. Figma \u043E\u0442\u0434\u0430\u0451\u0442 JPG-\u043F\u0440\u0435\u0432\u044C\u044E, \u0432 \u0441\u0434\u0430\u0447\u0443 \u043A\u043B\u0430\u0434\u0451\u0442\u0441\u044F TIFF."
    }
  ]);
  eq(city.widthPx, mmToPx(1200, 72));
  eq(city.heightPx, mmToPx(1760, 72));
  eq(city.dpi, 72);
  eq(city.fileKind, "tiff");
});
test("dooh folder is the pixel size", () => {
  const screen = STARTER_FORMATS.find((format) => format.id === "dooh-dbb-1440x720-5");
  if (!screen) throw new Error("no dooh");
  const [file] = filesFor(screen, "\u043A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F-\u043A\u0430\u0440\u0442\u0430", "");
  eq(file.folder, "1440x720_5s");
  eq(file.filename, "1440x720_5s_\u043A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F-\u043A\u0430\u0440\u0442\u0430_mp4.mp4");
  if (!file.note || !file.note.includes("\u043D\u0435 \u044D\u043A\u0441\u043F\u043E\u0440\u0442\u0438\u0440\u0443\u0435\u0442 MP4")) throw new Error(file.note ?? "");
});
test("digital name is contractor and size, not weight", () => {
  const banner2 = STARTER_FORMATS.find((format) => format.id === "dig-prg-300x250");
  if (!banner2) throw new Error("no banner");
  const [file] = filesFor(banner2, "\u0447\u0442\u043E \u0443\u0433\u043E\u0434\u043D\u043E", "\u041C\u0430\u0441\u0442\u0435\u0440\u0441\u043A\u0430\u044F");
  eq(file.folder, "\u041C\u0430\u0441\u0442\u0435\u0440\u0441\u043A\u0430\u044F");
  eq(file.filename, "\u041C\u0430\u0441\u0442\u0435\u0440\u0441\u043A\u0430\u044F_300x250.jpg");
  eq(banner2.maxKb, 150);
});
test("ai file carries no disclaimer", () => {
  const ai = STARTER_FORMATS.find((format) => format.id === "ai-9x16");
  if (!ai) throw new Error("no ai");
  eq(ai.disclaimer, "omit");
  eq(ai.widthPx, 1080);
  eq(ai.heightPx, 1920);
  eq(ai.durationSec, 10);
  const [file] = filesFor(ai, "\u0440\u043E\u043B\u0438\u043A", "");
  if (!file.note || !file.note.includes("\u0411\u0435\u0437 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430")) throw new Error(file.note ?? "");
  if (!file.note.includes("\u043C\u043E\u0448\u0435\u043D\u043D\u0438\u0447\u0435\u0441\u0442\u0432")) throw new Error(file.note);
});
test("starter list follows the TT sheets", () => {
  const count = (channel) => STARTER_FORMATS.filter((format) => format.channel === channel).length;
  eq(count("ooh"), 8);
  eq(count("dooh"), 18);
  eq(count("digital"), 44);
  eq(count("ai"), 1);
  const ids = new Set(STARTER_FORMATS.map((format) => format.id));
  eq(ids.size, STARTER_FORMATS.length);
  if (STARTER_FORMATS.some((format) => format.widthMm === 5800)) throw new Error("row without dpi must stay out");
  const rent = STARTER_FORMATS.find((format) => format.id === "dig-rent-400x300");
  if (!rent || rent.disclaimer !== "omit") throw new Error("native rent disclaimer cell is a dash");
});
test("sanitize strips path characters", () => {
  eq(sanitizeFilePart(" a/b:c "), "abc");
});
test("disclaimer keeps the sheet wording", () => {
  const loose = DISCLAIMER.replace("\u0411\u0410\u041D\u041A\xBB", "\u0411\u0410\u041D\u041A\xBB  ");
  if (!disclaimerMatches(loose)) throw new Error("extra spaces should not change the legal text");
  if (disclaimerMatches(DISCLAIMER.replace("\u041E\u0417\u041E\u041D \u0411\u0410\u041D\u041A", "\u041E\u0437\u043E\u043D \u0411\u0430\u043D\u043A"))) throw new Error("case should matter");
  if (!DISCLAIMER.includes("01.08.2026") || !DISCLAIMER.includes("140 \u0434\u043D\u0435\u0439") || !DISCLAIMER.includes("\u0438\u0437\u043C\u0435\u043D\u0435\u043D")) {
    throw new Error("offer facts missing");
  }
  const digital = disclaimerText("digital");
  if (digital.startsWith("\u041E\u041E\u041E \xAB\u041E\u0417\u041E\u041D \u0411\u0410\u041D\u041A\xBB")) throw new Error("digital drops the first line");
  if (!disclaimerMatches(digital, "digital")) throw new Error("digital text should match its own channel");
  if (disclaimerMatches(digital, "ooh")) throw new Error("ooh still needs the entity line");
  const ranges = legalBoldRanges(DISCLAIMER);
  const hit = ranges.some((range) => DISCLAIMER.slice(range.start, range.end) === "140 \u0434\u043D\u0435\u0439");
  if (!hit) throw new Error("140 \u0434\u043D\u0435\u0439 should be bold");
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
  eq(roleFromName("\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430"), "headline");
  eq(roleFromName("ozon_bank_line"), "logo");
  eq(roleFromName("Logo"), "logo");
  eq(roleFromName("ic_m_multicolor_heart_filled"), "logo");
  eq(roleFromName("KV"), "visual");
  eq(roleFromName("140 1"), "visual");
  eq(roleFromName("140 1.png"), "visual");
  eq(roleOf("Rectangle 4253065", { x: 0, y: 0, w: 1920, h: 1080 }, { w: 1920, h: 1080 }, "RECTANGLE", false), "bg");
  eq(roleOf("Rectangle 12", { x: 40, y: 40, w: 80, h: 80 }, { w: 1920, h: 1080 }, "RECTANGLE", false), null);
});
test("grid plan keeps logo, text and disclaimer inside the frame and apart", () => {
  eq(aspectOf(728, 90), "strip");
  eq(aspectOf(160, 600), "skyscraper");
  eq(aspectOf(1920, 1080), "landscape");
  eq(aspectOf(1080, 1920), "portrait");
  eq(aspectOf(1080, 1080), "square");
  eq(compositionOf(728, 90), "row");
  eq(compositionOf(1440, 720), "split");
  eq(compositionOf(600, 600), "stack");
  eq(compositionOf(3402, 4989), "stack");
  eq(compositionOf(120, 600), "stack");
  const sizes = [
    [3402, 4989, 0],
    [600, 600, 0],
    [1080, 1350, 0],
    [300, 250, 12],
    [728, 90, 0],
    [1200, 120, 0],
    [120, 600, 0],
    [1440, 720, 20],
    [17008, 8504, 120],
    [240, 400, 0],
    [2160, 3840, 0]
  ];
  const inside = (box, w, h) => box.x >= -0.5 && box.y >= -0.5 && box.x + box.w <= w + 0.5 && box.y + box.h <= h + 0.5;
  const apart = (a, b) => a.x + a.w <= b.x + 0.5 || b.x + b.w <= a.x + 0.5 || a.y + a.h <= b.y + 0.5 || b.y + b.h <= a.y + 0.5;
  for (const [w, h, safe] of sizes) {
    for (const legal of [true, false]) {
      const plan = planFrame({ width: w, height: h, safePx: safe, logoAspect: 6.5, stackedLogo: false, ageW: w * 0.05, ageH: h * 0.03, legal });
      const label = `${w}x${h}`;
      if (!inside(plan.logo, w, h) || !inside(plan.text, w, h)) throw new Error(`${label} logo/text out of frame`);
      if (plan.logo.x < safe || plan.margin < safe) throw new Error(`${label} logo inside safe field`);
      if (Math.abs(plan.logo.x - plan.margin) > 0.5) throw new Error(`${label} logo sits on the left margin`);
      if (!apart(plan.logo, plan.text)) throw new Error(`${label} text runs into the logo`);
      if (legal) {
        if (!plan.legal) throw new Error(`${label} needs disclaimer`);
        const band = { x: plan.legal.x, y: plan.legal.fixedY ?? plan.legal.bottom - plan.legal.minH, w: plan.legal.w, h: plan.legal.fixedH ?? plan.legal.minH };
        if (!inside(band, w, h)) throw new Error(`${label} disclaimer out of frame`);
        if (band.w * band.h < w * h * 0.05 - 1) throw new Error(`${label} disclaimer under 5%`);
        if (!apart(band, plan.logo)) throw new Error(`${label} disclaimer runs into the logo`);
        if (plan.composition === "row" && !apart(band, plan.text)) throw new Error(`${label} disclaimer runs into the text`);
      } else if (plan.legal) {
        throw new Error(`${label} should drop disclaimer`);
      }
      const { zone } = visualZone(plan, w, h, plan.text.y + plan.text.h * 0.5, plan.text.x + plan.text.w, legal ? h - plan.margin - 40 : null, plan.legal ? plan.legal.x + plan.legal.w : null, plan.age.y + h * 0.03);
      if (!inside(zone, w, h) || zone.w < 1 || zone.h < 1) throw new Error(`${label} visual zone ${JSON.stringify(zone)}`);
    }
  }
  const limits = typeLimits(3402, 4989);
  if (limits.headline.max < 300) throw new Error("ooh headline must stay large");
  if (limits.disclaimer.max >= limits.subhead.min * 2) throw new Error("disclaimer stays small");
});
test("KV keeps the master's bleed: edge-cut sides stay on the frame edge", () => {
  const seen = { x: 0, y: 226, w: 1080, h: 1694 };
  const bleed = { l: true, r: true, t: false, b: true };
  const zone = { x: 60, y: 1400, w: 3282, h: 3400 };
  const fit = placeVisual(seen, bleed, zone, { l: true, r: true, t: false, b: true }, 3402, 4989);
  if (fit.clip.x !== 0 || fit.clip.x + fit.clip.w !== 3402 || fit.clip.y + fit.clip.h !== 4989) throw new Error(JSON.stringify(fit.clip));
  if (fit.clip.y !== 1400) throw new Error("KV must not climb over the text");
  if (seen.w * fit.k < 3402 * 0.6) throw new Error(`KV too small: ${seen.w * fit.k}`);
  const strip = placeVisual({ x: 514, y: 0, w: 1406, h: 1080 }, { l: false, r: true, t: true, b: true }, { x: 560, y: 7, w: 160, h: 76 }, { l: false, r: true, t: true, b: true }, 728, 90);
  if (strip.clip.x !== 560 || strip.clip.x + strip.clip.w !== 728 || strip.clip.y !== 0 || strip.clip.h !== 90) throw new Error(JSON.stringify(strip.clip));
  if (strip.x < 560 - 0.01) throw new Error("KV leaks over the disclaimer");
  const plain = placeVisual({ x: 0, y: 0, w: 100, h: 100 }, { l: false, r: false, t: false, b: false }, { x: 10, y: 10, w: 200, h: 100 }, { l: true, r: true, t: true, b: true }, 300, 300);
  eq([plain.k, plain.x, plain.y], [1, 60, 10]);
});
test("layout helpers", () => {
  const shifted = shiftLogoBlock(
    [{ x: 300, y: 10, w: 200, h: 40 }, { x: 510, y: 12, w: 40, h: 36 }],
    1e3,
    500,
    8
  );
  eq(shifted[0].x, 40);
  eq(shifted[1].x, 250);
  if (shifted[0].y < 40) throw new Error("logo must clear its own height");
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
  if (isPlate({ name: "140 1", type: "RECTANGLE", w: 1400, h: 900, hasImage: true, ...frame })) {
    throw new Error("flattened 140 must stay a live visual");
  }
  if (isPlate({ name: "KV", type: "GROUP", w: 1600, h: 1e3, hasImage: true, ...frame })) {
    throw new Error("KV group must stay a live visual");
  }
  if (isPlate({ name: "ozon_bank_line", type: "VECTOR", w: 400, h: 80, hasImage: false, ...frame })) {
    throw new Error("logo line is live");
  }
  if (!isPlate({ name: "Rectangle 4253065", type: "RECTANGLE", x: 0, y: 0, w: 1920, h: 1080, hasImage: false, ...frame })) {
    throw new Error("full-bleed rectangle is the background plate");
  }
  if (shouldStretch({ name: "140 1", type: "RECTANGLE", x: 0, y: 0, w: 1920, h: 1080, hasImage: true, ...frame })) {
    throw new Error("140 image must not be stretched");
  }
  if (!shouldStretch({ name: "Rectangle 4253065", type: "RECTANGLE", x: 0, y: 0, w: 1920, h: 1080, hasImage: false, ...frame })) {
    throw new Error("background rectangle can fill the frame");
  }
});
test("top-left layer stays leading and inside the inset", () => {
  const placed = placeLayer({ x: 10, y: 20, w: 200, h: 80 }, 1920, 1080, 1200, 628, true, 24);
  if (placed.x < 24 || placed.y < 24) throw new Error(JSON.stringify(placed));
  if (placed.x > 400 || placed.y > 300) throw new Error("drifted from the leading edge");
  const trailing = placeLayer({ x: 1600, y: 40, w: 240, h: 100 }, 1920, 1080, 1200, 628, true, 16);
  if (trailing.x < 500) throw new Error(JSON.stringify(trailing));
});
test("contractor masters are KV_Trail and KV_Trail1, slides are refused", () => {
  eq(contractorMasterKind("KV_Trail"), "horizontal");
  eq(contractorMasterKind("KV_Trail1"), "vertical");
  eq(contractorMasterKind("KV_Trail 1920"), "horizontal");
  if (contractorMasterKind("KV_Trail1") === "horizontal") throw new Error("vertical name must win");
  if (isLayoutDiagram("KV_Trail")) throw new Error("master is not a diagram");
  for (const name of ["Slide 16:9 - 78", "Slide 16:9 - 86", "Slide 16:9 - 87"]) {
    if (!isLayoutDiagram(name)) throw new Error(name);
  }
  const refusal = diagramRefusal("Slide 16:9 - 78");
  if (!refusal.includes("\u0441\u0445\u0435\u043C\u0430 \u0441\u0435\u0442\u043A\u0438") || !refusal.includes("KV_Trail") || !refusal.includes("KV_Trail1")) {
    throw new Error(refusal);
  }
  if (!isFallbackMasterName("\u041C\u0430\u0441\u0442\u0435\u0440 \u2014 \u043A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430")) throw new Error("old template is a fallback");
  if (!isFallbackMasterName("\u0427\u0435\u0440\u043D\u043E\u0432\u0438\u043A \u2014 \u043D\u0435 KV_Trail")) throw new Error("draft is a fallback");
  if (isFallbackMasterName("KV_Trail")) throw new Error("real master is not a draft");
  const wide = { name: "KV_Trail", width: 1920, height: 1080 };
  const tall = { name: "KV_Trail1", width: 1080, height: 1920 };
  const small = { name: "KV_Trail", width: 100, height: 50 };
  eq(chooseContractorMasters([wide, tall, small, { name: "Slide 16:9 - 78", width: 1920, height: 1080 }]).map((item) => item.name), ["KV_Trail", "KV_Trail1"]);
  eq(chooseContractorMasters([wide, small], /* @__PURE__ */ new Set([small]))[0], small);
});
test("same aspect keeps the master, other aspects use the grid", () => {
  if (needsReflow(1920, 1080, 1280, 720)) throw new Error("16:9 stays on KV_Trail");
  if (needsReflow(1080, 1920, 2160, 3840)) throw new Error("9:16 stays on KV_Trail1");
  if (!needsReflow(1920, 1080, 1440, 720)) throw new Error("2:1 is rebuilt, not stretched");
  if (!needsReflow(1080, 1920, 3402, 4989)) throw new Error("citylight is rebuilt from KV_Trail1");
  if (!needsReflow(1920, 1080, 728, 90)) throw new Error("strip follows the layout diagram");
  const zone = { x: 100, y: 40, w: 200, h: 200 };
  const fitted = fitCluster([{ x: 0, y: 0, w: 800, h: 400 }], zone, "center");
  if (Math.abs(fitted[0].k - 0.25) > 1e-9) throw new Error(String(fitted[0].k));
  const width = 800 * fitted[0].k;
  const height = 400 * fitted[0].k;
  if (fitted[0].x < zone.x - 0.01 || fitted[0].y < zone.y - 0.01) throw new Error(JSON.stringify(fitted));
  if (fitted[0].x + width > zone.x + zone.w + 0.01 || fitted[0].y + height > zone.y + zone.h + 0.01) {
    throw new Error(JSON.stringify(fitted));
  }
  const pair = fitCluster(
    [{ x: 10, y: 10, w: 100, h: 40 }, { x: 30, y: 60, w: 40, h: 20 }],
    { x: 0, y: 0, w: 50, h: 50 },
    "start"
  );
  if (pair[0].k !== pair[1].k) throw new Error("140 must scale uniformly");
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
test("ai storyboard follows the fraud-insurance script and stays within 10s", () => {
  eq(AI_FILM.shots.length, 5);
  eq(AI_FILM.width, 1080);
  eq(AI_FILM.height, 1920);
  const total = totalDurationSec();
  if (total > AI_FILM.maxSec) throw new Error(String(total));
  eq(total, 9.8);
  eq(AI_FILM.cues.map((cue) => cue.text), [
    "\u041F\u0440\u0438\u044F\u0442\u043D\u043E \u043E\u0442\u043A\u043B\u0430\u0434\u044B\u0432\u0430\u0442\u044C \u0434\u0435\u043D\u044C\u0433\u0438 \u043D\u0430 \u043F\u043B\u0430\u043D\u044B \u0438 \u043C\u0435\u0447\u0442\u044B.",
    "\u0410 \u0435\u0449\u0451 \u043F\u0440\u0438\u044F\u0442\u043D\u043E \u0437\u043D\u0430\u0442\u044C, \u0447\u0442\u043E \u0434\u0435\u043D\u044C\u0433\u0438 \u043F\u043E\u0434 \u0437\u0430\u0449\u0438\u0442\u043E\u0439 \u043E\u0442 \u043C\u043E\u0448\u0435\u043D\u043D\u0438\u043A\u043E\u0432.",
    "\u0412 \u044D\u0442\u043E\u043C \u043F\u043E\u043C\u043E\u0436\u0435\u0442 \u0441\u0442\u0440\u0430\u0445\u043E\u0432\u043A\u0430 \u0432 \u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0438 Ozon \u0411\u0430\u043D\u043A\u0430.",
    "\u0410 \u043F\u0430\u043B\u043E\u0447\u043A\u0430 \u2014 \u044D\u0442\u043E \u0442\u0430\u043A, \u0434\u043B\u044F \u043A\u0440\u0430\u0441\u043E\u0442\u044B."
  ]);
  eq(AI_FILM.shots[0].action, "\u0414\u0435\u0432\u0443\u0448\u043A\u0430 \u0441\u0438\u0434\u0438\u0442 \u0432 \u0443\u044E\u0442\u043D\u043E\u043C \u0434\u043E\u043C\u0435 \u0438 \u0441\u0442\u0440\u043E\u0438\u0442 \u0433\u043E\u0440\u043E\u0447\u043A\u0443 \u0438\u0437 \u0431\u0443\u043C\u0430\u0436\u043D\u044B\u0445 \u043A\u0443\u043F\u044E\u0440.");
  eq(AI_FILM.shots[3].action, "\u041E \u043A\u0443\u043F\u043E\u043B \u0440\u0430\u0437\u0431\u0438\u0432\u0430\u044E\u0442\u0441\u044F \u043C\u043E\u043B\u043D\u0438\u0438, \u0437\u0432\u043E\u043D\u043A\u0438 \u0438 \u0441\u043E\u043E\u0431\u0449\u0435\u043D\u0438\u044F.");
  const spoken = voiceoverText();
  if (spoken.includes("140") || spoken.includes("\u041E\u0426\u0415\u041D\u0418\u0412\u0410\u0419\u0422\u0415")) throw new Error(spoken);
  const ai = STARTER_FORMATS.find((format) => format.id === "ai-9x16");
  if (!ai) throw new Error("no ai");
  const [file] = filesFor(ai, "\u0440\u043E\u043B\u0438\u043A", "");
  eq(file.filename, "1080x1920_\u0440\u043E\u043B\u0438\u043A_mp4.mp4");
  const stem = file.filename.replace(/\.[^.]+$/, "");
  eq(shotFrameName(stem, AI_FILM.shots[0]), "1080x1920_\u0440\u043E\u043B\u0438\u043A_mp4_01_2.6s");
  eq(shotFrameName(stem, AI_FILM.shots[4]), "1080x1920_\u0440\u043E\u043B\u0438\u043A_mp4_05_1.8s");
  const srt = toSrt();
  if (!srt.includes("00:00:00,200 --> 00:00:02,600")) throw new Error(srt);
  if (!srt.includes("00:00:08,100 --> 00:00:09,700")) throw new Error(srt);
});
test("ai cues are readable at a natural pace and fit the film", () => {
  let last = 0;
  for (const cue of AI_FILM.cues) {
    if (cue.startSec < last) throw new Error(`overlap at ${cue.text}`);
    if (cue.endSec > totalDurationSec()) throw new Error(`past the end: ${cue.text}`);
    if (wordsPerSecond(cue) > 4) throw new Error(`too fast: ${cue.text} ${wordsPerSecond(cue)}`);
    last = cue.endSec;
  }
  if (AI_FILM.logoFromSec > totalDurationSec() - 1) throw new Error("logo shows for less than a second");
});
test("ai shots alternate angles, keep one heroine and never ask the model for a logo", () => {
  const angles = new Set(AI_FILM.shots.map((shot) => shot.angle));
  eq(angles.size, AI_FILM.shots.length);
  for (const shot of AI_FILM.shots) {
    if (shot.durationSec > 3) throw new Error(`shot ${shot.index} holds too long`);
    const prompt = fullPrompt(shot);
    if (!prompt.includes(AI_FILM.character)) throw new Error("character anchor missing");
    if (!prompt.includes("#005AFF")) throw new Error("brand blue missing");
    if (/logo/i.test(shot.prompt) && !/for the logo/i.test(shot.prompt)) throw new Error(`shot ${shot.index} asks for a logo`);
    if (/dark|neon/i.test(shot.prompt)) throw new Error(`shot ${shot.index} is dark`);
  }
  if (!/neon/.test(AI_FILM.negative) || !/logos/.test(AI_FILM.negative)) throw new Error(AI_FILM.negative);
  eq(shotSubtitle(AI_FILM.shots[0]), "\u041F\u0440\u0438\u044F\u0442\u043D\u043E \u043E\u0442\u043A\u043B\u0430\u0434\u044B\u0432\u0430\u0442\u044C \u0434\u0435\u043D\u044C\u0433\u0438 \u043D\u0430 \u043F\u043B\u0430\u043D\u044B \u0438 \u043C\u0435\u0447\u0442\u044B.");
  eq(shotSubtitle(AI_FILM.shots[4]), "\u0410 \u043F\u0430\u043B\u043E\u0447\u043A\u0430 \u2014 \u044D\u0442\u043E \u0442\u0430\u043A, \u0434\u043B\u044F \u043A\u0440\u0430\u0441\u043E\u0442\u044B.");
});
if (failed > 0) throw new Error(`${failed} failed`);
