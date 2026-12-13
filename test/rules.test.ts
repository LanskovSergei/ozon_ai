import { isPlate, outpaintPlan, pickMaster, placeLayer, shouldStretch } from "../src/shared/adapt";
import { DISCLAIMER, disclaimerMatches, disclaimerText, legalBoldRanges } from "../src/shared/brand";
import { ageSitsOnLegal, countedRemarks, expectsAgeMark, geometryRemarks, isLimitationNotice, offerMissing, outsideSafe, readingOrderIssues, settleBlocks, type LaidBlock } from "../src/shared/checks";
import { parseFormats, STARTER_FORMATS } from "../src/shared/formats";
import { ageFontFloor, ageSeat, achievableCard, aspectOf, brandKvCell, compositionOf, containBox, extendToEdges, kvContained, kvDeadBandIssue, kvShareIssue, kvWindowIssue, legalFontFloor, legalTextHeight, masterCardBox, placeCard, placeKv, disclaimerBarBox, edgeMarginPx, fillCluster, fitCluster, growDisclaimerBox, needsReflow, placeVisual, planFrame, safeBounds, safeInsets, shiftLogoBlock, typeLimits, visualZone } from "../src/shared/layout";
import { buildGeometryReport } from "../src/shared/geometryReport";
import { chooseContractorMasters, contractorMasterKind, diagramRefusal, DOCUMENT_MASTER_SOURCE, isFallbackMasterName, isLayoutDiagram, masterPageNote, NO_CONTRACTOR_MASTERS, SELECT_MASTERS_COPY, selectionBlockReason } from "../src/shared/masters";
import { AI_FILM, AI_PLAYBACK, AI_STILL_FAILED, AI_STILL_NEED_KEY, AI_STILL_RATIO, AI_SUBTITLE_BAR, AI_SUBTITLE_BAR_H, AI_WORDMARK, PARALLAX, PARALLAX_ALPHA, PARALLAX_BATCH, PARALLAX_LOCK, afterTimeoutMs, depthLayers, filmAnimClips, filmStillCacheKey, fullPrompt, layerPrompt, logoClearBox, parallaxFrame, parallaxPose, playableShotName, shotFrameName, shotListText, shotOpacityKeys, shotSubtitle, stillFailure, stillRole, subtitleOpacityKeys, toSrt, totalDurationSec, voiceoverText, wordsPerSecond, type AnimProperty } from "../src/shared/aiFilm";
import { buildGeminiRequest, DEFAULT_AI, describeThrown, formatApiError, withSavedApiKey } from "../src/shared/ai";
import { AI_SETTINGS_REV, describeNoImage, explainGeminiFailure, findGeminiImage, isFatalGeminiFailure, readAiSettings, shouldTryOtherApi } from "../src/shared/ai";
import { AI_PLAY_GESTURE, AI_PROTOTYPE_GESTURE, AI_STILL_NO_REASON, filmProgressText, filmStatus, stillReason } from "../src/shared/aiFilm";
import { buildManifest, filesFor, sanitizeFilePart } from "../src/shared/naming";
import { roleFromName, roleOf } from "../src/shared/roles";
import { mmToPx } from "../src/shared/units";
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    console.log(`ok ${name}`);
  } catch (error) {
    failed += 1;
    console.error(`FAIL ${name}`);
    console.error(error);
  }
}

function eq(actual: unknown, expected: unknown): void {
  const left = JSON.stringify(actual);
  const right = JSON.stringify(expected);
  if (left !== right) throw new Error(`${left}\n!=\n${right}`);
}

test("ooh names follow the static sheet", () => {
  const city = STARTER_FORMATS.find((format) => format.id === "ooh-cf-1200x1760");
  if (!city) throw new Error("no city format");
  eq(filesFor(city, "кредитная карта", ""), [
    { folder: "1200x1760", filename: "1200x1760_кредитная_карта_jpg.jpg", kind: "preview-jpg" },
    {
      folder: "1200x1760",
      filename: "1200x1760_кредитная_карта_tiff.tiff",
      kind: "print-tiff",
      note: "Тот же кадр. Figma отдаёт JPG. Настоящий TIFF собирает node scripts/convert-delivery.mjs.",
    },
  ]);
  eq(city.widthPx, mmToPx(1200, 72));
  eq(city.heightPx, mmToPx(1760, 72));
  eq(city.dpi, 72);
  eq(city.fileKind, "tiff");
});

test("dooh folder is the pixel size", () => {
  const screen = STARTER_FORMATS.find((format) => format.id === "dooh-dbb-1440x720-5");
  if (!screen) throw new Error("no dooh");
  const [file] = filesFor(screen, "кредитная-карта", "");
  eq(file.folder, "1440x720_5s");
  eq(file.filename, "1440x720_5s_кредитная-карта_mp4.mp4");
  if (!file.note || !file.note.includes("не экспортирует MP4")) throw new Error(file.note ?? "");
});

test("digital name is contractor and size, not weight", () => {
  const banner = STARTER_FORMATS.find((format) => format.id === "dig-prg-300x250");
  if (!banner) throw new Error("no banner");
  const [file] = filesFor(banner, "что угодно", "Мастерская");
  eq(file.folder, "Мастерская");
  eq(file.filename, "Мастерская_300x250.jpg");
  eq(banner.maxKb, 150);
});

test("ai file carries no disclaimer", () => {
  const ai = STARTER_FORMATS.find((format) => format.id === "ai-9x16");
  if (!ai) throw new Error("no ai");
  eq(ai.disclaimer, "omit");
  eq(ai.widthPx, 1080);
  eq(ai.heightPx, 1920);
  eq(ai.durationSec, 10);
  const [file] = filesFor(ai, "ролик", "");
  if (!file.note || !file.note.includes("Без дисклеймера")) throw new Error(file.note ?? "");
  if (!file.note.includes("мошенничеств")) throw new Error(file.note);
  if (!file.note.includes("Play на таймлайне Motion")) throw new Error(file.note);
  if (/MP4 собирает/.test(file.note)) throw new Error(file.note);
});

test("starter list follows the TT sheets", () => {
  const count = (channel: string) => STARTER_FORMATS.filter((format) => format.channel === channel).length;
  eq(count("ooh"), 11);
  eq(count("dooh"), 18);
  eq(count("digital"), 44);
  eq(count("ai"), 1);
  const ids = new Set(STARTER_FORMATS.map((format) => format.id));
  eq(ids.size, STARTER_FORMATS.length);
  // Строки без dpi собираются при 60 dpi и говорят об этом в подсказке.
  for (const format of STARTER_FORMATS.filter((item) => item.id.includes("prism") || item.id.endsWith("nodpi"))) {
    eq(format.dpi, 60);
    if (!format.hint?.includes("60")) throw new Error(`${format.id}: hint must name the assumed dpi`);
  }
  if (STARTER_FORMATS.some((format) => format.title.startsWith("MF"))) throw new Error("DOOH MF has no pixels");
  const rent = STARTER_FORMATS.find((format) => format.id === "dig-rent-400x300");
  if (!rent || rent.disclaimer !== "omit") throw new Error("native rent disclaimer cell is a dash");
  const ai = STARTER_FORMATS.find((format) => format.id === "ai-9x16");
  if (!ai?.hint || !ai.hint.includes("пяти шотов")) throw new Error(ai?.hint ?? "no ai hint");
  if (ai.hint.includes("четырёх") || ai.hint.includes("четырех")) throw new Error(ai.hint);
});

test("sanitize strips path characters", () => {
  eq(sanitizeFilePart(" a/b:c "), "abc");
});

