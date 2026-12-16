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
  return { x: layer.x ?? 0, y: layer.y ?? 0, w: layer.w, h: layer.h };
}

// src/shared/brand.ts
var OFFER_TITLE = "\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430 \u0441 \u043B\u044C\u0433\u043E\u0442\u043D\u044B\u043C \u043F\u0435\u0440\u0438\u043E\u0434\u043E\u043C";
var DISCLAIMER_ENTITY = "\u041E\u041E\u041E \xAB\u041E\u0417\u041E\u041D \u0411\u0410\u041D\u041A\xBB";
var DISCLAIMER_WARNING = "\u041E\u0426\u0415\u041D\u0418\u0412\u0410\u0419\u0422\u0415 \u0421\u0412\u041E\u0418 \u0424\u0418\u041D\u0410\u041D\u0421\u041E\u0412\u042B\u0415 \u0412\u041E\u0417\u041C\u041E\u0416\u041D\u041E\u0421\u0422\u0418 \u0418 \u0420\u0418\u0421\u041A\u0418.";
var DISCLAIMER_BODY = "\u041B\u044C\u0433\u043E\u0442\u043D\u044B\u0439 \u043F\u0435\u0440\u0438\u043E\u0434 \u0434\u043E 140 \u0434\u043D\u0435\u0439 \u043F\u0440\u0435\u0434\u043E\u0441\u0442\u0430\u0432\u043B\u044F\u0435\u0442\u0441\u044F \u0417\u0430\u0435\u043C\u0449\u0438\u043A\u0443 \u043D\u0430 \u043F\u043E\u043A\u0443\u043F\u043A\u0438 \u0442\u043E\u0432\u0430\u0440\u043E\u0432 \u043D\u0430 Ozon \u043F\u0440\u0438 \u043D\u0430\u043B\u0438\u0447\u0438\u0438 \u0441\u043E\u043E\u0442\u0432\u0435\u0442\u0441\u0442\u0432\u0443\u044E\u0449\u0435\u0439 \u0438\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u043E\u043D\u043D\u043E\u0439 \u043F\u043B\u0430\u0448\u043A\u0438 \u0438 \u043F\u0440\u0438 \u0432\u044B\u043F\u043E\u043B\u043D\u0435\u043D\u0438\u0438 \u0417\u0430\u0435\u043C\u0449\u0438\u043A\u043E\u043C \u0443\u0441\u043B\u043E\u0432\u0438\u0439, \u043E\u043F\u0440\u0435\u0434\u0435\u043B\u0435\u043D\u043D\u044B\u0445 \u0432 \u041E\u0431\u0449\u0438\u0445 \u0443\u0441\u043B\u043E\u0432\u0438\u044F\u0445 \u043F\u043E\u0442\u0440\u0435\u0431\u0438\u0442\u0435\u043B\u044C\u0441\u043A\u043E\u0433\u043E \u043A\u0440\u0435\u0434\u0438\u0442\u0430 \xAB\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F Ozon \u041A\u0430\u0440\u0442\u0430\xBB. \u041F\u043E\u0442\u0440\u0435\u0431\u0438\u0442\u0435\u043B\u044C\u0441\u043A\u0438\u0439 \u043A\u0440\u0435\u0434\u0438\u0442 \xAB\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F Ozon \u041A\u0430\u0440\u0442\u0430\xBB \u043F\u0440\u0435\u0434\u043E\u0441\u0442\u0430\u0432\u043B\u044F\u0435\u0442 \u041E\u041E\u041E \xAB\u041E\u0417\u041E\u041D \u0411\u0430\u043D\u043A\xBB. \u0418\u043D\u0444\u043E\u0440\u043C\u0430\u0446\u0438\u044F \u0434\u0435\u0439\u0441\u0442\u0432\u0438\u0442\u0435\u043B\u044C\u043D\u0430 \u043D\u0430 01.08.2026 \u0438 \u043C\u043E\u0436\u0435\u0442 \u0431\u044B\u0442\u044C \u0438\u0437\u043C\u0435\u043D\u0435\u043D.";
var DISCLAIMER = [DISCLAIMER_ENTITY, DISCLAIMER_WARNING, DISCLAIMER_BODY].join("\n");
var DISCLAIMER_MIN_AREA = 0.05;
var LEGAL_INK = "#FFFFFF";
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
  const pad = typeof inset === "number" ? { top: inset, right: inset, bottom: inset, left: inset } : inset;
  return box.x < pad.left - tolerance || box.y < pad.top - tolerance || box.x + box.w > frame.w - pad.right + tolerance || box.y + box.h > frame.h - pad.bottom + tolerance;
}
function expectsAgeMark(spec) {
  return spec.ageMark ?? spec.channel !== "ai";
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
var SLOT_LABEL = {
  logo: "\u041B\u043E\u0433\u043E\u0442\u0438\u043F",
  headline: "\u0417\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A",
  subhead: "\u041F\u043E\u0434\u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A",
  visual: "\u0412\u0438\u0437\u0443\u0430\u043B",
  cta: "\u041A\u043D\u043E\u043F\u043A\u0430",
  disclaimer: "\u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440",
  age: "18+"
};
function slotLabel(slot) {
  return SLOT_LABEL[slot] ?? slot;
}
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
  return { ...block, x, y, w, h };
}
function pushOut(mover, obstacle, frameW, frameH) {
  const next = { ...mover };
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
      fitted = fitInside({ ...fitted, w: Math.max(4, fitted.w * 0.85), h: Math.max(4, fitted.h * 0.85) }, clearRoom(other, frameW, frameH));
    }
    return visualIsA ? { a: fitted, b: other } : { a: other, b: fitted };
  }
  const moveA = (MOVE_RANK[a.slot] ?? 4) >= (MOVE_RANK[b.slot] ?? 4);
  const mover = moveA ? a : b;
  const obstacle = moveA ? b : a;
  let pushed = fitInside(pushOut(mover, obstacle, frameW, frameH), regionFor(mover, frameW, frameH, pad));
  if (blockingOverlap(pushed, obstacle)) {
    const shrunk = {
      ...pushed,
      w: Math.max(4, pushed.w * 0.85),
      h: Math.max(4, pushed.h * 0.85)
    };
    pushed = fitInside(pushOut(shrunk, obstacle, frameW, frameH), regionFor(shrunk, frameW, frameH, pad));
  }
  return moveA ? { a: pushed, b } : { a, b: pushed };
}
function ageSitsOnLegal(ageY, ageH, legalY) {
  return ageY + ageH >= legalY - 8;
}
function isStripFrame(frameW, frameH) {
  const ratio = frameW / Math.max(1, frameH);
  return frameH <= 120 || frameH <= 250 && ratio >= 4;
}
function placeBadge(block, obstacles, frameW, frameH) {
  const logo = obstacles.find((item) => item.slot === "logo");
  const legal = obstacles.find((item) => item.slot === "disclaimer");
  const art = obstacles.filter((item) => item.slot === "visual" || item.slot === "headline");
  const gap = Math.max(4, Math.round((logo?.h ?? 8) * 0.35));
  const fits = (spot) => spot.x >= -0.5 && spot.y >= -0.5 && spot.x + spot.w <= frameW + 0.5 && spot.y + spot.h <= frameH + 0.5 && art.every((item) => !intersects(spot, item)) && (!legal || !intersects(spot, legal)) && (!logo || !intersects(spot, logo));
  if (logo) {
    const wideStrip = isStripFrame(frameW, frameH) && frameW / Math.max(1, frameH) >= 6;
    const beside = {
      ...block,
      x: logo.x + logo.w + gap,
      y: logo.y + Math.max(0, (logo.h - block.h) / 2)
    };
    const under = {
      ...block,
      x: logo.x,
      y: logo.y + logo.h + Math.max(2, Math.round(gap * 0.4))
    };
    if (!wideStrip && fits(beside)) return beside;
    if (fits(under)) return under;
    if (fits(beside)) return beside;
  }
  return fitInside(block, frameBox(frameW, frameH));
}
function settleBlocks(blocks, frameW, frameH, pad) {
  const room = artRoomFor(blocks, frameW, frameH, pad);
  const next = blocks.map((block) => block.slot === "visual" ? fitInside({ ...block }, room) : fitInside({ ...block }, regionFor(block, frameW, frameH, pad)));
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
var SAFE_CONTENT = /* @__PURE__ */ new Set(["logo", "headline", "subhead", "cta"]);
function geometryRemarks(blocks, frameW, frameH, pad, disclaimerRequired) {
  const issues = [];
  for (const block of blocks) {
    if (block.slot === "disclaimer") {
      if (block.x < -1 || block.y < -1 || block.x + block.w > frameW + 1 || block.y + block.h > frameH + 1) {
        issues.push("\u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u0432\u044B\u0445\u043E\u0434\u0438\u0442 \u0437\u0430 \u043A\u0440\u0430\u0439 \u043A\u0430\u0434\u0440\u0430");
      }
    } else if ((block.slot === "visual" || block.slot === "age") && (block.x < -1 || block.y < -1 || block.x + block.w > frameW + 1 || block.y + block.h > frameH + 1)) {
      issues.push(`\xAB${slotLabel(block.slot)}\xBB \u0432\u044B\u0445\u043E\u0434\u0438\u0442 \u0437\u0430 \u043A\u0440\u0430\u0439 \u043A\u0430\u0434\u0440\u0430`);
    } else if (SAFE_CONTENT.has(block.slot) && outsideSafe(block, { w: frameW, h: frameH }, pad)) {
      issues.push(`\xAB${slotLabel(block.slot)}\xBB \u0432\u044B\u0445\u043E\u0434\u0438\u0442 \u0437\u0430 \u043E\u0445\u0440\u0430\u043D\u043D\u043E\u0435 \u043F\u043E\u043B\u0435`);
    }
  }
  if (disclaimerRequired) {
    const bar = blocks.find((block) => block.slot === "disclaimer");
    if (!bar) issues.push("\u041D\u0435\u0442 \u043E\u0431\u044F\u0437\u0430\u0442\u0435\u043B\u044C\u043D\u043E\u0433\u043E \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430");
    else if (bar.w * bar.h < frameW * frameH * 0.05 - 1) issues.push("\u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u0437\u0430\u043D\u0438\u043C\u0430\u0435\u0442 \u043C\u0435\u043D\u044C\u0448\u0435 5% \u043F\u043B\u043E\u0449\u0430\u0434\u0438 \u043A\u0430\u0434\u0440\u0430");
  }
  for (let i = 0; i < blocks.length; i += 1) {
    for (let j = i + 1; j < blocks.length; j += 1) {
      if (!blockingOverlap(blocks[i], blocks[j])) continue;
      issues.push(`\xAB${slotLabel(blocks[i].slot)}\xBB \u043D\u0430\u0435\u0437\u0436\u0430\u0435\u0442 \u043D\u0430 \xAB${slotLabel(blocks[j].slot)}\xBB`);
    }
  }
  return issues;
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
function fillCluster(items, zone) {
  if (items.length === 0 || zone.w <= 0 || zone.h <= 0) {
    return items.map((item) => ({ k: 1, x: item.x, y: item.y }));
  }
  const minX = Math.min(...items.map((item) => item.x));
  const minY = Math.min(...items.map((item) => item.y));
  const maxX = Math.max(...items.map((item) => item.x + item.w));
  const maxY = Math.max(...items.map((item) => item.y + item.h));
  const blockW = Math.max(1, maxX - minX);
  const blockH = Math.max(1, maxY - minY);
  const k = Math.max(zone.w / blockW, zone.h / blockH);
  const usedW = blockW * k;
  const usedH = blockH * k;
  const originX = zone.x + (zone.w - usedW) / 2;
  const originY = zone.y + (zone.h - usedH) / 2;
  return items.map((item) => ({
    k,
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
  const safeX = typeof safePx === "number" ? safePx : safePx.x;
  const safeY = typeof safePx === "number" ? safePx : safePx.y;
  const primary = boxes.reduce((best, box) => box.w * box.h > best.w * best.h ? box : best);
  const mark = edgeMarginPx(primary.h, primary.h > primary.w);
  const insetX = Math.max(0, safeX, mark);
  const insetY = Math.max(0, safeY, mark);
  const minX = Math.min(...boxes.map((box) => box.x));
  const minY = Math.min(...boxes.map((box) => box.y));
  const maxR = Math.max(...boxes.map((box) => box.x + box.w));
  const maxB = Math.max(...boxes.map((box) => box.y + box.h));
  let dx = insetX - minX;
  if (maxR + dx > frameW) dx -= maxR + dx - frameW;
  if (minX + dx < 0) dx = -minX;
  let dy = minY < insetY ? insetY - minY : 0;
  if (maxB + dy > frameH) dy -= maxB + dy - frameH;
  if (minY + dy < 0) dy = -minY;
  return boxes.map((box) => ({ x: box.x + dx, y: box.y + dy }));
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
  const custom = [format.safeTopPx, format.safeRightPx, format.safeBottomPx, format.safeLeftPx].some((value) => value != null);
  if (!custom) return uniformInset(width, height, format.safePx);
  return {
    top: Math.max(0, format.safeTopPx ?? 0),
    right: Math.max(0, format.safeRightPx ?? 0),
    bottom: Math.max(0, format.safeBottomPx ?? 0),
    left: Math.max(0, format.safeLeftPx ?? 0)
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
function disclaimerTextAnchor(frameH, box, textH) {
  const glyphH = Math.max(0, Math.min(Math.max(0, textH), Math.max(0, box.h)));
  const textY = box.y + Math.max(0, box.h - glyphH);
  return {
    align: DISCLAIMER_TEXT_ALIGN,
    textY,
    gapUnderLastLine: frameH - (textY + glyphH)
  };
}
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
function fittedLegalFont(chars, width, bandH, preferred) {
  if (chars <= 0 || width <= 0 || bandH <= 0) return Math.max(6, preferred);
  if (legalTextHeight(chars, preferred, width) <= bandH + 0.5) return preferred;
  let lo = 6;
  let hi = Math.max(6, preferred);
  for (let step = 0; step < 24 && hi - lo > 0.4; step += 1) {
    const mid = (lo + hi) / 2;
    if (legalTextHeight(chars, mid, width) <= bandH + 0.5) lo = mid;
    else hi = mid;
  }
  return Math.max(6, Math.floor(lo * 2) / 2);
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
function headlineFits(text, width, height, fontPx) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0 || !(width > 0) || !(height > 0) || !(fontPx > 0)) return false;
  const charW = fontPx * HEADLINE_CHAR_EM;
  let lines = 1;
  let used = 0;
  for (const word of words) {
    const wordW = word.length * charW;
    if (wordW > width + 0.5) return false;
    if (used > 0 && used + charW + wordW > width + 0.5) {
      lines += 1;
      used = wordW;
    } else {
      used += (used > 0 ? charW : 0) + wordW;
    }
  }
  return lines * fontPx * 1.1 <= height + 0.5;
}
function headlineColumnFont(text, width, minPx, maxPx) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const longest = words.reduce((best, word) => Math.max(best, word.length), 1);
  const fit = Math.floor((Math.max(0, width) + 0.5) / Math.max(0.1, longest * HEADLINE_CHAR_EM));
  return Math.max(1, minPx, Math.min(maxPx, fit));
}
function layoutPlan(input, statedLegalPx, composition) {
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
  const pad = input.insets ?? { top: safe, right: safe, bottom: safe, left: safe };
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
  const need = (zoneW) => legalTextHeight(input.legalChars ?? 0, input.legalFontPx ?? 0, zoneW);
  if (composition === "row") {
    const edge = Math.round(pad.bottom);
    const rowEdge = Math.max(edge, Math.round(Math.min(8, H * 0.04)));
    const rowType = typeLimits(W, H, "row");
    const readable = input.legalFontPx && input.legalFontPx > 0 ? input.legalFontPx : (input.legalChars ?? 0) > 0 ? rowType.disclaimer.min : 0;
    const fullW = Math.max(8, W - rowEdge * 2);
    const measure = (zoneW, font) => legalTextHeight(input.legalChars ?? 0, font, zoneW);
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
    const textNeed = input.legal ? legalTextHeight(input.legalChars ?? 0, stated, fullW) : 0;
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
  const W = Math.max(1, input.width);
  const H = Math.max(1, input.height);
  const legalH = plan.legal ? plan.legal.fixedH ?? plan.legal.minH : 0;
  const legalY = plan.legal ? plan.legal.fixedY ?? Math.max(0, plan.legal.bottom - legalH) : H;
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
        const plan = layoutPlan({ ...input, headlineH, columnShare }, statedLegalPx, mode);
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
  return { ...metrics, composition: plan.composition };
}
function extendToEdges(zone, bleed, obstacles, width, height, gap) {
  let left = zone.x;
  let top = zone.y;
  let right = zone.x + zone.w;
  let bottom = zone.y + zone.h;
  const spansY = (box) => box.y < bottom && box.y + box.h > top;
  const spansX = (box) => box.x < right && box.x + box.w > left;
  if (bleed.l) {
    const stop = obstacles.filter((box) => spansY(box) && box.x + box.w <= left + 0.5).map((box) => box.x + box.w + gap);
    left = Math.max(0, ...stop);
  }
  if (bleed.r) {
    const stop = obstacles.filter((box) => spansY(box) && box.x >= right - 0.5).map((box) => box.x - gap);
    right = Math.min(width, ...stop);
  }
  if (bleed.t) {
    const stop = obstacles.filter((box) => spansX(box) && box.y + box.h <= top + 0.5).map((box) => box.y + box.h + gap);
    top = Math.max(0, ...stop);
  }
  if (bleed.b) {
    const stop = obstacles.filter((box) => spansX(box) && box.y >= bottom - 0.5).map((box) => box.y - gap);
    bottom = Math.min(height, ...stop);
  }
  left = Math.min(left, zone.x);
  top = Math.min(top, zone.y);
  right = Math.max(right, zone.x + zone.w);
  bottom = Math.max(bottom, zone.y + zone.h);
  return { x: left, y: top, w: Math.max(1, right - left), h: Math.max(1, bottom - top) };
}
function visualZone(plan, width, height, textBottom, _textRight, legalTop, legalRight, topRightBottom) {
  const { margin, gap } = plan;
  const marginRight = plan.marginRight ?? margin;
  const marginBottom = plan.marginBottom ?? margin;
  if (plan.composition === "row") {
    const inset = Math.max(4, Math.round(Math.min(8, height * 0.07)));
    const right = Math.min(plan.logo.x, plan.text.x) - Math.min(gap, inset);
    const bottom2 = height - Math.min(inset, marginBottom);
    return {
      zone: { x: inset, y: inset, w: Math.max(1, right - inset), h: Math.max(1, bottom2 - inset - 2) },
      open: { l: false, r: false, t: false, b: false }
    };
  }
  if (plan.composition === "split") {
    const x = plan.text.x + plan.text.w + gap * 2;
    const y2 = topRightBottom + gap;
    let bottom2 = height - marginBottom;
    const legalW = legalRight != null && plan.legal ? legalRight - plan.legal.x : 0;
    if (legalTop != null && legalW >= width * 0.55 && legalTop > y2 + 8) bottom2 = Math.min(bottom2, legalTop);
    return {
      zone: { x, y: y2, w: Math.max(1, width - marginRight - x), h: Math.max(1, bottom2 - y2) },
      open: { l: false, r: true, t: true, b: bottom2 >= height - marginBottom - 0.5 }
    };
  }
  const y = textBottom + gap;
  const bottom = (legalTop ?? height - marginBottom) - gap;
  return {
    zone: { x: margin, y, w: Math.max(1, width - margin - marginRight), h: Math.max(1, bottom - y) },
    open: { l: true, r: true, t: false, b: true }
  };
}
function placeVisual(visible, bleed, zone, open, frameW, frameH) {
  const left = Math.max(0, Math.min(zone.x, Math.max(0, frameW - 1)));
  const top = Math.max(0, Math.min(zone.y, Math.max(0, frameH - 1)));
  const right = Math.max(left + 1, Math.min(frameW, zone.x + zone.w));
  const bottom = Math.max(top + 1, Math.min(frameH, zone.y + zone.h));
  const zw = right - left;
  const zh = bottom - top;
  const vw = Math.max(1, visible.w);
  const vh = Math.max(1, visible.h);
  const fitted = Math.min(zw / vw, zh / vh);
  const k = fitted > 0 ? fitted : 1;
  const w = vw * k;
  const h = vh * k;
  const eff = { l: bleed.l && open.l, r: bleed.r && open.r, t: bleed.t && open.t, b: bleed.b && open.b };
  const along = (start, size, used, lead, trail) => {
    if (lead && !trail) return start;
    if (trail && !lead) return start + Math.max(0, size - used);
    return start + Math.max(0, size - used) / 2;
  };
  const x = along(left, zw, w, eff.l, eff.r);
  const y = along(top, zh, h, eff.t, eff.b);
  return { k, x, y, clip: { x, y, w, h } };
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
    defaultOn: args.defaultOn ?? false,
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
    safeTopPx: args.safeTopPx,
    safeRightPx: args.safeRightPx,
    safeBottomPx: args.safeBottomPx,
    safeLeftPx: args.safeLeftPx,
    fileKind: "mp4",
    disclaimer: args.disclaimer,
    defaultOn: args.defaultOn ?? false,
    hint: args.hint,
    durationSec: args.durationSec,
    maxKb: args.maxKb,
    disclaimerMinPx,
    legalLetterPx: args.disclaimer === "required" && stated > 0 ? stated : void 0,
    ageDigitPx: args.agePx === null ? void 0 : args.agePx ?? (stated > 0 ? Math.round(stated * AGE_TO_LEGAL) : void 0)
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
  const key = /^dig-([a-z]+)-/.exec(id)?.[1];
  return key ? DIGITAL_CONTRACTORS[key] : void 0;
}
function banner(args) {
  return {
    id: args.id,
    channel: "digital",
    title: args.title,
    contractor: digitalContractorOf(args.id),
    sizeLabel: args.sizeLabel ?? `${args.width}x${args.height}`,
    widthPx: args.width,
    heightPx: args.height,
    safePx: args.safePx ?? 0,
    safeTopPx: args.safeTopPx,
    safeRightPx: args.safeRightPx,
    safeBottomPx: args.safeBottomPx,
    safeLeftPx: args.safeLeftPx,
    fileKind: args.fileKind ?? "jpg",
    disclaimer: args.disclaimer ?? "required",
    defaultOn: args.defaultOn ?? false,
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
  const contractor = blank(record.contractor) ? void 0 : String(record.contractor).trim();
  return {
    id,
    channel,
    title,
    sizeLabel,
    ...channel === "digital" && contractor ? { contractor } : {},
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

// src/shared/geometryReport.ts
var KEEP = /logo|headline|subhead|cta|disclaimer|age|visual|kv|card|до|монет/i;
function trim(nodes, depth) {
  return nodes.map((node) => {
    if (!node.children || node.children.length === 0) return node;
    if (depth <= 0 && !KEEP.test(node.name)) {
      const { children, ...rest } = node;
      return { ...rest, children: [{ name: `\u2026${children.length}`, type: "omitted", x: 0, y: 0, w: 0, h: 0 }] };
    }
    return { ...node, children: trim(node.children, depth - 1) };
  });
}
function buildGeometryReport(input) {
  const full = { masters: input.masters, frames: input.frames };
  if (JSON.stringify(full).length <= 52e3) return full;
  const cut = {
    masters: input.masters.map((frame) => ({ ...frame, layers: trim(frame.layers, 2) })),
    frames: input.frames.map((frame) => ({ ...frame, layers: trim(frame.layers, 2) })),
    truncated: "\u0413\u043B\u0443\u0431\u043E\u043A\u0438\u0435 \u0434\u0435\u043A\u043E\u0440\u0430\u0442\u0438\u0432\u043D\u044B\u0435 \u0441\u043B\u043E\u0438 \u043E\u043F\u0443\u0449\u0435\u043D\u044B, \u0447\u0442\u043E\u0431\u044B \u043E\u0442\u0447\u0451\u0442 \u0432\u043B\u0435\u0437 \u0432 \u0447\u0430\u0442"
  };
  return cut;
}

// src/shared/masters.ts
var SELECT_MASTERS_COPY = "\u0412\u044B\u0434\u0435\u043B\u044F\u0442\u044C \u043D\u0438\u0447\u0435\u0433\u043E \u043D\u0435 \u043D\u0443\u0436\u043D\u043E. \u041F\u043B\u0430\u0433\u0438\u043D \u0438\u0449\u0435\u0442 KV_Trail \u0438 KV_Trail1 \u043D\u0430 \u0432\u0441\u0435\u0445 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0430\u0445 \u0444\u0430\u0439\u043B\u0430. \u0421\u043B\u0430\u0439\u0434\u044B \xABSlide 16:9\xBB \u2014 \u0441\u0445\u0435\u043C\u0430 \u0441\u0435\u0442\u043A\u0438, \u0438\u0445 \u0432\u044B\u0434\u0435\u043B\u044F\u0442\u044C \u043D\u0435 \u043D\u0443\u0436\u043D\u043E.";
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
function selectionBlockReason(scope, names) {
  if (scope === "selection") {
    const diagram = names.find((name) => isLayoutDiagram(name));
    if (diagram) return diagramRefusal(diagram);
  }
  if (scope === "missing") return NO_CONTRACTOR_MASTERS;
  return null;
}
function masterPageNote(masters, currentPage) {
  const away = masters.filter((master) => master.page && master.page !== currentPage);
  if (away.length === 0) return null;
  const groups = /* @__PURE__ */ new Map();
  for (const master of away) {
    const page = master.page ?? "";
    const names = groups.get(page) ?? [];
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
  const candidatePick = preferred?.has(candidate) ? 1 : 0;
  const currentPick = preferred?.has(current) ? 1 : 0;
  if (candidatePick !== currentPick) return candidatePick > currentPick;
  return masterScore(candidate) > masterScore(current);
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
function filmProgressText(done, total) {
  return `\u041A\u0430\u0434\u0440\u044B AI-\u0440\u043E\u043B\u0438\u043A\u0430: Nano Banana \u0440\u0438\u0441\u0443\u0435\u0442 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F, \u0433\u043E\u0442\u043E\u0432\u043E ${done} \u0438\u0437 ${total}. \u042D\u0442\u043E \u043C\u043E\u0436\u0435\u0442 \u0437\u0430\u043D\u044F\u0442\u044C \u043D\u0435\u0441\u043A\u043E\u043B\u044C\u043A\u043E \u043C\u0438\u043D\u0443\u0442.`;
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
  const film = "\u041D\u0430 \u0442\u0430\u0439\u043C\u043B\u0430\u0439\u043D\u0435 Motion \u2014 \u0440\u043E\u043B\u0438\u043A \u0438\u0437 \u0441\u043B\u043E\u0451\u0432 \u043C\u0430\u0441\u0442\u0435\u0440\u0430 KV_Trail1: \u043B\u043E\u0433\u043E\u0442\u0438\u043F \u0438 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u0443\u0436\u0435 \u0432 \u043A\u0430\u0434\u0440\u0435, \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A \xAB\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430\xBB \u043F\u0440\u043E\u044F\u0432\u043B\u044F\u0435\u0442\u0441\u044F, \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0446\u0435\u043B\u0438\u043A\u043E\u043C \u0432\u044B\u0440\u0430\u0441\u0442\u0430\u0435\u0442 \u0441 \xAB\u0434\u043E 140 \u0434\u043D\u0435\u0439\xBB, \u0434\u0430\u043B\u044C\u0448\u0435 \u0443\u0434\u0435\u0440\u0436\u0430\u043D\u0438\u0435.";
  const detail = blocked || done > 0 ? "" : failure;
  const tail = `${film} ${gesture}`;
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
function motionFrameName(film) {
  return film.id === DOOH_FILM.id ? DOOH_MOTION_FRAME : AI_MOTION_FRAME;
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
  const shot = KV_MOTION[shotIndex] ?? KV_MOTION[1];
  return shot[role];
}
function kvPoseKeepsLayer(pose) {
  if (!(pose.scale > 0) || pose.scale > 1) return false;
  const half = pose.scale / 2;
  const inside = (center) => center >= half - 1e-3 && center <= 1 - half + 1e-3;
  return inside(pose.cx) && inside(pose.cy);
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
    const size = turnedSize(master.width, master.height, master.rotation ?? 0);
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
function filmPlateCovers(plate, frameW, frameH) {
  const tol = 0.51;
  return plate.x <= tol && plate.y <= tol && plate.x + plate.w >= frameW - tol && plate.y + plate.h >= frameH - tol;
}
function filmPosterBoxes(masterW, masterH, frameW, frameH, rotation = 0) {
  const visual = turnedSize(masterW, masterH, rotation);
  const plate = placeFilmPlate(masterW, masterH, frameW, frameH, rotation);
  const frac = masterKvFractions(Math.max(1, visual.width), Math.max(1, visual.height));
  const map = (box) => ({
    x: plate.x + box.x * visual.width * plate.k,
    y: plate.y + box.y * visual.height * plate.k,
    w: box.w * visual.width * plate.k,
    h: box.h * visual.height * plate.k
  });
  return { plate, content: map(frac.content), art: map(frac.art) };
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
function fullPrompt(shot, film = AI_FILM) {
  return `A single polished Ozon Bank TV commercial frame, vertical 9:16, stylized 3D. ${shot.prompt} ${PARALLAX_LOCK} Character: ${film.character}. Style: ${film.style}. Avoid: ${film.negative}.`;
}
function layerPrompt(layer, film = AI_FILM) {
  const head = layer.kind === "plate" ? `Layer ${layer.id}, opaque background plate.` : `Layer ${layer.id}, one transparent depth plane. ${PARALLAX_ALPHA}`;
  const hero = layer.hero ? ` Character: ${film.character}.` : "";
  return `${head} ${layer.prompt} ${PARALLAX_LOCK} Aspect ratio 9:16.${hero} Style: ${film.style}. Avoid: ${film.negative}.`;
}
function stillRole(shotIndex, layerId) {
  return `still-${shotIndex}-${layerId}`;
}
function depthLayers(shot, film = AI_FILM) {
  const depth = film.id === "dooh-140" ? DEPTH_DOOH : DEPTH_AI;
  return depth[shot.index] ?? [];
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
function shotCue(shot, film = AI_FILM) {
  const start = shotStartSec(shot, film.shots);
  const mid = start + shot.durationSec / 2;
  return film.cues.find((item) => item.startSec <= mid && mid < item.endSec) ?? film.cues.find((item) => item.startSec < start + shot.durationSec && item.endSec > start);
}
function shotSubtitle(shot, film = AI_FILM) {
  return shotCue(shot, film)?.text ?? "";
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
function filmAnimClips(film = AI_FILM) {
  if (film.shots.length < 1) return [];
  const t = shotStarts(film);
  const clips = [];
  film.shots.forEach((shot, index) => {
    const begin = t[index] ?? 0;
    for (const layer of depthLayers(shot, film)) {
      const locals = sampleLocals(shot.durationSec);
      const pose = (local) => parallaxPose(layer.z, local, layer.bobY ?? 0, layer.bobYFreq ?? 2);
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
      if (film.id === "dooh-140") applyStoryMotion(tracks, shot.index, layer.id);
      else applyAiStoryMotion(tracks, shot.index, layer.id);
      clips.push({ role: stillRole(shot.index, layer.id), tracks });
    }
  });
  if (film.id !== "dooh-140") {
    clips.push({
      role: "logo",
      tracks: [track("OPACITY", [
        { t: 0, value: 0, ease: "HOLD" },
        { t: roundSec(film.logoFromSec - 0.3), value: 0, ease: "HOLD" },
        { t: film.logoFromSec, value: 1, ease: "EASE_IN_AND_OUT" }
      ])]
    });
    film.cues.forEach((cue, index) => {
      clips.push({ role: `cue-${index + 1}`, tracks: [track("OPACITY", subtitleOpacityKeys(cue.startSec, cue.endSec))] });
    });
    return clips;
  }
  clips.push({
    role: "logo",
    tracks: [track("OPACITY", [{ t: 0, value: 1, ease: "HOLD" }])]
  });
  const hold = film.shots.find((shot) => shot.index === 3);
  if (hold) {
    const begin = shotStartSec(hold, film.shots);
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
  film.cues.forEach((cue, index) => {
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
function shotStarts(film) {
  const starts = [];
  let cursor = 0;
  for (const shot of film.shots) {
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
      return { ...key, value: roundScale(key.value * (1 + (growTo - 1) * Math.min(1, u))) };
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
      if (item.property === "SCALE_X" || item.property === "SCALE_Y") return { ...key, value: roundScale(key.value * s.scale) };
      if (item.property === "TRANSLATION_X") return { ...key, value: roundPx(key.value + s.dx) };
      if (item.property === "TRANSLATION_Y") return { ...key, value: roundPx(key.value + s.dy) };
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
  const sorted = points.map((key) => ({ ...key, t: roundSec(Math.max(0, Math.min(limit, key.t))) })).sort((a, b) => a.t - b.t);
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
function clock(sec) {
  const total = Math.max(0, Math.round(sec * 1e3));
  const minutes = Math.floor(total / 6e4);
  const seconds = Math.floor(total % 6e4 / 1e3);
  const tenth = Math.floor(total % 1e3 / 100);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${tenth}`;
}
function shotListText(deliveryFile, film = AI_FILM, missingKey = false, layout = false) {
  const dooh = film.id === "dooh-140";
  const lines = [
    dooh ? "DOOH-\u0420\u041E\u041B\u0418\u041A \u0418\u0417 \u041C\u0410\u0421\u0422\u0415\u0420\u0410 140 \u0414\u041D\u0415\u0419 (\u043D\u0435 AI-\u0440\u043E\u043B\u0438\u043A \u043F\u043E \u0422\u0417)" : "AI-\u0420\u041E\u041B\u0418\u041A \u041F\u041E \u0422\u0417: \u0441\u0442\u0440\u0430\u0445\u043E\u0432\u043A\u0430 \u043E\u0442 \u043C\u043E\u0448\u0435\u043D\u043D\u0438\u043A\u043E\u0432",
    `\u0424\u0430\u0439\u043B \u0441\u0434\u0430\u0447\u0438: ${deliveryFile}`,
    dooh ? `1080\xD71920, ${totalDurationSec(film.shots)} \u0441. \u0422\u0435\u043A\u0441\u0442 \u043A\u0430\u043A \u0432 Master_KK-140day. \u041E\u0442\u0434\u0435\u043B\u044C\u043D\u044B\u0439 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u043F\u043B\u0430\u0433\u0438\u043D \u043D\u0435 \u0441\u0442\u0430\u0432\u0438\u0442.` : `1080\xD71920, ${totalDurationSec(film.shots)} \u0441, \u0434\u043E 50 \u041C\u0411. \u0421\u0443\u0431\u0442\u0438\u0442\u0440\u044B \u0438 \u0433\u043E\u043B\u043E\u0441 \u0437\u0430 \u043A\u0430\u0434\u0440\u043E\u043C. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430 \u043D\u0435\u0442.`,
    "",
    "\u0428\u041E\u0422\u042B"
  ];
  for (const shot of film.shots) {
    const start = shotStartSec(shot, film.shots);
    lines.push(`${String(shot.index).padStart(2, "0")} \xB7 ${clock(start)}\u2013${clock(start + shot.durationSec)} \xB7 ${shot.angle}`);
    lines.push(shot.action);
    lines.push(shot.prompt);
    lines.push("");
  }
  lines.push(dooh ? "\u0422\u0415\u041A\u0421\u0422 \u041D\u0410 \u042D\u041A\u0420\u0410\u041D\u0415" : "\u0413\u041E\u041B\u041E\u0421 \u0417\u0410 \u041A\u0410\u0414\u0420\u041E\u041C \u0418 \u0421\u0423\u0411\u0422\u0418\u0422\u0420\u042B");
  for (const cue of film.cues) lines.push(`${clock(cue.startSec)}\u2013${clock(cue.endSec)} ${cue.text}`);
  lines.push("");
  lines.push(dooh ? "\u041B\u043E\u0433\u043E\u0442\u0438\u043F \xABozon \u0431\u0430\u043D\u043A\xBB \u0441\u0442\u043E\u0438\u0442 \u0441 \u043F\u0435\u0440\u0432\u043E\u0433\u043E \u043A\u0430\u0434\u0440\u0430: \u043E\u043D \u0443\u0436\u0435 \u0432 \u043C\u0430\u0441\u0442\u0435\u0440\u0435." : `\u041B\u043E\u0433\u043E\u0442\u0438\u043F \u2014 \u0444\u0430\u0439\u043B\u043E\u043C \u0441 ${film.logoFromSec} \u0441, \u0441\u043B\u0435\u0432\u0430, \u043C\u043E\u0434\u0435\u043B\u044C \u0435\u0433\u043E \u043D\u0435 \u0440\u0438\u0441\u0443\u0435\u0442. \u0415\u0441\u043B\u0438 \u0437\u043D\u0430\u043A\u0430 \u0432 \u0444\u0430\u0439\u043B\u0435 \u043D\u0435\u0442 \u2014 \u0441\u043B\u043E\u0432\u043E \xABOzon \u0411\u0430\u043D\u043A\xBB, \u0431\u0435\u0437 \u043D\u043E\u0432\u043E\u0433\u043E \u0437\u043D\u0430\u043A\u0430.`);
  lines.push("");
  lines.push(`\u0421\u043C\u043E\u0442\u0440\u0435\u0442\u044C \u0432 Figma: \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0430 \xAB\u0420\u0435\u0441\u0430\u0439\u0437\u044B\xBB, \u0441\u0435\u043A\u0446\u0438\u044F \xAB${AI_FILM_SECTION}\xBB, \u043A\u0430\u0434\u0440 \xAB${motionFrameName(film)}\xBB. ${AI_PLAY_GESTURE}`);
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
    } catch {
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
  } catch {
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
  const trimmed = baseUrl.trim();
  if (!trimmed) return "";
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const afterScheme = withScheme.replace(/^[a-z][a-z0-9+.-]*:\/\//i, "");
  const hostPort = (afterScheme.split("/")[0] ?? "").split("@").pop() ?? "";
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
function sameBase(left, right) {
  return left.trim().replace(/\/+$/, "").toLowerCase() === right.trim().replace(/\/+$/, "").toLowerCase();
}
function resolveImageBaseUrl(settings) {
  if (!settings.baseUrl.trim() && isOpenRouterKey(settings.apiKey)) return OPENROUTER_API_ROOT;
  return absoluteBase(settings.baseUrl);
}
function baseUrlFieldValue(baseUrl) {
  const typed = baseUrl.trim();
  if (!typed || sameBase(typed, DEFAULT_AI.baseUrl)) return "";
  return typed;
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
  let found = null;
  const walk = (value) => {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      value.forEach(walk);
      return;
    }
    const record = value;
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
function describeNoImage(parsed, bodyText = "") {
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
  if (live) return { ...current, apiKey: live };
  const stored = saved.apiKey.trim();
  if (!stored) return { ...current, apiKey: "" };
  return { ...current, apiKey: stored };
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
  const route = resolveImageBaseUrl(settings);
  const memo = `${route}
${settings.model}`;
  const first = provenMode.get(memo) ?? settings.apiMode;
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
    } catch {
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

// src/plugin/filmImages.ts
var filmImageLimits = {
  requestMs: 18e4
};
async function fetchFilmImage(settings, prompt, imageBase64, note, cancelled) {
  if (cancelled()) throw new Error(shown(settings, "\u0421\u0431\u043E\u0440\u043A\u0430 \u043E\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0430. \u0417\u0430\u043F\u0440\u043E\u0441 \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D."));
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
  const choice = filmImageChoice(settings);
  const spec = choice ? FILM_IMAGE_MODELS[choice] : null;
  const head = spec ? `\u0417\u0430\u043F\u0440\u043E\u0441 \u0443\u0448\u0451\u043B \u0432 ${spec.label} (${spec.model}).` : "\u0417\u0430\u043F\u0440\u043E\u0441 \u043A\u0430\u0440\u0442\u0438\u043D\u043A\u0438 \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D.";
  const root = seedanceApiRoot(settings) ?? OPENROUTER_API_ROOT;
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
  } catch {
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
  const host = globalThis;
  if (host.figma?.base64Decode) return host.figma.base64Decode(data);
  const clean = data.replace(/=+$/, "");
  const out = [];
  for (let index = 0; index < clean.length; index += 4) {
    const a = BASE64_ALPHABET.indexOf(clean[index] ?? "");
    const b = BASE64_ALPHABET.indexOf(clean[index + 1] ?? "");
    const c = BASE64_ALPHABET.indexOf(clean[index + 2] ?? "");
    const d = BASE64_ALPHABET.indexOf(clean[index + 3] ?? "");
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
async function fetchSeedanceVideo(settings, imageBase64, note, cancelled) {
  if (cancelled()) throw new Error("\u0421\u0431\u043E\u0440\u043A\u0430 \u043E\u0441\u0442\u0430\u043D\u043E\u0432\u043B\u0435\u043D\u0430. \u0417\u0430\u043F\u0440\u043E\u0441 \u0432 Seedance \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D.");
  const request = buildSeedanceRequest(settings, imageBase64);
  if (!request) {
    throw new Error(requestsSeedance(settings) ? "Seedance \u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \u043D\u0430 OpenRouter. \u0412\u0441\u0442\u0430\u0432\u044C\u0442\u0435 \u043A\u043B\u044E\u0447 \u0441 openrouter.ai (\u043E\u043D \u043D\u0430\u0447\u0438\u043D\u0430\u0435\u0442\u0441\u044F \u0441 sk-or-) \u0432 \u043F\u043E\u043B\u0435 \xAB\u041A\u043B\u044E\u0447 Gemini\xBB. \u0417\u0430\u043F\u0440\u043E\u0441 \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D." : "\u0413\u0430\u043B\u043A\u0430 \xAB\u0421\u043E\u0431\u0440\u0430\u0442\u044C \u0440\u043E\u043B\u0438\u043A \u0432 Seedance\xBB \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u0430. \u0417\u0430\u043F\u0440\u043E\u0441 \u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D.");
  }
  note(`${SEEDANCE_SENT} \u041C\u043E\u0434\u0435\u043B\u044C ${SEEDANCE_MODEL}, \u043E\u0434\u0438\u043D \u043A\u043B\u0438\u043F ${SEEDANCE_DURATION_SEC} \u0441, 720p. \u042D\u0442\u043E \u043F\u043B\u0430\u0442\u043D\u043E\u0435 \u0432\u0438\u0434\u0435\u043E OpenRouter.`);
  const root = seedanceApiRoot(settings) ?? OPENROUTER_API_ROOT;
  const submitted = await postJson2(settings, request);
  let job = parseSeedanceJob(submitted);
  if (!job?.id) throw new Error(shown2(settings, "\u0432 \u043E\u0442\u0432\u0435\u0442\u0435 \u043D\u0435\u0442 \u0437\u0430\u0434\u0430\u043D\u0438\u044F Seedance"));
  let tries = 0;
  while (!isTerminal(job.status)) {
    if (tries >= seedanceLimits.pollTries) {
      throw new Error(shown2(settings, "\u041E\u0442\u0432\u0435\u0442 \u043D\u0435 \u043F\u0440\u0438\u0448\u0451\u043B \u0437\u0430 \u043E\u0442\u0432\u0435\u0434\u0451\u043D\u043D\u043E\u0435 \u0432\u0440\u0435\u043C\u044F. \u0417\u0430\u043F\u0440\u043E\u0441 \u0443\u0436\u0435 \u043C\u043E\u0433 \u0431\u044B\u0442\u044C \u043F\u0440\u0438\u043D\u044F\u0442 \u0438 \u0441\u043F\u0438\u0441\u0430\u043D: \u043F\u0440\u043E\u0432\u0435\u0440\u044C\u0442\u0435 Activity \u043D\u0430 openrouter.ai. \u0412\u0438\u0434\u0435\u043E \u0432 \u043C\u0430\u043A\u0435\u0442 \u043D\u0435 \u0432\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u043E."));
    }
    tries += 1;
    if (await sleep(seedanceLimits.pollMs, cancelled)) {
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
  const root = seedanceApiRoot(settings) ?? OPENROUTER_API_ROOT;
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
  } catch {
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
  } catch {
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
  const bag = response;
  const listed = bag.headersObject ?? {};
  const key = Object.keys(listed).find((name) => name.toLowerCase() === "content-type");
  if (key && listed[key]) return listed[key].toLowerCase();
  if (bag.headers && typeof bag.headers.get === "function") return (bag.headers.get("content-type") ?? "").toLowerCase();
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
function sleep(ms, cancelled) {
  if (cancelled()) return Promise.resolve(true);
  if (ms <= 0) return Promise.resolve(cancelled());
  return new Promise((resolve) => {
    const step = 250;
    let left = ms;
    const tick = () => {
      if (cancelled()) {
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
var RULES = {
  ooh: "\u041F\u0430\u043F\u043A\u0430 \u2014 \u0440\u0430\u0437\u043C\u0435\u0440 \u043C\u0430\u043A\u0435\u0442\u0430. \u0414\u0432\u0430 \u0444\u0430\u0439\u043B\u0430: \u0440\u0430\u0437\u043C\u0435\u0440_\u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435_jpg (preview, JPG \u0438\u0437 Figma) \u0438 \u0440\u0430\u0437\u043C\u0435\u0440_\u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435_tiff (\u0438\u043C\u044F TIFF, \u043A\u043E\u0442\u043E\u0440\u044B\u0439 \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u044E\u0442 \u0438\u0437 Figma; \u043F\u043B\u0430\u0433\u0438\u043D \u0431\u0430\u0439\u0442\u044B TIFF \u043D\u0435 \u043F\u0438\u0448\u0435\u0442). \u041A\u0430\u0434\u0440 \u0432 \u043F\u0438\u043A\u0441\u0435\u043B\u044F\u0445 \u0441\u0447\u0438\u0442\u0430\u0435\u0442\u0441\u044F \u0438\u0437 \u043C\u0438\u043B\u043B\u0438\u043C\u0435\u0442\u0440\u043E\u0432 \u0438 dpi \u043B\u0438\u0441\u0442\u0430 \xAB\u0422\u0422_\u0421\u0442\u0430\u0442\u0438\u043A\u0430\xBB.",
  dooh: "\u041F\u0430\u043F\u043A\u0430 \u2014 \u0440\u0430\u0437\u043C\u0435\u0440 \u0440\u043E\u043B\u0438\u043A\u0430 \u0432 \u043F\u0438\u043A\u0441\u0435\u043B\u044F\u0445. \u0424\u0430\u0439\u043B: \u0440\u0430\u0437\u043C\u0435\u0440_\u043D\u0430\u0437\u0432\u0430\u043D\u0438\u0435_mp4. \u041F\u043B\u0430\u0433\u0438\u043D \u043F\u0438\u0448\u0435\u0442 \u043A\u0430\u0434\u0440, \u043D\u0435 MP4. \u0418\u0441\u0445\u043E\u0434\u043D\u0438\u043A \u0434\u0432\u0438\u0436\u0435\u043D\u0438\u044F \u2014 Master_KK-140day, \u0435\u0433\u043E \u0432 \u0440\u0435\u043F\u043E\u0437\u0438\u0442\u043E\u0440\u0438\u0439 \u043D\u0435 \u043A\u043B\u0430\u0434\u0451\u043C.",
  digital: "\u041F\u0430\u043F\u043A\u0430 \u2014 \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A (\u043F\u043B\u043E\u0449\u0430\u0434\u043A\u0430 \u0438\u0437 \u043C\u0435\u0434\u0438\u0430\u043F\u043B\u0430\u043D\u0430: VK, Avito, Scanners\u2026). \u0424\u0430\u0439\u043B: \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A_\u0440\u0430\u0437\u043C\u0435\u0440. \u0420\u0430\u0437\u043C\u0435\u0440 \u2014 \u043F\u0438\u043A\u0441\u0435\u043B\u0438, \u043D\u0435 \u0432\u0435\u0441. \u0423 digital-\u0431\u0430\u043D\u043D\u0435\u0440\u0430 \u0438\u0437 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430 \u0443\u0431\u0440\u0430\u043D\u0430 \u043F\u0435\u0440\u0432\u0430\u044F \u0441\u0442\u0440\u043E\u043A\u0430 \xAB\u041E\u041E\u041E \xAB\u041E\u0417\u041E\u041D \u0411\u0410\u041D\u041A\xBB.",
  ai: "\u0420\u043E\u043B\u0438\u043A 9:16, 1080\xD71920, 5 \u0441 (\u0432 \u0422\u0422 \u0434\u043E 10 \u0441 \u0438 50 \u041C\u0411). \u041A\u0430\u0440\u0442\u0438\u043D\u043A\u0430 \u2014 \u0441\u043B\u043E\u0438 KV_Trail / KV_Trail1, \u043E\u043D\u0438 \u0434\u0432\u0438\u0433\u0430\u044E\u0442\u0441\u044F \u043C\u0435\u0436\u0434\u0443 \u0448\u043E\u0442\u0430\u043C\u0438. Nano Banana \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u0430. \u041D\u0430 \u044D\u043A\u0440\u0430\u043D\u0435 \xAB\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430\xBB \u0438 \xAB\u0434\u043E 140 \u0434\u043D\u0435\u0439\xBB. \u0414\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u043D\u0435 \u0441\u0442\u0430\u0432\u0438\u043C. \u0420\u043E\u043B\u0438\u043A \u043D\u0430 \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u0435 \xAB\u0420\u0435\u0441\u0430\u0439\u0437\u044B\xBB: \u0432\u044B\u0434\u0435\u043B\u0438\u0442\u0435 \u043A\u0430\u0434\u0440 \xABAI-\u0440\u043E\u043B\u0438\u043A \xB7 Motion\xBB \u0438 \u043D\u0430\u0436\u043C\u0438\u0442\u0435 Play \u043D\u0430 \u0442\u0430\u0439\u043C\u043B\u0430\u0439\u043D\u0435 Motion."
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

// src/shared/liveNode.ts
function skipMissingNode(id, found) {
  if (id == null || id.trim() === "") return true;
  if (found == null) return true;
  if (found.removed === true) return true;
  if (found.packed === true) return true;
  return false;
}
function keepLiveIds(ids, resolved) {
  const kept = [];
  for (const id of ids) {
    if (skipMissingNode(id, resolved.get(id) ?? null)) continue;
    kept.push(id);
  }
  return kept;
}

// test/rules.test.ts
var failed = 0;
var pending = [];
function test(name, fn) {
  const run = () => {
    let result;
    try {
      result = fn();
    } catch (error) {
      failed += 1;
      console.error(`FAIL ${name}`);
      console.error(error);
      return Promise.resolve();
    }
    if (result && typeof result.then === "function") {
      return result.then(
        () => console.log(`ok ${name}`),
        (error) => {
          failed += 1;
          console.error(`FAIL ${name}`);
          console.error(error);
        }
      );
    }
    console.log(`ok ${name}`);
    return Promise.resolve();
  };
  if (fn.constructor.name === "AsyncFunction") {
    pending.push(run);
    return;
  }
  void run();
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
    {
      folder: "1200x1760",
      filename: "1200x1760_\u043A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F_\u043A\u0430\u0440\u0442\u0430_jpg",
      kind: "preview-jpg",
      note: "Preview. Figma \u043E\u0442\u0434\u0430\u0451\u0442 \u044D\u0442\u043E\u0442 \u043A\u0430\u0434\u0440 \u043A\u0430\u043A JPG. \u041F\u043B\u0430\u0433\u0438\u043D \u0444\u0430\u0439\u043B \u043D\u0430 \u0434\u0438\u0441\u043A \u043D\u0435 \u043F\u0438\u0448\u0435\u0442."
    },
    {
      folder: "1200x1760",
      filename: "1200x1760_\u043A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F_\u043A\u0430\u0440\u0442\u0430_tiff",
      kind: "print-tiff",
      note: "\u0418\u043C\u044F \u0434\u043B\u044F TIFF, \u043A\u043E\u0442\u043E\u0440\u044B\u0439 \u0441\u043E\u0445\u0440\u0430\u043D\u044F\u044E\u0442 \u0438\u0437 Figma \u0441 \u044D\u0442\u043E\u0433\u043E \u0436\u0435 \u043A\u0430\u0434\u0440\u0430. \u041F\u043B\u0430\u0433\u0438\u043D \u0431\u0430\u0439\u0442\u044B TIFF \u043D\u0435 \u043F\u0438\u0448\u0435\u0442. \u0418\u0437 JPG \u0435\u0433\u043E \u0441\u043E\u0431\u0438\u0440\u0430\u0435\u0442 node scripts/convert-delivery.mjs."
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
  eq(file.folder, "1440x720");
  eq(file.filename, "1440x720_\u043A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F-\u043A\u0430\u0440\u0442\u0430_mp4");
  if (!file.note || !file.note.includes("\u043D\u0435 \u044D\u043A\u0441\u043F\u043E\u0440\u0442\u0438\u0440\u0443\u0435\u0442 MP4")) throw new Error(file.note ?? "");
  const longer = STARTER_FORMATS.find((format) => format.id === "dooh-dbb-1440x720-10");
  if (!longer) throw new Error("no 10s");
  const [other] = filesFor(longer, "\u043A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F-\u043A\u0430\u0440\u0442\u0430", "");
  eq(other.folder, file.folder);
  eq(other.filename, file.filename);
});
test("digital name is contractor and size, not weight", () => {
  const banner2 = STARTER_FORMATS.find((format) => format.id === "dig-prg-300x250");
  if (!banner2) throw new Error("no banner");
  const [file] = filesFor(banner2, "\u0447\u0442\u043E \u0443\u0433\u043E\u0434\u043D\u043E", "\u041C\u0430\u0441\u0442\u0435\u0440\u0441\u043A\u0430\u044F");
  eq(file.folder, "Programmatic");
  eq(file.filename, "Programmatic_300x250");
  eq(banner2.maxKb, 150);
  if (file.filename.includes(String(banner2.maxKb))) throw new Error(file.filename);
});
test("client delivery names a static pair, a video pixel file and a contractor file", () => {
  const city = STARTER_FORMATS.find((format) => format.id === "ooh-cf-1200x1760");
  const video = STARTER_FORMATS.find((format) => format.id === "dooh-dbs-2160x3840");
  const banner2 = STARTER_FORMATS.find((format) => format.id === "dig-prg-300x250");
  if (!city || !video || !banner2) throw new Error("missing format");
  const layout = "\u043A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F-\u043A\u0430\u0440\u0442\u0430";
  const [preview, tiff] = filesFor(city, layout, "");
  eq(preview.folder, "1200x1760");
  eq(tiff.folder, "1200x1760");
  eq(preview.filename, "1200x1760_\u043A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F-\u043A\u0430\u0440\u0442\u0430_jpg");
  eq(tiff.filename, "1200x1760_\u043A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F-\u043A\u0430\u0440\u0442\u0430_tiff");
  if (preview.kind !== "preview-jpg" || tiff.kind !== "print-tiff") throw new Error("static pair kinds");
  if (!preview.note?.includes("Preview") || !preview.note.includes("JPG")) throw new Error(preview.note ?? "");
  if (!tiff.note?.includes("TIFF") || !tiff.note.includes("\u0441\u043E\u0445\u0440\u0430\u043D\u044F\u044E\u0442 \u0438\u0437 Figma")) throw new Error(tiff.note ?? "");
  if (/\.(jpg|tiff)$/i.test(preview.filename) || /\.(jpg|tiff)$/i.test(tiff.filename)) throw new Error("static type is the stem");
  const [clip] = filesFor(video, layout, "");
  eq(clip.folder, "2160x3840");
  eq(clip.filename, "2160x3840_\u043A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F-\u043A\u0430\u0440\u0442\u0430_mp4");
  if (clip.filename.endsWith(".mp4")) throw new Error(clip.filename);
  if (!clip.note?.includes("\u043D\u0435 \u044D\u043A\u0441\u043F\u043E\u0440\u0442\u0438\u0440\u0443\u0435\u0442 MP4")) throw new Error(clip.note ?? "");
  const [digital] = filesFor(banner2, "\u0447\u0442\u043E \u0443\u0433\u043E\u0434\u043D\u043E", "\u041C\u0430\u0441\u0442\u0435\u0440\u0441\u043A\u0430\u044F");
  eq(digital.folder, "Programmatic");
  eq(digital.filename, "Programmatic_300x250");
  if (digital.filename.includes(String(banner2.maxKb)) || /кб|мб/i.test(digital.filename)) throw new Error(digital.filename);
});
test("ai file carries no disclaimer", () => {
  const ai = STARTER_FORMATS.find((format) => format.id === "ai-9x16");
  if (!ai) throw new Error("no ai");
  eq(ai.disclaimer, "omit");
  eq(ai.widthPx, 1080);
  eq(ai.heightPx, 1920);
  eq(ai.durationSec, 5);
  const [file] = filesFor(ai, "\u0440\u043E\u043B\u0438\u043A", "");
  if (!file.note || !file.note.includes("\u0411\u0435\u0437 \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440\u0430")) throw new Error(file.note ?? "");
  if (!file.note.includes("140 \u0434\u043D\u0435\u0439")) throw new Error(file.note);
  if (/мошенничеств/.test(file.note)) throw new Error(file.note);
  if (!file.note.includes("Play \u043D\u0430 \u0442\u0430\u0439\u043C\u043B\u0430\u0439\u043D\u0435 Motion")) throw new Error(file.note);
  if (/MP4 собирает/.test(file.note)) throw new Error(file.note);
});
test("starter list follows the TT sheets", () => {
  const count = (channel) => STARTER_FORMATS.filter((format) => format.channel === channel).length;
  eq(count("ooh"), 11);
  eq(count("dooh"), 18);
  eq(count("digital"), 44);
  eq(count("ai"), 1);
  const ids = new Set(STARTER_FORMATS.map((format) => format.id));
  eq(ids.size, STARTER_FORMATS.length);
  for (const format of STARTER_FORMATS.filter((item) => item.id.includes("prism") || item.id.endsWith("nodpi"))) {
    eq(format.dpi, 60);
    if (!format.hint?.includes("60")) throw new Error(`${format.id}: hint must name the assumed dpi`);
  }
  if (STARTER_FORMATS.some((format) => format.title.startsWith("MF"))) throw new Error("DOOH MF has no pixels");
  const rent = STARTER_FORMATS.find((format) => format.id === "dig-rent-400x300");
  if (!rent || rent.disclaimer !== "omit") throw new Error("native rent disclaimer cell is a dash");
  const ai = STARTER_FORMATS.find((format) => format.id === "ai-9x16");
  if (!ai?.hint || !ai.hint.includes("\u0442\u0440\u0451\u0445 \u0448\u043E\u0442\u043E\u0432")) throw new Error(ai?.hint ?? "no ai hint");
  if (ai.hint.includes("\u0447\u0435\u0442\u044B\u0440\u0451\u0445") || ai.hint.includes("\u0447\u0435\u0442\u044B\u0440\u0435\u0445")) throw new Error(ai.hint);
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
      if (plan.composition !== "row" && (plan.logo.x < safe || plan.margin < safe)) throw new Error(`${label} logo inside safe field`);
      if (plan.composition !== "row" && Math.abs(plan.logo.x - plan.margin) > 0.5) throw new Error(`${label} logo sits on the left margin`);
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
test("wide and tall frames contain the key visual instead of cropping it", () => {
  const contained = (fit, visible, zone, frameW, frameH) => {
    const w = visible.w * fit.k;
    const h = visible.h * fit.k;
    if (Math.abs(w / h - visible.w / visible.h) > 1e-3) throw new Error("scale is not uniform");
    if (fit.x < zone.x - 0.01 || fit.y < zone.y - 0.01 || fit.x + w > zone.x + zone.w + 0.01 || fit.y + h > zone.y + zone.h + 0.01) {
      throw new Error(`left the zone ${JSON.stringify(fit)}`);
    }
    if (fit.x < -0.01 || fit.y < -0.01 || fit.x + w > frameW + 0.01 || fit.y + h > frameH + 0.01) throw new Error("left the frame");
    if (fit.clip.w + 0.01 < w || fit.clip.h + 0.01 < h) throw new Error("clip cuts the art");
  };
  const tallSeen = { x: 0, y: 226, w: 1080, h: 1694 };
  const tallZone = { x: 60, y: 1400, w: 3282, h: 3400 };
  contained(
    placeVisual(tallSeen, { l: true, r: true, t: false, b: true }, tallZone, { l: true, r: true, t: false, b: true }, 3402, 4989),
    tallSeen,
    tallZone,
    3402,
    4989
  );
  const stripSeen = { x: 514, y: 0, w: 1406, h: 1080 };
  const stripZone = { x: 560, y: 7, w: 160, h: 76 };
  const strip = placeVisual(stripSeen, { l: false, r: true, t: true, b: true }, stripZone, { l: false, r: true, t: true, b: true }, 728, 90);
  contained(strip, stripSeen, stripZone, 728, 90);
  if (strip.x < stripZone.x - 0.01) throw new Error("KV leaks over the disclaimer");
  const narrowSeen = { x: 0, y: 0, w: 1920, h: 1080 };
  const narrowZone = { x: 8, y: 40, w: 104, h: 480 };
  contained(
    placeVisual(narrowSeen, { l: true, r: true, t: true, b: true }, narrowZone, { l: true, r: true, t: true, b: true }, 120, 600),
    narrowSeen,
    narrowZone,
    120,
    600
  );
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
  eq(manifest.files[0].filename, "\u0410\u0433\u0435\u043D\u0442\u0441\u0442\u0432\u043E_300x250");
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
  const tall = placeLayer({ x: 0, y: 0, w: 1920, h: 1080 }, 1920, 1080, 120, 600, true, 8);
  const width = 1920 * tall.k;
  const height = 1080 * tall.k;
  if (tall.x < 8 - 0.01 || tall.y < 8 - 0.01 || tall.x + width > 120 - 8 + 0.01 || tall.y + height > 600 - 8 + 0.01) {
    throw new Error(JSON.stringify({ ...tall, width, height }));
  }
  if (Math.abs(width / height - 1920 / 1080) > 0.02) throw new Error("tall frame stretched the layer");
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
test("empty canvas searches the file and a blank file does not invent masters", () => {
  if (selectionBlockReason("document", ["KV_Trail", "KV_Trail1"])) throw new Error("masters on another page are enough");
  if (selectionBlockReason("pending", [])) throw new Error("search in progress is not an error");
  if (selectionBlockReason("selection", [])) throw new Error("empty selection is allowed");
  eq(selectionBlockReason("missing", []), NO_CONTRACTOR_MASTERS);
  if (NO_CONTRACTOR_MASTERS.includes("\u0412\u044B\u0434\u0435\u043B\u0438\u0442\u0435")) throw new Error(NO_CONTRACTOR_MASTERS);
  if (!NO_CONTRACTOR_MASTERS.includes("\u0418\u0441\u0445\u043E\u0434\u043D\u0438\u043A\u0438 \u0434\u043B\u044F \u043F\u043E\u0434\u0440\u044F\u0434\u0447\u0438\u043A\u043E\u0432")) throw new Error(NO_CONTRACTOR_MASTERS);
  if (!NO_CONTRACTOR_MASTERS.includes("KV_Trail") || !NO_CONTRACTOR_MASTERS.includes("KV_Trail1")) {
    throw new Error(NO_CONTRACTOR_MASTERS);
  }
  const slides = selectionBlockReason("selection", ["KV_Trail", "Slide 16:9 - 78"]);
  if (!slides || !slides.includes("\u0441\u0445\u0435\u043C\u0430 \u0441\u0435\u0442\u043A\u0438")) throw new Error(slides ?? "slide must be refused");
  eq(
    masterPageNote(
      [{ name: "KV_Trail", page: "\u041C\u0430\u043A\u0435\u0442\u044B" }, { name: "KV_Trail1", page: "\u041C\u0430\u043A\u0435\u0442\u044B" }],
      "Page 1"
    ),
    "KV_Trail \u0438 KV_Trail1 \u0432\u0437\u044F\u0442\u044B \u0441\u043E \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B \xAB\u041C\u0430\u043A\u0435\u0442\u044B\xBB. \u0412\u044B\u0434\u0435\u043B\u044F\u0442\u044C \u0438\u0445 \u043D\u0435 \u043D\u0443\u0436\u043D\u043E."
  );
  eq(
    masterPageNote(
      [{ name: "KV_Trail", page: "\u0428\u0438\u0440\u043E\u043A\u0438\u0435" }, { name: "KV_Trail1", page: "\u0412\u044B\u0441\u043E\u043A\u0438\u0435" }],
      "Page 1"
    ),
    "KV_Trail \u0432\u0437\u044F\u0442 \u0441\u043E \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B \xAB\u0428\u0438\u0440\u043E\u043A\u0438\u0435\xBB; KV_Trail1 \u0432\u0437\u044F\u0442 \u0441\u043E \u0441\u0442\u0440\u0430\u043D\u0438\u0446\u044B \xAB\u0412\u044B\u0441\u043E\u043A\u0438\u0435\xBB. \u0412\u044B\u0434\u0435\u043B\u044F\u0442\u044C \u0438\u0445 \u043D\u0435 \u043D\u0443\u0436\u043D\u043E."
  );
  eq(masterPageNote([{ name: "KV_Trail", page: "Page 1" }, { name: "KV_Trail1", page: "Page 1" }], "Page 1"), null);
  if (DOCUMENT_MASTER_SOURCE.includes("\u0412\u044B\u0434\u0435\u043B\u0438\u0442\u0435")) throw new Error(DOCUMENT_MASTER_SOURCE);
  if (SELECT_MASTERS_COPY.includes("\u0412\u044B\u0434\u0435\u043B\u0438\u0442\u0435")) throw new Error(SELECT_MASTERS_COPY);
});
test("every resize including 16:9 is rebuilt on the brand grid", () => {
  if (!needsReflow(1920, 1080, 1280, 720)) throw new Error("16:9 must not copy the loose master");
  if (!needsReflow(1080, 1920, 2160, 3840)) throw new Error("9:16 must not copy the loose master");
  if (!needsReflow(1920, 1080, 1440, 720)) throw new Error("2:1 is rebuilt, not stretched");
  if (!needsReflow(1080, 1920, 3402, 4989)) throw new Error("citylight is rebuilt from KV_Trail1");
  if (!needsReflow(1920, 1080, 728, 90)) throw new Error("strip follows the layout diagram");
  if (needsReflow(0, 1080, 1280, 720)) throw new Error("empty master");
  const filled = fillCluster([{ x: 0, y: 0, w: 400, h: 800 }], { x: 10, y: 20, w: 500, h: 400 });
  if (filled[0].k < 500 / 400 - 1e-9) throw new Error(`visual did not cover the cell ${filled[0].k}`);
  const coverW = 400 * filled[0].k;
  const coverH = 800 * filled[0].k;
  if (coverW < 500 - 0.1 || coverH < 400 - 0.1) throw new Error("cell stays empty");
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
test("dooh film matches Master_KK-140day and stays within 10s", () => {
  const AI_FILM2 = DOOH_FILM;
  eq(AI_FILM2.shots.length, 3);
  eq(AI_FILM2.width, 1080);
  eq(AI_FILM2.height, 1920);
  eq(AI_FILM2.logoFromSec, 0);
  const total = totalDurationSec(AI_FILM2.shots);
  if (total > AI_FILM2.maxSec) throw new Error(String(total));
  eq(total, 5);
  eq(AI_FILM2.cues.map((cue) => cue.text), [
    "\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430",
    "\u0434\u043E 140 \u0434\u043D\u0435\u0439"
  ]);
  if (!AI_FILM2.shots[0].action.includes("\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430")) throw new Error(AI_FILM2.shots[0].action);
  if (!AI_FILM2.shots[1].action.includes("\u0434\u043E 140 \u0434\u043D\u0435\u0439")) throw new Error(AI_FILM2.shots[1].action);
  if (!AI_FILM2.shots[2].action.includes("\u0434\u043E 140 \u0434\u043D\u0435\u0439")) throw new Error(AI_FILM2.shots[2].action);
  const spoken = voiceoverText(AI_FILM2.cues);
  if (!spoken.includes("140") || /мошен/.test(spoken) || spoken.includes("\u041E\u0426\u0415\u041D\u0418\u0412\u0410\u0419\u0422\u0415")) throw new Error(spoken);
  if (spoken.includes("\u041E\u0444\u043E\u0440\u043C\u0438\u0442\u0435 \u043A\u0430\u0440\u0442\u0443")) throw new Error(spoken);
  const ai = STARTER_FORMATS.find((format) => format.id === "ai-9x16");
  if (!ai) throw new Error("no ai");
  const [file] = filesFor(ai, "\u0440\u043E\u043B\u0438\u043A", "");
  eq(file.filename, "1080x1920_\u0440\u043E\u043B\u0438\u043A_mp4.mp4");
  const stem = file.filename.replace(/\.[^.]+$/, "");
  eq(shotFrameName(stem, AI_FILM2.shots[0]), "1080x1920_\u0440\u043E\u043B\u0438\u043A_mp4_01_0.6s");
  eq(shotFrameName(stem, AI_FILM2.shots[2]), "1080x1920_\u0440\u043E\u043B\u0438\u043A_mp4_03_3.8s");
  eq(
    playableShotName(stem, AI_FILM2.shots[0], shotSubtitle(AI_FILM2.shots[0], AI_FILM2)),
    "1080x1920_\u0440\u043E\u043B\u0438\u043A_mp4_01_0.6s \xB7 \u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430"
  );
  const hold = AI_FILM2.shots[2];
  const holdName = playableShotName(stem, hold, shotSubtitle(hold, AI_FILM2));
  if (!holdName.includes("3.8s")) throw new Error(holdName);
  if (!holdName.includes("\u0434\u043E 140 \u0434\u043D\u0435\u0439")) throw new Error(holdName);
  eq(afterTimeoutMs(2), 2e3);
  eq(afterTimeoutMs(1.2), 1200);
  if (!AI_PLAYBACK.includes("\u0420\u0435\u0441\u0430\u0439\u0437\u044B") || !AI_PLAYBACK.includes("Play \u043D\u0430 \u0442\u0430\u0439\u043C\u043B\u0430\u0439\u043D\u0435 Motion")) throw new Error(AI_PLAYBACK);
  if (!AI_PLAYBACK.includes("Nano Banana")) throw new Error(AI_PLAYBACK);
  if (AI_PLAYBACK.includes("Prototype")) throw new Error(AI_PLAYBACK);
  if (/собирает scripts\/assemble-ai-film/.test(AI_PLAYBACK)) throw new Error(AI_PLAYBACK);
  let cursor = 0;
  const filmLength = totalDurationSec(AI_FILM2.shots);
  for (let index = 0; index < AI_FILM2.shots.length; index += 1) {
    const shot = AI_FILM2.shots[index];
    const last = index === AI_FILM2.shots.length - 1;
    const keys = shotOpacityKeys(cursor, shot.durationSec, filmLength, last);
    const tail = keys[keys.length - 1];
    if (!tail || tail.value !== (last ? 1 : 0)) throw new Error(`cut ${shot.index}`);
    if (keys.some((key) => key.t > filmLength)) throw new Error(`past ${shot.index}`);
    if (!shotSubtitle(shot, AI_FILM2)) throw new Error(`subtitle ${shot.index}`);
    cursor += shot.durationSec;
  }
  if (Math.round(cursor * 1e3) / 1e3 !== filmLength) throw new Error(String(cursor));
  const srt = toSrt(AI_FILM2.cues);
  if (!srt.includes("00:00:00,080 --> 00:00:00,620")) throw new Error(srt);
  if (!srt.includes("00:00:00,620 --> 00:00:05,000")) throw new Error(srt);
  if (!srt.includes("\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430")) throw new Error(srt);
  if (!srt.includes("140 \u0434\u043D\u0435\u0439")) throw new Error(srt);
  if (/мошен/.test(srt) || srt.includes("\u041E\u0444\u043E\u0440\u043C\u0438\u0442\u0435 \u043A\u0430\u0440\u0442\u0443")) throw new Error(srt);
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
test("ai film follows the brief: fraud insurance, heroine, dome, voice, up to 10 s", () => {
  eq(AI_FILM.id, "ai");
  eq(AI_FILM.shots.length, 5);
  const total = totalDurationSec(AI_FILM.shots);
  if (total > 10) throw new Error(String(total));
  const spoken = voiceoverText(AI_FILM.cues);
  for (const part of ["\u041F\u0440\u0438\u044F\u0442\u043D\u043E \u043E\u0442\u043A\u043B\u0430\u0434\u044B\u0432\u0430\u0442\u044C \u0434\u0435\u043D\u044C\u0433\u0438", "\u043F\u043E\u0434 \u0437\u0430\u0449\u0438\u0442\u043E\u0439 \u043E\u0442 \u043C\u043E\u0448\u0435\u043D\u043D\u0438\u043A\u043E\u0432", "\u0441\u0442\u0440\u0430\u0445\u043E\u0432\u043A\u0430", "\u043F\u0440\u0438\u043B\u043E\u0436\u0435\u043D\u0438\u0438 Ozon \u0411\u0430\u043D\u043A\u0430", "\u043F\u0430\u043B\u043E\u0447\u043A\u0430"]) {
    if (!spoken.includes(part)) throw new Error(`voice misses ${part}`);
  }
  if (spoken.includes("140") || spoken.includes("\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430")) throw new Error("credit-card master leaked into the AI film");
  if (!/young woman/i.test(AI_FILM.character)) throw new Error(AI_FILM.character);
  if (!/wand/i.test(AI_FILM.shots[1].prompt) || !/dome/i.test(AI_FILM.shots[2].prompt)) throw new Error("wand or dome missing");
  if (!/smile/i.test(AI_FILM.shots[4].prompt) || !/for the logo/i.test(AI_FILM.shots[4].prompt)) throw new Error(AI_FILM.shots[4].prompt);
  if (AI_FILM.logoFromSec <= 0 || AI_FILM.logoFromSec > total - 1) throw new Error("logo does not arrive at the end");
  const angles = new Set(AI_FILM.shots.map((shot) => shot.angle));
  eq(angles.size, AI_FILM.shots.length);
  const clips = filmAnimClips(AI_FILM);
  const roles = new Set(clips.map((clip) => clip.role));
  for (const shot of AI_FILM.shots) {
    const layers = depthLayers(shot, AI_FILM);
    if (layers.length < 2) throw new Error(`shot ${shot.index} has ${layers.length} layers`);
    if (layers[0].kind !== "plate") throw new Error(`shot ${shot.index} lacks a background plate`);
    for (let index = 1; index < layers.length; index += 1) {
      if (layers[index].z >= layers[index - 1].z) throw new Error(`shot ${shot.index} depth order`);
    }
    for (const layer of layers) {
      if (!roles.has(stillRole(shot.index, layer.id))) throw new Error(`missing ${stillRole(shot.index, layer.id)}`);
      if (layer.hero && !layerPrompt(layer, AI_FILM).includes(AI_FILM.character)) throw new Error(`${layer.id} lost the heroine`);
    }
  }
  for (const role of ["kv-1-headline", "kv-3-coins", "kv-3-spiral"]) {
    if (roles.has(role)) throw new Error(`master track ${role} in the AI film`);
  }
  const dome = clips.find((clip) => clip.role === "still-3-L3")?.tracks.find((item) => item.property === "SCALE_X");
  if (!dome || !(dome.keys[dome.keys.length - 1].value > dome.keys[0].value * 2)) throw new Error("dome does not grow");
  const threats = clips.find((clip) => clip.role === "still-4-L3")?.tracks.find((item) => item.property === "TRANSLATION_X");
  if (!threats || Math.abs(threats.keys[0].value) < 150) throw new Error("threats do not fly in");
  const logo = clips.find((clip) => clip.role === "logo")?.tracks[0];
  if (!logo || logo.keys[0].value !== 0 || logo.keys[logo.keys.length - 1].value !== 1) throw new Error("logo does not fade in");
  for (let index = 1; index <= AI_FILM.cues.length; index += 1) {
    if (!roles.has(`cue-${index}`)) throw new Error(`no subtitle cue-${index}`);
  }
});
test("layout builds the DOOH master film, model stills build the AI film", () => {
  eq(filmFor(true).id, "dooh-140");
  eq(filmFor(false).id, "ai");
  eq(filmById("dooh-140"), DOOH_FILM);
  eq(filmById(""), AI_FILM);
  if (motionFrameName(DOOH_FILM) === motionFrameName(AI_FILM)) throw new Error("the two films share a frame name");
  if (totalDurationSec(DOOH_FILM.shots) !== 5) throw new Error("dooh master is not five seconds");
  const dooh = shotListText("x.mp4", DOOH_FILM, false, true);
  if (!dooh.includes("\u043D\u0435 AI-\u0440\u043E\u043B\u0438\u043A")) throw new Error(dooh);
  const ai = shotListText("x.mp4", AI_FILM);
  if (!ai.includes("\u0413\u041E\u041B\u041E\u0421 \u0417\u0410 \u041A\u0410\u0414\u0420\u041E\u041C") || ai.includes("140")) throw new Error(ai);
});
test("dooh film shots follow the card entrance and never ask the model for a logo", () => {
  const AI_FILM2 = DOOH_FILM;
  const angles = new Set(AI_FILM2.shots.map((shot) => shot.angle));
  eq(angles.size, AI_FILM2.shots.length);
  for (const shot of AI_FILM2.shots) {
    if (shot.index < 3 && shot.durationSec > 1) throw new Error(`shot ${shot.index} entrance is too long`);
    const prompt = fullPrompt(shot, AI_FILM2);
    if (!prompt.includes(AI_FILM2.character)) throw new Error("character anchor missing");
    if (!prompt.includes("#005AFF")) throw new Error("brand blue missing");
    if (/logo/i.test(shot.prompt)) throw new Error(`shot ${shot.index} asks for a logo`);
    if (/\bdark\b|\bneon\b/i.test(shot.prompt)) throw new Error(`shot ${shot.index} is dark`);
    if (/flat vector|stick figure/i.test(shot.prompt)) throw new Error(`shot ${shot.index} asks for a vector`);
  }
  if (!/stylized 3D/i.test(AI_FILM2.style) || /flat vector/i.test(AI_FILM2.style)) throw new Error(AI_FILM2.style);
  if (!/credit card/i.test(AI_FILM2.character) || /young woman/i.test(AI_FILM2.character)) throw new Error(AI_FILM2.character);
  if (!/TV commercial/i.test(fullPrompt(AI_FILM2.shots[0], AI_FILM2))) throw new Error(fullPrompt(AI_FILM2.shots[0], AI_FILM2));
  for (const word of ["text", "letters", "logos", "watermark", "cropped card", "extra fingers", "deformed face"]) {
    if (!AI_FILM2.negative.toLowerCase().includes(word)) throw new Error(`negative misses ${word}`);
  }
  if (!/credit card/i.test(AI_FILM2.shots[1].prompt)) throw new Error(AI_FILM2.shots[1].prompt);
  if (!/spiral/i.test(AI_FILM2.shots[2].prompt)) throw new Error(AI_FILM2.shots[2].prompt);
  if (!/neon/.test(AI_FILM2.negative) || !/logos/.test(AI_FILM2.negative)) throw new Error(AI_FILM2.negative);
  eq(shotSubtitle(AI_FILM2.shots[0], AI_FILM2), "\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430");
  eq(shotSubtitle(AI_FILM2.shots[2], AI_FILM2), "\u0434\u043E 140 \u0434\u043D\u0435\u0439");
  eq(AI_WORDMARK, "Ozon \u0411\u0430\u043D\u043A");
  eq(AI_SUBTITLE_BAR, "#005AFF");
  if (AI_SUBTITLE_BAR_H > 180) throw new Error("subtitle bar covers the picture");
  if (AI_FILM2.shots[0].durationSec > 0.8) throw new Error("opening is longer than the reference entrance");
  if (AI_FILM2.shots[2].durationSec < 3.5) throw new Error("the hold is shorter than the reference");
  const wide = logoClearBox(1080, 1920, 4);
  eq(wide.x, edgeMarginPx(wide.h, false));
  if (wide.y + wide.h > 1920 - AI_SUBTITLE_BAR_H) throw new Error("logo overlaps the subtitle");
  if (wide.x + wide.w > 1080) throw new Error("logo leaves the frame");
  const tall = logoClearBox(1080, 1920, 0.5);
  eq(tall.x, edgeMarginPx(tall.h, true));
  if (tall.y + tall.h > 1920 - AI_SUBTITLE_BAR_H) throw new Error("tall logo overlaps the subtitle");
});
test("dooh film parallax splits depth layers and keeps subtitles above a flat ken burns", () => {
  const AI_FILM2 = DOOH_FILM;
  eq(PARALLAX.ampX, 44);
  eq(PARALLAX.ampY, 14);
  eq(PARALLAX.dollyZ, 68);
  eq(PARALLAX.yawDeg, -1.55);
  eq(PARALLAX.pitchDeg, 0.55);
  eq(PARALLAX.baseZoom, 1.14);
  eq(PARALLAX.focalLength, 1400);
  eq(PARALLAX.loopSec, 8);
  eq(PARALLAX_BATCH, 3);
  const far = parallaxPose(PARALLAX.farZ, 2.6);
  const near = parallaxPose(PARALLAX.nearZ, 2.6);
  if (Math.abs(far.x - -65.7) > 1 || Math.abs(far.y - 20.3) > 1) throw new Error(`far pose ${far.x} ${far.y}`);
  if (Math.abs(far.scale - 1.189) > 0.01) throw new Error(`far scale ${far.scale}`);
  if (Math.abs(near.x) <= Math.abs(far.x)) throw new Error("near plane does not travel more than the far plate");
  if (near.scale <= far.scale) throw new Error("dolly does not enlarge the near plane more");
  const plate = parallaxFrame(1080, 1920);
  if (plate.w <= 1080 || plate.h <= 1920) throw new Error("layer plate does not cover the frame");
  if (plate.x > 0 || plate.y > 0) throw new Error("layer plate is not centered");
  const clips = filmAnimClips(AI_FILM2);
  const byRole = new Map(clips.map((clip) => [clip.role, clip]));
  for (const shot of AI_FILM2.shots) {
    const layers = depthLayers(shot, AI_FILM2);
    if (layers.length < 3 || layers.length > 6) {
      throw new Error(`shot ${shot.index} has ${layers.length} layers`);
    }
    for (let index = 1; index < layers.length; index += 1) {
      if (layers[index].z >= layers[index - 1].z) throw new Error(`shot ${shot.index} depth order`);
    }
    const prompt = layers.map((layer) => layerPrompt(layer, AI_FILM2)).join("\n");
    if (!prompt.includes(PARALLAX_LOCK)) throw new Error(`shot ${shot.index} lost the pixel lock`);
    if (/green screen|#00FF00/i.test(prompt)) throw new Error(`shot ${shot.index} asks for a green screen`);
    for (const layer of layers) {
      const line = layerPrompt(layer, AI_FILM2);
      if (layer.kind === "rgba" && !line.includes(PARALLAX_ALPHA)) throw new Error(`${layer.id} is not a true RGBA plane`);
      if (layer.kind === "plate" && line.includes(PARALLAX_ALPHA)) throw new Error(`${layer.id} background asks to be transparent`);
      if (layer.hero && !line.includes(AI_FILM2.character)) throw new Error(`${layer.id} lost the card`);
      const role = stillRole(shot.index, layer.id);
      if (!byRole.has(role)) throw new Error(`missing ${role}`);
      if (byRole.has(`still-${shot.index}`)) throw new Error("flat still track is back");
    }
  }
  for (const role of ["logo", "cue-1", "cue-2", "kv-1-headline", "kv-3-coins", "kv-3-spiral"]) {
    if (!byRole.has(role)) throw new Error(`missing ${role}`);
  }
  for (const role of ["cash-0", "wand", "spark", "dome", "bolt", "phone", "bubble", "wink", "face", "cam-1"]) {
    if (byRole.has(role)) throw new Error(`vector role is back: ${role}`);
  }
  const props = new Set(clips.flatMap((clip) => clip.tracks.map((item) => item.property)));
  const needed = ["OPACITY", "SCALE_X", "TRANSLATION_X", "TRANSLATION_Y"];
  for (const name of needed) {
    if (!props.has(name)) throw new Error(`no ${name}`);
  }
  const cardGrow = byRole.get("still-1-L2")?.tracks.find((item) => item.property === "SCALE_X");
  if (!cardGrow || !(cardGrow.keys[cardGrow.keys.length - 1].value > cardGrow.keys[0].value + 0.15)) throw new Error("card does not grow");
  const eases = clips.flatMap((clip) => clip.tracks.flatMap((item) => item.keys.map((key) => key.ease)));
  if (!eases.includes("LINEAR")) throw new Error("camera samples are not linear");
  if (eases.some((ease) => ease !== "HOLD" && ease !== "LINEAR" && ease !== "EASE_IN_AND_OUT")) throw new Error(`unexpected ease`);
  const farDrift = byRole.get("still-3-L1")?.tracks.find((item) => item.property === "TRANSLATION_X");
  const nearDrift = byRole.get("still-3-L4")?.tracks.find((item) => item.property === "TRANSLATION_X");
  if (!farDrift || !nearDrift) throw new Error("hold layers are missing");
  const farTravel = Math.max(...farDrift.keys.map((key) => Math.abs(key.value)));
  const nearTravel = Math.max(...nearDrift.keys.map((key) => Math.abs(key.value)));
  if (nearTravel <= farTravel) throw new Error(`near ${nearTravel} is not ahead of far ${farTravel}`);
  for (const role of ["still-1-L1", "still-1-L2", "still-2-L2", "still-3-L1", "still-3-L4"]) {
    const clip = byRole.get(role);
    const scale = clip?.tracks.find((item) => item.property === "SCALE_X");
    const drift = clip?.tracks.find((item) => item.property === "TRANSLATION_X");
    if (!scale || !drift || scale.keys.length < 2 || drift.keys.length < 2) throw new Error(`${role} is frozen`);
    if (scale.keys[0].value !== 1) throw new Error(`${role} does not start at the medium zoom`);
    if (drift.keys[0].value !== 0) throw new Error(`${role} does not start centered`);
    if (scale.keys[0].value === scale.keys[scale.keys.length - 1].value && drift.keys[0].value === drift.keys[drift.keys.length - 1].value) {
      throw new Error(`${role} does not move`);
    }
    for (const key of scale.keys) {
      if (key.value < 1) throw new Error(`scale dropped under the base zoom: ${key.value}`);
    }
  }
  const opening = byRole.get("still-1-L1")?.tracks.find((item) => item.property === "SCALE_X");
  if (!opening || !(opening.keys[opening.keys.length - 1].value > opening.keys[0].value)) throw new Error("opening does not dolly in");
  const logo = byRole.get("logo")?.tracks.find((item) => item.property === "OPACITY");
  if (!logo || logo.keys[0].value !== 1 || logo.keys[0].t !== 0) throw new Error("logo is not on from the first frame");
  if (byRole.get("logo")?.tracks.some((item) => item.property !== "OPACITY")) throw new Error("logo rides the parallax");
  for (const clip of clips) {
    for (const item of clip.tracks) {
      let prev = -1;
      for (const key of item.keys) {
        if (key.t < prev || key.t > AI_FILM2.maxSec) throw new Error(`${clip.role} ${key.t}`);
        prev = key.t;
      }
    }
  }
  const fade = shotOpacityKeys(2.6, 1, 10, false);
  if (!fade.some((key) => key.value === 0 && key.ease === "EASE_IN_AND_OUT")) throw new Error("shot change is a hard cut");
  const cue = subtitleOpacityKeys(AI_FILM2.cues[0].startSec, AI_FILM2.cues[0].endSec);
  const shown3 = cue.find((key) => key.value === 1);
  if (!shown3 || shown3.t !== AI_FILM2.cues[0].startSec) throw new Error("subtitle misses the spoken line");
  if (!/credit card/i.test(AI_FILM2.shots[0].prompt)) throw new Error(AI_FILM2.shots[0].prompt);
  if (!/140-day/i.test(AI_FILM2.shots[1].prompt)) throw new Error(AI_FILM2.shots[1].prompt);
  if (!/spiral/i.test(AI_FILM2.shots[2].prompt)) throw new Error(AI_FILM2.shots[2].prompt);
  if (!/Hold the settled/i.test(AI_FILM2.shots[2].prompt)) throw new Error(AI_FILM2.shots[2].prompt);
  if (/wink/i.test(AI_FILM2.shots.map((shot) => shot.prompt).join(" "))) throw new Error("prompt still asks for a wink");
  if (!/#001EBE/.test(AI_FILM2.style) || !/#9BF050/.test(AI_FILM2.style) || !/#FF0078/.test(AI_FILM2.style)) throw new Error(AI_FILM2.style);
});
var AD_LABEL2 = "\u0420\u0435\u043A\u043B\u0430\u043C\u0430. \u0420\u0435\u043A\u043B\u0430\u043C\u043E\u0434\u0430\u0442\u0435\u043B\u044C: \u041E\u041E\u041E \xAB\u041E\u0417\u041E\u041D \u0411\u0430\u043D\u043A\xBB, \u0418\u041D\u041D 9703077050";
test("film still cache separates shots and does not store a secret", () => {
  eq(AI_STILL_RATIO, "9:16");
  const prompt = fullPrompt(AI_FILM.shots[0]);
  const key = filmStillCacheKey(1, "L1", prompt, "gemini-nano-banana-2.1", "2K", "interactions");
  eq(key, filmStillCacheKey(1, "L1", prompt, "gemini-nano-banana-2.1", "2K", "interactions"));
  if (key === filmStillCacheKey(1, "L2", prompt, "gemini-nano-banana-2.1", "2K", "interactions")) throw new Error("layers share a cache slot");
  if (key === filmStillCacheKey(2, "L1", prompt, "gemini-nano-banana-2.1", "2K", "interactions")) throw new Error("shots share a cache slot");
  if (!key.includes(prompt) || !key.includes("gemini-nano-banana-2.1")) throw new Error("cache key dropped the shot");
  if (key.includes("apiKey")) throw new Error("cache key carries a secret field");
});
test("ad mark is on the programmatic family and off the rest", () => {
  const marked = [
    "dig-prg-300x250",
    "dig-bankiros-1200x120",
    "dig-fm-1000x750",
    "dig-gnezdo-400x400",
    "dig-rent-400x300",
    "dig-scan-728x90"
  ];
  for (const id of marked) {
    const format = STARTER_FORMATS.find((item) => item.id === id);
    if (format?.adLabel !== AD_LABEL2) throw new Error(id);
  }
  const plain = ["dig-vk-600x600", "dig-vk-256x256", "dig-avito-logo-50x50", "dig-avito-m-600x750", "ooh-cf-1200x1760", "dooh-dbb-1440x720-5", "ai-9x16"];
  for (const id of plain) {
    const format = STARTER_FORMATS.find((item) => item.id === id);
    if (format?.adLabel) throw new Error(`${id} should not carry the ad line`);
  }
});
test("vk icon and avito logo stay assets without the offer bar", () => {
  const icon = STARTER_FORMATS.find((format) => format.id === "dig-vk-256x256");
  const logo = STARTER_FORMATS.find((format) => format.id === "dig-avito-logo-50x50");
  if (!icon || !logo) throw new Error("missing asset");
  eq(icon.disclaimer, "omit");
  eq(logo.disclaimer, "omit");
  eq(icon.ageMark, false);
  eq(logo.ageMark, false);
  eq(filesFor(icon, "\u043A\u0430\u043C\u043F\u0430\u043D\u0438\u044F", "VK")[0].filename, "VK_256x256");
  eq(filesFor(logo, "\u043A\u0430\u043C\u043F\u0430\u043D\u0438\u044F", "Avito")[0].filename, "Avito_50x50");
  if (expectsAgeMark(icon)) throw new Error("icon has no 18+");
  if (expectsAgeMark({ channel: "ai" })) throw new Error("ai has no 18+");
  if (!expectsAgeMark({ channel: "digital" })) throw new Error("banners keep 18+");
  if (!expectsAgeMark({ channel: "ooh", ageMark: true })) throw new Error("ooh keeps 18+");
});
test("native rent cuts only the top and bottom", () => {
  const rent = STARTER_FORMATS.find((format) => format.id === "dig-rent-400x300");
  if (!rent) throw new Error("no rent");
  const pad = safeInsets(rent.widthPx, rent.heightPx, rent);
  eq(pad.left, 0);
  eq(pad.right, 0);
  eq(pad.top, 30);
  eq(pad.bottom, 30);
  const box = safeBounds(rent.widthPx, rent.heightPx, pad);
  eq(box.x, 0);
  eq(box.w, 400);
  eq(box.y, 30);
  eq(box.h, 240);
});
test("dbb 1000x500 keeps an 800x400 box", () => {
  const dbb = STARTER_FORMATS.find((format) => format.id === "dooh-dbb-1000x500");
  if (!dbb) throw new Error("no dbb");
  const pad = safeInsets(dbb.widthPx, dbb.heightPx, dbb);
  eq(pad.left, 100);
  eq(pad.right, 100);
  eq(pad.top, 50);
  eq(pad.bottom, 50);
  const box = safeBounds(dbb.widthPx, dbb.heightPx, pad);
  eq(box.x, 100);
  eq(box.y, 50);
  eq(box.w, 800);
  eq(box.h, 400);
});
test("disclaimer area stays at least 5 percent inside the city-format inset", () => {
  const city = STARTER_FORMATS.find((format) => format.id === "ooh-cf-1200x1760");
  if (!city) throw new Error("no city");
  const safe = safeBounds(city.widthPx, city.heightPx, safeInsets(city.widthPx, city.heightPx, city));
  const naive = safe.w * Math.ceil(city.heightPx * 0.05);
  const frameArea = city.widthPx * city.heightPx;
  if (naive >= frameArea * 0.05) throw new Error("city inset no longer shows the shortfall");
  const bar = disclaimerBarBox(city.widthPx, city.heightPx, safe, city.disclaimerMinPx ?? 0);
  if (bar.w * bar.h < frameArea * 0.05 - 1) throw new Error(`bar ${bar.w}x${bar.h}`);
  if (bar.x < safe.x - 1 || bar.y < safe.y - 1 || bar.x + bar.w > safe.x + safe.w + 1 || bar.y + bar.h > safe.y + safe.h + 1) {
    throw new Error(`bar left the info field ${JSON.stringify(bar)}`);
  }
  for (const format of STARTER_FORMATS) {
    if (format.disclaimer !== "required") continue;
    const field = safeBounds(format.widthPx, format.heightPx, safeInsets(format.widthPx, format.heightPx, format));
    const placed = disclaimerBarBox(format.widthPx, format.heightPx, field, format.disclaimerMinPx ?? 0);
    const area = format.widthPx * format.heightPx;
    if (placed.w * placed.h < area * 0.05 - 1) throw new Error(`${format.id} ${placed.w}x${placed.h}`);
  }
});
test("limitations stay out of the remark list", () => {
  const font = "VK 1:1: \u0448\u0440\u0438\u0444\u0442\u0430 \u043C\u0430\u0441\u0442\u0435\u0440\u0430 \u043D\u0435\u0442 \u0432 \u044D\u0442\u043E\u0439 Figma, \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A \u043D\u0430\u0431\u0440\u0430\u043D Inter. \u0423\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u0435 GT Eesti Pro Display \u0438 \u0441\u043E\u0431\u0435\u0440\u0438\u0442\u0435 \u0437\u0430\u043D\u043E\u0432\u043E.";
  const gemini = "\u041A\u043B\u044E\u0447 Gemini \u043D\u0435 \u0443\u043A\u0430\u0437\u0430\u043D \u2014 \u0434\u0430\u043B\u0451\u043A\u0438\u0435 \u043F\u0440\u043E\u043F\u043E\u0440\u0446\u0438\u0438 \u0441\u043E\u0431\u0438\u0440\u0430\u044E\u0442\u0441\u044F \u0431\u0435\u0437 \u0434\u043E\u0440\u0438\u0441\u043E\u0432\u043A\u0438 \u0444\u043E\u043D\u0430.";
  const stills = AI_STILL_NEED_KEY;
  const stillsFailed = AI_STILL_FAILED;
  const video = "\u0412\u0438\u0434\u0435\u043E\u0441\u043B\u043E\u0439 \u0432 \u0444\u0430\u0439\u043B \u043D\u0435 \u0432\u0441\u0442\u0430\u0432\u043B\u0435\u043D: \u043F\u043B\u0430\u0433\u0438\u043D \u043C\u043E\u0436\u0435\u0442 \u043F\u043E\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u0442\u043E\u043B\u044C\u043A\u043E \u0443\u0436\u0435 \u0433\u043E\u0442\u043E\u0432\u044B\u0439 MP4 \u0438\u043B\u0438 WebM, \u0430 \u0437\u0430\u043A\u043E\u0434\u0438\u0440\u043E\u0432\u0430\u0442\u044C \u0435\u0433\u043E \u0437\u0434\u0435\u0441\u044C \u043D\u0435\u0447\u0435\u043C.";
  const narrow = "\u0423\u0437\u043A\u0438\u0439 \u0444\u043E\u0440\u043C\u0430\u0442 \u043E\u0441\u0442\u0430\u0451\u0442\u0441\u044F \u0447\u0435\u0440\u043D\u043E\u0432\u0438\u043A\u043E\u043C";
  const motion2 = "\u0422\u0430\u0439\u043C\u043B\u0430\u0439\u043D Motion \u043D\u0435 \u0437\u0430\u043F\u0438\u0441\u0430\u043B\u0441\u044F: \u0443 \u043A\u0430\u0434\u0440\u0430 \u043D\u0435\u0442 \u0442\u0430\u0439\u043C\u043B\u0430\u0439\u043D\u0430 Motion. \u041A\u0430\u0434\u0440\u044B \u043E\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u044B \u043F\u0440\u043E\u0442\u043E\u0442\u0438\u043F\u043E\u043C.";
  const dooh = "\u0422\u0430\u0439\u043C\u043B\u0430\u0439\u043D Motion \u043D\u0430 \u043A\u0430\u0434\u0440\u0435 DOOH \u043D\u0435 \u0437\u0430\u043F\u0438\u0441\u0430\u043B\u0441\u044F: \u0443 \u043A\u0430\u0434\u0440\u0430 \u043D\u0435\u0442 \u0442\u0430\u0439\u043C\u043B\u0430\u0439\u043D\u0430 Motion";
  const real = "\u0421\u043B\u043E\u0439 \xABKV\xBB \u043D\u0435 \u0441\u0434\u0432\u0438\u043D\u0443\u043B\u0441\u044F (\u043E\u0448\u0438\u0431\u043A\u0430)";
  for (const text of [font, gemini, stills, stillsFailed, video, narrow, motion2, dooh]) {
    if (!isLimitationNotice(text)) throw new Error(text);
  }
  if (isLimitationNotice(real)) throw new Error("a failed layer is still a remark");
  eq(countedRemarks([font, font, gemini, stills, video, narrow, motion2, dooh, real]), [real]);
  eq(countedRemarks([font, gemini, stills, video, narrow, motion2, dooh]), []);
});
test("a packed wide disclaimer below the TT letter is one notice, not a remark", () => {
  const ceiling = "\u0424\u043E\u0440\u043C\u0430\u0442 \u0432\u043C\u0435\u0449\u0430\u0435\u0442 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443 \u043D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 24% \u043A\u0430\u0434\u0440\u0430: \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u043F\u043E \u0422\u0422 \u0437\u0430\u043D\u0438\u043C\u0430\u0435\u0442 21%";
  const packed = wideLetterCeiling(ceiling, 13, 20, true);
  if (packed.remark) throw new Error(packed.remark);
  if (!packed.line || !packed.line.startsWith("\u0424\u043E\u0440\u043C\u0430\u0442 \u0432\u043C\u0435\u0449\u0430\u0435\u0442 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443")) throw new Error(packed.line ?? "");
  if (!packed.line.includes("13 px") || !packed.line.includes("20 px") || !packed.line.includes("\u043D\u0435 \u043F\u043E\u043C\u0435\u0449\u0430\u0435\u0442\u0441\u044F")) {
    throw new Error(packed.line);
  }
  if (!isLimitationNotice(packed.line)) throw new Error(packed.line);
  eq(countedRemarks([packed.line]), []);
  if (!disclaimerBandPacked(150, 0, 158, 20)) throw new Error("a full band is packed");
  if (!disclaimerBandPacked(136, 0, 158, 20)) throw new Error("one leftover line still fills the band");
  if (disclaimerBandPacked(80, 0, 158, 20)) throw new Error("slack in the band can still grow the type");
  const slack = wideLetterCeiling(ceiling, 13, 20, false);
  if (!slack.remark || isLimitationNotice(slack.remark)) throw new Error(slack.remark ?? "missing remark");
  eq(countedRemarks([slack.line ?? "", slack.remark]), [slack.remark]);
  const below = wideLetterCeiling("\u041A\u0430\u0440\u0442\u043E\u0447\u043A\u0430 \u0437\u0430\u043D\u0438\u043C\u0430\u0435\u0442 10% \u043A\u0430\u0434\u0440\u0430 \u043F\u0440\u0438 24%, \u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u0444\u043E\u0440\u043C\u0430\u0442 \u0432\u043C\u0435\u0449\u0430\u0435\u0442: \u0437\u0430\u0433\u043E\u043B\u043E\u0432\u043E\u043A, \u0434\u0438\u0441\u043A\u043B\u0435\u0439\u043C\u0435\u0440 \u0438 \u043F\u043E\u043B\u044F \u043D\u0435 \u043E\u0441\u0442\u0430\u0432\u043B\u044F\u044E\u0442 \u043C\u0435\u0441\u0442\u0430", 13, 20, true);
  if (!below.remark) throw new Error("a card under the ceiling stays a remark");
  eq(countedRemarks([below.remark]), [below.remark]);
  const ten = wideLetterCeiling(ceiling, 13, 20, disclaimerBandPacked(158, 0, 158));
  eq(countedRemarks([ten.line ?? ""]), []);
});
test("a full-bleed KV stays whole above the disclaimer", () => {
  const blocks = [
    { slot: "logo", name: "ozon_bank_line", x: 80, y: 48, w: 280, h: 48 },
    { slot: "headline", name: "\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430", x: 80, y: 120, w: 640, h: 90 },
    { slot: "visual", name: "KV", x: 0, y: 0, w: 1920, h: 1080 },
    { slot: "disclaimer", name: "disclaimer", x: 0, y: 1e3, w: 1920, h: 80 },
    { slot: "age", name: "age-mark", x: 1760, y: 48, w: 80, h: 40 }
  ];
  const pad = { top: 24, right: 24, bottom: 24, left: 24 };
  const settled = settleBlocks(blocks, 1920, 1080, pad);
  const remarks = geometryRemarks(settled, 1920, 1080, pad, true);
  if (remarks.length > 0) throw new Error(remarks.join(" | "));
  const visual = settled.find((block) => block.slot === "visual");
  const bar = settled.find((block) => block.slot === "disclaimer");
  if (!visual || !bar) throw new Error("missing blocks");
  if (visual.w * visual.h < 1920 * 1080 * 0.2) throw new Error("KV was cropped away");
  if (Math.abs(visual.w / visual.h - 1920 / 1080) > 0.02) throw new Error(`aspect sliced ${visual.w}x${visual.h}`);
  if (visual.y + visual.h > bar.y + 0.5) throw new Error("disclaimer covers the art");
  if (visual.x < -0.5 || visual.y < -0.5 || visual.x + visual.w > 1920.5 || visual.y + visual.h > 1080.5) {
    throw new Error("KV leaves the frame");
  }
});
test("default formats settle without remarks", () => {
  const formats = STARTER_FORMATS.filter((format) => format.defaultOn && format.channel !== "ai");
  eq(formats.length, 10);
  for (const format of formats) {
    const pad = safeInsets(format.widthPx, format.heightPx, format);
    const custom = [format.safeTopPx, format.safeRightPx, format.safeBottomPx, format.safeLeftPx].some((value) => value != null);
    const ageW = Math.max(8, Math.round(format.widthPx * 0.05));
    const ageH = Math.max(8, Math.round(format.heightPx * 0.03));
    const plan = planFrame({
      width: format.widthPx,
      height: format.heightPx,
      safePx: format.safePx,
      logoAspect: 6.5,
      stackedLogo: false,
      ageW,
      ageH,
      legal: format.disclaimer === "required",
      textShare: format.maxTextShare,
      insets: custom ? pad : void 0
    }, format.disclaimerMinPx ?? 0);
    const blocks = [
      { slot: "logo", name: "ozon_bank_line", x: plan.logo.x, y: plan.logo.y, w: plan.logo.w, h: plan.logo.h },
      { slot: "headline", name: "\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430", x: plan.text.x, y: plan.text.y, w: Math.max(8, plan.text.w * 0.55), h: Math.max(8, Math.min(plan.text.h, plan.text.h * 0.4)) },
      { slot: "visual", name: "140 1", x: 0, y: 0, w: format.widthPx, h: format.heightPx },
      { slot: "age", name: "age-mark", x: plan.age.x, y: plan.age.y, w: ageW, h: ageH }
    ];
    if (plan.legal) {
      blocks.push({
        slot: "disclaimer",
        name: "disclaimer",
        x: plan.legal.x,
        y: plan.legal.fixedY ?? plan.legal.bottom - plan.legal.minH,
        w: plan.legal.w,
        h: plan.legal.fixedH ?? plan.legal.minH
      });
    }
    const settled = settleBlocks(blocks, format.widthPx, format.heightPx, pad);
    const remarks = geometryRemarks(settled, format.widthPx, format.heightPx, pad, format.disclaimer === "required");
    if (remarks.length > 0) throw new Error(`${format.id}: ${remarks.join(" | ")}`);
  }
});
test("18+ on a wide frame sits beside the logo, and a strip keeps it under the mark", () => {
  const blocks = [
    { slot: "logo", name: "ozon_bank_line", x: 40, y: 36, w: 280, h: 48 },
    { slot: "headline", name: "\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430", x: 40, y: 110, w: 520, h: 180 },
    { slot: "visual", name: "KV", x: 700, y: 120, w: 520, h: 400 },
    { slot: "disclaimer", name: "disclaimer", x: 40, y: 560, w: 1200, h: 140 },
    { slot: "age", name: "age-mark", x: 24, y: 640, w: 70, h: 36 }
  ];
  const settled = settleBlocks(blocks, 1280, 720, { top: 0, right: 0, bottom: 0, left: 0 });
  const age = settled.find((block) => block.slot === "age");
  const logo = settled.find((block) => block.slot === "logo");
  if (!age || !logo) throw new Error("age missing");
  if (age.y > 120) throw new Error(`age left the logo line at y=${age.y}`);
  if (age.x < logo.x + logo.w) throw new Error(`age is not to the right of the logo at x=${age.x}`);
  const stripBlocks = [
    { slot: "logo", name: "ozon_bank_line", x: 8, y: 4, w: 80, h: 16 },
    { slot: "headline", name: "\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430", x: 100, y: 4, w: 180, h: 18 },
    { slot: "visual", name: "KV", x: 520, y: 4, w: 190, h: 80 },
    { slot: "disclaimer", name: "disclaimer", x: 8, y: 60, w: 420, h: 24 },
    { slot: "age", name: "age-mark", x: 8, y: 4, w: 36, h: 16 }
  ];
  const strip = settleBlocks(stripBlocks, 728, 90, { top: 0, right: 0, bottom: 0, left: 0 });
  const stripAge = strip.find((block) => block.slot === "age");
  const stripLogo = strip.find((block) => block.slot === "logo");
  const stripLegal = strip.find((block) => block.slot === "disclaimer");
  if (!stripAge || !stripLogo || !stripLegal) throw new Error("strip age missing");
  if (Math.abs(stripAge.x - stripLogo.x) > 2) throw new Error(`strip age left the logo column x=${stripAge.x}`);
  if (stripAge.y < stripLogo.y + stripLogo.h) throw new Error(`strip age is not under the logo y=${stripAge.y}`);
  if (ageSitsOnLegal(stripAge.y, stripAge.h, stripLegal.y)) throw new Error(`strip age landed on the legal row y=${stripAge.y}`);
});
test("disclaimer band grows until the text fits and the area is at least 5 percent", () => {
  const grown = growDisclaimerBox(300, 250, { x: 12, y: 220, w: 276, h: 16 }, 80, 2);
  if (grown.w * grown.h < 300 * 250 * 0.05 - 1) throw new Error(`area ${grown.w}x${grown.h}`);
  if (grown.h + 0.5 < 84) throw new Error(`text room ${grown.h}`);
  if (grown.y < -0.5 || grown.x < -0.5 || grown.y + grown.h > 250.5 || grown.x + grown.w > 300.5) {
    throw new Error(JSON.stringify(grown));
  }
  const strip = growDisclaimerBox(728, 90, { x: 400, y: 8, w: 160, h: 74 }, 40, 2);
  if (strip.w * strip.h < 728 * 90 * 0.05 - 1) throw new Error(`strip area ${strip.w}x${strip.h}`);
  if (strip.h + 0.5 < 44) throw new Error(`strip text ${strip.h}`);
});
test("city safe inset follows the info field on each side", () => {
  const city = STARTER_FORMATS.find((format) => format.id === "ooh-cf-1200x1760");
  if (!city) throw new Error("no city");
  const insetX = Math.round((city.widthPx - mmToPx(1070, 72)) / 2);
  const insetY = Math.round((city.heightPx - mmToPx(1660, 72)) / 2);
  eq(city.safeLeftPx, insetX);
  eq(city.safeRightPx, insetX);
  eq(city.safeTopPx, insetY);
  eq(city.safeBottomPx, insetY);
  if (insetX === insetY) throw new Error("city inset is not square; the sides must stay different");
});
test("scanners, gnezdo and bankiros name the contractor and the pixel size", () => {
  const scan = STARTER_FORMATS.find((format) => format.id === "dig-scan-728x90");
  const gnezdo = STARTER_FORMATS.find((format) => format.id === "dig-gnezdo-400x400");
  const gif = STARTER_FORMATS.find((format) => format.id === "dig-bankiros-1200x120");
  if (!scan || !gnezdo || !gif) throw new Error("missing digital format");
  eq(scan.fileKind, "svg");
  eq(gnezdo.fileKind, "webp");
  eq(gif.fileKind, "gif");
  eq(filesFor(scan, "\u043A\u0430\u043C\u043F\u0430\u043D\u0438\u044F", "Scanners")[0].filename, "Scanners_728x90");
  eq(filesFor(gnezdo, "\u043A\u0430\u043C\u043F\u0430\u043D\u0438\u044F", "Gnezdo")[0].filename, "Gnezdo_400x400");
  eq(filesFor(gif, "\u043A\u0430\u043C\u043F\u0430\u043D\u0438\u044F", "\u0411\u0430\u043D\u043A\u0438\u0440\u043E\u0441")[0].filename, "\u0411\u0430\u043D\u043A\u0438\u0440\u043E\u0441_1200x120");
  const webp = filesFor(gnezdo, "\u043A\u0430\u043C\u043F\u0430\u043D\u0438\u044F", "Gnezdo")[0].note ?? "";
  const gifNote = filesFor(gif, "\u043A\u0430\u043C\u043F\u0430\u043D\u0438\u044F", "\u0411\u0430\u043D\u043A\u0438\u0440\u043E\u0441")[0].note ?? "";
  if (!webp.includes("convert-delivery.mjs") || !webp.includes("200")) throw new Error(webp);
  if (!gifNote.includes("convert-delivery.mjs") || !gifNote.includes("150")) throw new Error(gifNote);
});
test("operator TT sizes: disclaimer letter and 18+ digit come through to the formats", () => {
  const dbb = STARTER_FORMATS.find((format) => format.id === "dooh-dbb-1440x720-5");
  const dss = STARTER_FORMATS.find((format) => format.id === "dooh-dss-1248x416");
  const bb = STARTER_FORMATS.find((format) => format.id === "ooh-bb-5700x2900-60");
  const dcf = STARTER_FORMATS.find((format) => format.id === "dooh-dcf-416x572");
  if (!dbb || !dss || !bb || !dcf) throw new Error("missing TT format");
  eq(dbb.legalLetterPx, 20);
  eq(dbb.ageDigitPx, 35);
  eq(dss.ageDigitPx, 27);
  eq(bb.legalLetterPx, mmToPx(35, 60));
  eq(bb.ageDigitPx, mmToPx(105, 60));
  eq(dcf.ageDigitPx, Math.round(10 * 1.75));
  eq(legalFontFloor(20, 0.5), 40);
  eq(ageFontFloor(35, 0.7), 50);
  eq(legalFontFloor(void 0), 0);
});
test("a wide frame keeps a full-width bottom disclaimer and a large card", () => {
  const chars = disclaimerText("dooh").length;
  const plan = planFrame({
    width: 1440,
    height: 720,
    safePx: 20,
    logoAspect: 6,
    stackedLogo: false,
    ageW: 60,
    ageH: 60,
    legal: true,
    legalFontPx: 40,
    legalChars: chars
  }, 36);
  if (!plan.legal) throw new Error("no legal");
  eq(plan.composition, "split");
  if (plan.legal.w < 1440 * 0.75) throw new Error(`legal is not full width: ${plan.legal.w}`);
  if (plan.legal.minH > 720 * 0.24) throw new Error(`legal band eats the card: ${plan.legal.minH}`);
  if (plan.legal.minH * plan.legal.w < 1440 * 720 * 0.05 - 1) throw new Error("legal area under 5%");
  if (plan.age.y > 80) throw new Error(`18+ left the logo line at y=${plan.age.y}`);
  if (plan.age.x < plan.logo.x + plan.logo.w) throw new Error(`18+ is not to the right of the logo at x=${plan.age.x}`);
  const ttNeed = legalTextHeight(chars, 40, plan.legal.w);
  if (ttNeed <= plan.legal.minH) throw new Error("the 40px TT size unexpectedly fits; the preference was not tested");
  const fitted = fittedLegalFont(chars, plan.legal.w, plan.legal.minH, 40);
  if (fitted >= 40) throw new Error(`font stayed at the TT size ${fitted}`);
  if (fitted < 6) throw new Error(`font collapsed to ${fitted}`);
  const metrics = achievableCard({
    width: 1440,
    height: 720,
    safePx: 20,
    logoAspect: 6,
    stackedLogo: false,
    ageW: 60,
    ageH: 60,
    legal: true,
    legalFontPx: 40,
    legalChars: chars
  }, 36);
  if (metrics.share < 0.18) throw new Error(`DBB card still a stamp at ${(metrics.share * 100).toFixed(1)}%`);
});
test("disclaimer text is bottom-aligned and the last line sits on the inset", () => {
  eq(DISCLAIMER_TEXT_ALIGN, "BOTTOM");
  const slack = disclaimerTextAnchor(1e3, { y: 700, h: 280 }, 80);
  eq(slack.align, "BOTTOM");
  eq(slack.textY, 900);
  eq(slack.gapUnderLastLine, 20);
  if (slack.textY <= 700) throw new Error("text sits on the top of a tall box");
  if (!disclaimerText("dooh").startsWith("\u041E\u041E\u041E \xAB\u041E\u0417\u041E\u041D \u0411\u0410\u041D\u041A\xBB")) throw new Error("DOOH sheet keeps the bank line");
  const dbs = STARTER_FORMATS.find((format) => format.id === "dooh-dbs-2160x3840");
  if (!dbs) throw new Error("missing 2160\xD73840");
  eq(dbs.channel, "dooh");
  eq(dbs.legalLetterPx, 25);
  eq(legalFontFloor(dbs.legalLetterPx, 0.5), 50);
  const dbsChars = disclaimerText("dooh").length;
  const dbsPlan = planFrame({
    width: dbs.widthPx,
    height: dbs.heightPx,
    safePx: dbs.safePx,
    logoAspect: 6.5,
    stackedLogo: false,
    ageW: 80,
    ageH: 50,
    legal: true,
    legalFontPx: 50,
    legalChars: dbsChars
  }, dbs.disclaimerMinPx ?? 0);
  if (!dbsPlan.legal) throw new Error("2160 lost the disclaimer");
  eq(dbsPlan.composition, "stack");
  eq(dbsPlan.legal.x, dbsPlan.logo.x);
  const dbsBand = dbsPlan.legal.minH;
  const dbsBottom = dbsPlan.legal.bottom;
  const dbsGap = dbs.heightPx - dbsBottom;
  eq(dbsGap, dbsPlan.marginBottom);
  if (dbsGap <= (dbs.legalLetterPx ?? 0)) throw new Error(`bottom inset ${dbsGap} collapsed to the letter size`);
  const packed = growDisclaimerBox(
    dbs.widthPx,
    dbs.heightPx,
    { x: dbsPlan.legal.x, y: dbsBottom - dbsBand, w: dbsPlan.legal.w, h: dbsBand },
    220,
    0
  );
  eq(packed.y + packed.h, dbsBottom);
  if (packed.h >= dbsBand) throw new Error(`tall band stayed ${packed.h}`);
  const dbsSeat = disclaimerTextAnchor(dbs.heightPx, { y: dbsBottom - dbsBand, h: dbsBand }, 220);
  eq(dbsSeat.align, "BOTTOM");
  eq(dbsSeat.gapUnderLastLine, dbsGap);
  if (dbsSeat.textY <= dbsBottom - dbsBand + 1) throw new Error("2160 text sits on the top of the band");
  const dbb = STARTER_FORMATS.find((format) => format.id === "dooh-dbb-1440x720-5");
  if (!dbb) throw new Error("missing 1440\xD7720");
  eq(dbb.legalLetterPx, 20);
  eq(dbb.ageDigitPx, 35);
  eq(dbb.safePx, 20);
  const dbbPlan = planFrame({
    width: 1440,
    height: 720,
    safePx: 20,
    logoAspect: 6.5,
    stackedLogo: false,
    ageW: 60,
    ageH: 50,
    legal: true,
    legalFontPx: 40,
    legalChars: dbsChars
  }, dbb.disclaimerMinPx ?? 0);
  if (!dbbPlan.legal || dbbPlan.legal.fixedY == null || dbbPlan.legal.fixedH == null) throw new Error("1440 lost the band");
  eq(dbbPlan.composition, "split");
  if (dbbPlan.legal.w < 1440 * 0.75) throw new Error(`legal is not full width: ${dbbPlan.legal.w}`);
  const dbbGap = 720 - (dbbPlan.legal.fixedY + dbbPlan.legal.fixedH);
  eq(dbbGap, dbbPlan.marginBottom);
  eq(dbbPlan.marginBottom, dbbPlan.logo.x);
  const fitted = fittedLegalFont(dbsChars, dbbPlan.legal.w, dbbPlan.legal.fixedH, 40);
  if (fitted >= 40) throw new Error(`20px letter unexpectedly fits at ${fitted}`);
  const dbbSeat = disclaimerTextAnchor(720, { y: dbbPlan.legal.fixedY, h: dbbPlan.legal.fixedH }, 40);
  eq(dbbSeat.align, "BOTTOM");
  eq(dbbSeat.gapUnderLastLine, dbbGap);
  if (dbbSeat.textY <= dbbPlan.legal.fixedY + 1) throw new Error("1440 text sits on the top of the band");
  const judged = wideLetterCeiling("\u0424\u043E\u0440\u043C\u0430\u0442 \u0432\u043C\u0435\u0449\u0430\u0435\u0442 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443 \u043D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 20% \u043A\u0430\u0434\u0440\u0430", 13, 20, true, false);
  if (judged.remark) throw new Error("1440 must stay one grey note, without a counted warning");
  if (!judged.line || !judged.line.includes("13")) throw new Error(judged.line ?? "missing grey note");
});
test("programmatic 1280\xD7720 disclaimer clears the cut on the DBB safe field and is white", () => {
  const format = STARTER_FORMATS.find((item) => item.id === "dig-prg-1280x720");
  if (!format) throw new Error("missing dig-prg-1280x720");
  eq(LEGAL_INK, "#FFFFFF");
  eq(format.safePx, 0);
  if (format.safeBottomPx != null) throw new Error("1280\xD7720 grew its own bottom field");
  const chars = disclaimerText("digital").length;
  const plan = planFrame({
    width: format.widthPx,
    height: format.heightPx,
    safePx: format.safePx,
    logoAspect: 6.5,
    stackedLogo: false,
    ageW: 40,
    ageH: 28,
    legal: true,
    legalFontPx: 0,
    legalChars: chars
  }, format.disclaimerMinPx ?? 0);
  if (!plan.legal || plan.legal.fixedY == null || plan.legal.fixedH == null) throw new Error("1280\xD7720 lost the disclaimer band");
  const bottom = plan.legal.fixedY + plan.legal.fixedH;
  const gap = format.heightPx - bottom;
  eq(gap, plan.marginBottom);
  eq(gap, plan.logo.x);
  if (plan.legal.bottom !== bottom) throw new Error(`disclaimer bottom ${plan.legal.bottom} is not the band edge`);
  if (plan.legal.x > format.widthPx * 0.08) throw new Error(`disclaimer is not at the left margin, x=${plan.legal.x}`);
  const mid = plan.legal.fixedY + plan.legal.fixedH / 2;
  if (Math.abs(mid - format.heightPx / 2) < format.heightPx * 0.2) throw new Error("disclaimer is centered in the frame");
  if (plan.legal.w < format.widthPx * 0.75) throw new Error(`disclaimer is not the wide band: ${plan.legal.w}`);
  const need = legalTextHeight(chars, 8, plan.legal.w);
  if (plan.legal.fixedH + 0.5 < need) throw new Error(`band ${plan.legal.fixedH}px clips the legal text`);
  if (plan.age.y > 80) throw new Error(`18+ left the logo line at y=${plan.age.y}`);
  if (plan.age.x < plan.logo.x + plan.logo.w) throw new Error(`18+ is not to the right of the logo at x=${plan.age.x}`);
  if (plan.text.y + plan.text.h > plan.legal.fixedY + 0.5) throw new Error("headline runs into the disclaimer");
});
test("scanners 728\xD790 headline stays within the strip grid and clears the disclaimer", () => {
  const format = STARTER_FORMATS.find((item) => item.id === "dig-scan-728x90");
  if (!format) throw new Error("missing dig-scan-728x90");
  const limits = typeLimits(format.widthPx, format.heightPx, "row");
  if (format.legalLetterPx != null || format.ageDigitPx != null) {
    throw new Error("Scanners page 8 has no disclaimer letter and no 18+ digit");
  }
  if (!format.hint?.includes("\u0432\u044B\u0441\u043E\u0442\u044B \u0431\u0443\u043A\u0432\u044B \u043D\u0435\u0442")) throw new Error("728\xD790 hint lost the TT note");
  eq(limits.headline.max, Math.round(format.heightPx * 0.36));
  eq(limits.disclaimer.min, 6);
  const chars = disclaimerText("digital").length;
  const ageFont = Math.max(8, Math.round(format.heightPx * 0.16));
  const ageW = Math.round(ageFont * 1.6);
  const ageH = Math.round(ageFont * 1.15);
  const plan = planFrame({
    width: format.widthPx,
    height: format.heightPx,
    safePx: format.safePx,
    logoAspect: 6.5,
    stackedLogo: false,
    ageW,
    ageH,
    legal: true,
    legalFontPx: 0,
    legalChars: chars
  }, format.disclaimerMinPx ?? 0);
  if (!plan.legal || plan.legal.fixedY == null || plan.legal.fixedH == null) throw new Error("728\xD790 lost the disclaimer");
  const gap = format.heightPx - (plan.legal.fixedY + plan.legal.fixedH);
  if (gap > 0.5) throw new Error(`disclaimer bottom inset is ${gap}px`);
  if (plan.legal.x > 24) throw new Error(`disclaimer is not bottom-left, x=${plan.legal.x}`);
  if (plan.legal.x + plan.legal.w / 2 > format.widthPx * 0.5) throw new Error("disclaimer is centered");
  if (plan.text.y + plan.text.h > plan.legal.fixedY + 0.5) throw new Error("headline overlaps the disclaimer");
  const used = fittedLegalFont(chars, plan.legal.w, plan.legal.fixedH, limits.disclaimer.min);
  eq(used, limits.disclaimer.min);
  const letter = used * X_HEIGHT_SHARE;
  if (letter !== 3) throw new Error(`disclaimer letter ${letter}px is not the 6px grid floor`);
  const area = plan.legal.w * plan.legal.fixedH / (format.widthPx * format.heightPx);
  if (area < 0.05) throw new Error(`disclaimer area ${(area * 100).toFixed(1)}% is under the 5% sheet rule`);
  if (Math.round(area * 100) < 30) throw new Error(`disclaimer area ${Math.round(area * 100)}% is under the reference third of the strip`);
  const need = legalTextHeight(chars, used, plan.legal.w);
  if (need > plan.legal.fixedH + 1) throw new Error(`band ${plan.legal.fixedH}px clips the legal text`);
  if (plan.age.y + ageH > plan.legal.fixedY + 1) throw new Error(`18+ sits on the disclaimer y=${plan.age.y}`);
  if (Math.abs(plan.age.x - plan.logo.x) > 2) throw new Error(`18+ is not under the logo, x=${plan.age.x}`);
  if (plan.age.y <= plan.logo.y) throw new Error("18+ is not below the logo");
  const digit = ageFont * DIGIT_HEIGHT_SHARE;
  if (digit < 9 || digit > 11) throw new Error(`18+ digit ${digit}px`);
  let font = limits.headline.max;
  while (font > 1 && font * 1.1 > plan.text.h + 0.5) font -= 1;
  eq(font, 32);
  if (font <= used) throw new Error(`headline ${font}px is not larger than the disclaimer`);
  if (!headlineFits("\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430", plan.text.w, plan.text.h, font)) {
    throw new Error(`headline at ${font}px does not fit ${Math.round(plan.text.w)}\xD7${Math.round(plan.text.h)}`);
  }
});
test("static rows without dpi are built and every delivery file name is unique", () => {
  for (const id of ["ooh-prism-5800x3000", "ooh-bb-6000x3000-nodpi", "ooh-prism-6000x2800"]) {
    if (!STARTER_FORMATS.some((format) => format.id === id)) throw new Error(`missing ${id}`);
  }
  const names = /* @__PURE__ */ new Map();
  for (const format of STARTER_FORMATS) {
    for (const file of filesFor(format, "\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430", "\u0410\u0433\u0435\u043D\u0442\u0441\u0442\u0432\u043E")) {
      const key = `${file.folder}/${file.filename}`;
      const otherId = names.get(key);
      if (otherId) {
        const other = STARTER_FORMATS.find((item) => item.id === otherId);
        const samePixels = Boolean(
          other && other.channel === format.channel && other.channel !== "ooh" && other.channel !== "ai" && other.widthPx === format.widthPx && other.heightPx === format.heightPx
        );
        if (!samePixels) throw new Error(`${key}: ${otherId} \u0438 ${format.id}`);
      } else {
        names.set(key, format.id);
      }
    }
  }
});
test("KV window reaches the frame edge where the master bled, but stops at text and legal", () => {
  const zone = { x: 100, y: 400, w: 800, h: 500 };
  const legal = { x: 60, y: 960, w: 880, h: 200 };
  const headline = { x: 60, y: 150, w: 600, h: 200 };
  const win = extendToEdges(zone, { l: true, r: true, t: false, b: true }, [legal, headline], 1e3, 1200, 20);
  eq(win.x, 0);
  eq(win.x + win.w, 1e3);
  eq(win.y, 400);
  eq(win.y + win.h, 940);
  const open = extendToEdges(zone, { l: false, r: true, t: true, b: false }, [headline], 1e3, 1200, 20);
  eq(open.x, 100);
  eq(open.y, 370);
  eq(open.x + open.w, 1e3);
});
test("an empty generate form keeps the gemini key already saved in the client", () => {
  const saved = { ...DEFAULT_AI, apiKey: "stored-key" };
  eq(withSavedApiKey({ ...DEFAULT_AI, apiKey: "  " }, saved).apiKey, "stored-key");
  eq(withSavedApiKey({ ...DEFAULT_AI, apiKey: " typed " }, saved).apiKey, "typed");
  eq(withSavedApiKey({ ...DEFAULT_AI, apiKey: "" }, DEFAULT_AI).apiKey, "");
});
test("the shot list asks for a nano banana key only when none is saved", () => {
  const file = "1080x1920_film_mp4.mp4";
  if (shotListText(file).includes(AI_STILL_NEED_KEY)) throw new Error("shot list nags without a missing key");
  if (!shotListText(file, AI_FILM, true).includes(AI_STILL_NEED_KEY)) throw new Error("missing key is silent");
});
var QA_SIX = [
  "ooh-cf-1200x1760",
  "dooh-dbb-1440x720-5",
  "dig-vk-1080x1350",
  "dig-prg-300x250",
  "dig-prg-720x1280",
  "dig-scan-728x90"
];
function layoutOf(format) {
  const master = pickMaster([{ width: 1920, height: 1080 }, { width: 1080, height: 1920 }], format.widthPx, format.heightPx);
  const custom = [format.safeTopPx, format.safeRightPx, format.safeBottomPx, format.safeLeftPx].some((value) => value != null);
  const pad = safeInsets(format.widthPx, format.heightPx, format);
  const row = compositionOf(format.widthPx, format.heightPx) === "row";
  const short = Math.min(format.widthPx, format.heightPx);
  const ageFont = Math.max(8, Math.round(row ? format.heightPx * 0.16 : short * 0.03));
  const ageW = Math.round(ageFont * 1.6);
  const ageH = Math.round(ageFont * 1.15);
  const copy = format.disclaimer === "omit" ? "" : disclaimerText(format.channel);
  const fontPx = Math.max(legalFontFloor(format.legalLetterPx, 0.5), typeLimits(format.widthPx, format.heightPx).disclaimer.min);
  const plan = planFrame({
    width: format.widthPx,
    height: format.heightPx,
    safePx: format.safePx,
    logoAspect: master.width > master.height ? 6.5 : 0.4,
    stackedLogo: master.height > master.width,
    ageW,
    ageH,
    legal: format.disclaimer === "required",
    textShare: format.maxTextShare,
    insets: custom ? pad : void 0,
    legalFontPx: fontPx,
    legalChars: copy.length
  }, format.disclaimerMinPx ?? 0);
  if (!plan.legal) return null;
  const hardCap = plan.legal.fixedH != null && plan.legal.maxH <= plan.legal.fixedH + 0.5;
  const usedFont = hardCap ? fittedLegalFont(copy.length, plan.legal.w, plan.legal.fixedH ?? plan.legal.minH, fontPx) : fontPx;
  const textH = legalTextHeight(copy.length, usedFont, plan.legal.w);
  const plannedH = plan.legal.fixedH ?? plan.legal.minH;
  const bandH = hardCap ? plannedH : Math.min(format.heightPx, Math.max(plannedH, textH));
  const legalY = Math.max(0, plan.legal.fixedY ?? plan.legal.bottom - bandH);
  const headH = plan.text.h;
  const composition = plan.composition;
  const legalBox = { x: plan.legal.x, y: legalY, w: plan.legal.w, h: Math.max(4, Math.min(bandH, format.heightPx - legalY)) };
  const age = plan.age;
  const blocks = [
    { slot: "logo", x: plan.logo.x, y: plan.logo.y, w: plan.logo.w, h: plan.logo.h },
    { slot: "headline", x: plan.text.x, y: plan.text.y, w: plan.text.w, h: headH },
    { slot: "disclaimer", ...legalBox },
    { slot: "age", x: age.x, y: age.y, w: ageW, h: ageH }
  ];
  const cell = brandKvCell(format.widthPx, format.heightPx, blocks, composition);
  const content = placeCard(masterCardBox(master.width, master.height), cell);
  const overlap = (box) => {
    const w = Math.min(content.x + content.w, box.x + box.w) - Math.max(content.x, box.x);
    const h = Math.min(content.y + content.h, box.y + box.h) - Math.max(content.y, box.y);
    return w > 1 && h > 1;
  };
  return {
    textH,
    bandH: blocks[2].h,
    legalY: blocks[2].y,
    fontPx,
    cell,
    content,
    blocks,
    whole: kvContained(content, cell, format.widthPx, format.heightPx),
    overlapsText: overlap(blocks[0]) || overlap(blocks[1]) || composition !== "row" && overlap(blocks[2]) || overlap(blocks[3]),
    cellShare: cell.w * cell.h / (format.widthPx * format.heightPx),
    overflow: textH > blocks[2].h + 1,
    age,
    ageH,
    ageOnLine: ageSitsOnLegal(age.y, ageH, blocks[2].y),
    legalLeft: blocks[2].x <= Math.max(format.widthPx * 0.18, (format.safeLeftPx ?? format.safePx) + 16),
    legalBottom: format.heightPx - (blocks[2].y + blocks[2].h) <= Math.max(format.heightPx * 0.2, (format.safeBottomPx ?? format.safePx) + 8)
  };
}
test("the key visual is contained whole, and a cropped card fails", () => {
  const cell = { x: 80, y: 160, w: 400, h: 500 };
  const cropped = { x: 80, y: 160, w: 400, h: 500 };
  const source = { x: 0, y: 0, w: 1406, h: 1080 };
  const fitted = containBox(source, cell);
  if (Math.abs(fitted.w / fitted.h - source.w / source.h) > 1e-3) throw new Error("contain stretched the card");
  if (kvContained(fitted, cell, 1280, 720)) throw new Error(kvContained(fitted, cell, 1280, 720) ?? "");
  const pinned = placeCard(source, cell);
  if (Math.abs(pinned.x + pinned.w - (cell.x + cell.w)) > 0.01) throw new Error("card is not on the right edge");
  if (Math.abs(pinned.y - cell.y) > 0.01) throw new Error("card is not under the headline");
  if (kvShareIssue(pinned, cell, 1280, 720)?.includes("\u0432 \u043C\u0430\u0441\u0442\u0435\u0440\u0435") && !kvShareIssue(pinned, cell, 1280, 720)?.includes("\u043D\u0435 \u043E\u0441\u0442\u0430\u0432\u043B\u044F\u044E\u0442")) {
    throw new Error(kvShareIssue(pinned, cell, 1280, 720) ?? "");
  }
  const island = { x: 200, y: 300, w: 80, h: 60 };
  if (!kvContained(island, cell, 1280, 720)) throw new Error("a small island must fail");
  const cut = { x: 40, y: 160, w: 500, h: 500 };
  if (!kvContained(cut, cell, 1280, 720)?.includes("\u043E\u0431\u0440\u0435\u0437\u0430\u043D")) throw new Error("a card past the cell must fail");
  if (cropped.w === source.w) throw new Error("guard");
  if (legalFontFloor(20, 0.5) !== 40) throw new Error("20px lowercase on 1440\xD7720 is a 40px font");
  let checked = 0;
  let passed = 0;
  const ttOverflow = [];
  const kvFail = [];
  const ageFail = [];
  for (const format of STARTER_FORMATS) {
    if (format.channel === "ai" || format.disclaimer !== "required") continue;
    const laid = layoutOf(format);
    if (!laid) throw new Error(`${format.id} lost the disclaimer`);
    checked += 1;
    const logo = laid.blocks.find((block) => block.slot === "logo");
    const besideLogo = logo != null && laid.age.x + 1 >= logo.x + logo.w;
    const underLogo = logo != null && Math.abs(laid.age.x - logo.x) <= 4 && laid.age.y >= logo.y;
    const ageOk = Boolean(logo) && (besideLogo || underLogo) && laid.age.y + laid.ageH <= laid.legalY + 1;
    if (laid.overflow) ttOverflow.push(`${format.id} font ${laid.fontPx}px text ${laid.textH}px band ${laid.bandH}px`);
    else if (laid.whole) kvFail.push(`${format.id} ${laid.whole}`);
    else if (laid.overlapsText) kvFail.push(`${format.id} overlaps text`);
    else if (!ageOk) ageFail.push(`${format.id} 18+ y=${Math.round(laid.age.y)} x=${Math.round(laid.age.x)}`);
    else passed += 1;
    if (!laid.legalLeft) throw new Error(`${format.id} disclaimer is not at the left margin`);
    if (!laid.legalBottom) throw new Error(`${format.id} disclaimer is not on the bottom edge`);
    if (!QA_SIX.includes(format.id)) continue;
    if (laid.overflow) throw new Error(`${format.id} disclaimer does not fit: text ${laid.textH} band ${laid.bandH}`);
    if (laid.whole) throw new Error(`${format.id} ${laid.whole}`);
    if (laid.overlapsText) throw new Error(`${format.id} KV overlaps text`);
    if (format.id === "dig-scan-728x90") {
      if (laid.age.y + laid.ageH > laid.legalY + 1) throw new Error("728\xD790 18+ overlaps the disclaimer");
      if (!underLogo) throw new Error("728\xD790 18+ left the place under the logo");
    } else if (!ageOk) {
      throw new Error(`${format.id} 18+ is not beside the logo`);
    }
    if (format.id === "ooh-cf-1200x1760" || format.id === "dig-vk-1080x1350" || format.id === "dig-prg-720x1280") {
      if (laid.age.y + laid.ageH > laid.legalY + 0.5) throw new Error(`${format.id} 18+ overlaps the disclaimer`);
      if (!besideLogo) throw new Error(`${format.id} 18+ is not to the right of the logo`);
    }
  }
  const wide = STARTER_FORMATS.find((format) => format.id === "dig-prg-1280x720");
  const wideLaid = wide ? layoutOf(wide) : null;
  if (!wideLaid || wideLaid.age.y > 120) throw new Error(`1280x720 18+ left the logo line at y=${wideLaid?.age.y}`);
  const wideLogo = wideLaid.blocks.find((block) => block.slot === "logo");
  if (!wideLogo || wideLaid.age.x < wideLogo.x + wideLogo.w) throw new Error(`1280x720 18+ is not to the right of the logo at x=${wideLaid.age.x}`);
  if (ageSitsOnLegal(0, wideLaid.ageH, wideLaid.legalY)) throw new Error("a top-corner 18+ must fail the disclaimer-line check");
  if (kvFail.length > 0) throw new Error(`KV cell miss:
${kvFail.join("\n")}`);
  if (ageFail.length > 0) throw new Error(`18+ off the disclaimer:
${ageFail.join("\n")}`);
  if (checked < 40) throw new Error(`only ${checked} formats checked`);
  if (passed + ttOverflow.length !== checked) throw new Error("count");
  if (ttOverflow.length > 12) throw new Error(`too many TT overflows:
${ttOverflow.join("\n")}`);
  const ceilingOf = (id) => {
    const format = STARTER_FORMATS.find((item) => item.id === id);
    const laid = format ? layoutOf(format) : null;
    if (!format || !laid) throw new Error(id);
    const share = laid.content.w * laid.content.h / (format.widthPx * format.heightPx);
    const master = pickMaster([{ width: 1920, height: 1080 }, { width: 1080, height: 1920 }], format.widthPx, format.heightPx);
    const row = compositionOf(format.widthPx, format.heightPx) === "row";
    const ageFont = Math.max(8, Math.round(row ? format.heightPx * 0.16 : Math.min(format.widthPx, format.heightPx) * 0.03));
    const ceiling = achievableCard({
      width: format.widthPx,
      height: format.heightPx,
      safePx: format.safePx,
      logoAspect: master.height > master.width ? 0.4 : 6.5,
      stackedLogo: master.height > master.width,
      ageW: Math.round(ageFont * 1.6),
      ageH: Math.round(ageFont * 1.15),
      legal: format.disclaimer === "required",
      legalFontPx: laid.fontPx,
      legalChars: disclaimerText(format.channel).length,
      insets: [format.safeTopPx, format.safeRightPx, format.safeBottomPx, format.safeLeftPx].some((value) => value != null) ? safeInsets(format.widthPx, format.heightPx, format) : void 0
    }, format.disclaimerMinPx ?? 0);
    const note = kvShareIssue(laid.content, laid.cell, format.widthPx, format.heightPx, ceiling);
    return { share, ceiling: ceiling.share, legal: ceiling.legalShare, note, composition: ceiling.composition };
  };
  const dbb = ceilingOf("dooh-dbb-1440x720-5");
  if (dbb.share < 0.18) throw new Error(`DBB card still a stamp ${dbb.share.toFixed(3)} ceiling ${dbb.ceiling.toFixed(3)} ${dbb.note ?? ""}`);
  const banner2 = ceilingOf("dig-prg-300x250");
  if (banner2.share < 0.1) throw new Error(`300x250 card ${banner2.share.toFixed(3)} ceiling ${banner2.ceiling.toFixed(3)} ${banner2.note ?? ""}`);
  if (cardMissesRoom(banner2.share, banner2.ceiling)) {
    throw new Error(`300x250 card ${banner2.share.toFixed(3)} is under the ${banner2.ceiling.toFixed(3)} ceiling ${banner2.note ?? ""}`);
  }
  if (!cardMissesRoom(0.13, 0.34)) throw new Error("13% against a 34% ceiling is the yellow remark");
  if (cardMissesRoom(0.24, 0.24)) throw new Error("a card that already fills its ceiling is not a remark");
  const strip = ceilingOf("dig-scan-728x90");
  if (!strip.note?.startsWith("\u0424\u043E\u0440\u043C\u0430\u0442 \u0432\u043C\u0435\u0449\u0430\u0435\u0442 \u043A\u0430\u0440\u0442\u043E\u0447\u043A\u0443 \u043D\u0435 \u0431\u043E\u043B\u044C\u0448\u0435 7%")) throw new Error(`728x90 ${strip.note ?? "lost the card ceiling"}`);
  if (!strip.note.includes("36%")) throw new Error(`728x90 card note lost the disclaimer share: ${strip.note}`);
  for (const id of ["dig-prg-720x1280", "dig-vk-1080x1350", "dig-prg-1280x720", "ooh-cf-1200x1760"]) {
    const laid = ceilingOf(id);
    if (laid.share < 0.3) throw new Error(`${id} regressed to ${(laid.share * 100).toFixed(1)}%`);
  }
});
test("programmatic 300\xD7250 headline fits its block and the card stays above the 13% warning", () => {
  const format = STARTER_FORMATS.find((item) => item.id === "dig-prg-300x250");
  if (!format) throw new Error("missing 300\xD7250");
  const laid = layoutOf(format);
  if (!laid) throw new Error("300\xD7250 lost the disclaimer");
  const head = laid.blocks.find((block) => block.slot === "headline");
  if (!head) throw new Error("300\xD7250 has no headline block");
  const limits = typeLimits(format.widthPx, format.heightPx, "split");
  const font = headlineColumnFont(OFFER_TITLE, head.w, limits.headline.min, limits.headline.max);
  if (!headlineFits(OFFER_TITLE, head.w, head.h, font)) {
    throw new Error(`headline \xAB${OFFER_TITLE}\xBB at ${font}px does not fit ${Math.round(head.w)}\xD7${Math.round(head.h)}`);
  }
  if (head.y + head.h < laid.legalY - 8) {
    throw new Error(`headline column stopped at ${Math.round(head.y + head.h)}, disclaimer at ${Math.round(laid.legalY)}`);
  }
  const share = laid.content.w * laid.content.h / (format.widthPx * format.heightPx);
  const master = pickMaster([{ width: 1920, height: 1080 }, { width: 1080, height: 1920 }], format.widthPx, format.heightPx);
  const row = compositionOf(format.widthPx, format.heightPx) === "row";
  const short = Math.min(format.widthPx, format.heightPx);
  const ageFont = Math.max(8, Math.round(row ? format.heightPx * 0.16 : short * 0.03));
  const ceiling = achievableCard({
    width: format.widthPx,
    height: format.heightPx,
    safePx: format.safePx,
    logoAspect: master.height > master.width ? 0.4 : 6.5,
    stackedLogo: master.height > master.width,
    ageW: Math.round(ageFont * 1.6),
    ageH: Math.round(ageFont * 1.15),
    legal: format.disclaimer === "required",
    legalFontPx: laid.fontPx,
    legalChars: disclaimerText(format.channel).length
  }, format.disclaimerMinPx ?? 0);
  if (share < 0.22) throw new Error(`300\xD7250 card fell to ${(share * 100).toFixed(1)}%`);
  if (laid.content.x + 4 < head.x + head.w * 0.5) throw new Error(`300\xD7250 card is not in the right column, x=${Math.round(laid.content.x)}`);
  if (cardMissesRoom(share, ceiling.share)) {
    throw new Error(`300\xD7250 card ${(share * 100).toFixed(1)}% against ceiling ${(ceiling.share * 100).toFixed(1)}%`);
  }
  if (!cardMissesRoom(0.13, 0.34)) throw new Error("13% against a 34% ceiling must stay a remark");
});
test("gemini failure status keeps the HTTP reason and strips the key", () => {
  const formatted = formatApiError(400, JSON.stringify({ error: { message: "API key not valid. Expected AIza or AQ." } }));
  if (!formatted.startsWith("HTTP 400:")) throw new Error(formatted);
  if (!formatted.includes("API key not valid")) throw new Error(formatted);
  const secret = "AQ.not-a-real-key";
  const dirty = formatApiError(403, `permission denied ${secret}`);
  const shown3 = stillFailure(dirty.split(secret).join("\u2026"));
  if (shown3.includes(secret)) throw new Error("status leaked the key");
  if (!shown3.startsWith(AI_STILL_FAILED)) throw new Error(shown3);
  if (!shown3.includes("HTTP 403")) throw new Error(shown3);
  if (stillFailure("") !== `${AI_STILL_FAILED} ${AI_STILL_NO_REASON}`) throw new Error("empty reason leaves a gap");
  const objectError = describeThrown({ message: "Domain not allowed" });
  if (objectError !== "Domain not allowed") throw new Error(objectError);
  if (describeThrown({ status: 0 }).includes("[object Object]")) throw new Error("plain object still stringifies as object");
  const leaked = describeThrown({ message: `blocked ${secret}` }).split(secret).join("\u2026");
  if (leaked.includes(secret)) throw new Error("reason leaked the key");
});
test("gemini request uses the documented host and the api key header", () => {
  const request = buildGeminiRequest({ ...DEFAULT_AI, apiKey: "test-key" }, "prompt", "9:16", "interactions");
  if (request.url !== "https://generativelanguage.googleapis.com/v1beta/interactions") throw new Error(request.url);
  if (request.headers["x-goog-api-key"] !== "test-key") throw new Error("header");
  const content = buildGeminiRequest({ ...DEFAULT_AI, apiKey: "test-key" }, "prompt", "9:16", "generateContent");
  if (!content.url.endsWith("/v1beta/models/gemini-nano-banana-2.1:generateContent")) throw new Error(content.url);
  if (content.headers["x-goog-api-key"] !== "test-key") throw new Error("content header");
});
test("gemini request sends only the two headers Google lets through CORS", () => {
  for (const mode of ["interactions", "generateContent"]) {
    const request = buildGeminiRequest({ ...DEFAULT_AI, apiKey: "test-key" }, "prompt", "9:16", mode, "iVBORw0KGgoAAAA");
    eq(Object.keys(request.headers).map((name) => name.toLowerCase()).sort(), ["content-type", "x-goog-api-key"]);
    if (request.body.includes("test-key") || request.url.includes("test-key")) throw new Error("key outside the header");
  }
  const content = JSON.parse(buildGeminiRequest({ ...DEFAULT_AI, apiKey: "k" }, "prompt", "9:16", "generateContent", "iVBORw0KGgoAAAA").body);
  eq(content.generationConfig, { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "9:16", imageSize: "2K" } });
  eq(content.contents[0].parts[1], { inlineData: { mimeType: "image/png", data: "iVBORw0KGgoAAAA" } });
  const steps = JSON.parse(buildGeminiRequest({ ...DEFAULT_AI, apiKey: "k" }, "prompt", "9:16", "interactions", "/9j/4AAQ").body);
  eq(steps.response_format, { type: "image", mime_type: "image/png", aspect_ratio: "9:16", image_size: "2K" });
  eq(steps.input[1], { type: "image", mime_type: "image/jpeg", data: "/9j/4AAQ" });
});
test("film stills default to generateContent; an old saved default moves once, a choice stays", () => {
  eq(DEFAULT_AI.apiMode, "generateContent");
  const old = readAiSettings({ apiKey: "k", apiMode: "interactions", model: "gemini-nano-banana-2.1" });
  eq(old.apiMode, "generateContent");
  eq(old.rev, AI_SETTINGS_REV);
  eq(old.apiKey, "k");
  eq(readAiSettings({ apiMode: "interactions", rev: AI_SETTINGS_REV }).apiMode, "interactions");
  eq(readAiSettings({ apiMode: "generateContent", rev: AI_SETTINGS_REV }).apiMode, "generateContent");
  eq(readAiSettings(null).apiMode, "generateContent");
});
test("gemini answers are read the way the docs show them", () => {
  const png = "iVBORw0KGgo" + "A".repeat(40);
  const interactions = {
    id: "int_1",
    status: "completed",
    steps: [
      { type: "thought", summary: [{ type: "image", mime_type: "image/png", data: "THOUGHT" + "B".repeat(600) }] },
      { type: "model_output", status: "done", content: [{ type: "text", text: "Here is your image" }, { type: "image", mime_type: "image/png", data: png }] }
    ]
  };
  eq(findGeminiImage(interactions), { data: png, mime: "image/png" });
  const content = {
    candidates: [{
      content: { parts: [
        { thought: true, inlineData: { mimeType: "image/png", data: "THOUGHT" + "B".repeat(600) } },
        { text: "Here is your image" },
        { inlineData: { mimeType: "image/jpeg", data: png } }
      ] },
      finishReason: "STOP"
    }]
  };
  eq(findGeminiImage(content), { data: png, mime: "image/jpeg" });
  eq(findGeminiImage({ outputs: [{ type: "image", mime_type: "image/png", data: "C".repeat(600) }] }), { data: "C".repeat(600), mime: "image/png" });
  eq(findGeminiImage({ steps: [{ type: "thought", summary: [{ type: "image", mime_type: "image/png", data: "B".repeat(600) }] }] }), null);
  eq(findGeminiImage({ candidates: [{ content: { parts: [{ text: "no picture" }] } }] }), null);
});
test("a 200 answer without a picture still says why", () => {
  const safety = describeNoImage({ candidates: [{ finishReason: "IMAGE_SAFETY", finishMessage: "Unable to show the generated image." }] });
  if (!safety.startsWith("\u0432 \u043E\u0442\u0432\u0435\u0442\u0435 \u043D\u0435\u0442 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F: ") || !safety.includes("IMAGE_SAFETY") || !safety.includes("Unable to show")) throw new Error(safety);
  const blocked = describeNoImage({ promptFeedback: { blockReason: "PROHIBITED_CONTENT" } });
  if (!blocked.includes("blockReason PROHIBITED_CONTENT")) throw new Error(blocked);
  const talk = describeNoImage({ candidates: [{ content: { parts: [{ text: "I can only describe it." }] }, finishReason: "STOP" }] });
  if (!talk.includes("\u043C\u043E\u0434\u0435\u043B\u044C \u043E\u0442\u0432\u0435\u0442\u0438\u043B\u0430 \u0442\u0435\u043A\u0441\u0442\u043E\u043C: \xABI can only describe it.\xBB")) throw new Error(talk);
  const failed2 = describeNoImage({ status: "failed", steps: [], error: { code: "image_safety", message: "Safety violations blocked image generation." } });
  if (!failed2.includes("status failed") || !failed2.includes("image_safety")) throw new Error(failed2);
  const bare = describeNoImage({}, "{}");
  if (bare !== "\u0432 \u043E\u0442\u0432\u0435\u0442\u0435 \u043D\u0435\u0442 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F: \u043E\u0442\u0432\u0435\u0442: {}") throw new Error(bare);
  if (describeNoImage(null) !== "\u0432 \u043E\u0442\u0432\u0435\u0442\u0435 \u043D\u0435\u0442 \u0438\u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u0438\u044F: \u043E\u0442\u0432\u0435\u0442 \u043F\u0443\u0441\u0442\u043E\u0439") throw new Error(describeNoImage(null));
  if (shouldTryOtherApi(safety) || shouldTryOtherApi(blocked)) throw new Error("a content block is retried on the other API");
  if (!shouldTryOtherApi(talk)) throw new Error("a text-only answer is not retried on the other API");
  if (isFatalGeminiFailure(talk) || isFatalGeminiFailure(safety)) throw new Error("one refused picture stops the whole film");
});
test("google errors keep the status, the code and the end of a long quota message", () => {
  const quotaText = "You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. \n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0, model: gemini-nano-banana-2.1\nPlease retry in 41.2s.";
  const quota = formatApiError(429, JSON.stringify({ error: { code: 429, message: quotaText, status: "RESOURCE_EXHAUSTED" } }));
  if (!quota.startsWith("HTTP 429 RESOURCE_EXHAUSTED: You exceeded")) throw new Error(quota);
  if (!quota.includes("limit: 0")) throw new Error("the free-tier part of the quota message is cut off");
  if (!explainGeminiFailure(quota).includes("\u043D\u0430 \u0431\u0435\u0441\u043F\u043B\u0430\u0442\u043D\u043E\u043C \u0442\u0430\u0440\u0438\u0444\u0435")) throw new Error(explainGeminiFailure(quota));
  const snake = formatApiError(429, JSON.stringify({ error: { code: "rate_limit_exceeded", message: "Too many requests." } }));
  eq(snake, "HTTP 429 rate_limit_exceeded: Too many requests.");
  if (!explainGeminiFailure(snake).startsWith("\u041A\u0432\u043E\u0442\u0430 Gemini \u0438\u0441\u0447\u0435\u0440\u043F\u0430\u043D\u0430")) throw new Error(explainGeminiFailure(snake));
  const wrapped = formatApiError(400, JSON.stringify([{ error: { code: 400, message: "API key not valid. Please pass a valid API key.", status: "INVALID_ARGUMENT" } }]));
  eq(wrapped, "HTTP 400 INVALID_ARGUMENT: API key not valid. Please pass a valid API key.");
  if (!explainGeminiFailure(wrapped).startsWith("Google \u043D\u0435 \u043F\u0440\u0438\u043D\u044F\u043B \u043A\u043B\u044E\u0447")) throw new Error(explainGeminiFailure(wrapped));
  const region = formatApiError(400, JSON.stringify({ error: { code: 400, message: "User location is not supported for the API use.", status: "FAILED_PRECONDITION" } }));
  if (!explainGeminiFailure(region).includes("VPN")) throw new Error(explainGeminiFailure(region));
  const unauth = formatApiError(401, JSON.stringify({ error: { code: 401, message: "Request had invalid authentication credentials.", status: "UNAUTHENTICATED" } }));
  if (!explainGeminiFailure(unauth).startsWith("Google \u043D\u0435 \u043F\u0440\u0438\u043D\u044F\u043B \u043A\u043B\u044E\u0447")) throw new Error(explainGeminiFailure(unauth));
  if (!explainGeminiFailure("\u0441\u0435\u0442\u044C: Failed to fetch").includes("\u0411\u0430\u0437\u043E\u0432\u044B\u0439 URL")) throw new Error("network hint");
  if (!explainGeminiFailure("HTTP 503 UNAVAILABLE: The model is overloaded.").includes("\u043F\u0435\u0440\u0435\u0433\u0440\u0443\u0436\u0435\u043D")) throw new Error("overload hint");
  eq(formatApiError(502, ""), "HTTP 502: \u043E\u0442\u0432\u0435\u0442 \u0431\u0435\u0437 \u0442\u0435\u043A\u0441\u0442\u0430 \u043E\u0448\u0438\u0431\u043A\u0438");
  for (const text of [quota, snake, wrapped, region, unauth, "\u0441\u0435\u0442\u044C: Failed to fetch", "\u0442\u0430\u0439\u043C\u0430\u0443\u0442: generateContent \u043D\u0435 \u043E\u0442\u0432\u0435\u0442\u0438\u043B \u0437\u0430 240 \u0441", "HTTP 503: x"]) {
    if (!isFatalGeminiFailure(text)) throw new Error(`keeps asking after: ${text}`);
    if (shouldTryOtherApi(text)) throw new Error(`other API cannot cure: ${text}`);
  }
  const unknownModel = formatApiError(404, JSON.stringify({ error: { code: "model_not_found", message: "Model is not supported by the Interactions API." } }));
  if (!shouldTryOtherApi(unknownModel)) throw new Error("unknown model does not fall back to the other API");
  if (!shouldTryOtherApi('HTTP 400 INVALID_ARGUMENT: Invalid JSON payload received. Unknown name "response_format"')) throw new Error("a rejected request shape does not fall back");
});
test("a film without stills always carries a reason, never an empty gap", () => {
  const gap = "\u041A\u043B\u044E\u0447 Nano Banana \u0443\u0436\u0435 \u0443\u043A\u0430\u0437\u0430\u043D. \u0412\u044B\u0434\u0435\u043B\u0438\u0442\u0435";
  const empty = filmStatus({ missingKey: false, ready: 0, total: 5, failure: "", motionOk: true });
  if (empty.playback.includes(gap)) throw new Error(empty.playback);
  if (!empty.playback.includes(AI_STILL_NO_REASON) || !empty.playback.endsWith(AI_PLAY_GESTURE)) throw new Error(empty.playback);
  const quota = "HTTP 429 RESOURCE_EXHAUSTED: You exceeded your current quota. * Quota exceeded for metric: generate_content_free_tier_requests, limit: 0";
  const reason = stillReason("\u0448\u043E\u0442 1 \u0438\u0437 5, \u043E\u0431\u0449\u0438\u0439 \u043A\u0430\u0434\u0440", quota, explainGeminiFailure(quota));
  if (!reason.startsWith("\u0428\u043E\u0442 1 \u0438\u0437 5, \u043E\u0431\u0449\u0438\u0439 \u043A\u0430\u0434\u0440: \u0423 \u043F\u0440\u043E\u0435\u043A\u0442\u0430 \u044D\u0442\u043E\u0433\u043E \u043A\u043B\u044E\u0447\u0430 \u043D\u0435\u0442 \u043A\u0432\u043E\u0442\u044B \u043D\u0430 \u043C\u043E\u0434\u0435\u043B\u044C")) throw new Error(reason);
  if (!reason.includes("\u0422\u0435\u043A\u0441\u0442 \u043E\u0448\u0438\u0431\u043A\u0438: HTTP 429 RESOURCE_EXHAUSTED")) throw new Error(reason);
  const failed2 = filmStatus({ missingKey: false, ready: 0, total: 5, failure: reason, motionOk: true });
  if (!failed2.playback.startsWith(AI_STILL_FAILED) || !failed2.playback.includes("HTTP 429") || !failed2.playback.endsWith(AI_PLAY_GESTURE)) throw new Error(failed2.playback);
  const long = stillReason("\u0448\u043E\u0442 2 \u0438\u0437 5, \u0441\u043B\u043E\u0439 L3", `HTTP 400: ${"x".repeat(900)}`, "\u0421\u043E\u0432\u0435\u0442 \u043E\u0441\u0442\u0430\u0451\u0442\u0441\u044F \u0446\u0435\u043B\u044B\u043C.");
  if (!long.includes("\u0421\u043E\u0432\u0435\u0442 \u043E\u0441\u0442\u0430\u0451\u0442\u0441\u044F \u0446\u0435\u043B\u044B\u043C.") || long.length > 420) throw new Error(`${long.length}: ${long}`);
  if (stillReason("", "", "") !== "\u041E\u0448\u0438\u0431\u043A\u0430 \u0431\u0435\u0437 \u0442\u0435\u043A\u0441\u0442\u0430.") throw new Error(stillReason("", "", ""));
  const partial = filmStatus({ missingKey: false, ready: 2, total: 5, failure: reason, motionOk: true });
  if (!partial.playback.includes("\u043F\u0440\u0438\u0448\u043B\u0438 \u043D\u0435 \u0432\u0441\u0435: \u0448\u043E\u0442\u043E\u0432 \u0441\u043E \u0441\u043B\u043E\u044F\u043C\u0438 2 \u0438\u0437 5") || !partial.playback.includes("HTTP 429")) throw new Error(partial.playback);
  if (partial.playback === AI_PLAYBACK) throw new Error("partial arrival reads as full success");
  eq(filmStatus({ missingKey: false, ready: 5, total: 5, failure: "", motionOk: true }).playback, AI_PLAYBACK);
  const noKey = filmStatus({ missingKey: true, ready: 0, total: 5, failure: "", motionOk: true });
  eq(noKey.playback, `${AI_STILL_NEED_KEY} ${AI_PLAY_GESTURE}`);
  const proto = filmStatus({ missingKey: false, ready: 0, total: 5, failure: reason, motionOk: false });
  if (!proto.playback.includes("HTTP 429") || proto.gesture !== AI_PROTOTYPE_GESTURE || !proto.playback.endsWith(AI_PROTOTYPE_GESTURE)) throw new Error(proto.playback);
});
test("the default path does not request paid stills", () => {
  if (DEFAULT_AI.filmStills !== false) throw new Error("film stills default on");
  const saved = readAiSettings({ apiKey: "stored-key", enabled: true, rev: AI_SETTINGS_REV });
  if (saved.filmStills !== false) throw new Error("saved settings without the flag turn stills on");
  if (requestsPaidStills(saved)) throw new Error("a stored key requests stills");
  if (requestsPaidStills(DEFAULT_AI)) throw new Error("defaults request stills");
  if (requestsPaidStills({ filmStills: false, apiKey: "stored-key" })) throw new Error("an explicit off switch still requests stills");
  if (requestsPaidStills({ filmStills: true, apiKey: "  " })) throw new Error("a blank key requests stills");
  if (!requestsPaidStills({ filmStills: true, apiKey: "stored-key" })) throw new Error("an explicit checkbox does not request stills");
  eq(readAiSettings({ filmStills: true, rev: AI_SETTINGS_REV }).filmStills, true);
  if (DEFAULT_AI.seedance !== false) throw new Error("seedance defaults on");
  if (readAiSettings({ apiKey: "sk-or-test", rev: AI_SETTINGS_REV }).seedance !== false) throw new Error("saved settings without the flag turn seedance on");
  if (requestsSeedance(DEFAULT_AI)) throw new Error("defaults request seedance");
  if (requestsSeedance({ seedance: false, apiKey: "sk-or-test" })) throw new Error("an explicit off switch still requests seedance");
  if (requestsSeedance({ seedance: true, apiKey: "  " })) throw new Error("a blank key requests seedance");
  if (!requestsSeedance({ seedance: true, apiKey: "sk-or-test" })) throw new Error("an explicit checkbox does not request seedance");
  eq(readAiSettings({ seedance: true, rev: AI_SETTINGS_REV }).seedance, true);
  if (readAiSettings({ seedance: "yes" }).seedance !== false) throw new Error("a non-boolean flag turns seedance on");
  const layout = filmStatus({ missingKey: false, ready: 0, total: 5, failure: "", motionOk: true, layout: true });
  eq(layout.playback, AI_LAYOUT_PLAYBACK);
  if (!layout.playback.includes("\u043C\u0430\u043A\u0435\u0442\u0430") || !layout.playback.includes("Nano Banana \u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u0430")) throw new Error(layout.playback);
  if (layout.playback.includes(AI_STILL_NEED_KEY) || layout.playback.includes("\u043D\u0443\u0436\u043D\u044B \u043E\u0442 Gemini")) throw new Error(layout.playback);
  if (!layout.playback.includes("Play \u043D\u0430 \u0442\u0430\u0439\u043C\u043B\u0430\u0439\u043D\u0435 Motion")) throw new Error(layout.playback);
  const list = shotListText("1080x1920_\u0440\u043E\u043B\u0438\u043A_mp4.mp4", AI_FILM, false, true);
  if (!list.includes("KV_Trail") || list.includes(AI_STILL_NEED_KEY) || list.includes("\u0441\u043B\u043E\u0438 Nano Banana")) throw new Error(list);
});
test("while stills are being drawn the status counts them instead of saying they did not arrive", () => {
  const text = filmProgressText(3, 20);
  if (!text.includes("\u0433\u043E\u0442\u043E\u0432\u043E 3 \u0438\u0437 20") || !text.includes("\u0440\u0438\u0441\u0443\u0435\u0442")) throw new Error(text);
  if (/не пришли/.test(text)) throw new Error(text);
});
test("the key visual is not cut by an inner window and the geometry report runs on a stub", () => {
  const cell = { x: 80, y: 700, w: 2e3, h: 2200 };
  const placed = placeKv(1080, 1920, cell, 2160, 3840);
  if (placed.content.x < 0 || placed.content.y < 0) throw new Error("content starts outside the frame");
  if (placed.content.x + placed.content.w > 2160.5) throw new Error("content crosses the right edge");
  if (placed.art.x + placed.art.w < 2158) throw new Error(`backdrop stops inside the frame at ${Math.round(placed.art.x + placed.art.w)}`);
  if (placed.art.y + placed.art.h + 8 < cell.y + cell.h) throw new Error("spiral stops above the disclaimer");
  const shave = kvWindowIssue(2160, 3840, { x: -30, y: 400, w: 500, h: 400 }, { x: 20, y: 400, w: 450, h: 400 });
  if (!shave?.includes("\u0441\u0440\u0435\u0437\u0430\u043D\u0430")) throw new Error(shave ?? "shaved overhang was not an error");
  const inner = kvWindowIssue(1e3, 1e3, { x: 100, y: 100, w: 800, h: 700 }, { x: 100, y: 100, w: 600, h: 500 });
  if (!inner?.includes("\u043F\u043E \u043F\u0440\u044F\u043C\u043E\u0439 \u0432\u043D\u0443\u0442\u0440\u0438 \u043A\u0430\u0434\u0440\u0430")) throw new Error(inner ?? "inner cut was not an error");
  const bleed = kvWindowIssue(2160, 3840, { x: 1700, y: 100, w: 600, h: 400 }, { x: 1700, y: 100, w: 460, h: 400 });
  if (bleed) throw new Error(`frame-edge bleed is not a cut: ${bleed}`);
  if (!kvDeadBandIssue(3840, 2e3, 3200)?.includes("\u043F\u0443\u0441\u0442\u0430\u044F \u043F\u043E\u043B\u043E\u0441\u0430")) throw new Error("a quarter-frame gap must be a remark");
  if (kvDeadBandIssue(3840, 3e3, 3020)) throw new Error("the master's zero gap must pass");
  const report = buildGeometryReport({
    masters: [{ name: "KV_Trail", w: 1080, h: 1920, layers: [{ name: "card", type: "GROUP", x: 40, y: 600, w: 900, h: 800 }] }],
    frames: [{ id: "dooh-dbs-2160x3840", name: "2160\xD73840", w: 2160, h: 3840, layers: [] }]
  });
  if (report.masters.length !== 1 || report.masters[0].layers[0]?.name !== "card") throw new Error("stub report did not keep the layer");
  if (report.frames[0]?.id !== "dooh-dbs-2160x3840") throw new Error("stub frame id");
});
test("openrouter images request uses bearer auth and the documented body", () => {
  const settings = { ...DEFAULT_AI, apiKey: "sk-or-v1-test", baseUrl: "https://openrouter.ai/api/v1" };
  const request = buildGeminiRequest(settings, "A blue square", "9:16", "generateContent", "iVBORw0KGgoAAAA");
  eq(request.url, "https://openrouter.ai/api/v1/images");
  eq(request.headers.Authorization, "Bearer sk-or-v1-test");
  if (request.headers["x-goog-api-key"]) throw new Error("google header on openrouter");
  const body = JSON.parse(request.body);
  eq(body.model, "google/gemini-nano-banana-2.1");
  eq(body.prompt, "A blue square");
  eq(body.aspect_ratio, "9:16");
  eq(body.resolution, "2K");
  eq(body.response_format, "b64_json");
  eq(body.input_references[0].type, "image_url");
  if (!String(body.input_references[0].image_url.url).startsWith("data:image/png;base64,")) throw new Error(body.input_references[0].image_url.url);
  eq(buildGeminiRequest({ ...settings, baseUrl: "openrouter.ai" }, "p", "9:16", "interactions").url, "https://openrouter.ai/api/v1/images");
  eq(openRouterModelId("google/gemini-3-pro-image"), "google/gemini-3-pro-image");
  if (!isOpenRouterHost(imageHostOf("https://eu.openrouter.ai/api/v1"))) throw new Error("eu host");
});
test("an sk-or- key with an empty base URL builds an OpenRouter request", () => {
  const open = buildGeminiRequest({ ...DEFAULT_AI, apiKey: "sk-or-test", baseUrl: "" }, "a square", "9:16", "generateContent");
  eq(open.url, "https://openrouter.ai/api/v1/images");
  eq(open.headers.Authorization, "Bearer sk-or-test");
  if (open.headers["x-goog-api-key"]) throw new Error("google header");
  eq(JSON.parse(open.body).model, "google/gemini-nano-banana-2.1");
  const google = buildGeminiRequest({ ...DEFAULT_AI, apiKey: "AQ.test-key", baseUrl: "" }, "a square", "9:16", "generateContent");
  if (!google.url.includes("generativelanguage.googleapis.com")) throw new Error(google.url);
  if (google.url.includes("openrouter.ai")) throw new Error(google.url);
  if (google.headers.Authorization) throw new Error("bearer on google");
  eq(google.headers["x-goog-api-key"], "AQ.test-key");
  const kept = buildGeminiRequest({ ...DEFAULT_AI, apiKey: "sk-or-test", baseUrl: "https://proxy.example/v1" }, "a square", "9:16", "generateContent");
  if (!kept.url.startsWith("https://proxy.example/v1/")) throw new Error(kept.url);
  if (kept.url.includes("openrouter.ai")) throw new Error(kept.url);
  const filledGoogle = buildGeminiRequest({ ...DEFAULT_AI, apiKey: "sk-or-test", baseUrl: DEFAULT_AI.baseUrl }, "a square", "9:16", "generateContent");
  if (!filledGoogle.url.includes("generativelanguage.googleapis.com") || filledGoogle.url.includes("openrouter.ai")) throw new Error(filledGoogle.url);
  eq(baseUrlFieldValue(""), "");
  eq(baseUrlFieldValue(DEFAULT_AI.baseUrl), "");
  eq(baseUrlFieldValue("https://proxy.example/v1"), "https://proxy.example/v1");
  const quota = withRouteNote("HTTP 429: Quota exceeded for metric, limit: 0", "https://openrouter.ai/api/v1");
  if (!quota.startsWith(OPENROUTER_ROUTE_NOTE) || !quota.includes("HTTP 429:")) throw new Error(quota);
  if (quota.includes("sk-or-test")) throw new Error("key leaked");
  if (explainGeminiFailure(quota).includes("Google AI Studio")) throw new Error(explainGeminiFailure(quota));
  const status = stillReason("\u0448\u043E\u0442 1 \u0438\u0437 5, \u0441\u043B\u043E\u0439 L1", quota, explainGeminiFailure(quota));
  if (!status.includes(OPENROUTER_ROUTE_NOTE) || !status.includes("HTTP 429:")) throw new Error(status);
  if (status.includes("Google AI Studio") || status.includes("sk-or-test")) throw new Error(status);
  const hidden = withRouteNote(redactSecret("HTTP 401: rejected sk-or-test", "sk-or-test"), "https://openrouter.ai/api/v1");
  if (hidden.includes("sk-or-test") || !hidden.includes("HTTP 401:")) throw new Error(hidden);
});
test("openrouter image bytes and errors keep the provider text", () => {
  const png = "iVBORw0KGgo" + "A".repeat(40);
  eq(findGeminiImage({ created: 1, data: [{ b64_json: png, media_type: "image/png" }] }), { data: png, mime: "image/png" });
  eq(findGeminiImage({ data: [{ b64_json: `data:image/png;base64,${png}` }] }), { data: png, mime: "image/png" });
  const linked = describeNoImage({ data: [{ url: "https://storage.googleapis.com/openrouter-generated-media-us/v1/x.png", media_type: "image/png" }] });
  if (!linked.includes("\u0441\u0441\u044B\u043B\u043A\u043E\u0439")) throw new Error(linked);
  const denied = formatApiError(401, JSON.stringify({ error: { message: "User not found.", code: 401 } }));
  eq(denied, "HTTP 401: User not found.");
  if (!explainGeminiFailure(denied).includes("OpenRouter \u043D\u0435 \u043F\u0440\u0438\u043D\u044F\u043B \u043A\u043B\u044E\u0447")) throw new Error(explainGeminiFailure(denied));
  const missing = formatApiError(401, JSON.stringify({ error: { message: "Missing Authentication header", code: 401 } }));
  if (!explainGeminiFailure(missing).includes("OpenRouter \u043D\u0435 \u043F\u0440\u0438\u043D\u044F\u043B \u043A\u043B\u044E\u0447")) throw new Error(explainGeminiFailure(missing));
  const broke = formatApiError(402, JSON.stringify({ error: { message: "Insufficient credits", code: 402 } }));
  if (!broke.startsWith("HTTP 402:") || !broke.includes("Insufficient credits")) throw new Error(broke);
  if (!explainGeminiFailure(broke).includes("OpenRouter")) throw new Error(explainGeminiFailure(broke));
  const limited = formatApiError(403, JSON.stringify({ error: { message: "Key limit exceeded", code: 403, metadata: { limit_source: "openrouter_key_limit" } } }));
  if (!limited.startsWith("HTTP 403:") || !limited.includes("openrouter_key_limit")) throw new Error(limited);
  if (!explainGeminiFailure(limited).includes("\u043B\u0438\u043C\u0438\u0442 \u043A\u043B\u044E\u0447\u0430")) throw new Error(explainGeminiFailure(limited));
  const google = buildGeminiRequest({ ...DEFAULT_AI, apiKey: "test-key" }, "prompt", "9:16", "generateContent");
  if (!google.url.includes("generativelanguage.googleapis.com")) throw new Error(google.url);
  if (google.headers.Authorization) throw new Error("google path gained bearer");
});
test("openrouter mock returns the documented image and strips the key", async () => {
  const previous = globalThis.fetch;
  const secret = "sk-or-v1-not-a-real-key";
  const png = "iVBORw0KGgo" + "C".repeat(40);
  const settings = { ...DEFAULT_AI, apiKey: secret, baseUrl: "https://openrouter.ai/api/v1" };
  let posts = 0;
  globalThis.fetch = (async (url, init) => {
    posts += 1;
    if (String(url) !== "https://openrouter.ai/api/v1/images") throw new Error(String(url));
    const headers = init?.headers ?? {};
    if (headers.Authorization !== `Bearer ${secret}`) throw new Error("auth header");
    if (headers["x-goog-api-key"]) throw new Error("google header");
    const body = JSON.parse(String(init?.body));
    if (body.model !== "google/gemini-nano-banana-2.1" || body.aspect_ratio !== "9:16" || body.resolution !== "2K" || body.response_format !== "b64_json") {
      throw new Error(JSON.stringify(body));
    }
    if (posts === 1) {
      if (!String(body.input_references?.[0]?.image_url?.url).startsWith("data:image/png;base64,iVBORw0KGgo")) throw new Error("reference");
      return new Response(JSON.stringify({
        created: 1748372400,
        data: [{ b64_json: png, media_type: "image/png" }],
        usage: { prompt_tokens: 0, completion_tokens: 4175, total_tokens: 4175, cost: 0.04 }
      }), { status: 200, headers: { "content-type": "application/json" } });
    }
    if (posts === 2) {
      return new Response(JSON.stringify({
        error: { code: 401, message: `User not found. ${secret}` }
      }), { status: 401, headers: { "content-type": "application/json" } });
    }
    return new Response(JSON.stringify({
      error: { code: 400, message: "unsupported parameter" }
    }), { status: 400, headers: { "content-type": "application/json" } });
  });
  try {
    const image = await fetchGemini(settings, "still", "9:16", "iVBORw0KGgoAAAA");
    eq(image, { data: png, mime: "image/png" });
    let caught = "";
    try {
      await fetchGemini(settings, "still", "9:16");
    } catch (error) {
      caught = error instanceof Error ? error.message : String(error);
    }
    if (!caught.includes(OPENROUTER_ROUTE_NOTE) || !caught.includes("HTTP 401:") || !caught.includes("User not found.")) throw new Error(caught);
    if (caught.includes(secret)) throw new Error("key leaked");
    let shape = "";
    try {
      await fetchGemini(settings, "still", "9:16");
    } catch (error) {
      shape = error instanceof Error ? error.message : String(error);
    }
    if (!shape.includes(OPENROUTER_ROUTE_NOTE) || !shape.includes("HTTP 400:") || !shape.includes("unsupported parameter")) throw new Error(shape);
    if (posts !== 3) throw new Error(`openrouter retried a rejected body: ${posts}`);
  } finally {
    globalThis.fetch = previous;
  }
});
test("the default path does not build a Seedance request", () => {
  const image = "iVBORw0KGgo";
  if (buildSeedanceRequest(DEFAULT_AI, image) !== null) throw new Error("defaults build a seedance body");
  if (buildSeedanceRequest({ ...DEFAULT_AI, apiKey: "sk-or-test" }, image) !== null) throw new Error("a stored key builds a seedance body");
  if (buildSeedanceRequest({ ...DEFAULT_AI, seedance: true, apiKey: "  " }, image) !== null) throw new Error("a blank key builds a seedance body");
  if (buildSeedanceRequest({ ...DEFAULT_AI, seedance: true, apiKey: "AQ.google" }, image) !== null) throw new Error("a google key builds a seedance body");
  if (buildSeedanceRequest({ ...DEFAULT_AI, seedance: false, apiKey: "sk-or-test", baseUrl: "https://openrouter.ai/api/v1" }, image) !== null) {
    throw new Error("the checkbox off still builds a seedance body");
  }
  const request = buildSeedanceRequest({ ...DEFAULT_AI, seedance: true, apiKey: "sk-or-test", baseUrl: "https://openrouter.ai/api/v1" }, image);
  if (!request) throw new Error("the checkbox does not build a seedance body");
  eq(request.url, "https://openrouter.ai/api/v1/videos");
  eq(request.headers.Authorization, "Bearer sk-or-test");
  eq(request.headers["Content-Type"], "application/json");
  if (request.headers["x-goog-api-key"]) throw new Error("google header on seedance");
  const body = JSON.parse(request.body);
  eq(body.model, SEEDANCE_MODEL);
  eq(body.model, "bytedance/seedance-2.5");
  eq(body.duration, 5);
  eq(body.aspect_ratio, "9:16");
  eq(body.resolution, "720p");
  eq(body.frame_images.length, 1);
  eq(body.frame_images[0].type, "image_url");
  eq(body.frame_images[0].frame_type, "first_frame");
  eq(body.frame_images[0].image_url.url, "data:image/png;base64,iVBORw0KGgo");
  if (body.generate_audio !== void 0) throw new Error("seedance body invented generate_audio");
  if (!body.prompt) throw new Error("seedance body dropped the prompt");
  const forced = buildSeedanceRequest({ ...DEFAULT_AI, seedance: true, apiKey: "sk-or-test", baseUrl: "https://generativelanguage.googleapis.com" }, image);
  if (!forced || forced.url !== "https://openrouter.ai/api/v1/videos") throw new Error(forced ? forced.url : "missing");
  if (request.body.includes("sk-or-test")) throw new Error("the key was copied into the seedance body");
  const placed = seedancePlacedStatus();
  const missed = seedanceNotInsertedStatus("createVideoAsync rejected the bytes");
  if (!placed.startsWith(SEEDANCE_SENT) || !placed.includes("\u0441\u0442\u043E\u0438\u0442 \u0441\u043B\u043E\u0435\u043C") || placed.includes("\u043D\u0435 \u0432\u0441\u0442\u0430\u0432\u043B\u0435\u043D")) throw new Error(placed);
  if (!missed.includes("\u043D\u0435 \u0432\u0441\u0442\u0430\u0432\u043B\u0435\u043D") || missed.includes("\u0441\u0442\u043E\u0438\u0442 \u0441\u043B\u043E\u0435\u043C")) throw new Error(missed);
  const job = parseSeedanceJob({
    id: "job-abc123",
    status: "completed",
    polling_url: "https://eu.openrouter.ai/api/v1/videos/job-abc123",
    unsigned_urls: ["https://storage.example.com/video.mp4", "https://openrouter.ai/api/v1/videos/job-abc123/content?index=0"]
  });
  if (!job) throw new Error("documented job did not parse");
  eq(seedanceDownloadUrl("https://openrouter.ai/api/v1", job), "https://openrouter.ai/api/v1/videos/job-abc123/content?index=0");
  const cdnOnly = parseSeedanceJob({
    id: "job-abc123",
    status: "completed",
    polling_url: "https://eu.openrouter.ai/api/v1/videos/job-abc123",
    unsigned_urls: ["https://storage.example.com/video.mp4"]
  });
  if (!cdnOnly) throw new Error("cdn job did not parse");
  eq(seedanceDownloadUrl("https://openrouter.ai/api/v1", cdnOnly), "https://eu.openrouter.ai/api/v1/videos/job-abc123/content");
  if (allowedOpenRouterVideoUrl("https://storage.example.com/video.mp4") !== null) throw new Error("cdn url was allowed");
  eq(allowedOpenRouterVideoUrl("/api/v1/videos/job-abc123"), "https://openrouter.ai/api/v1/videos/job-abc123");
});
test("seedance is fetched only when the checkbox is on", async () => {
  const image = "iVBORw0KGgo";
  const secret = "sk-or-test";
  const seen = { calls: 0 };
  const previous = globalThis.fetch;
  const mp4 = new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112, 105, 115, 111, 109]);
  globalThis.fetch = (async (url, init) => {
    seen.calls += 1;
    const target = String(url);
    if (init?.headers?.Authorization?.includes(secret) === false) throw new Error("missing bearer");
    if (String(init?.headers?.Authorization).includes(secret) && seen.calls === 1) {
      const body = JSON.parse(String(init?.body));
      if (target !== "https://openrouter.ai/api/v1/videos") throw new Error(target);
      if (body.model !== "bytedance/seedance-2.5" || body.duration !== 5 || body.frame_images?.[0]?.frame_type !== "first_frame") {
        throw new Error(JSON.stringify(body));
      }
      return new Response(JSON.stringify({
        id: "job-abc123",
        polling_url: "https://eu.openrouter.ai/api/v1/videos/job-abc123",
        status: "pending"
      }), { status: 202, headers: { "content-type": "application/json" } });
    }
    if (target === "https://eu.openrouter.ai/api/v1/videos/job-abc123") {
      return new Response(JSON.stringify({
        id: "job-abc123",
        status: "completed",
        unsigned_urls: ["https://storage.example.com/video.mp4"],
        error: `rejected ${secret}`
      }), { status: 200, headers: { "content-type": "application/json" } });
    }
    if (target === "https://eu.openrouter.ai/api/v1/videos/job-abc123/content") {
      return new Response(mp4, { status: 200, headers: { "content-type": "video/mp4" } });
    }
    throw new Error(`unexpected seedance url ${target}`);
  });
  const previousWait = seedanceLimits.pollMs;
  seedanceLimits.pollMs = 0;
  try {
    let blocked = "";
    try {
      await fetchSeedanceVideo({ ...DEFAULT_AI, apiKey: secret }, image, () => void 0, () => false);
    } catch (error) {
      blocked = error instanceof Error ? error.message : String(error);
    }
    const callCount = () => seen.calls;
    if (callCount() !== 0) throw new Error(`default settings called seedance: ${callCount()}`);
    if (!blocked.includes("\u0432\u044B\u043A\u043B\u044E\u0447\u0435\u043D\u0430") || !blocked.includes("\u043D\u0435 \u043E\u0442\u043F\u0440\u0430\u0432\u043B\u0435\u043D")) throw new Error(blocked);
    const bytes = await fetchSeedanceVideo(
      { ...DEFAULT_AI, seedance: true, apiKey: secret, baseUrl: "https://openrouter.ai/api/v1" },
      image,
      () => void 0,
      () => false
    );
    if (bytes.length !== mp4.length || bytes[4] !== 102) throw new Error("seedance bytes were not the mp4");
    if (callCount() !== 3) throw new Error(`seedance calls: ${callCount()}`);
  } finally {
    seedanceLimits.pollMs = previousWait;
    globalThis.fetch = previous;
  }
});
test("a seedance http error keeps the status and drops the key", async () => {
  const secret = "sk-or-test";
  const previous = globalThis.fetch;
  globalThis.fetch = (async () => new Response(JSON.stringify({
    error: { message: `Insufficient credits for ${secret}`, code: 402 }
  }), { status: 402, headers: { "content-type": "application/json" } }));
  try {
    let caught = "";
    try {
      await fetchSeedanceVideo(
        { ...DEFAULT_AI, seedance: true, apiKey: secret, baseUrl: "https://openrouter.ai/api/v1" },
        "iVBORw0KGgo",
        () => void 0,
        () => false
      );
    } catch (error) {
      caught = error instanceof Error ? error.message : String(error);
    }
    if (!caught.startsWith(SEEDANCE_SENT) || !caught.includes("HTTP 402")) throw new Error(caught);
    if (caught.includes(secret)) throw new Error("key leaked");
    if (!caught.includes("\u043A\u0440\u0435\u0434\u0438\u0442\u043E\u0432")) throw new Error(caught);
  } finally {
    globalThis.fetch = previous;
  }
});
test("red formats keep the logo in its block on the left inset", () => {
  const rowIds = ["dooh-dss-900x300", "dig-avito-n-720x240", "dig-prg-970x250"];
  const leftIds = ["dig-prg-300x300", "dig-prg-250x250", "dig-prg-200x200", "dig-scan-250x250"];
  for (const id of [...rowIds, ...leftIds]) {
    const format = STARTER_FORMATS.find((item) => item.id === id);
    if (!format) throw new Error(id);
    const square = format.widthPx === format.heightPx;
    const cases = square ? [[6.5, false], [0.4, true]] : [[6.5, false]];
    for (const [aspect, stacked] of cases) {
      const copy = format.disclaimer === "omit" ? "" : disclaimerText(format.channel);
      const fontPx = Math.max(legalFontFloor(format.legalLetterPx, 0.5), typeLimits(format.widthPx, format.heightPx).disclaimer.min);
      const custom = [format.safeTopPx, format.safeRightPx, format.safeBottomPx, format.safeLeftPx].some((value) => value != null);
      const plan = planFrame({
        width: format.widthPx,
        height: format.heightPx,
        safePx: format.safePx,
        logoAspect: aspect,
        stackedLogo: stacked,
        ageW: 0,
        ageH: 0,
        legal: format.disclaimer === "required",
        legalFontPx: fontPx,
        legalChars: copy.length,
        insets: custom ? safeInsets(format.widthPx, format.heightPx, format) : void 0
      }, format.disclaimerMinPx ?? 0);
      const source = { x: 0, y: 0, w: stacked ? 400 : 520, h: stacked ? 62 : 80 };
      const placed = placeLogoCluster([source], plan.logo, format.widthPx);
      const w = source.w * placed[0].k;
      const h = source.h * placed[0].k;
      const x = placed[0].x;
      const y = placed[0].y;
      if (h > plan.logo.h + 1 || y < plan.logo.y - 1 || y + h > plan.logo.y + plan.logo.h + 1) {
        throw new Error(`${id} logo leaves its block ${Math.round(w)}\xD7${Math.round(h)} at ${Math.round(x)},${Math.round(y)} zone ${Math.round(plan.logo.w)}\xD7${Math.round(plan.logo.h)}`);
      }
      const center = (format.widthPx - w) / 2;
      if (w < format.widthPx * 0.7 && Math.abs(x - center) < 4) throw new Error(`${id} logo was centered`);
      const inset = logoLeftInset(h, h > w, format.widthPx, w);
      if (rowIds.includes(id)) {
        if (Math.abs(x - plan.logo.x) > 1.5) throw new Error(`${id} logo left the card column x=${Math.round(x)} zone ${Math.round(plan.logo.x)}`);
        if (x <= inset + 1) throw new Error(`${id} logo was pulled onto the card`);
      } else {
        const pad = safeInsets(format.widthPx, format.heightPx, format);
        if (x > Math.max(pad.left, 8) + h * 1.5) {
          throw new Error(`${id} logo is not on the left inset x=${Math.round(x)} h=${Math.round(h)}`);
        }
        if (Math.abs(x - inset) > 1.5) throw new Error(`${id} inset ${Math.round(x)} expected ${inset}`);
      }
    }
  }
});
test("320\xD7100 and 300\xD7100 keep the full disclaimer inside and off the logo", () => {
  for (const id of ["dig-prg-320x100", "dig-prg-300x100"]) {
    const format = STARTER_FORMATS.find((item) => item.id === id);
    if (!format) throw new Error(id);
    const laid = layoutOf(format);
    if (!laid) throw new Error(`${id} lost the disclaimer`);
    const legal = laid.blocks.find((block) => block.slot === "disclaimer");
    const logo = laid.blocks.find((block) => block.slot === "logo");
    const head = laid.blocks.find((block) => block.slot === "headline");
    if (!legal || !logo || !head) throw new Error(id);
    if (legal.x < -0.5 || legal.y < -0.5 || legal.x + legal.w > format.widthPx + 0.5 || legal.y + legal.h > format.heightPx + 0.5) {
      throw new Error(`${id} disclaimer leaves the frame`);
    }
    if (legal.w < format.widthPx * 0.7) throw new Error(`${id} disclaimer is not full width ${Math.round(legal.w)}`);
    const copy = disclaimerText(format.channel);
    if (!copy.includes("140 \u0434\u043D\u0435\u0439") || !copy.includes("\u041E\u0426\u0415\u041D\u0418\u0412\u0410\u0419\u0422\u0415")) throw new Error("disclaimer words were dropped");
    if (legalTextHeight(copy.length, 4, legal.w) > legal.h + 1) {
      throw new Error(`${id} 4px legal line is taller than the band ${legal.h}`);
    }
    const hits = (box) => {
      const overlapW = Math.min(box.x + box.w, legal.x + legal.w) - Math.max(box.x, legal.x);
      const overlapH = Math.min(box.y + box.h, legal.y + legal.h) - Math.max(box.y, legal.y);
      return overlapW > 1 && overlapH > 1;
    };
    if (hits(logo) || hits(head)) throw new Error(`${id} logo or headline overlaps the disclaimer`);
  }
});
test("Avito 50\xD750 headline stays inside the frame", () => {
  const format = STARTER_FORMATS.find((item) => item.id === "dig-avito-logo-50x50");
  if (!format) throw new Error("missing 50\xD750");
  if (aspectOf(format.widthPx, format.heightPx) === "strip") throw new Error("50\xD750 was treated as a strip");
  const plan = planFrame({
    width: format.widthPx,
    height: format.heightPx,
    safePx: format.safePx,
    logoAspect: 6.5,
    stackedLogo: false,
    ageW: 0,
    ageH: 0,
    legal: false
  });
  if (plan.composition === "row") throw new Error("50\xD750 is still a row");
  const box = plan.text;
  if (box.x < -0.5 || box.y < -0.5 || box.x + box.w > format.widthPx + 0.5 || box.y + box.h > format.heightPx + 0.5) {
    throw new Error(`headline leaves 50\xD750 ${Math.round(box.x)},${Math.round(box.y)} ${Math.round(box.w)}\xD7${Math.round(box.h)}`);
  }
});
function boxesHit(a, b) {
  return a.x < b.x + b.w - 1 && a.x + a.w > b.x + 1 && a.y < b.y + b.h - 1 && a.y + a.h > b.y + 1;
}
test("DBB 720\xD7360 and 576\xD7288 use the sheet disclaimer, not a derived 53 px digit", () => {
  for (const id of ["dooh-dbb-720x360-5", "dooh-dbb-576x288", "dooh-dbb-720x360-10"]) {
    const format = STARTER_FORMATS.find((item) => item.id === id);
    if (!format) throw new Error(id);
    eq(format.legalLetterPx, 30);
    if (format.ageDigitPx != null) throw new Error(`${id} invented an 18+ digit of ${format.ageDigitPx} px`);
    const short = Math.min(format.widthPx, format.heightPx);
    const font = Math.max(8, Math.round(short * 0.03));
    const ageW = Math.round(font * 1.6);
    const ageH = Math.round(font * 1.15);
    const copy = disclaimerText(format.channel);
    const fontPx = Math.max(legalFontFloor(format.legalLetterPx, 0.5), typeLimits(format.widthPx, format.heightPx, "split").disclaimer.min);
    const plan = planFrame({
      width: format.widthPx,
      height: format.heightPx,
      safePx: format.safePx,
      logoAspect: 6.5,
      stackedLogo: false,
      ageW,
      ageH,
      legal: true,
      legalFontPx: fontPx,
      legalChars: copy.length
    }, format.disclaimerMinPx ?? 0);
    const age = { x: plan.age.x, y: plan.age.y, w: ageW, h: ageH };
    if (plan.age.x + 1 < plan.logo.x + plan.logo.w) throw new Error(`${id} 18+ is not to the right of the logo`);
    if (boxesHit(plan.text, age)) throw new Error(`${id} headline overlaps 18+`);
    const tallFont = 64;
    const tall = planFrame({
      width: format.widthPx,
      height: format.heightPx,
      safePx: format.safePx,
      logoAspect: 6.5,
      stackedLogo: false,
      ageW: Math.round(tallFont * 1.6),
      ageH: Math.round(tallFont * 1.15),
      legal: true,
      legalFontPx: fontPx,
      legalChars: copy.length
    }, format.disclaimerMinPx ?? 0);
    const tallAge = { x: tall.age.x, y: tall.age.y, w: Math.round(tallFont * 1.6), h: Math.round(tallFont * 1.15) };
    if (boxesHit(tall.text, tallAge)) throw new Error(`${id} a 45 px digit still overlaps the headline`);
    if (tall.age.x + 1 < tall.logo.x + tall.logo.w) throw new Error(`${id} tall 18+ left the logo line`);
    const limits = typeLimits(format.widthPx, format.heightPx, "split");
    if (limits.headline.max <= limits.disclaimer.min) throw new Error(`${id} headline is not larger than the disclaimer`);
    const bandH = plan.legal?.fixedH ?? plan.legal?.minH ?? 0;
    const fitted = fittedLegalFont(copy.length, plan.legal?.w ?? format.widthPx, bandH, fontPx);
    const headFont = headlineColumnFont(OFFER_TITLE, plan.text.w, limits.headline.min, limits.headline.max);
    if (headFont <= fitted) throw new Error(`${id} headline ${headFont}px is not above the fitted disclaimer ${fitted}px`);
  }
});
test("yellow formats grow the card to the ceiling once the logo is back on the grid", () => {
  const ids = [
    "dooh-dss-1248x416",
    "dooh-dss-900x300",
    "dig-avito-n-720x240",
    "dig-avito-logo-50x50",
    "dig-prg-970x250",
    "dig-prg-320x100",
    "dig-prg-300x100",
    "dig-prg-1000x120",
    "dig-bankiros-1200x240",
    "dig-bankiros-1200x500",
    "dig-avito-m-1372x512",
    "dig-scan-728x90"
  ];
  for (const id of ids) {
    const format = STARTER_FORMATS.find((item) => item.id === id);
    if (!format) throw new Error(id);
    const master = pickMaster([{ width: 1920, height: 1080 }, { width: 1080, height: 1920 }], format.widthPx, format.heightPx);
    const squareLogo = format.id === "dig-avito-logo-50x50";
    const stacked = squareLogo ? false : master.height > master.width;
    const aspect = squareLogo ? 6.5 : stacked ? 0.4 : 6.5;
    const row = compositionOf(format.widthPx, format.heightPx) === "row";
    const short = Math.min(format.widthPx, format.heightPx);
    const ageFont = format.ageMark === false ? 0 : Math.max(8, Math.round(row ? format.heightPx * 0.16 : short * 0.03), format.ageDigitPx ? Math.ceil(format.ageDigitPx / 0.7) : 0);
    const ageW = ageFont > 0 ? Math.round(ageFont * 1.6) : 0;
    const ageH = ageFont > 0 ? Math.round(ageFont * 1.15) : 0;
    const copy = format.disclaimer === "omit" ? "" : disclaimerText(format.channel);
    const fontPx = Math.max(legalFontFloor(format.legalLetterPx, 0.5), typeLimits(format.widthPx, format.heightPx).disclaimer.min);
    const custom = [format.safeTopPx, format.safeRightPx, format.safeBottomPx, format.safeLeftPx].some((value) => value != null);
    const input = {
      width: format.widthPx,
      height: format.heightPx,
      safePx: format.safePx,
      logoAspect: aspect,
      stackedLogo: stacked,
      ageW,
      ageH,
      legal: format.disclaimer === "required",
      textShare: format.maxTextShare,
      insets: custom ? safeInsets(format.widthPx, format.heightPx, format) : void 0,
      legalFontPx: copy ? fontPx : 0,
      legalChars: copy.length
    };
    const plan = planFrame(input, format.disclaimerMinPx ?? 0);
    const ceiling = achievableCard(input, format.disclaimerMinPx ?? 0);
    const source = { x: 0, y: 0, w: stacked ? 400 : 520, h: stacked ? 62 : 80 };
    const placed = placeLogoCluster([source], plan.logo, format.widthPx);
    const logo = {
      x: placed[0].x,
      y: placed[0].y,
      w: source.w * placed[0].k,
      h: source.h * placed[0].k
    };
    const legalH = plan.legal ? plan.legal.fixedH ?? plan.legal.minH : 0;
    const legalY = plan.legal ? plan.legal.fixedY ?? Math.max(0, plan.legal.bottom - legalH) : format.heightPx;
    const legalBox = plan.legal ? { x: plan.legal.x, y: legalY, w: plan.legal.w, h: Math.max(4, Math.min(legalH, format.heightPx - legalY)) } : null;
    const blocks = [
      { slot: "logo", ...logo },
      { slot: "headline", ...plan.text },
      ...legalBox ? [{ slot: "disclaimer", ...legalBox }] : [],
      ...ageW > 0 ? [{ slot: "age", x: plan.age.x, y: plan.age.y, w: ageW, h: ageH }] : []
    ];
    const cell = brandKvCell(format.widthPx, format.heightPx, blocks, plan.composition);
    const content = placeKv(master.width, master.height, cell, format.widthPx, format.heightPx).content;
    const share = content.w * content.h / (format.widthPx * format.heightPx);
    if (cardMissesRoom(share, ceiling.share)) {
      throw new Error(`${id} card ${(share * 100).toFixed(1)}% is under the ${(ceiling.share * 100).toFixed(1)}% ceiling`);
    }
    if (kvContained(content, cell, format.widthPx, format.heightPx)) {
      throw new Error(`${id} ${kvContained(content, cell, format.widthPx, format.heightPx)}`);
    }
    if (id === "dig-scan-728x90") {
      if (!legalBox || legalBox.x > 24) throw new Error(`728\xD790 disclaimer is not left-aligned x=${legalBox?.x}`);
      if (legalBox.w < format.widthPx * 0.75) throw new Error(`728\xD790 disclaimer is not full width ${legalBox.w}`);
      if (share + 5e-3 < 0.07) throw new Error(`728\xD790 card fell to ${(share * 100).toFixed(1)}%`);
    }
    if (id === "dig-prg-320x100" || id === "dig-prg-300x100") {
      if (!legalBox) throw new Error(`${id} lost the disclaimer`);
      if (legalBox.x < -0.5 || legalBox.y < -0.5 || legalBox.x + legalBox.w > format.widthPx + 0.5 || legalBox.y + legalBox.h > format.heightPx + 0.5) {
        throw new Error(`${id} disclaimer leaves the frame`);
      }
      if (boxesHit(logo, legalBox) || boxesHit(plan.text, legalBox)) throw new Error(`${id} disclaimer overlaps the logo or headline`);
    }
    if (id === "dooh-dss-900x300" && share + 5e-3 < 0.17) throw new Error(`DSS 900\xD7300 card ${(share * 100).toFixed(1)}%`);
    if (id === "dig-prg-970x250" && share + 5e-3 < 0.15) throw new Error(`970\xD7250 card ${(share * 100).toFixed(1)}%`);
  }
});
test("wide DBB cards at the disclaimer ceiling are not a red stamp", () => {
  const shares = [];
  for (const id of ["dooh-dbb-720x360-5", "dooh-dbb-720x360-10", "dooh-dbb-576x288"]) {
    const format = STARTER_FORMATS.find((item) => item.id === id);
    const laid = format ? layoutOf(format) : null;
    if (!format || !laid) throw new Error(id);
    const share = laid.content.w * laid.content.h / (format.widthPx * format.heightPx);
    const master = pickMaster([{ width: 1920, height: 1080 }, { width: 1080, height: 1920 }], format.widthPx, format.heightPx);
    const row = compositionOf(format.widthPx, format.heightPx) === "row";
    const ageFont = Math.max(8, Math.round(row ? format.heightPx * 0.16 : Math.min(format.widthPx, format.heightPx) * 0.03));
    const ceiling = achievableCard({
      width: format.widthPx,
      height: format.heightPx,
      safePx: format.safePx,
      logoAspect: master.height > master.width ? 0.4 : 6.5,
      stackedLogo: master.height > master.width,
      ageW: Math.round(ageFont * 1.6),
      ageH: Math.round(ageFont * 1.15),
      legal: true,
      legalFontPx: laid.fontPx,
      legalChars: disclaimerText(format.channel).length
    }, format.disclaimerMinPx ?? 0);
    const ratio = format.widthPx / format.heightPx;
    const stamp = wideStampIssue(share, ceiling.share, ceiling.composition, ratio);
    if (stamp) throw new Error(`${id} ${stamp} share ${share.toFixed(3)} ceiling ${ceiling.share.toFixed(3)}`);
    if (cardMissesRoom(share, ceiling.share)) {
      throw new Error(`${id} card ${(share * 100).toFixed(1)}% is under the ${(ceiling.share * 100).toFixed(1)}% ceiling`);
    }
    shares.push(`${id} ${(share * 100).toFixed(1)}%/${(ceiling.share * 100).toFixed(1)}%`);
  }
  if (wideStampIssue(0.13, 0.11, "split", 2)) throw new Error("13% at an 11% ceiling must not be a stamp");
  if (wideStampIssue(0.09, 0.06, "split", 2)) throw new Error("9% at a 6% ceiling must not be a stamp");
  if (!wideStampIssue(0.09, 0.3, "split", 2)?.includes("\u043C\u0430\u0440\u043A\u043E\u0439")) throw new Error("a card under a real ceiling stays red");
  if (shares.length !== 3) throw new Error(shares.join(" "));
});
test("a short wide letter that cannot sit beside the card is one grey notice", () => {
  const ids = ["dooh-dcf-416x572", "dooh-dcb-440x320", "dooh-dcb-770x562", "dooh-dbb-1000x500"];
  for (const id of ids) {
    const format = STARTER_FORMATS.find((item) => item.id === id);
    if (!format || !format.legalLetterPx) throw new Error(id);
    const master = pickMaster([{ width: 1920, height: 1080 }, { width: 1080, height: 1920 }], format.widthPx, format.heightPx);
    const copy = disclaimerText(format.channel);
    const ttFont = legalFontFloor(format.legalLetterPx, 0.5);
    const fontPx = Math.max(ttFont, typeLimits(format.widthPx, format.heightPx).disclaimer.min);
    const custom = [format.safeTopPx, format.safeRightPx, format.safeBottomPx, format.safeLeftPx].some((value) => value != null);
    const plan = planFrame({
      width: format.widthPx,
      height: format.heightPx,
      safePx: format.safePx,
      logoAspect: master.height > master.width ? 0.4 : 6.5,
      stackedLogo: master.height > master.width,
      ageW: 28,
      ageH: 18,
      legal: true,
      legalFontPx: fontPx,
      legalChars: copy.length,
      insets: custom ? safeInsets(format.widthPx, format.heightPx, format) : void 0
    }, format.disclaimerMinPx ?? 0);
    if (!plan.legal || plan.composition !== "split") throw new Error(`${id} composition ${plan.composition}`);
    const bandH = plan.legal.fixedH ?? plan.legal.minH;
    const ttNeed = legalTextHeight(copy.length, ttFont, plan.legal.w);
    const ttFits = ttNeed <= bandH + 1;
    const used = fittedLegalFont(copy.length, plan.legal.w, bandH, ttFont);
    const letter = used * 0.5;
    if (!(letter < format.legalLetterPx - 0.5)) throw new Error(`${id} letter ${letter} already meets ${format.legalLetterPx}`);
    if (ttFits) throw new Error(`${id} TT font fits the band, so the yellow warning is still earned`);
    const ceiling = achievableCard({
      width: format.widthPx,
      height: format.heightPx,
      safePx: format.safePx,
      logoAspect: master.height > master.width ? 0.4 : 6.5,
      stackedLogo: master.height > master.width,
      ageW: 28,
      ageH: 18,
      legal: true,
      legalFontPx: fontPx,
      legalChars: copy.length,
      insets: custom ? safeInsets(format.widthPx, format.heightPx, format) : void 0
    }, format.disclaimerMinPx ?? 0);
    const laid = layoutOf(format);
    if (!laid) throw new Error(id);
    const note = kvShareIssue(laid.content, laid.cell, format.widthPx, format.heightPx, ceiling);
    const judged = wideLetterCeiling(note, letter, format.legalLetterPx, false, false);
    if (judged.remark) throw new Error(`${id} ${judged.remark}`);
    if (!judged.line || !isLimitationNotice(judged.line)) throw new Error(`${id} ${judged.line ?? "empty"}`);
    eq(countedRemarks([judged.line]), []);
  }
  const tall = STARTER_FORMATS.find((item) => item.id === "dig-vk-1080x1350");
  if (!tall || compositionOf(tall.widthPx, tall.heightPx) === "split") throw new Error("a tall frame is not the wide-letter path");
});
test("the layout film moves kv layers and keeps paid calls off", () => {
  const AI_FILM2 = DOOH_FILM;
  if (DEFAULT_AI.filmStills || DEFAULT_AI.seedance) throw new Error("paid film flags default on");
  if (requestsPaidStills(DEFAULT_AI) || requestsSeedance({ ...DEFAULT_AI, apiKey: "sk-or-test" })) {
    throw new Error("default settings still request a paid film");
  }
  const scales = [1, 2, 3].map((index) => kvMotionPlace(index, "card").scale);
  const xs = [1, 2, 3].map((index) => kvMotionPlace(index, "card").cx);
  if (Math.max(...scales) - Math.min(...scales) < 0.25) throw new Error(`card scale barely moves ${scales.join(",")}`);
  if (scales[0] >= scales[1] || scales[1] >= scales[2]) throw new Error(`card does not grow ${scales.join(",")}`);
  if (xs[0] <= xs[2]) throw new Error(`card does not enter from the right ${xs.join(",")}`);
  for (const index of [1, 2, 3]) {
    if (!kvPoseKeepsLayer(kvMotionPlace(index, "card"))) throw new Error(`card pose ${index} crops a full-frame layer`);
  }
  const coins = [1, 2, 3].map((index) => kvMotionPlace(index, "coins").cx);
  if (new Set(coins.map((value) => value.toFixed(2))).size < 3) throw new Error("coins stay put");
  const spiral = [1, 2, 3].map((index) => kvMotionPlace(index, "spiral").cy);
  if (spiral[0] <= spiral[2]) throw new Error(`spiral does not rise ${spiral.join(",")}`);
  eq(kvLayerRole("140 1"), "card");
  eq(kvLayerRole("\u0421\u043F\u0438\u0440\u0430\u043B\u044C"), "spiral");
  eq(kvLayerRole("\u043C\u043E\u043D\u0435\u0442\u044B"), "coins");
  eq(kvLayerRole("\u043F\u043E\u0434\u043B\u043E\u0436\u043A\u0430"), "backdrop");
  const list = shotListText("1080x1920_\u0440\u043E\u043B\u0438\u043A_mp4.mp4", AI_FILM2, false, true);
  if (!list.includes("140") || /мошен/.test(list)) throw new Error(list);
  if (!list.includes("\u043C\u0435\u043D\u044F\u044E\u0442\u0441\u044F") && !list.includes("\u043C\u0430\u0441\u0448\u0442\u0430\u0431")) throw new Error(list);
});
test("the portrait film plate covers 1080\xD71920 with no side gap", () => {
  eq(AI_FILM.width, 1080);
  eq(AI_FILM.height, 1920);
  const masters = [
    { name: "KV_Trail", width: 1920, height: 1080, rotation: 0 },
    { name: "KV_Trail1", width: 1920, height: 1080, rotation: -90 }
  ];
  eq(filmMasterPick(masters), 1);
  const visual = turnedSize(1920, 1080, -90);
  eq(visual.width, 1080);
  eq(visual.height, 1920);
  const labeled = turnedSize(1920, 1080, 0);
  eq(labeled.width, 1920);
  eq(labeled.height, 1080);
  const unturned = [
    { name: "KV_Trail", width: 1920, height: 1080 },
    { name: "KV_Trail1", width: 1920, height: 1080 }
  ];
  eq(filmMasterPick(unturned), 1);
  if (filmMasterPick(unturned.map((item) => ({ ...item, rotation: 0 }))) < 0) {
    throw new Error("KV_Trail1 was dropped");
  }
  const native = filmPosterBoxes(1080, 1920, AI_FILM.width, AI_FILM.height, 0);
  const turned = filmPosterBoxes(1920, 1080, AI_FILM.width, AI_FILM.height, -90);
  for (const laid of [native, turned]) {
    if (!filmPlateCovers(laid.plate, AI_FILM.width, AI_FILM.height)) {
      throw new Error(`plate leaves a gap ${laid.plate.x},${laid.plate.y} ${laid.plate.w}\xD7${laid.plate.h}`);
    }
    if (laid.plate.w + 0.5 < AI_FILM.width || laid.plate.x > 0.5) throw new Error("side gap");
    if (laid.plate.h + 0.5 < AI_FILM.height || laid.plate.y > 0.5) throw new Error("vertical gap");
    const inside = (box, name) => {
      if (box.x < -1 || box.y < -1 || box.x + box.w > AI_FILM.width + 1 || box.y + box.h > AI_FILM.height + 1) {
        throw new Error(`${name} is cropped ${box.x},${box.y} ${box.w}\xD7${box.h}`);
      }
    };
    inside(laid.content, "card");
    inside(laid.art, "spiral");
    if (laid.art.x > 1 || laid.art.x + laid.art.w < AI_FILM.width - 1) throw new Error("backdrop does not span the frame");
  }
  const dumped = placeFilmPlate(1920, 1080, AI_FILM.width, AI_FILM.height, 0);
  if (dumped.w < AI_FILM.width - 1 && dumped.x >= -1) throw new Error("landscape master letterboxed to the left");
  if (!filmPlateCovers(dumped, AI_FILM.width, AI_FILM.height)) throw new Error("landscape master left a side void");
});
test("a missing node id is skipped before rotation is read", () => {
  eq(skipMissingNode("78:4123", null), true);
  eq(skipMissingNode("78:4123", { removed: true }), true);
  eq(skipMissingNode("78:4123", { removed: false, packed: true }), true);
  eq(skipMissingNode("", { removed: false }), true);
  eq(skipMissingNode(null, { removed: false }), true);
  eq(skipMissingNode("12:1", { removed: false }), false);
  const resolved = /* @__PURE__ */ new Map([
    ["78:4123", null],
    ["3:9", { removed: true }],
    ["4:2", { removed: false, packed: true }],
    ["12:1", { removed: false }]
  ]);
  eq(keepLiveIds(["78:4123", "3:9", "4:2", "12:1", ""], resolved), ["12:1"]);
});
test("the default path does not build Seedance, Seedream, Recraft, or Flux requests", () => {
  const image = "iVBORw0KGgo";
  const prompt = "one vertical commercial frame";
  if (DEFAULT_AI.generator !== "off") throw new Error("generator defaults on");
  if (buildSeedanceRequest(DEFAULT_AI, image) !== null) throw new Error("defaults build a seedance body");
  if (buildFilmImageRequest(DEFAULT_AI, prompt, image) !== null) throw new Error("defaults build an image body");
  if (buildFilmImageRequest({ ...DEFAULT_AI, apiKey: "sk-or-test" }, prompt, image) !== null) throw new Error("a stored key builds an image body");
  if (requestsFilmImages(DEFAULT_AI) || requestsFilmImages({ ...DEFAULT_AI, apiKey: "sk-or-test" })) {
    throw new Error("defaults request a paid image");
  }
  const saved = readAiSettings({ apiKey: "sk-or-test", rev: AI_SETTINGS_REV });
  if (saved.generator !== "off" || saved.seedance !== false) throw new Error("a missing generator turns a model on");
  const unknown = readAiSettings({ generator: "midjourney", seedance: true, apiKey: "sk-or-test" });
  if (unknown.generator !== "off" || unknown.seedance !== false) throw new Error("an unknown generator still generates");
  const kept = withSavedApiKey({ ...saved, apiKey: "", generator: "flux" }, saved);
  if (kept.apiKey !== "sk-or-test" || kept.generator !== "flux") throw new Error("an empty key field wiped the stored key");
  if (buildFilmImageRequest({ ...DEFAULT_AI, generator: "flux", apiKey: "  " }, prompt, image) !== null) throw new Error("a blank key builds an image body");
  if (buildFilmImageRequest({ ...DEFAULT_AI, generator: "flux", apiKey: "AQ.google" }, prompt, image) !== null) throw new Error("a google key builds an image body");
  const ids = {
    seedream: "bytedance-seed/seedream-5-5",
    recraft: "recraft/recraft-v4.1",
    flux: "black-forest-labs/flux-3-1-image"
  };
  for (const choice of ["seedream", "recraft", "flux"]) {
    const settings = { ...DEFAULT_AI, generator: choice, seedance: true, apiKey: "sk-or-test", baseUrl: "" };
    const request = buildFilmImageRequest(settings, prompt, image);
    if (!request) throw new Error(`${choice} did not build a request`);
    eq(request.url, "https://openrouter.ai/api/v1/images");
    if (request.url.includes("/videos")) throw new Error(`${choice} used the video endpoint`);
    eq(request.headers.Authorization, "Bearer sk-or-test");
    if (request.body.includes("sk-or-test")) throw new Error(`${choice} copied the key into the body`);
    const body = JSON.parse(request.body);
    eq(body.model, ids[choice]);
    eq(body.model, FILM_IMAGE_MODELS[choice].model);
    eq(body.n, 1);
    eq(body.aspect_ratio, "9:16");
    eq(body.response_format, "b64_json");
    eq(body.prompt, prompt);
    eq(body.input_references?.length, 1);
    eq(body.input_references?.[0]?.type, "image_url");
    eq(body.input_references?.[0]?.image_url?.url, "data:image/png;base64,iVBORw0KGgo");
    const keys = Object.keys(body).sort().join(",");
    eq(keys, "aspect_ratio,input_references,model,n,prompt,response_format");
    if (buildSeedanceRequest(settings, image) !== null) throw new Error(`${choice} also built a seedance video request`);
    if (buildFilmImageRequest({ ...settings, generator: "off" }, prompt, image) !== null) throw new Error(`${choice} built a second request when turned off`);
    const bare = buildFilmImageRequest(settings, prompt, "");
    if (!bare) throw new Error(`${choice} dropped the prompt-only request`);
    const bareBody = JSON.parse(bare.body);
    if (bareBody.input_references) throw new Error(`${choice} attached an empty reference`);
    const status = filmImageSentStatus(choice, true);
    if (!status.includes(ids[choice]) || !status.includes("\u043A\u0440\u0435\u0434\u0438\u0442\u044B OpenRouter") || status.includes("sk-or-test")) throw new Error(status);
  }
  const flux = { ...DEFAULT_AI, generator: "flux", seedance: true, apiKey: "sk-or-test" };
  if (buildSeedanceRequest(flux, image) !== null) throw new Error("choosing Flux also built a Seedance video request");
  const video = { ...DEFAULT_AI, generator: "seedance", seedance: true, apiKey: "sk-or-test", baseUrl: "https://openrouter.ai/api/v1" };
  if (buildFilmImageRequest(video, prompt, image) !== null) throw new Error("Seedance also built an image request");
  const clip = buildSeedanceRequest(video, image);
  if (!clip || !clip.url.endsWith("/videos")) throw new Error("Seedance no longer builds the video request");
  const legacy = readAiSettings({ seedance: true, apiKey: "sk-or-test", rev: AI_SETTINGS_REV });
  if (legacy.generator !== "seedance" || legacy.seedance !== true) throw new Error("the old Seedance flag was dropped");
});
test("a film image http error names the model and drops the key", async () => {
  const secret = "sk-or-test";
  const previous = globalThis.fetch;
  let posts = 0;
  globalThis.fetch = (async (url, init) => {
    posts += 1;
    const target = String(url);
    if (target !== "https://openrouter.ai/api/v1/images") throw new Error(target);
    const body = JSON.parse(String(init?.body));
    if (body.model !== "black-forest-labs/flux-3-1-image" || body.n !== 1) throw new Error(JSON.stringify(body));
    return new Response(JSON.stringify({
      error: { message: `Insufficient credits for ${secret}`, code: 402 }
    }), { status: 402, headers: { "content-type": "application/json" } });
  });
  try {
    let caught = "";
    try {
      await fetchFilmImage(
        { ...DEFAULT_AI, generator: "flux", seedance: true, apiKey: secret },
        "one vertical commercial frame",
        "iVBORw0KGgo",
        () => void 0,
        () => false
      );
    } catch (error) {
      caught = error instanceof Error ? error.message : String(error);
    }
    if (posts !== 1) throw new Error(`flux posts: ${posts}`);
    if (!caught.includes("Flux") || !caught.includes("black-forest-labs/flux-3-1-image") || !caught.includes("HTTP 402")) throw new Error(caught);
    if (caught.includes(secret)) throw new Error("key leaked");
    if (!caught.includes("\u043A\u0440\u0435\u0434\u0438\u0442\u043E\u0432")) throw new Error(caught);
  } finally {
    globalThis.fetch = previous;
  }
});
test("a generator failure still emits the master motion storyboard", () => {
  const moderation = "\u0417\u0430\u043F\u0440\u043E\u0441 \u0443\u0448\u0451\u043B \u0432 Flux (black-forest-labs/flux-3-1-image). \u0417\u0430\u043F\u0440\u043E\u0441 \u0443\u0448\u0451\u043B \u0432 OpenRouter. HTTP 400: Black Forest Labs blocked this request through content moderation.";
  const shots = AI_FILM.shots.length;
  if (!masterMotionAfterGeneratorFailure(moderation, 0, shots)) throw new Error("moderation left the film empty");
  if (!masterMotionAfterGeneratorFailure("HTTP 500: overloaded", 0, shots)) throw new Error("an http failure left the film empty");
  if (!masterMotionAfterGeneratorFailure("HTTP 400: blocked this request", 1, shots)) throw new Error("a partial http failure left the remaining shots empty");
  if (masterMotionAfterGeneratorFailure("", 0, shots)) throw new Error("no failure rebuilt the storyboard");
  if (masterMotionAfterGeneratorFailure(moderation, shots, shots)) throw new Error("a full set of pictures was replaced by the master");
  if (DEFAULT_AI.generator !== "off") throw new Error("the default generator is no longer off");
  if (!FILM_IMAGE_MODELS.flux || !FILM_IMAGE_MODELS.seedream || !FILM_IMAGE_MODELS.recraft) throw new Error("an image model was removed");
  const status = masterLayoutAfterGeneratorStatus({
    label: "Flux",
    failure: moderation,
    placed: 0,
    total: shots,
    motionOk: true
  });
  if (!status.includes("\u0437\u0430\u0431\u043B\u043E\u043A\u0438\u0440\u043E\u0432\u0430\u043D \u043C\u043E\u0434\u0435\u0440\u0430\u0446\u0438\u0435\u0439 \u043F\u0440\u043E\u0432\u0430\u0439\u0434\u0435\u0440\u0430") || !status.includes("HTTP 400")) throw new Error(status);
  if (!status.includes("\u041A\u0440\u0435\u0434\u0438\u0442\u044B \u043D\u0430 \u0432\u0438\u0434\u0435\u043E \u043D\u0435 \u0441\u043F\u0438\u0441\u0430\u043D\u044B") || !status.includes("\u0440\u043E\u043B\u0438\u043A \u043D\u0435 \u0437\u0430\u043A\u0430\u0437\u044B\u0432\u0430\u043B\u0441\u044F")) throw new Error(status);
  if (!status.includes("KV_Trail1") || !status.includes("\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430") || !status.includes("\u0434\u043E 140 \u0434\u043D\u0435\u0439")) throw new Error(status);
  if (!status.endsWith(AI_PLAY_GESTURE)) throw new Error(status);
  if (status.includes("Nano Banana") || status.includes("\u043D\u0435 \u043F\u0440\u0438\u0448\u043B\u0438")) throw new Error(status);
  const http = masterLayoutAfterGeneratorStatus({
    label: "Flux",
    failure: "\u0417\u0430\u043F\u0440\u043E\u0441 \u0443\u0448\u0451\u043B \u0432 Flux (black-forest-labs/flux-3-1-image). HTTP 502: bad gateway",
    placed: 0,
    total: shots,
    motionOk: true
  });
  if (!http.includes("KV_Trail1") || !http.includes("HTTP 502") || !http.endsWith(AI_PLAY_GESTURE)) throw new Error(http);
  const proto = masterLayoutAfterGeneratorStatus({
    label: "Flux",
    failure: moderation,
    placed: 0,
    total: shots,
    motionOk: false
  });
  if (!proto.endsWith(AI_PROTOTYPE_GESTURE) || proto.includes(AI_PLAY_GESTURE)) throw new Error(proto);
});
test("client delivery: static size folder with jpg and tiff, DOOH pixel folder with mp4, digital contractor folders", () => {
  const ooh = STARTER_FORMATS.find((format) => format.channel === "ooh");
  const dooh = STARTER_FORMATS.find((format) => format.id === "dooh-dbb-1152x576");
  if (!ooh || !dooh) throw new Error("missing formats");
  const still = filesFor(ooh, "\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430", "");
  eq(still.length, 2);
  eq(still[0].folder, ooh.sizeLabel);
  eq(still[0].filename, `${ooh.sizeLabel}_\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F_\u043A\u0430\u0440\u0442\u0430_jpg`);
  eq(still[1].filename, `${ooh.sizeLabel}_\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F_\u043A\u0430\u0440\u0442\u0430_tiff`);
  const [film] = filesFor(dooh, "\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430", "");
  eq(film.folder, "1152x576");
  eq(film.filename, "1152x576_\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F_\u043A\u0430\u0440\u0442\u0430_mp4");
  const owners = /* @__PURE__ */ new Set();
  for (const format of STARTER_FORMATS.filter((item) => item.channel === "digital")) {
    if (!format.contractor) throw new Error(`${format.id} has no contractor`);
    const [file] = filesFor(format, "\u041A\u0440\u0435\u0434\u0438\u0442\u043D\u0430\u044F \u043A\u0430\u0440\u0442\u0430", "");
    eq(file.folder, format.contractor);
    eq(file.filename, `${format.contractor}_${format.widthPx}x${format.heightPx}`);
    owners.add(file.folder);
  }
  for (const name of ["VK", "Avito", "Programmatic", "\u0411\u0430\u043D\u043A\u0438\u0440\u043E\u0441", "Scanners"]) {
    if (!owners.has(name)) throw new Error(`no ${name} folder`);
  }
});
test("KV cell stays clear of the subhead and the button, not only the headline", () => {
  const blocks = [
    { slot: "logo", x: 60, y: 60, w: 300, h: 50 },
    { slot: "headline", x: 60, y: 140, w: 700, h: 160 },
    { slot: "subhead", x: 60, y: 320, w: 600, h: 60 },
    { slot: "cta", x: 60, y: 400, w: 300, h: 70 },
    { slot: "disclaimer", x: 60, y: 1700, w: 960, h: 160 }
  ];
  const cell = brandKvCell(1080, 1920, blocks, "stack");
  if (cell.y < 470) throw new Error(`KV cell starts at ${cell.y}, on top of the CTA`);
  if (cell.y + cell.h > 1700) throw new Error("KV cell runs into the disclaimer");
});
test("18+ sits on the logo margin on the right, not on 3% of the width", () => {
  const plan = planFrame({
    width: 1280,
    height: 720,
    safePx: 0,
    logoAspect: 6.5,
    stackedLogo: false,
    ageW: 40,
    ageH: 30,
    legal: true,
    legalFontPx: 0,
    legalChars: disclaimerText("digital").length
  }, 0);
  const seat = ageSeat(plan.composition, 40, 30, null, 1280, plan.text.y, plan.gap, 720, {
    right: plan.marginRight,
    top: plan.logo.y + (plan.logo.h - 30) / 2
  });
  eq(1280 - (seat.x + 40), plan.logo.x);
  if (Math.abs(seat.y + 15 - (plan.logo.y + plan.logo.h / 2)) > 0.5) throw new Error(`18+ left the logo line at y=${seat.y}`);
  const legacy = ageSeat(plan.composition, 40, 30, null, 1280, plan.text.y, plan.gap, 720);
  if (1280 - (legacy.x + 40) === plan.logo.x) throw new Error("the default seat should differ, or the test proves nothing");
});
void pending.reduce((chain, run) => chain.then(run), Promise.resolve()).then(() => {
  if (failed > 0) throw new Error(`${failed} failed`);
});