test("disclaimer keeps the sheet wording", () => {
  const loose = DISCLAIMER.replace("БАНК»", "БАНК»  ");
  if (!disclaimerMatches(loose)) throw new Error("extra spaces should not change the legal text");
  if (disclaimerMatches(DISCLAIMER.replace("ОЗОН БАНК", "Озон Банк"))) throw new Error("case should matter");
  if (!DISCLAIMER.includes("01.08.2026") || !DISCLAIMER.includes("140 дней") || !DISCLAIMER.includes("изменен")) {
    throw new Error("offer facts missing");
  }
  const digital = disclaimerText("digital");
  if (digital.startsWith("ООО «ОЗОН БАНК»")) throw new Error("digital drops the first line");
  if (!disclaimerMatches(digital, "digital")) throw new Error("digital text should match its own channel");
  if (disclaimerMatches(digital, "ooh")) throw new Error("ooh still needs the entity line");
  const ranges = legalBoldRanges(DISCLAIMER);
  const hit = ranges.some((range) => DISCLAIMER.slice(range.start, range.end) === "140 дней");
  if (!hit) throw new Error("140 дней should be bold");
});

test("hierarchy and safe zone", () => {
  eq(readingOrderIssues({ headline: 40, subhead: 20, disclaimer: 10 }), []);
  if (readingOrderIssues({ headline: 12, subhead: 18 }).length === 0) throw new Error("order");
  if (!outsideSafe({ x: 2, y: 10, w: 20, h: 20 }, { w: 100, h: 100 }, 8)) throw new Error("inset");
  if (outsideSafe({ x: 8, y: 8, w: 84, h: 84 }, { w: 100, h: 100 }, 8)) throw new Error("inside");
});

test("offer marker and role names", () => {
  if (!offerMissing("Скидка на доставку")) throw new Error("should miss");
  if (offerMissing("140 дней")) throw new Error("140 is the offer");
  eq(roleFromName("Заголовок 1"), "headline");
  eq(roleFromName("Дисклеймер"), "disclaimer");
  eq(roleFromName("фон"), "bg");
  eq(roleFromName("Кредитная карта"), "headline");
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
  const sizes: Array<[number, number, number]> = [
    [3402, 4989, 0], [600, 600, 0], [1080, 1350, 0], [300, 250, 12], [728, 90, 0], [1200, 120, 0],
    [120, 600, 0], [1440, 720, 20], [17008, 8504, 120], [240, 400, 0], [2160, 3840, 0],
  ];
  const inside = (box: { x: number; y: number; w: number; h: number }, w: number, h: number) =>
    box.x >= -0.5 && box.y >= -0.5 && box.x + box.w <= w + 0.5 && box.y + box.h <= h + 0.5;
  const apart = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) =>
    a.x + a.w <= b.x + 0.5 || b.x + b.w <= a.x + 0.5 || a.y + a.h <= b.y + 0.5 || b.y + b.h <= a.y + 0.5;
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

test("wide and tall frames contain the key visual instead of cropping it", () => {
  const contained = (
    fit: { k: number; x: number; y: number; clip: { x: number; y: number; w: number; h: number } },
    visible: { w: number; h: number },
    zone: { x: number; y: number; w: number; h: number },
    frameW: number,
    frameH: number,
  ) => {
    const w = visible.w * fit.k;
    const h = visible.h * fit.k;
    if (Math.abs(w / h - visible.w / visible.h) > 0.001) throw new Error("scale is not uniform");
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
    4989,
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
    600,
  );
  const plain = placeVisual({ x: 0, y: 0, w: 100, h: 100 }, { l: false, r: false, t: false, b: false }, { x: 10, y: 10, w: 200, h: 100 }, { l: true, r: true, t: true, b: true }, 300, 300);
  eq([plain.k, plain.x, plain.y], [1, 60, 10]);
});

test("layout helpers", () => {
  const shifted = shiftLogoBlock(
    [{ x: 300, y: 10, w: 200, h: 40 }, { x: 510, y: 12, w: 40, h: 36 }],
    1000,
    500,
    8,
  );
  eq(shifted[0].x, 40);
  eq(shifted[1].x, 250);
  if (shifted[0].y < 40) throw new Error("logo must clear its own height");
});

test("csv media plan replaces the starter list", () => {
  const parsed = parseFormats("digital;Баннер;300;250;12;jpg;required;300x250\nai;Ролик;1920;1080;40;mp4;omit;1920x1080");
  eq(parsed.length, 2);
  eq(parsed[0].channel, "digital");
  eq(parsed[1].disclaimer, "omit");
  const manifest = buildManifest(parsed, "карта", "Агентство");
  eq(manifest.files[0].filename, "Агентство_300x250.jpg");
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
  if (wide.needed) throw new Error("1200×628 is close to 16:9");
  const board = outpaintPlan(1920, 1080, 6000, 3000, "gemini-nano-banana-2.1");
  if (board.needed) throw new Error("6×3 billboard stays a scale");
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
  if (isPlate({ name: "Заголовок", type: "TEXT", w: 800, h: 200, hasImage: false, ...frame })) {
    throw new Error("headline is live");
  }
  if (isPlate({ name: "140 1", type: "RECTANGLE", w: 1400, h: 900, hasImage: true, ...frame })) {
    throw new Error("flattened 140 must stay a live visual");
  }
  if (isPlate({ name: "KV", type: "GROUP", w: 1600, h: 1000, hasImage: true, ...frame })) {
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
  if (!refusal.includes("схема сетки") || !refusal.includes("KV_Trail") || !refusal.includes("KV_Trail1")) {
    throw new Error(refusal);
  }
  if (!isFallbackMasterName("Мастер — кредитная карта")) throw new Error("old template is a fallback");
  if (!isFallbackMasterName("Черновик — не KV_Trail")) throw new Error("draft is a fallback");
  if (isFallbackMasterName("KV_Trail")) throw new Error("real master is not a draft");
  const wide = { name: "KV_Trail", width: 1920, height: 1080 };
  const tall = { name: "KV_Trail1", width: 1080, height: 1920 };
  const small = { name: "KV_Trail", width: 100, height: 50 };
  eq(chooseContractorMasters([wide, tall, small, { name: "Slide 16:9 - 78", width: 1920, height: 1080 }]).map((item) => item.name), ["KV_Trail", "KV_Trail1"]);
  eq(chooseContractorMasters([wide, small], new Set([small]))[0], small);
});

test("empty canvas searches the file and a blank file does not invent masters", () => {
  if (selectionBlockReason("document", ["KV_Trail", "KV_Trail1"])) throw new Error("masters on another page are enough");
  if (selectionBlockReason("pending", [])) throw new Error("search in progress is not an error");
  if (selectionBlockReason("selection", [])) throw new Error("empty selection is allowed");
  eq(selectionBlockReason("missing", []), NO_CONTRACTOR_MASTERS);
  if (NO_CONTRACTOR_MASTERS.includes("Выделите")) throw new Error(NO_CONTRACTOR_MASTERS);
  if (!NO_CONTRACTOR_MASTERS.includes("Исходники для подрядчиков")) throw new Error(NO_CONTRACTOR_MASTERS);
  if (!NO_CONTRACTOR_MASTERS.includes("KV_Trail") || !NO_CONTRACTOR_MASTERS.includes("KV_Trail1")) {
    throw new Error(NO_CONTRACTOR_MASTERS);
  }
  const slides = selectionBlockReason("selection", ["KV_Trail", "Slide 16:9 - 78"]);
  if (!slides || !slides.includes("схема сетки")) throw new Error(slides ?? "slide must be refused");
  eq(
    masterPageNote(
      [{ name: "KV_Trail", page: "Макеты" }, { name: "KV_Trail1", page: "Макеты" }],
      "Page 1",
    ),
    "KV_Trail и KV_Trail1 взяты со страницы «Макеты». Выделять их не нужно.",
  );
  eq(
    masterPageNote(
      [{ name: "KV_Trail", page: "Широкие" }, { name: "KV_Trail1", page: "Высокие" }],
      "Page 1",
    ),
    "KV_Trail взят со страницы «Широкие»; KV_Trail1 взят со страницы «Высокие». Выделять их не нужно.",
  );
  eq(masterPageNote([{ name: "KV_Trail", page: "Page 1" }, { name: "KV_Trail1", page: "Page 1" }], "Page 1"), null);
  if (DOCUMENT_MASTER_SOURCE.includes("Выделите")) throw new Error(DOCUMENT_MASTER_SOURCE);
  if (SELECT_MASTERS_COPY.includes("Выделите")) throw new Error(SELECT_MASTERS_COPY);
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
    "start",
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
  eq(total, 10);
  eq(AI_FILM.cues.map((cue) => cue.text), [
    "Приятно откладывать деньги на планы и мечты.",
    "А ещё приятно знать, что деньги под защитой от мошенников.",
    "В этом поможет страховка, которую можно оформить в приложении Ozon Банка.",
    "А палочка — это так, для красоты.",
  ]);
  eq(AI_FILM.shots[0].action, "Девушка сидит в уютном доме и строит горочку из бумажных купюр.");
  eq(AI_FILM.shots[3].action, "О купол разбиваются молнии, звонки и сообщения.");
  const spoken = voiceoverText();
  if (spoken.includes("140") || spoken.includes("ОЦЕНИВАЙТЕ")) throw new Error(spoken);
  const ai = STARTER_FORMATS.find((format) => format.id === "ai-9x16");
  if (!ai) throw new Error("no ai");
  const [file] = filesFor(ai, "ролик", "");
  eq(file.filename, "1080x1920_ролик_mp4.mp4");
  const stem = file.filename.replace(/\.[^.]+$/, "");
  eq(shotFrameName(stem, AI_FILM.shots[0]), "1080x1920_ролик_mp4_01_2.6s");
  eq(shotFrameName(stem, AI_FILM.shots[4]), "1080x1920_ролик_mp4_05_1.5s");
  eq(
    playableShotName(stem, AI_FILM.shots[0], shotSubtitle(AI_FILM.shots[0])),
    "1080x1920_ролик_mp4_01_2.6s · Приятно откладывать деньги на планы и мечты.",
  );
  const third = AI_FILM.shots[3];
  const thirdName = playableShotName(stem, third, shotSubtitle(third));
  if (!thirdName.includes("2.4s")) throw new Error(thirdName);
  if (!thirdName.includes("В этом поможет страховка, которую можно оформить в приложении Ozon Банка.")) throw new Error(thirdName);
  eq(afterTimeoutMs(2), 2000);
  eq(afterTimeoutMs(1.2), 1200);
  if (!AI_PLAYBACK.includes("Ресайзы") || !AI_PLAYBACK.includes("Play на таймлайне Motion")) throw new Error(AI_PLAYBACK);
  if (!AI_PLAYBACK.includes("Nano Banana")) throw new Error(AI_PLAYBACK);
  if (AI_PLAYBACK.includes("Prototype")) throw new Error(AI_PLAYBACK);
  if (/собирает scripts\/assemble-ai-film/.test(AI_PLAYBACK)) throw new Error(AI_PLAYBACK);
  let cursor = 0;
  const filmLength = totalDurationSec();
  for (let index = 0; index < AI_FILM.shots.length; index += 1) {
    const shot = AI_FILM.shots[index];
    const last = index === AI_FILM.shots.length - 1;
    const keys = shotOpacityKeys(cursor, shot.durationSec, filmLength, last);
    const tail = keys[keys.length - 1];
    if (!tail || tail.value !== (last ? 1 : 0)) throw new Error(`cut ${shot.index}`);
    if (keys.some((key) => key.t > filmLength)) throw new Error(`past ${shot.index}`);
    if (!shotSubtitle(shot)) throw new Error(`subtitle ${shot.index}`);
    cursor += shot.durationSec;
  }
  if (Math.round(cursor * 1000) / 1000 !== filmLength) throw new Error(String(cursor));
  const srt = toSrt();
  if (!srt.includes("00:00:00,200 --> 00:00:02,450")) throw new Error(srt);
  if (!srt.includes("00:00:05,550 --> 00:00:08,350")) throw new Error(srt);
  if (!srt.includes("00:00:08,400 --> 00:00:09,950")) throw new Error(srt);
  if (!srt.includes("которую можно оформить")) throw new Error(srt);
});

test("ai cues are readable at a natural pace and fit the film", () => {
  let last = 0;
  for (const cue of AI_FILM.cues) {
    if (cue.startSec < last) throw new Error(`overlap at ${cue.text}`);
    if (cue.endSec > totalDurationSec()) throw new Error(`past the end: ${cue.text}`);
    // Больше ~4 слов в секунду по-русски звучит скороговоркой.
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
    if (/\bdark\b|\bneon\b/i.test(shot.prompt)) throw new Error(`shot ${shot.index} is dark`);
    if (/flat vector|stick figure/i.test(shot.prompt)) throw new Error(`shot ${shot.index} asks for a vector`);
  }
  if (!/stylized 3D/i.test(AI_FILM.style) || /flat vector/i.test(AI_FILM.style)) throw new Error(AI_FILM.style);
  if (!/young woman/i.test(AI_FILM.character) || !/sweater/i.test(AI_FILM.character)) throw new Error(AI_FILM.character);
  if (!/TV commercial/i.test(fullPrompt(AI_FILM.shots[0]))) throw new Error(fullPrompt(AI_FILM.shots[0]));
  for (const word of ["text", "letters", "logos", "watermark", "credit card", "extra fingers", "deformed face"]) {
    if (!AI_FILM.negative.toLowerCase().includes(word)) throw new Error(`negative misses ${word}`);
  }
  if (!/wand/i.test(AI_FILM.shots[1].prompt)) throw new Error(AI_FILM.shots[1].prompt);
  if (!/glass dome/i.test(AI_FILM.shots[2].prompt)) throw new Error(AI_FILM.shots[2].prompt);
  if (!/lower left/i.test(AI_FILM.shots[4].prompt)) throw new Error(AI_FILM.shots[4].prompt);
  if (!/neon/.test(AI_FILM.negative) || !/logos/.test(AI_FILM.negative)) throw new Error(AI_FILM.negative);
  eq(shotSubtitle(AI_FILM.shots[0]), "Приятно откладывать деньги на планы и мечты.");
  eq(shotSubtitle(AI_FILM.shots[4]), "А палочка — это так, для красоты.");
  eq(AI_WORDMARK, "Ozon Банк");
  eq(AI_SUBTITLE_BAR, "#005AFF");
  if (AI_SUBTITLE_BAR_H > 180) throw new Error("subtitle bar covers the picture");
  if (AI_FILM.shots[0].durationSec < 2.4) throw new Error("opening is too short to read");
  if (AI_FILM.shots[2].durationSec + AI_FILM.shots[3].durationSec < 4.5) throw new Error("dome and threats are not the spectacle");
  const wide = logoClearBox(1080, 1920, 4);
  eq(wide.x, edgeMarginPx(wide.h, false));
  if (wide.y + wide.h > 1920 - AI_SUBTITLE_BAR_H) throw new Error("logo overlaps the subtitle");
  if (wide.x + wide.w > 1080) throw new Error("logo leaves the frame");
  const tall = logoClearBox(1080, 1920, 0.5);
  eq(tall.x, edgeMarginPx(tall.h, true));
  if (tall.y + tall.h > 1920 - AI_SUBTITLE_BAR_H) throw new Error("tall logo overlaps the subtitle");
});

test("ai film parallax splits depth layers and keeps subtitles above a flat ken burns", () => {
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
  if (Math.abs(far.x - (-65.7)) > 1 || Math.abs(far.y - 20.3) > 1) throw new Error(`far pose ${far.x} ${far.y}`);
  if (Math.abs(far.scale - 1.189) > 0.01) throw new Error(`far scale ${far.scale}`);
  if (Math.abs(near.x) <= Math.abs(far.x)) throw new Error("near plane does not travel more than the far plate");
  if (near.scale <= far.scale) throw new Error("dolly does not enlarge the near plane more");
  const plate = parallaxFrame(1080, 1920);
  if (plate.w <= 1080 || plate.h <= 1920) throw new Error("layer plate does not cover the frame");
  if (plate.x > 0 || plate.y > 0) throw new Error("layer plate is not centered");
  const clips = filmAnimClips();
  const byRole = new Map(clips.map((clip) => [clip.role, clip]));
  for (const shot of AI_FILM.shots) {
    const layers = depthLayers(shot);
    if (shot.index === 5) {
      if (layers.length !== 2 || layers[0].kind !== "plate" || !layers[1].hero) throw new Error("end card lost the smile");
    } else if (layers.length < 3 || layers.length > 6) {
      throw new Error(`shot ${shot.index} has ${layers.length} layers`);
    }
    for (let index = 1; index < layers.length; index += 1) {
      if (layers[index].z >= layers[index - 1].z) throw new Error(`shot ${shot.index} depth order`);
    }
    const prompt = layers.map((layer) => layerPrompt(layer)).join("\n");
    if (!prompt.includes(PARALLAX_LOCK)) throw new Error(`shot ${shot.index} lost the pixel lock`);
    if (/green screen|#00FF00/i.test(prompt)) throw new Error(`shot ${shot.index} asks for a green screen`);
    for (const layer of layers) {
      const line = layerPrompt(layer);
      if (layer.kind === "rgba" && !line.includes(PARALLAX_ALPHA)) throw new Error(`${layer.id} is not a true RGBA plane`);
      if (layer.kind === "plate" && line.includes(PARALLAX_ALPHA)) throw new Error(`${layer.id} background asks to be transparent`);
      if (layer.hero && !line.includes(AI_FILM.character)) throw new Error(`${layer.id} lost the heroine`);
      const role = stillRole(shot.index, layer.id);
      if (!byRole.has(role)) throw new Error(`missing ${role}`);
      if (byRole.has(`still-${shot.index}`)) throw new Error("flat still track is back");
    }
  }
  for (const role of ["logo", "cue-1", "cue-4"]) {
    if (!byRole.has(role)) throw new Error(`missing ${role}`);
  }
  for (const role of ["cash-0", "wand", "spark", "dome", "bolt", "phone", "bubble", "wink", "face", "cam-1"]) {
    if (byRole.has(role)) throw new Error(`vector role is back: ${role}`);
  }
  const props = new Set(clips.flatMap((clip) => clip.tracks.map((item) => item.property)));
  const needed: AnimProperty[] = ["OPACITY", "SCALE_X", "TRANSLATION_X", "TRANSLATION_Y"];
  for (const name of needed) {
    if (!props.has(name)) throw new Error(`no ${name}`);
  }
  const wand = byRole.get("still-2-L3")?.tracks.find((item) => item.property === "ROTATION");
  if (!wand || Math.abs(wand.keys[wand.keys.length - 1].value - wand.keys[0].value) < 20) throw new Error("wand does not swing");
  const dome = byRole.get("still-3-L3")?.tracks.find((item) => item.property === "SCALE_X");
  if (!dome || !(dome.keys[dome.keys.length - 1].value > dome.keys[0].value + 0.15)) throw new Error("dome does not grow");
  const eases = clips.flatMap((clip) => clip.tracks.flatMap((item) => item.keys.map((key) => key.ease)));
  if (!eases.includes("LINEAR")) throw new Error("camera samples are not linear");
  if (eases.some((ease) => ease !== "HOLD" && ease !== "LINEAR" && ease !== "EASE_IN_AND_OUT")) throw new Error(`unexpected ease`);
  const farDrift = byRole.get("still-4-L1")?.tracks.find((item) => item.property === "TRANSLATION_X");
  const nearDrift = byRole.get("still-4-L4")?.tracks.find((item) => item.property === "TRANSLATION_X");
  if (!farDrift || !nearDrift) throw new Error("shot 4 layers are missing");
  const farTravel = Math.max(...farDrift.keys.map((key) => Math.abs(key.value)));
  const nearTravel = Math.max(...nearDrift.keys.map((key) => Math.abs(key.value)));
  if (nearTravel <= farTravel) throw new Error(`near ${nearTravel} is not ahead of far ${farTravel}`);
  for (const role of ["still-1-L1", "still-2-L3", "still-3-L3", "still-4-L4", "still-5-L1"]) {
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
  if (!logo || logo.keys[0].value !== 0 || logo.keys[logo.keys.length - 1].value !== 1) throw new Error("logo does not arrive");
  if (byRole.get("logo")?.tracks.some((item) => item.property !== "OPACITY")) throw new Error("logo rides the parallax");
  if (logo.keys[logo.keys.length - 1].t < AI_FILM.logoFromSec - 0.3) throw new Error("logo is early");
  for (const clip of clips) {
    for (const item of clip.tracks) {
      let prev = -1;
      for (const key of item.keys) {
        if (key.t < prev || key.t > AI_FILM.maxSec) throw new Error(`${clip.role} ${key.t}`);
        prev = key.t;
      }
    }
  }
  const fade = shotOpacityKeys(2.6, 1, 10, false);
  if (!fade.some((key) => key.value === 0 && key.ease === "EASE_IN_AND_OUT")) throw new Error("shot change is a hard cut");
  const cue = subtitleOpacityKeys(AI_FILM.cues[0].startSec, AI_FILM.cues[0].endSec);
  const shown = cue.find((key) => key.value === 1);
  if (!shown || shown.t !== AI_FILM.cues[0].startSec) throw new Error("subtitle misses the spoken line");
  if (!/banknote/i.test(AI_FILM.shots[0].prompt)) throw new Error(AI_FILM.shots[0].prompt);
  if (!/spark/i.test(AI_FILM.shots[1].prompt)) throw new Error(AI_FILM.shots[1].prompt);
  if (!/grows/i.test(AI_FILM.shots[2].prompt)) throw new Error(AI_FILM.shots[2].prompt);
  if (!/fall away/i.test(AI_FILM.shots[3].prompt)) throw new Error(AI_FILM.shots[3].prompt);
  if (!/for the logo/i.test(AI_FILM.shots[4].prompt)) throw new Error(AI_FILM.shots[4].prompt);
  if (/wink/i.test(AI_FILM.shots.map((shot) => shot.prompt).join(" "))) throw new Error("prompt still asks for a wink");
  if (!/#001EBE/.test(AI_FILM.style) || !/#9BF050/.test(AI_FILM.style) || !/#FF0078/.test(AI_FILM.style)) throw new Error(AI_FILM.style);
});

const AD_LABEL = "Реклама. Рекламодатель: ООО «ОЗОН Банк», ИНН 9703077050";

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
    "dig-scan-728x90",
  ];
  for (const id of marked) {
    const format = STARTER_FORMATS.find((item) => item.id === id);
    if (format?.adLabel !== AD_LABEL) throw new Error(id);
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
  eq(filesFor(icon, "кампания", "VK")[0].filename, "VK_256x256.jpg");
  eq(filesFor(logo, "кампания", "Avito")[0].filename, "Avito_50x50.jpg");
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
  const font = "VK 1:1: шрифта мастера нет в этой Figma, заголовок набран Inter. Установите GT Eesti Pro Display и соберите заново.";
  const gemini = "Ключ Gemini не указан — далёкие пропорции собираются без дорисовки фона.";
  const stills = AI_STILL_NEED_KEY;
  const stillsFailed = AI_STILL_FAILED;
  const video = "Видеослой в файл не вставлен: плагин может поставить только уже готовый MP4 или WebM, а закодировать его здесь нечем.";
  const narrow = "Узкий формат остаётся черновиком";
  const motion = "Таймлайн Motion не записался: у кадра нет таймлайна Motion. Кадры оставлены прототипом.";
  const dooh = "Таймлайн Motion на кадре DOOH не записался: у кадра нет таймлайна Motion";
  const real = "Слой «KV» не сдвинулся (ошибка)";
  for (const text of [font, gemini, stills, stillsFailed, video, narrow, motion, dooh]) {
    if (!isLimitationNotice(text)) throw new Error(text);
  }
  if (isLimitationNotice(real)) throw new Error("a failed layer is still a remark");
  eq(countedRemarks([font, font, gemini, stills, video, narrow, motion, dooh, real]), [real]);
  eq(countedRemarks([font, gemini, stills, video, narrow, motion, dooh]), []);
});

test("a full-bleed KV stays whole above the disclaimer", () => {
  const blocks: LaidBlock[] = [
    { slot: "logo", name: "ozon_bank_line", x: 80, y: 48, w: 280, h: 48 },
    { slot: "headline", name: "Кредитная карта", x: 80, y: 120, w: 640, h: 90 },
    { slot: "visual", name: "KV", x: 0, y: 0, w: 1920, h: 1080 },
    { slot: "disclaimer", name: "disclaimer", x: 0, y: 1000, w: 1920, h: 80 },
    { slot: "age", name: "age-mark", x: 1760, y: 48, w: 80, h: 40 },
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
      insets: custom ? pad : undefined,
    }, format.disclaimerMinPx ?? 0);
    const blocks: LaidBlock[] = [
      { slot: "logo", name: "ozon_bank_line", x: plan.logo.x, y: plan.logo.y, w: plan.logo.w, h: plan.logo.h },
      { slot: "headline", name: "Кредитная карта", x: plan.text.x, y: plan.text.y, w: Math.max(8, plan.text.w * 0.55), h: Math.max(8, Math.min(plan.text.h, plan.text.h * 0.4)) },
      { slot: "visual", name: "140 1", x: 0, y: 0, w: format.widthPx, h: format.heightPx },
      { slot: "age", name: "age-mark", x: plan.age.x, y: plan.age.y, w: ageW, h: ageH },
    ];
    if (plan.legal) {
      blocks.push({
        slot: "disclaimer",
        name: "disclaimer",
        x: plan.legal.x,
        y: plan.legal.fixedY ?? plan.legal.bottom - plan.legal.minH,
        w: plan.legal.w,
        h: plan.legal.fixedH ?? plan.legal.minH,
      });
    }
    const settled = settleBlocks(blocks, format.widthPx, format.heightPx, pad);
    const remarks = geometryRemarks(settled, format.widthPx, format.heightPx, pad, format.disclaimer === "required");
    if (remarks.length > 0) throw new Error(`${format.id}: ${remarks.join(" | ")}`);
  }
});

test("18+ stays on the right of the legal row, not the top-left corner", () => {
  const blocks: LaidBlock[] = [
    { slot: "logo", name: "ozon_bank_line", x: 420, y: 48, w: 360, h: 56 },
    { slot: "headline", name: "Кредитная карта", x: 360, y: 130, w: 520, h: 110 },
    { slot: "visual", name: "KV", x: 430, y: 280, w: 420, h: 260 },
    { slot: "disclaimer", name: "disclaimer", x: 0, y: 640, w: 1280, h: 80 },
    { slot: "age", name: "age-mark", x: 24, y: 16, w: 70, h: 36 },
  ];
  const settled = settleBlocks(blocks, 1280, 720, { top: 0, right: 0, bottom: 0, left: 0 });
  const age = settled.find((block) => block.slot === "age");
  if (!age) throw new Error("age missing");
  if (age.y < 400) throw new Error(`age jumped back to the top at y=${age.y}`);
  if (age.x < 1100) throw new Error(`age is not on the right at x=${age.x}`);
  const legal = settled.find((block) => block.slot === "disclaimer");
  if (!legal || age.y + age.h > legal.y + 0.5) throw new Error(`age overlaps the disclaimer y=${age.y}`);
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

test("scanners export svg and gnezdo keeps a webp name", () => {
  const scan = STARTER_FORMATS.find((format) => format.id === "dig-scan-728x90");
  const gnezdo = STARTER_FORMATS.find((format) => format.id === "dig-gnezdo-400x400");
  const gif = STARTER_FORMATS.find((format) => format.id === "dig-bankiros-1200x120");
  if (!scan || !gnezdo || !gif) throw new Error("missing digital format");
  eq(scan.fileKind, "svg");
  eq(gnezdo.fileKind, "webp");
  eq(gif.fileKind, "gif");
  eq(filesFor(scan, "кампания", "Scanners")[0].filename, "Scanners_728x90.svg");
  eq(filesFor(gnezdo, "кампания", "Gnezdo")[0].filename, "Gnezdo_400x400.webp");
  eq(filesFor(gif, "кампания", "Банкирос")[0].filename, "Банкирос_1200x120.gif");
  const webp = filesFor(gnezdo, "кампания", "Gnezdo")[0].note ?? "";
  const gifNote = filesFor(gif, "кампания", "Банкирос")[0].note ?? "";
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
  // 20 px по строчной букве при x-height 0,5 — кегль не меньше 40.
  eq(legalFontFloor(20, 0.5), 40);
  eq(ageFontFloor(35, 0.7), 50);
  eq(legalFontFloor(undefined), 0);
});

test("a TT-sized disclaimer that does not fit the column goes full width under the text", () => {
  const chars = disclaimerText("dooh").length;
  const plan = planFrame({
    width: 1440, height: 720, safePx: 20, logoAspect: 6, stackedLogo: false, ageW: 60, ageH: 60, legal: true,
    legalFontPx: 40, legalChars: chars,
  }, 36);
  if (!plan.legal) throw new Error("no legal");
  eq(plan.composition, "split");
  if (plan.legal.w < 1440 * 0.75) throw new Error(`legal stays in the column: ${plan.legal.w}`);
  if (plan.legal.minH < legalTextHeight(chars, 40, plan.legal.w)) throw new Error("legal band too low for the TT size");
  if (plan.text.y + plan.text.h > plan.legal.bottom - plan.legal.minH + 1) throw new Error("text zone runs into the legal");
  const small = planFrame({ width: 1440, height: 720, safePx: 20, logoAspect: 6, stackedLogo: false, ageW: 60, ageH: 60, legal: true }, 36);
  if (!small.legal || small.legal.w > 1440 * 0.6) throw new Error("without a TT size the legal keeps the column");
});

test("static rows without dpi are built and every delivery file name is unique", () => {
  for (const id of ["ooh-prism-5800x3000", "ooh-bb-6000x3000-nodpi", "ooh-prism-6000x2800"]) {
    if (!STARTER_FORMATS.some((format) => format.id === id)) throw new Error(`missing ${id}`);
  }
  const names = new Map<string, string>();
  for (const format of STARTER_FORMATS) {
    for (const file of filesFor(format, "Кредитная карта", "Агентство")) {
      const key = `${file.folder}/${file.filename}`;
      const other = names.get(key);
      if (other) throw new Error(`${key}: ${other} и ${format.id}`);
      names.set(key, format.id);
    }
  }
});

test("KV window reaches the frame edge where the master bled, but stops at text and legal", () => {
  const zone = { x: 100, y: 400, w: 800, h: 500 };
  const legal = { x: 60, y: 960, w: 880, h: 200 };
  const headline = { x: 60, y: 150, w: 600, h: 200 };
  const win = extendToEdges(zone, { l: true, r: true, t: false, b: true }, [legal, headline], 1000, 1200, 20);
  eq(win.x, 0);
  eq(win.x + win.w, 1000);
  eq(win.y, 400);
  eq(win.y + win.h, 940);
  const open = extendToEdges(zone, { l: false, r: true, t: true, b: false }, [headline], 1000, 1200, 20);
  eq(open.x, 100);
  eq(open.y, 370);
  eq(open.x + open.w, 1000);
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

const QA_SIX = [
  "ooh-cf-1200x1760",
  "dooh-dbb-1440x720-5",
  "dig-vk-1080x1350",
  "dig-prg-300x250",
  "dig-prg-720x1280",
  "dig-scan-728x90",
];

function layoutOf(format: (typeof STARTER_FORMATS)[number]) {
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
    insets: custom ? pad : undefined,
    legalFontPx: fontPx,
    legalChars: copy.length,
  }, format.disclaimerMinPx ?? 0);
  if (!plan.legal) return null;
  const textH = legalTextHeight(copy.length, fontPx, plan.legal.w);
  const plannedH = plan.legal.fixedH ?? plan.legal.minH;
  const bandH = Math.min(format.heightPx, Math.max(plannedH, textH));
  const legalY = Math.max(0, (plan.legal.fixedY ?? plan.legal.bottom - bandH));
  const headH = plan.text.h;
  const composition = plan.composition;
  const legalBox = { x: plan.legal.x, y: legalY, w: plan.legal.w, h: Math.max(4, Math.min(bandH, format.heightPx - legalY)) };
  const age = ageSeat(composition, ageW, ageH, legalBox, format.widthPx, plan.text.y, plan.gap);
  const blocks = [
    { slot: "logo", x: plan.logo.x, y: plan.logo.y, w: plan.logo.w, h: plan.logo.h },
    { slot: "headline", x: plan.text.x, y: plan.text.y, w: plan.text.w, h: headH },
    { slot: "disclaimer", ...legalBox },
    { slot: "age", x: age.x, y: age.y, w: ageW, h: ageH },
  ];
  const cell = brandKvCell(format.widthPx, format.heightPx, blocks, composition);
  const content = placeCard(masterCardBox(master.width, master.height), cell);
  const overlap = (box: { x: number; y: number; w: number; h: number }) => {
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
    overlapsText: overlap(blocks[0]) || overlap(blocks[1]) || overlap(blocks[2]) || overlap(blocks[3]),
    cellShare: (cell.w * cell.h) / (format.widthPx * format.heightPx),
    overflow: textH > blocks[2].h + 1,
    age,
    ageH,
    ageOnLine: ageSitsOnLegal(age.y, ageH, blocks[2].y),
    legalLeft: blocks[2].x <= Math.max(format.widthPx * 0.18, (format.safeLeftPx ?? format.safePx) + 16),
    legalBottom: format.heightPx - (blocks[2].y + blocks[2].h) <= Math.max(format.heightPx * 0.2, (format.safeBottomPx ?? format.safePx) + 8),
  };
}

test("the key visual is contained whole, and a cropped card fails", () => {
  const cell = { x: 80, y: 160, w: 400, h: 500 };
  const cropped = { x: 80, y: 160, w: 400, h: 500 };
  const source = { x: 0, y: 0, w: 1406, h: 1080 };
  const fitted = containBox(source, cell);
  if (Math.abs(fitted.w / fitted.h - source.w / source.h) > 0.001) throw new Error("contain stretched the card");
  if (kvContained(fitted, cell, 1280, 720)) throw new Error(kvContained(fitted, cell, 1280, 720) ?? "");
  const pinned = placeCard(source, cell);
  if (Math.abs(pinned.x + pinned.w - (cell.x + cell.w)) > 0.01) throw new Error("card is not on the right edge");
  if (Math.abs(pinned.y - cell.y) > 0.01) throw new Error("card is not under the headline");
  if (kvShareIssue(pinned, cell, 1280, 720)?.includes("в мастере") && !kvShareIssue(pinned, cell, 1280, 720)?.includes("не оставляют")) {
    throw new Error(kvShareIssue(pinned, cell, 1280, 720) ?? "");
  }
  const island = { x: 200, y: 300, w: 80, h: 60 };
  if (!kvContained(island, cell, 1280, 720)) throw new Error("a small island must fail");
  const cut = { x: 40, y: 160, w: 500, h: 500 };
  if (!kvContained(cut, cell, 1280, 720)?.includes("обрезан")) throw new Error("a card past the cell must fail");
  if (cropped.w === source.w) throw new Error("guard");
  if (legalFontFloor(20, 0.5) !== 40) throw new Error("20px lowercase on 1440×720 is a 40px font");
  let checked = 0;
  let passed = 0;
  const ttOverflow: string[] = [];
  const kvFail: string[] = [];
  const ageFail: string[] = [];
  for (const format of STARTER_FORMATS) {
    if (format.channel === "ai" || format.disclaimer !== "required") continue;
    const laid = layoutOf(format);
    if (!laid) throw new Error(`${format.id} lost the disclaimer`);
    checked += 1;
    if (laid.overflow) ttOverflow.push(`${format.id} font ${laid.fontPx}px text ${laid.textH}px band ${laid.bandH}px`);
    else if (laid.whole) kvFail.push(`${format.id} ${laid.whole}`);
    else if (laid.overlapsText) kvFail.push(`${format.id} overlaps text`);
    else if (!laid.ageOnLine) ageFail.push(`${format.id} 18+ above the disclaimer`);
    else passed += 1;
    if (!laid.legalLeft) throw new Error(`${format.id} disclaimer is not at the left margin`);
    if (!laid.legalBottom) throw new Error(`${format.id} disclaimer is not on the bottom edge`);
    if (!QA_SIX.includes(format.id)) continue;
    if (laid.overflow) throw new Error(`${format.id} disclaimer does not fit: text ${laid.textH} band ${laid.bandH}`);
    if (laid.whole) throw new Error(`${format.id} ${laid.whole}`);
    if (laid.overlapsText) throw new Error(`${format.id} KV overlaps text`);
    if (!laid.ageOnLine) throw new Error(`${format.id} 18+ is not on the disclaimer line`);
    if (format.id === "ooh-cf-1200x1760" || format.id === "dig-vk-1080x1350" || format.id === "dig-prg-720x1280") {
      if (laid.age.y + laid.ageH > laid.legalY + 0.5) throw new Error(`${format.id} 18+ overlaps the disclaimer`);
      if (laid.age.x < format.widthPx * 0.7) throw new Error(`${format.id} 18+ is not on the right`);
    }
  }
  const wide = STARTER_FORMATS.find((format) => format.id === "dig-prg-1280x720");
  const wideLaid = wide ? layoutOf(wide) : null;
  if (!wideLaid || wideLaid.ageOnLine === false) throw new Error("1280x720 18+ is not seated on the disclaimer");
  if (ageSitsOnLegal(0, wideLaid.ageH, wideLaid.legalY)) throw new Error("a top-corner 18+ must fail the disclaimer-line check");
  if (kvFail.length > 0) throw new Error(`KV cell miss:\n${kvFail.join("\n")}`);
  if (ageFail.length > 0) throw new Error(`18+ off the disclaimer:\n${ageFail.join("\n")}`);
  if (checked < 40) throw new Error(`only ${checked} formats checked`);
  if (passed + ttOverflow.length !== checked) throw new Error("count");
  if (ttOverflow.length > 12) throw new Error(`too many TT overflows:\n${ttOverflow.join("\n")}`);
  const ceilingOf = (id: string) => {
    const format = STARTER_FORMATS.find((item) => item.id === id);
    const laid = format ? layoutOf(format) : null;
    if (!format || !laid) throw new Error(id);
    const share = (laid.content.w * laid.content.h) / (format.widthPx * format.heightPx);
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
      insets: [format.safeTopPx, format.safeRightPx, format.safeBottomPx, format.safeLeftPx].some((value) => value != null)
        ? safeInsets(format.widthPx, format.heightPx, format)
        : undefined,
    }, format.disclaimerMinPx ?? 0);
    const note = kvShareIssue(laid.content, laid.cell, format.widthPx, format.heightPx, ceiling);
    return { share, ceiling: ceiling.share, legal: ceiling.legalShare, note, composition: ceiling.composition };
  };
  const dbb = ceilingOf("dooh-dbb-1440x720-5");
  if (dbb.share < 0.025) throw new Error(`DBB card ${dbb.share.toFixed(3)} ceiling ${dbb.ceiling.toFixed(3)}`);
  if (!dbb.note || !dbb.note.startsWith("Формат вмещает карточку")) throw new Error(dbb.note ?? "DBB should be an info line");
  const banner = ceilingOf("dig-prg-300x250");
  if (banner.share < 0.1) throw new Error(`300x250 card ${banner.share.toFixed(3)} ceiling ${banner.ceiling.toFixed(3)} ${banner.note ?? ""}`);
  const strip = ceilingOf("dig-scan-728x90");
  if (strip.note && !strip.note.startsWith("Формат вмещает карточку")) throw new Error(`728x90 ${strip.note}`);
  for (const id of ["dig-prg-720x1280", "dig-vk-1080x1350", "dig-prg-1280x720", "ooh-cf-1200x1760"]) {
    const laid = ceilingOf(id);
    if (laid.share < 0.30) throw new Error(`${id} regressed to ${(laid.share * 100).toFixed(1)}%`);
  }
});

test("gemini failure status keeps the HTTP reason and strips the key", () => {
  const formatted = formatApiError(400, JSON.stringify({ error: { message: "API key not valid. Expected AIza or AQ." } }));
  if (!formatted.startsWith("HTTP 400:")) throw new Error(formatted);
  if (!formatted.includes("API key not valid")) throw new Error(formatted);
  const secret = "AQ.not-a-real-key";
  const dirty = formatApiError(403, `permission denied ${secret}`);
  const shown = stillFailure(dirty.split(secret).join("…"));
  if (shown.includes(secret)) throw new Error("status leaked the key");
  if (!shown.startsWith(AI_STILL_FAILED)) throw new Error(shown);
  if (!shown.includes("HTTP 403")) throw new Error(shown);
  if (stillFailure("") !== `${AI_STILL_FAILED} ${AI_STILL_NO_REASON}`) throw new Error("empty reason leaves a gap");
  const objectError = describeThrown({ message: "Domain not allowed" });
  if (objectError !== "Domain not allowed") throw new Error(objectError);
  if (describeThrown({ status: 0 }).includes("[object Object]")) throw new Error("plain object still stringifies as object");
  const leaked = describeThrown({ message: `blocked ${secret}` }).split(secret).join("…");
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
  for (const mode of ["interactions", "generateContent"] as const) {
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
      { type: "model_output", status: "done", content: [{ type: "text", text: "Here is your image" }, { type: "image", mime_type: "image/png", data: png }] },
    ],
  };
  eq(findGeminiImage(interactions), { data: png, mime: "image/png" });
  const content = {
    candidates: [{
      content: { parts: [
        { thought: true, inlineData: { mimeType: "image/png", data: "THOUGHT" + "B".repeat(600) } },
        { text: "Here is your image" },
        { inlineData: { mimeType: "image/jpeg", data: png } },
      ] },
      finishReason: "STOP",
    }],
  };
  eq(findGeminiImage(content), { data: png, mime: "image/jpeg" });
  eq(findGeminiImage({ outputs: [{ type: "image", mime_type: "image/png", data: "C".repeat(600) }] }), { data: "C".repeat(600), mime: "image/png" });
  eq(findGeminiImage({ steps: [{ type: "thought", summary: [{ type: "image", mime_type: "image/png", data: "B".repeat(600) }] }] }), null);
  eq(findGeminiImage({ candidates: [{ content: { parts: [{ text: "no picture" }] } }] }), null);
});

test("a 200 answer without a picture still says why", () => {
  const safety = describeNoImage({ candidates: [{ finishReason: "IMAGE_SAFETY", finishMessage: "Unable to show the generated image." }] });
  if (!safety.startsWith("в ответе нет изображения: ") || !safety.includes("IMAGE_SAFETY") || !safety.includes("Unable to show")) throw new Error(safety);
  const blocked = describeNoImage({ promptFeedback: { blockReason: "PROHIBITED_CONTENT" } });
  if (!blocked.includes("blockReason PROHIBITED_CONTENT")) throw new Error(blocked);
  const talk = describeNoImage({ candidates: [{ content: { parts: [{ text: "I can only describe it." }] }, finishReason: "STOP" }] });
  if (!talk.includes("модель ответила текстом: «I can only describe it.»")) throw new Error(talk);
  const failed = describeNoImage({ status: "failed", steps: [], error: { code: "image_safety", message: "Safety violations blocked image generation." } });
  if (!failed.includes("status failed") || !failed.includes("image_safety")) throw new Error(failed);
  const bare = describeNoImage({}, "{}");
  if (bare !== "в ответе нет изображения: ответ: {}") throw new Error(bare);
  if (describeNoImage(null) !== "в ответе нет изображения: ответ пустой") throw new Error(describeNoImage(null));
  if (shouldTryOtherApi(safety) || shouldTryOtherApi(blocked)) throw new Error("a content block is retried on the other API");
  if (!shouldTryOtherApi(talk)) throw new Error("a text-only answer is not retried on the other API");
  if (isFatalGeminiFailure(talk) || isFatalGeminiFailure(safety)) throw new Error("one refused picture stops the whole film");
});

test("google errors keep the status, the code and the end of a long quota message", () => {
  const quotaText = "You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. \n* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 0, model: gemini-nano-banana-2.1\nPlease retry in 41.2s.";
  const quota = formatApiError(429, JSON.stringify({ error: { code: 429, message: quotaText, status: "RESOURCE_EXHAUSTED" } }));
  if (!quota.startsWith("HTTP 429 RESOURCE_EXHAUSTED: You exceeded")) throw new Error(quota);
  if (!quota.includes("limit: 0")) throw new Error("the free-tier part of the quota message is cut off");
  if (!explainGeminiFailure(quota).includes("на бесплатном тарифе")) throw new Error(explainGeminiFailure(quota));
  const snake = formatApiError(429, JSON.stringify({ error: { code: "rate_limit_exceeded", message: "Too many requests." } }));
  eq(snake, "HTTP 429 rate_limit_exceeded: Too many requests.");
  if (!explainGeminiFailure(snake).startsWith("Квота Gemini исчерпана")) throw new Error(explainGeminiFailure(snake));
  const wrapped = formatApiError(400, JSON.stringify([{ error: { code: 400, message: "API key not valid. Please pass a valid API key.", status: "INVALID_ARGUMENT" } }]));
  eq(wrapped, "HTTP 400 INVALID_ARGUMENT: API key not valid. Please pass a valid API key.");
  if (!explainGeminiFailure(wrapped).startsWith("Google не принял ключ")) throw new Error(explainGeminiFailure(wrapped));
  const region = formatApiError(400, JSON.stringify({ error: { code: 400, message: "User location is not supported for the API use.", status: "FAILED_PRECONDITION" } }));
  if (!explainGeminiFailure(region).includes("VPN")) throw new Error(explainGeminiFailure(region));
  const unauth = formatApiError(401, JSON.stringify({ error: { code: 401, message: "Request had invalid authentication credentials.", status: "UNAUTHENTICATED" } }));
  if (!explainGeminiFailure(unauth).startsWith("Google не принял ключ")) throw new Error(explainGeminiFailure(unauth));
  if (!explainGeminiFailure("сеть: Failed to fetch").includes("generativelanguage.googleapis.com")) throw new Error("network hint");
  if (!explainGeminiFailure("HTTP 503 UNAVAILABLE: The model is overloaded.").includes("перегружен")) throw new Error("overload hint");
  eq(formatApiError(502, ""), "HTTP 502: ответ без текста ошибки");
  for (const text of [quota, snake, wrapped, region, unauth, "сеть: Failed to fetch", "таймаут: generateContent не ответил за 240 с", "HTTP 503: x"]) {
    if (!isFatalGeminiFailure(text)) throw new Error(`keeps asking after: ${text}`);
    if (shouldTryOtherApi(text)) throw new Error(`other API cannot cure: ${text}`);
  }
  const unknownModel = formatApiError(404, JSON.stringify({ error: { code: "model_not_found", message: "Model is not supported by the Interactions API." } }));
  if (!shouldTryOtherApi(unknownModel)) throw new Error("unknown model does not fall back to the other API");
  if (!shouldTryOtherApi("HTTP 400 INVALID_ARGUMENT: Invalid JSON payload received. Unknown name \"response_format\"")) throw new Error("a rejected request shape does not fall back");
});

test("a film without stills always carries a reason, never an empty gap", () => {
  const gap = "Ключ Nano Banana уже указан. Выделите";
  const empty = filmStatus({ missingKey: false, ready: 0, total: 5, failure: "", motionOk: true });
  if (empty.playback.includes(gap)) throw new Error(empty.playback);
  if (!empty.playback.includes(AI_STILL_NO_REASON) || !empty.playback.endsWith(AI_PLAY_GESTURE)) throw new Error(empty.playback);
  const quota = "HTTP 429 RESOURCE_EXHAUSTED: You exceeded your current quota. * Quota exceeded for metric: generate_content_free_tier_requests, limit: 0";
  const reason = stillReason("шот 1 из 5, общий кадр", quota, explainGeminiFailure(quota));
  if (!reason.startsWith("Шот 1 из 5, общий кадр: У проекта этого ключа нет квоты на модель")) throw new Error(reason);
  if (!reason.includes("Текст ошибки: HTTP 429 RESOURCE_EXHAUSTED")) throw new Error(reason);
  const failed = filmStatus({ missingKey: false, ready: 0, total: 5, failure: reason, motionOk: true });
  if (!failed.playback.startsWith(AI_STILL_FAILED) || !failed.playback.includes("HTTP 429") || !failed.playback.endsWith(AI_PLAY_GESTURE)) throw new Error(failed.playback);
  const long = stillReason("шот 2 из 5, слой L3", `HTTP 400: ${"x".repeat(900)}`, "Совет остаётся целым.");
  if (!long.includes("Совет остаётся целым.") || long.length > 420) throw new Error(`${long.length}: ${long}`);
  if (stillReason("", "", "") !== "Ошибка без текста.") throw new Error(stillReason("", "", ""));
  const partial = filmStatus({ missingKey: false, ready: 2, total: 5, failure: reason, motionOk: true });
  if (!partial.playback.includes("пришли не все: шотов со слоями 2 из 5") || !partial.playback.includes("HTTP 429")) throw new Error(partial.playback);
  if (partial.playback === AI_PLAYBACK) throw new Error("partial arrival reads as full success");
  eq(filmStatus({ missingKey: false, ready: 5, total: 5, failure: "", motionOk: true }).playback, AI_PLAYBACK);
  const noKey = filmStatus({ missingKey: true, ready: 0, total: 5, failure: "", motionOk: true });
  eq(noKey.playback, `${AI_STILL_NEED_KEY} ${AI_PLAY_GESTURE}`);
  const proto = filmStatus({ missingKey: false, ready: 0, total: 5, failure: reason, motionOk: false });
  if (!proto.playback.includes("HTTP 429") || proto.gesture !== AI_PROTOTYPE_GESTURE || !proto.playback.endsWith(AI_PROTOTYPE_GESTURE)) throw new Error(proto.playback);
});

test("while stills are being drawn the status counts them instead of saying they did not arrive", () => {
  const text = filmProgressText(3, 20);
  if (!text.includes("готово 3 из 20") || !text.includes("рисует")) throw new Error(text);
  if (/не пришли/.test(text)) throw new Error(text);
});

test("the key visual is not cut by an inner window and the geometry report runs on a stub", () => {
  const cell = { x: 80, y: 700, w: 2000, h: 2200 };
  const placed = placeKv(1080, 1920, cell, 2160, 3840);
  if (placed.content.x < 0 || placed.content.y < 0) throw new Error("content starts outside the frame");
  if (placed.content.x + placed.content.w > 2160.5) throw new Error("content crosses the right edge");
  if (placed.art.x + placed.art.w < 2158) throw new Error(`backdrop stops inside the frame at ${Math.round(placed.art.x + placed.art.w)}`);
  if (placed.art.y + placed.art.h + 8 < cell.y + cell.h) throw new Error("spiral stops above the disclaimer");
  const shave = kvWindowIssue(2160, 3840, { x: -30, y: 400, w: 500, h: 400 }, { x: 20, y: 400, w: 450, h: 400 });
  if (!shave?.includes("срезана")) throw new Error(shave ?? "shaved overhang was not an error");
  const inner = kvWindowIssue(1000, 1000, { x: 100, y: 100, w: 800, h: 700 }, { x: 100, y: 100, w: 600, h: 500 });
  if (!inner?.includes("по прямой внутри кадра")) throw new Error(inner ?? "inner cut was not an error");
  const bleed = kvWindowIssue(2160, 3840, { x: 1700, y: 100, w: 600, h: 400 }, { x: 1700, y: 100, w: 460, h: 400 });
  if (bleed) throw new Error(`frame-edge bleed is not a cut: ${bleed}`);
  if (!kvDeadBandIssue(3840, 2000, 3200)?.includes("пустая полоса")) throw new Error("a quarter-frame gap must be a remark");
  if (kvDeadBandIssue(3840, 3000, 3020)) throw new Error("the master's zero gap must pass");
  const report = buildGeometryReport({
    masters: [{ name: "KV_Trail", w: 1080, h: 1920, layers: [{ name: "card", type: "GROUP", x: 40, y: 600, w: 900, h: 800 }] }],
    frames: [{ id: "dooh-dbs-2160x3840", name: "2160×3840", w: 2160, h: 3840, layers: [] }],
  });
  if (report.masters.length !== 1 || report.masters[0].layers[0]?.name !== "card") throw new Error("stub report did not keep the layer");
  if (report.frames[0]?.id !== "dooh-dbs-2160x3840") throw new Error("stub frame id");
});

test("KV cell stays clear of the subhead and the button, not only the headline", () => {
  const blocks = [
    { slot: "logo", x: 60, y: 60, w: 300, h: 50 },
    { slot: "headline", x: 60, y: 140, w: 700, h: 160 },
    { slot: "subhead", x: 60, y: 320, w: 600, h: 60 },
    { slot: "cta", x: 60, y: 400, w: 300, h: 70 },
    { slot: "disclaimer", x: 60, y: 1700, w: 960, h: 160 },
  ];
  const cell = brandKvCell(1080, 1920, blocks, "stack");
  if (cell.y < 470) throw new Error(`KV cell starts at ${cell.y}, on top of the CTA`);
  if (cell.y + cell.h > 1700) throw new Error("KV cell runs into the disclaimer");
});

if (failed > 0) throw new Error(`${failed} failed`);
