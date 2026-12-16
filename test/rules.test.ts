import { isPlate, outpaintPlan, pickMaster, placeLayer, shouldStretch } from "../src/shared/adapt";
import { DISCLAIMER, LEGAL_INK, OFFER_TITLE, disclaimerMatches, disclaimerText, legalBoldRanges } from "../src/shared/brand";
import { ageSitsOnLegal, countedRemarks, disclaimerBandPacked, expectsAgeMark, geometryRemarks, isLimitationNotice, offerMissing, outsideSafe, readingOrderIssues, settleBlocks, wideLetterCeiling, type LaidBlock } from "../src/shared/checks";
import { parseFormats, STARTER_FORMATS } from "../src/shared/formats";
import { ageFontFloor, ageSeat, achievableCard, aspectOf, brandKvCell, cardMissesRoom, compositionOf, containBox, extendToEdges, headlineColumnFont, headlineFits, kvContained, kvDeadBandIssue, kvShareIssue, kvWindowIssue, legalFontFloor, legalTextHeight, fittedLegalFont, logoLeftInset, masterCardBox, placeCard, placeKv, placeLogoCluster, disclaimerBarBox, DISCLAIMER_TEXT_ALIGN, disclaimerTextAnchor, edgeMarginPx, fillCluster, fitCluster, growDisclaimerBox, needsReflow, placeVisual, planFrame, safeBounds, safeInsets, shiftLogoBlock, typeLimits, visualZone, wideStampIssue, X_HEIGHT_SHARE, DIGIT_HEIGHT_SHARE } from "../src/shared/layout";
import { buildGeometryReport } from "../src/shared/geometryReport";
import { chooseContractorMasters, contractorMasterKind, diagramRefusal, DOCUMENT_MASTER_SOURCE, isFallbackMasterName, isLayoutDiagram, masterPageNote, NO_CONTRACTOR_MASTERS, SELECT_MASTERS_COPY, selectionBlockReason } from "../src/shared/masters";
import { AI_FILM, DOOH_FILM, filmFor, filmById, motionFrameName, AI_LAYOUT_PLAYBACK, AI_PLAYBACK, AI_STILL_FAILED, AI_STILL_NEED_KEY, AI_STILL_RATIO, AI_SUBTITLE_BAR, AI_SUBTITLE_BAR_H, AI_WORDMARK, PARALLAX, PARALLAX_ALPHA, PARALLAX_BATCH, PARALLAX_LOCK, afterTimeoutMs, depthLayers, filmAnimClips, filmMasterPick, filmPlateCovers, filmPosterBoxes, filmStillCacheKey, fullPrompt, kvLayerRole, kvMotionPlace, kvPoseKeepsLayer, layerPrompt, logoClearBox, parallaxFrame, parallaxPose, placeFilmPlate, playableShotName, shotFrameName, shotListText, shotOpacityKeys, shotSubtitle, stillFailure, stillRole, subtitleOpacityKeys, toSrt, totalDurationSec, turnedSize, voiceoverText, wordsPerSecond, type AnimProperty } from "../src/shared/aiFilm";
import { allowedOpenRouterVideoUrl, baseUrlFieldValue, buildFilmImageRequest, buildGeminiRequest, buildSeedanceRequest, DEFAULT_AI, describeThrown, FILM_IMAGE_MODELS, filmImageSentStatus, formatApiError, imageHostOf, isOpenRouterHost, OPENROUTER_ROUTE_NOTE, openRouterModelId, parseSeedanceJob, redactSecret, requestsFilmImages, requestsPaidStills, requestsSeedance, seedanceDownloadUrl, seedanceNotInsertedStatus, seedancePlacedStatus, SEEDANCE_MODEL, SEEDANCE_SENT, withRouteNote, withSavedApiKey } from "../src/shared/ai";
import { fetchGemini } from "../src/plugin/geminiHttp";
import { fetchFilmImage } from "../src/plugin/filmImages";
import { fetchSeedanceVideo, seedanceLimits } from "../src/plugin/seedance";
import { AI_SETTINGS_REV, describeNoImage, explainGeminiFailure, findGeminiImage, isFatalGeminiFailure, readAiSettings, shouldTryOtherApi } from "../src/shared/ai";
import { AI_PLAY_GESTURE, AI_PROTOTYPE_GESTURE, AI_STILL_NO_REASON, filmProgressText, filmStatus, masterLayoutAfterGeneratorStatus, masterMotionAfterGeneratorFailure, stillReason } from "../src/shared/aiFilm";
import { buildManifest, filesFor, sanitizeFilePart } from "../src/shared/naming";
import { roleFromName, roleOf } from "../src/shared/roles";
import { mmToPx } from "../src/shared/units";
import { keepLiveIds, skipMissingNode } from "../src/shared/liveNode";
let failed = 0;
const pending: Array<() => Promise<void>> = [];

function test(name: string, fn: () => void | Promise<void>): void {
  const run = (): Promise<void> => {
    let result: void | Promise<void>;
    try {
      result = fn();
    } catch (error) {
      failed += 1;
      console.error(`FAIL ${name}`);
      console.error(error);
      return Promise.resolve();
    }
    if (result && typeof (result as Promise<void>).then === "function") {
      return (result as Promise<void>).then(
        () => console.log(`ok ${name}`),
        (error: unknown) => {
          failed += 1;
          console.error(`FAIL ${name}`);
          console.error(error);
        },
      );
    }
    console.log(`ok ${name}`);
    return Promise.resolve();
  };
  // Асинхронные тесты подменяют fetch. Их нельзя стартовать вместе: второй затрёт мок первого.
  if (fn.constructor.name === "AsyncFunction") {
    pending.push(run);
    return;
  }
  void run();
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
    {
      folder: "1200x1760",
      filename: "1200x1760_кредитная_карта_jpg",
      kind: "preview-jpg",
      note: "Preview. Figma отдаёт этот кадр как JPG. Плагин файл на диск не пишет.",
    },
    {
      folder: "1200x1760",
      filename: "1200x1760_кредитная_карта_tiff",
      kind: "print-tiff",
      note: "Имя для TIFF, который сохраняют из Figma с этого же кадра. Плагин байты TIFF не пишет. Из JPG его собирает node scripts/convert-delivery.mjs.",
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
  eq(file.folder, "1440x720");
  eq(file.filename, "1440x720_кредитная-карта_mp4");
  if (!file.note || !file.note.includes("не экспортирует MP4")) throw new Error(file.note ?? "");
  const longer = STARTER_FORMATS.find((format) => format.id === "dooh-dbb-1440x720-10");
  if (!longer) throw new Error("no 10s");
  const [other] = filesFor(longer, "кредитная-карта", "");
  eq(other.folder, file.folder);
  eq(other.filename, file.filename);
});

test("digital name is contractor and size, not weight", () => {
  const banner = STARTER_FORMATS.find((format) => format.id === "dig-prg-300x250");
  if (!banner) throw new Error("no banner");
  // Папка — подрядчик из медиаплана, поле «Подрядчик» его не подменяет.
  // Имя — пиксели, без расширения и без веса.
  const [file] = filesFor(banner, "что угодно", "Мастерская");
  eq(file.folder, "Programmatic");
  eq(file.filename, "Programmatic_300x250");
  eq(banner.maxKb, 150);
  if (file.filename.includes(String(banner.maxKb))) throw new Error(file.filename);
});

test("client delivery names a static pair, a video pixel file and a contractor file", () => {
  const city = STARTER_FORMATS.find((format) => format.id === "ooh-cf-1200x1760");
  const video = STARTER_FORMATS.find((format) => format.id === "dooh-dbs-2160x3840");
  const banner = STARTER_FORMATS.find((format) => format.id === "dig-prg-300x250");
  if (!city || !video || !banner) throw new Error("missing format");
  const layout = "кредитная-карта";
  const [preview, tiff] = filesFor(city, layout, "");
  eq(preview.folder, "1200x1760");
  eq(tiff.folder, "1200x1760");
  eq(preview.filename, "1200x1760_кредитная-карта_jpg");
  eq(tiff.filename, "1200x1760_кредитная-карта_tiff");
  if (preview.kind !== "preview-jpg" || tiff.kind !== "print-tiff") throw new Error("static pair kinds");
  if (!preview.note?.includes("Preview") || !preview.note.includes("JPG")) throw new Error(preview.note ?? "");
  if (!tiff.note?.includes("TIFF") || !tiff.note.includes("сохраняют из Figma")) throw new Error(tiff.note ?? "");
  if (/\.(jpg|tiff)$/i.test(preview.filename) || /\.(jpg|tiff)$/i.test(tiff.filename)) throw new Error("static type is the stem");
  const [clip] = filesFor(video, layout, "");
  eq(clip.folder, "2160x3840");
  eq(clip.filename, "2160x3840_кредитная-карта_mp4");
  if (clip.filename.endsWith(".mp4")) throw new Error(clip.filename);
  if (!clip.note?.includes("не экспортирует MP4")) throw new Error(clip.note ?? "");
  const [digital] = filesFor(banner, "что угодно", "Мастерская");
  eq(digital.folder, "Programmatic");
  eq(digital.filename, "Programmatic_300x250");
  if (digital.filename.includes(String(banner.maxKb)) || /кб|мб/i.test(digital.filename)) throw new Error(digital.filename);
});

test("ai file carries no disclaimer", () => {
  const ai = STARTER_FORMATS.find((format) => format.id === "ai-9x16");
  if (!ai) throw new Error("no ai");
  eq(ai.disclaimer, "omit");
  eq(ai.widthPx, 1080);
  eq(ai.heightPx, 1920);
  eq(ai.durationSec, 5);
  const [file] = filesFor(ai, "ролик", "");
  if (!file.note || !file.note.includes("Без дисклеймера")) throw new Error(file.note ?? "");
  if (!file.note.includes("140 дней")) throw new Error(file.note);
  if (/мошенничеств/.test(file.note)) throw new Error(file.note);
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
  if (!ai?.hint || !ai.hint.includes("трёх шотов")) throw new Error(ai?.hint ?? "no ai hint");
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
  eq(manifest.files[0].filename, "Агентство_300x250");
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

test("dooh film matches Master_KK-140day and stays within 10s", () => {
  const AI_FILM = DOOH_FILM;
  eq(AI_FILM.shots.length, 3);
  eq(AI_FILM.width, 1080);
  eq(AI_FILM.height, 1920);
  eq(AI_FILM.logoFromSec, 0);
  const total = totalDurationSec(AI_FILM.shots);
  if (total > AI_FILM.maxSec) throw new Error(String(total));
  eq(total, 5);
  eq(AI_FILM.cues.map((cue) => cue.text), [
    "Кредитная карта",
    "до 140 дней",
  ]);
  if (!AI_FILM.shots[0].action.includes("Кредитная карта")) throw new Error(AI_FILM.shots[0].action);
  if (!AI_FILM.shots[1].action.includes("до 140 дней")) throw new Error(AI_FILM.shots[1].action);
  if (!AI_FILM.shots[2].action.includes("до 140 дней")) throw new Error(AI_FILM.shots[2].action);
  const spoken = voiceoverText(AI_FILM.cues);
  if (!spoken.includes("140") || /мошен/.test(spoken) || spoken.includes("ОЦЕНИВАЙТЕ")) throw new Error(spoken);
  if (spoken.includes("Оформите карту")) throw new Error(spoken);
  const ai = STARTER_FORMATS.find((format) => format.id === "ai-9x16");
  if (!ai) throw new Error("no ai");
  const [file] = filesFor(ai, "ролик", "");
  eq(file.filename, "1080x1920_ролик_mp4.mp4");
  const stem = file.filename.replace(/\.[^.]+$/, "");
  eq(shotFrameName(stem, AI_FILM.shots[0]), "1080x1920_ролик_mp4_01_0.6s");
  eq(shotFrameName(stem, AI_FILM.shots[2]), "1080x1920_ролик_mp4_03_3.8s");
  eq(
    playableShotName(stem, AI_FILM.shots[0], shotSubtitle(AI_FILM.shots[0], AI_FILM)),
    "1080x1920_ролик_mp4_01_0.6s · Кредитная карта",
  );
  const hold = AI_FILM.shots[2];
  const holdName = playableShotName(stem, hold, shotSubtitle(hold, AI_FILM));
  if (!holdName.includes("3.8s")) throw new Error(holdName);
  if (!holdName.includes("до 140 дней")) throw new Error(holdName);
  eq(afterTimeoutMs(2), 2000);
  eq(afterTimeoutMs(1.2), 1200);
  if (!AI_PLAYBACK.includes("Ресайзы") || !AI_PLAYBACK.includes("Play на таймлайне Motion")) throw new Error(AI_PLAYBACK);
  if (!AI_PLAYBACK.includes("Nano Banana")) throw new Error(AI_PLAYBACK);
  if (AI_PLAYBACK.includes("Prototype")) throw new Error(AI_PLAYBACK);
  if (/собирает scripts\/assemble-ai-film/.test(AI_PLAYBACK)) throw new Error(AI_PLAYBACK);
  let cursor = 0;
  const filmLength = totalDurationSec(AI_FILM.shots);
  for (let index = 0; index < AI_FILM.shots.length; index += 1) {
    const shot = AI_FILM.shots[index];
    const last = index === AI_FILM.shots.length - 1;
    const keys = shotOpacityKeys(cursor, shot.durationSec, filmLength, last);
    const tail = keys[keys.length - 1];
    if (!tail || tail.value !== (last ? 1 : 0)) throw new Error(`cut ${shot.index}`);
    if (keys.some((key) => key.t > filmLength)) throw new Error(`past ${shot.index}`);
    if (!shotSubtitle(shot, AI_FILM)) throw new Error(`subtitle ${shot.index}`);
    cursor += shot.durationSec;
  }
  if (Math.round(cursor * 1000) / 1000 !== filmLength) throw new Error(String(cursor));
  const srt = toSrt(AI_FILM.cues);
  if (!srt.includes("00:00:00,080 --> 00:00:00,620")) throw new Error(srt);
  if (!srt.includes("00:00:00,620 --> 00:00:05,000")) throw new Error(srt);
  if (!srt.includes("Кредитная карта")) throw new Error(srt);
  if (!srt.includes("140 дней")) throw new Error(srt);
  if (/мошен/.test(srt) || srt.includes("Оформите карту")) throw new Error(srt);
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

test("ai film follows the brief: fraud insurance, heroine, dome, voice, up to 10 s", () => {
  eq(AI_FILM.id, "ai");
  eq(AI_FILM.shots.length, 5);
  const total = totalDurationSec(AI_FILM.shots);
  if (total > 10) throw new Error(String(total));
  const spoken = voiceoverText(AI_FILM.cues);
  for (const part of ["Приятно откладывать деньги", "под защитой от мошенников", "страховка", "приложении Ozon Банка", "палочка"]) {
    if (!spoken.includes(part)) throw new Error(`voice misses ${part}`);
  }
  if (spoken.includes("140") || spoken.includes("Кредитная карта")) throw new Error("credit-card master leaked into the AI film");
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
  if (!dooh.includes("не AI-ролик")) throw new Error(dooh);
  const ai = shotListText("x.mp4", AI_FILM);
  if (!ai.includes("ГОЛОС ЗА КАДРОМ") || ai.includes("140")) throw new Error(ai);
});

test("dooh film shots follow the card entrance and never ask the model for a logo", () => {
  const AI_FILM = DOOH_FILM;
  const angles = new Set(AI_FILM.shots.map((shot) => shot.angle));
  eq(angles.size, AI_FILM.shots.length);
  for (const shot of AI_FILM.shots) {
    if (shot.index < 3 && shot.durationSec > 1) throw new Error(`shot ${shot.index} entrance is too long`);
    const prompt = fullPrompt(shot, AI_FILM);
    if (!prompt.includes(AI_FILM.character)) throw new Error("character anchor missing");
    if (!prompt.includes("#005AFF")) throw new Error("brand blue missing");
    if (/logo/i.test(shot.prompt)) throw new Error(`shot ${shot.index} asks for a logo`);
    if (/\bdark\b|\bneon\b/i.test(shot.prompt)) throw new Error(`shot ${shot.index} is dark`);
    if (/flat vector|stick figure/i.test(shot.prompt)) throw new Error(`shot ${shot.index} asks for a vector`);
  }
  if (!/stylized 3D/i.test(AI_FILM.style) || /flat vector/i.test(AI_FILM.style)) throw new Error(AI_FILM.style);
  if (!/credit card/i.test(AI_FILM.character) || /young woman/i.test(AI_FILM.character)) throw new Error(AI_FILM.character);
  if (!/TV commercial/i.test(fullPrompt(AI_FILM.shots[0], AI_FILM))) throw new Error(fullPrompt(AI_FILM.shots[0], AI_FILM));
  for (const word of ["text", "letters", "logos", "watermark", "cropped card", "extra fingers", "deformed face"]) {
    if (!AI_FILM.negative.toLowerCase().includes(word)) throw new Error(`negative misses ${word}`);
  }
  if (!/credit card/i.test(AI_FILM.shots[1].prompt)) throw new Error(AI_FILM.shots[1].prompt);
  if (!/spiral/i.test(AI_FILM.shots[2].prompt)) throw new Error(AI_FILM.shots[2].prompt);
  if (!/neon/.test(AI_FILM.negative) || !/logos/.test(AI_FILM.negative)) throw new Error(AI_FILM.negative);
  eq(shotSubtitle(AI_FILM.shots[0], AI_FILM), "Кредитная карта");
  eq(shotSubtitle(AI_FILM.shots[2], AI_FILM), "до 140 дней");
  eq(AI_WORDMARK, "Ozon Банк");
  eq(AI_SUBTITLE_BAR, "#005AFF");
  if (AI_SUBTITLE_BAR_H > 180) throw new Error("subtitle bar covers the picture");
  if (AI_FILM.shots[0].durationSec > 0.8) throw new Error("opening is longer than the reference entrance");
  if (AI_FILM.shots[2].durationSec < 3.5) throw new Error("the hold is shorter than the reference");
  const wide = logoClearBox(1080, 1920, 4);
  eq(wide.x, edgeMarginPx(wide.h, false));
  if (wide.y + wide.h > 1920 - AI_SUBTITLE_BAR_H) throw new Error("logo overlaps the subtitle");
  if (wide.x + wide.w > 1080) throw new Error("logo leaves the frame");
  const tall = logoClearBox(1080, 1920, 0.5);
  eq(tall.x, edgeMarginPx(tall.h, true));
  if (tall.y + tall.h > 1920 - AI_SUBTITLE_BAR_H) throw new Error("tall logo overlaps the subtitle");
});

test("dooh film parallax splits depth layers and keeps subtitles above a flat ken burns", () => {
  const AI_FILM = DOOH_FILM;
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
  const clips = filmAnimClips(AI_FILM);
  const byRole = new Map(clips.map((clip) => [clip.role, clip]));
  for (const shot of AI_FILM.shots) {
    const layers = depthLayers(shot, AI_FILM);
    if (layers.length < 3 || layers.length > 6) {
      throw new Error(`shot ${shot.index} has ${layers.length} layers`);
    }
    for (let index = 1; index < layers.length; index += 1) {
      if (layers[index].z >= layers[index - 1].z) throw new Error(`shot ${shot.index} depth order`);
    }
    const prompt = layers.map((layer) => layerPrompt(layer, AI_FILM)).join("\n");
    if (!prompt.includes(PARALLAX_LOCK)) throw new Error(`shot ${shot.index} lost the pixel lock`);
    if (/green screen|#00FF00/i.test(prompt)) throw new Error(`shot ${shot.index} asks for a green screen`);
    for (const layer of layers) {
      const line = layerPrompt(layer, AI_FILM);
      if (layer.kind === "rgba" && !line.includes(PARALLAX_ALPHA)) throw new Error(`${layer.id} is not a true RGBA plane`);
      if (layer.kind === "plate" && line.includes(PARALLAX_ALPHA)) throw new Error(`${layer.id} background asks to be transparent`);
      if (layer.hero && !line.includes(AI_FILM.character)) throw new Error(`${layer.id} lost the card`);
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
  const needed: AnimProperty[] = ["OPACITY", "SCALE_X", "TRANSLATION_X", "TRANSLATION_Y"];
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
  if (!/credit card/i.test(AI_FILM.shots[0].prompt)) throw new Error(AI_FILM.shots[0].prompt);
  if (!/140-day/i.test(AI_FILM.shots[1].prompt)) throw new Error(AI_FILM.shots[1].prompt);
  if (!/spiral/i.test(AI_FILM.shots[2].prompt)) throw new Error(AI_FILM.shots[2].prompt);
  if (!/Hold the settled/i.test(AI_FILM.shots[2].prompt)) throw new Error(AI_FILM.shots[2].prompt);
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
  eq(filesFor(icon, "кампания", "VK")[0].filename, "VK_256x256");
  eq(filesFor(logo, "кампания", "Avito")[0].filename, "Avito_50x50");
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

test("a packed wide disclaimer below the TT letter is one notice, not a remark", () => {
  const ceiling = "Формат вмещает карточку не больше 24% кадра: дисклеймер по ТТ занимает 21%";
  const packed = wideLetterCeiling(ceiling, 13, 20, true);
  if (packed.remark) throw new Error(packed.remark);
  if (!packed.line || !packed.line.startsWith("Формат вмещает карточку")) throw new Error(packed.line ?? "");
  if (!packed.line.includes("13 px") || !packed.line.includes("20 px") || !packed.line.includes("не помещается")) {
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
  const below = wideLetterCeiling("Карточка занимает 10% кадра при 24%, которые формат вмещает: заголовок, дисклеймер и поля не оставляют места", 13, 20, true);
  if (!below.remark) throw new Error("a card under the ceiling stays a remark");
  eq(countedRemarks([below.remark]), [below.remark]);
  const ten = wideLetterCeiling(ceiling, 13, 20, disclaimerBandPacked(158, 0, 158));
  eq(countedRemarks([ten.line ?? ""]), []);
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

test("18+ on a wide frame sits beside the logo, and a strip keeps it under the mark", () => {
  const blocks: LaidBlock[] = [
    { slot: "logo", name: "ozon_bank_line", x: 40, y: 36, w: 280, h: 48 },
    { slot: "headline", name: "Кредитная карта", x: 40, y: 110, w: 520, h: 180 },
    { slot: "visual", name: "KV", x: 700, y: 120, w: 520, h: 400 },
    { slot: "disclaimer", name: "disclaimer", x: 40, y: 560, w: 1200, h: 140 },
    { slot: "age", name: "age-mark", x: 24, y: 640, w: 70, h: 36 },
  ];
  const settled = settleBlocks(blocks, 1280, 720, { top: 0, right: 0, bottom: 0, left: 0 });
  const age = settled.find((block) => block.slot === "age");
  const logo = settled.find((block) => block.slot === "logo");
  if (!age || !logo) throw new Error("age missing");
  if (age.y > 120) throw new Error(`age left the logo line at y=${age.y}`);
  if (age.x < logo.x + logo.w) throw new Error(`age is not to the right of the logo at x=${age.x}`);
  const stripBlocks: LaidBlock[] = [
    { slot: "logo", name: "ozon_bank_line", x: 8, y: 4, w: 80, h: 16 },
    { slot: "headline", name: "Кредитная карта", x: 100, y: 4, w: 180, h: 18 },
    { slot: "visual", name: "KV", x: 520, y: 4, w: 190, h: 80 },
    { slot: "disclaimer", name: "disclaimer", x: 8, y: 60, w: 420, h: 24 },
    { slot: "age", name: "age-mark", x: 8, y: 4, w: 36, h: 16 },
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
  eq(filesFor(scan, "кампания", "Scanners")[0].filename, "Scanners_728x90");
  eq(filesFor(gnezdo, "кампания", "Gnezdo")[0].filename, "Gnezdo_400x400");
  eq(filesFor(gif, "кампания", "Банкирос")[0].filename, "Банкирос_1200x120");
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

test("a wide frame keeps a full-width bottom disclaimer and a large card", () => {
  const chars = disclaimerText("dooh").length;
  const plan = planFrame({
    width: 1440, height: 720, safePx: 20, logoAspect: 6, stackedLogo: false, ageW: 60, ageH: 60, legal: true,
    legalFontPx: 40, legalChars: chars,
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
    width: 1440, height: 720, safePx: 20, logoAspect: 6, stackedLogo: false, ageW: 60, ageH: 60, legal: true,
    legalFontPx: 40, legalChars: chars,
  }, 36);
  if (metrics.share < 0.18) throw new Error(`DBB card still a stamp at ${(metrics.share * 100).toFixed(1)}%`);
});

test("disclaimer text is bottom-aligned and the last line sits on the inset", () => {
  eq(DISCLAIMER_TEXT_ALIGN, "BOTTOM");
  // Пустая высота плашки не прибавляется к полю: глифы у нижнего края, не у верхнего.
  const slack = disclaimerTextAnchor(1000, { y: 700, h: 280 }, 80);
  eq(slack.align, "BOTTOM");
  eq(slack.textY, 900);
  eq(slack.gapUnderLastLine, 20);
  if (slack.textY <= 700) throw new Error("text sits on the top of a tall box");

  // ТТ_Цифра: DBS 2160×3840 — дисклеймер 25 px по строчной букве. Первая строка
  // «ООО «ОЗОН БАНК» остаётся: её убирают только у digital-баннеров (вкладка Дисклеймер).
  if (!disclaimerText("dooh").startsWith("ООО «ОЗОН БАНК»")) throw new Error("DOOH sheet keeps the bank line");
  const dbs = STARTER_FORMATS.find((format) => format.id === "dooh-dbs-2160x3840");
  if (!dbs) throw new Error("missing 2160×3840");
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
    legalChars: dbsChars,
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
    0,
  );
  eq(packed.y + packed.h, dbsBottom);
  if (packed.h >= dbsBand) throw new Error(`tall band stayed ${packed.h}`);
  const dbsSeat = disclaimerTextAnchor(dbs.heightPx, { y: dbsBottom - dbsBand, h: dbsBand }, 220);
  eq(dbsSeat.align, "BOTTOM");
  eq(dbsSeat.gapUnderLastLine, dbsGap);
  if (dbsSeat.textY <= dbsBottom - dbsBand + 1) throw new Error("2160 text sits on the top of the band");

  // ТТ-1 Russ: DBB 1440×720 — буква 20 px, 18+ 35 px. Полоса шире 75% и сидит на поле логотипа.
  // 20 px в эту полосу не входят: одна серая справка, карточка не сжимается до марки.
  const dbb = STARTER_FORMATS.find((format) => format.id === "dooh-dbb-1440x720-5");
  if (!dbb) throw new Error("missing 1440×720");
  eq(dbb.legalLetterPx, 20);
  eq(dbb.ageDigitPx, 35);
  eq(dbb.safePx, 20);
  const dbbPlan = planFrame({
    width: 1440, height: 720, safePx: 20, logoAspect: 6.5, stackedLogo: false, ageW: 60, ageH: 50, legal: true,
    legalFontPx: 40, legalChars: dbsChars,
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
  const judged = wideLetterCeiling("Формат вмещает карточку не больше 20% кадра", 13, 20, true, false);
  if (judged.remark) throw new Error("1440 must stay one grey note, without a counted warning");
  if (!judged.line || !judged.line.includes("13")) throw new Error(judged.line ?? "missing grey note");
});

test("programmatic 1280×720 disclaimer clears the cut on the DBB safe field and is white", () => {
  const format = STARTER_FORMATS.find((item) => item.id === "dig-prg-1280x720");
  if (!format) throw new Error("missing dig-prg-1280x720");
  eq(LEGAL_INK, "#FFFFFF");
  // Своего поля у 1280×720 нет. Брендбук: поле со всех сторон = высота логотипа,
  // поэтому низ плашки на том же поле, что логотип слева.
  eq(format.safePx, 0);
  if (format.safeBottomPx != null) throw new Error("1280×720 grew its own bottom field");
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
    legalChars: chars,
  }, format.disclaimerMinPx ?? 0);
  if (!plan.legal || plan.legal.fixedY == null || plan.legal.fixedH == null) throw new Error("1280×720 lost the disclaimer band");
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

test("scanners 728×90 headline stays within the strip grid and clears the disclaimer", () => {
  const format = STARTER_FORMATS.find((item) => item.id === "dig-scan-728x90");
  if (!format) throw new Error("missing dig-scan-728x90");
  const limits = typeLimits(format.widthPx, format.heightPx, "row");
  // ТТ Scanners, PDF стр. 8, не задаёт px заголовка и высоту буквы. Потолок заголовка — сетка полосы.
  if (format.legalLetterPx != null || format.ageDigitPx != null) {
    throw new Error("Scanners page 8 has no disclaimer letter and no 18+ digit");
  }
  if (!format.hint?.includes("высоты буквы нет")) throw new Error("728×90 hint lost the TT note");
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
    legalChars: chars,
  }, format.disclaimerMinPx ?? 0);
  if (!plan.legal || plan.legal.fixedY == null || plan.legal.fixedH == null) throw new Error("728×90 lost the disclaimer");
  const gap = format.heightPx - (plan.legal.fixedY + plan.legal.fixedH);
  if (gap > 0.5) throw new Error(`disclaimer bottom inset is ${gap}px`);
  if (plan.legal.x > 24) throw new Error(`disclaimer is not bottom-left, x=${plan.legal.x}`);
  if (plan.legal.x + plan.legal.w / 2 > format.widthPx * 0.5) throw new Error("disclaimer is centered");
  if (plan.text.y + plan.text.h > plan.legal.fixedY + 0.5) throw new Error("headline overlaps the disclaimer");
  const used = fittedLegalFont(chars, plan.legal.w, plan.legal.fixedH, limits.disclaimer.min);
  eq(used, limits.disclaimer.min);
  const letter = used * X_HEIGHT_SHARE;
  if (letter !== 3) throw new Error(`disclaimer letter ${letter}px is not the 6px grid floor`);
  const area = (plan.legal.w * plan.legal.fixedH) / (format.widthPx * format.heightPx);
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
  if (!headlineFits("Кредитная карта", plan.text.w, plan.text.h, font)) {
    throw new Error(`headline at ${font}px does not fit ${Math.round(plan.text.w)}×${Math.round(plan.text.h)}`);
  }
});

test("static rows without dpi are built and every delivery file name is unique", () => {
  for (const id of ["ooh-prism-5800x3000", "ooh-bb-6000x3000-nodpi", "ooh-prism-6000x2800"]) {
    if (!STARTER_FORMATS.some((format) => format.id === id)) throw new Error(`missing ${id}`);
  }
  const names = new Map<string, string>();
  for (const format of STARTER_FORMATS) {
    for (const file of filesFor(format, "Кредитная карта", "Агентство")) {
      const key = `${file.folder}/${file.filename}`;
      const otherId = names.get(key);
      if (otherId) {
        const other = STARTER_FORMATS.find((item) => item.id === otherId);
        const samePixels = Boolean(
          other
          && other.channel === format.channel
          && other.channel !== "ooh"
          && other.channel !== "ai"
          && other.widthPx === format.widthPx
          && other.heightPx === format.heightPx,
        );
        if (!samePixels) throw new Error(`${key}: ${otherId} и ${format.id}`);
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
  const hardCap = plan.legal.fixedH != null && plan.legal.maxH <= plan.legal.fixedH + 0.5;
  const usedFont = hardCap ? fittedLegalFont(copy.length, plan.legal.w, plan.legal.fixedH ?? plan.legal.minH, fontPx) : fontPx;
  const textH = legalTextHeight(copy.length, usedFont, plan.legal.w);
  const plannedH = plan.legal.fixedH ?? plan.legal.minH;
  const bandH = hardCap ? plannedH : Math.min(format.heightPx, Math.max(plannedH, textH));
  const legalY = Math.max(0, (plan.legal.fixedY ?? plan.legal.bottom - bandH));
  const headH = plan.text.h;
  const composition = plan.composition;
  const legalBox = { x: plan.legal.x, y: legalY, w: plan.legal.w, h: Math.max(4, Math.min(bandH, format.heightPx - legalY)) };
  const age = plan.age;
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
    overlapsText: overlap(blocks[0]) || overlap(blocks[1]) || (composition !== "row" && overlap(blocks[2])) || overlap(blocks[3]),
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
      if (laid.age.y + laid.ageH > laid.legalY + 1) throw new Error("728×90 18+ overlaps the disclaimer");
      if (!underLogo) throw new Error("728×90 18+ left the place under the logo");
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
  if (dbb.share < 0.18) throw new Error(`DBB card still a stamp ${dbb.share.toFixed(3)} ceiling ${dbb.ceiling.toFixed(3)} ${dbb.note ?? ""}`);
  const banner = ceilingOf("dig-prg-300x250");
  if (banner.share < 0.1) throw new Error(`300x250 card ${banner.share.toFixed(3)} ceiling ${banner.ceiling.toFixed(3)} ${banner.note ?? ""}`);
  if (cardMissesRoom(banner.share, banner.ceiling)) {
    throw new Error(`300x250 card ${banner.share.toFixed(3)} is under the ${banner.ceiling.toFixed(3)} ceiling ${banner.note ?? ""}`);
  }
  if (!cardMissesRoom(0.13, 0.34)) throw new Error("13% against a 34% ceiling is the yellow remark");
  if (cardMissesRoom(0.24, 0.24)) throw new Error("a card that already fills its ceiling is not a remark");
  const strip = ceilingOf("dig-scan-728x90");
  if (!strip.note?.startsWith("Формат вмещает карточку не больше 7%")) throw new Error(`728x90 ${strip.note ?? "lost the card ceiling"}`);
  if (!strip.note.includes("36%")) throw new Error(`728x90 card note lost the disclaimer share: ${strip.note}`);
  for (const id of ["dig-prg-720x1280", "dig-vk-1080x1350", "dig-prg-1280x720", "ooh-cf-1200x1760"]) {
    const laid = ceilingOf(id);
    if (laid.share < 0.30) throw new Error(`${id} regressed to ${(laid.share * 100).toFixed(1)}%`);
  }
});

test("programmatic 300×250 headline fits its block and the card stays above the 13% warning", () => {
  const format = STARTER_FORMATS.find((item) => item.id === "dig-prg-300x250");
  if (!format) throw new Error("missing 300×250");
  const laid = layoutOf(format);
  if (!laid) throw new Error("300×250 lost the disclaimer");
  const head = laid.blocks.find((block) => block.slot === "headline");
  if (!head) throw new Error("300×250 has no headline block");
  const limits = typeLimits(format.widthPx, format.heightPx, "split");
  const font = headlineColumnFont(OFFER_TITLE, head.w, limits.headline.min, limits.headline.max);
  if (!headlineFits(OFFER_TITLE, head.w, head.h, font)) {
    throw new Error(`headline «${OFFER_TITLE}» at ${font}px does not fit ${Math.round(head.w)}×${Math.round(head.h)}`);
  }
  if (head.y + head.h < laid.legalY - 8) {
    throw new Error(`headline column stopped at ${Math.round(head.y + head.h)}, disclaimer at ${Math.round(laid.legalY)}`);
  }
  const share = (laid.content.w * laid.content.h) / (format.widthPx * format.heightPx);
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
    legalChars: disclaimerText(format.channel).length,
  }, format.disclaimerMinPx ?? 0);
  if (share < 0.22) throw new Error(`300×250 card fell to ${(share * 100).toFixed(1)}%`);
  if (laid.content.x + 4 < head.x + head.w * 0.5) throw new Error(`300×250 card is not in the right column, x=${Math.round(laid.content.x)}`);
  if (cardMissesRoom(share, ceiling.share)) {
    throw new Error(`300×250 card ${(share * 100).toFixed(1)}% against ceiling ${(ceiling.share * 100).toFixed(1)}%`);
  }
  if (!cardMissesRoom(0.13, 0.34)) throw new Error("13% against a 34% ceiling must stay a remark");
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
  if (!explainGeminiFailure("сеть: Failed to fetch").includes("Базовый URL")) throw new Error("network hint");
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
  if (!layout.playback.includes("макета") || !layout.playback.includes("Nano Banana выключена")) throw new Error(layout.playback);
  if (layout.playback.includes(AI_STILL_NEED_KEY) || layout.playback.includes("нужны от Gemini")) throw new Error(layout.playback);
  if (!layout.playback.includes("Play на таймлайне Motion")) throw new Error(layout.playback);
  const list = shotListText("1080x1920_ролик_mp4.mp4", AI_FILM, false, true);
  if (!list.includes("KV_Trail") || list.includes(AI_STILL_NEED_KEY) || list.includes("слои Nano Banana")) throw new Error(list);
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
  const status = stillReason("шот 1 из 5, слой L1", quota, explainGeminiFailure(quota));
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
  if (!linked.includes("ссылкой")) throw new Error(linked);
  const denied = formatApiError(401, JSON.stringify({ error: { message: "User not found.", code: 401 } }));
  eq(denied, "HTTP 401: User not found.");
  if (!explainGeminiFailure(denied).includes("OpenRouter не принял ключ")) throw new Error(explainGeminiFailure(denied));
  const missing = formatApiError(401, JSON.stringify({ error: { message: "Missing Authentication header", code: 401 } }));
  if (!explainGeminiFailure(missing).includes("OpenRouter не принял ключ")) throw new Error(explainGeminiFailure(missing));
  const broke = formatApiError(402, JSON.stringify({ error: { message: "Insufficient credits", code: 402 } }));
  if (!broke.startsWith("HTTP 402:") || !broke.includes("Insufficient credits")) throw new Error(broke);
  if (!explainGeminiFailure(broke).includes("OpenRouter")) throw new Error(explainGeminiFailure(broke));
  const limited = formatApiError(403, JSON.stringify({ error: { message: "Key limit exceeded", code: 403, metadata: { limit_source: "openrouter_key_limit" } } }));
  if (!limited.startsWith("HTTP 403:") || !limited.includes("openrouter_key_limit")) throw new Error(limited);
  if (!explainGeminiFailure(limited).includes("лимит ключа")) throw new Error(explainGeminiFailure(limited));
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
  globalThis.fetch = (async (url: unknown, init?: { headers?: Record<string, string>; body?: string }) => {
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
        usage: { prompt_tokens: 0, completion_tokens: 4175, total_tokens: 4175, cost: 0.04 },
      }), { status: 200, headers: { "content-type": "application/json" } });
    }
    if (posts === 2) {
      return new Response(JSON.stringify({
        error: { code: 401, message: `User not found. ${secret}` },
      }), { status: 401, headers: { "content-type": "application/json" } });
    }
    return new Response(JSON.stringify({
      error: { code: 400, message: "unsupported parameter" },
    }), { status: 400, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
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
  if (body.generate_audio !== undefined) throw new Error("seedance body invented generate_audio");
  if (!body.prompt) throw new Error("seedance body dropped the prompt");
  const forced = buildSeedanceRequest({ ...DEFAULT_AI, seedance: true, apiKey: "sk-or-test", baseUrl: "https://generativelanguage.googleapis.com" }, image);
  if (!forced || forced.url !== "https://openrouter.ai/api/v1/videos") throw new Error(forced ? forced.url : "missing");
  if (request.body.includes("sk-or-test")) throw new Error("the key was copied into the seedance body");
  const placed = seedancePlacedStatus();
  const missed = seedanceNotInsertedStatus("createVideoAsync rejected the bytes");
  if (!placed.startsWith(SEEDANCE_SENT) || !placed.includes("стоит слоем") || placed.includes("не вставлен")) throw new Error(placed);
  if (!missed.includes("не вставлен") || missed.includes("стоит слоем")) throw new Error(missed);
  const job = parseSeedanceJob({
    id: "job-abc123",
    status: "completed",
    polling_url: "https://eu.openrouter.ai/api/v1/videos/job-abc123",
    unsigned_urls: ["https://storage.example.com/video.mp4", "https://openrouter.ai/api/v1/videos/job-abc123/content?index=0"],
  });
  if (!job) throw new Error("documented job did not parse");
  eq(seedanceDownloadUrl("https://openrouter.ai/api/v1", job), "https://openrouter.ai/api/v1/videos/job-abc123/content?index=0");
  const cdnOnly = parseSeedanceJob({
    id: "job-abc123",
    status: "completed",
    polling_url: "https://eu.openrouter.ai/api/v1/videos/job-abc123",
    unsigned_urls: ["https://storage.example.com/video.mp4"],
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
  const mp4 = new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d]);
  globalThis.fetch = (async (url: unknown, init?: { method?: string; body?: string; headers?: Record<string, string> }) => {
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
        status: "pending",
      }), { status: 202, headers: { "content-type": "application/json" } });
    }
    if (target === "https://eu.openrouter.ai/api/v1/videos/job-abc123") {
      return new Response(JSON.stringify({
        id: "job-abc123",
        status: "completed",
        unsigned_urls: ["https://storage.example.com/video.mp4"],
        error: `rejected ${secret}`,
      }), { status: 200, headers: { "content-type": "application/json" } });
    }
    if (target === "https://eu.openrouter.ai/api/v1/videos/job-abc123/content") {
      return new Response(mp4, { status: 200, headers: { "content-type": "video/mp4" } });
    }
    throw new Error(`unexpected seedance url ${target}`);
  }) as typeof fetch;
  const previousWait = seedanceLimits.pollMs;
  seedanceLimits.pollMs = 0;
  try {
    let blocked = "";
    try {
      await fetchSeedanceVideo({ ...DEFAULT_AI, apiKey: secret }, image, () => undefined, () => false);
    } catch (error) {
      blocked = error instanceof Error ? error.message : String(error);
    }
    const callCount = () => seen.calls;
    if (callCount() !== 0) throw new Error(`default settings called seedance: ${callCount()}`);
    if (!blocked.includes("выключена") || !blocked.includes("не отправлен")) throw new Error(blocked);
    const bytes = await fetchSeedanceVideo(
      { ...DEFAULT_AI, seedance: true, apiKey: secret, baseUrl: "https://openrouter.ai/api/v1" },
      image,
      () => undefined,
      () => false,
    );
    if (bytes.length !== mp4.length || bytes[4] !== 0x66) throw new Error("seedance bytes were not the mp4");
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
    error: { message: `Insufficient credits for ${secret}`, code: 402 },
  }), { status: 402, headers: { "content-type": "application/json" } })) as typeof fetch;
  try {
    let caught = "";
    try {
      await fetchSeedanceVideo(
        { ...DEFAULT_AI, seedance: true, apiKey: secret, baseUrl: "https://openrouter.ai/api/v1" },
        "iVBORw0KGgo",
        () => undefined,
        () => false,
      );
    } catch (error) {
      caught = error instanceof Error ? error.message : String(error);
    }
    if (!caught.startsWith(SEEDANCE_SENT) || !caught.includes("HTTP 402")) throw new Error(caught);
    if (caught.includes(secret)) throw new Error("key leaked");
    if (!caught.includes("кредитов")) throw new Error(caught);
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
    const cases: Array<[number, boolean]> = square ? [[6.5, false], [0.4, true]] : [[6.5, false]];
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
        insets: custom ? safeInsets(format.widthPx, format.heightPx, format) : undefined,
      }, format.disclaimerMinPx ?? 0);
      const source = { x: 0, y: 0, w: stacked ? 400 : 520, h: stacked ? 62 : 80 };
      const placed = placeLogoCluster([source], plan.logo, format.widthPx);
      const w = source.w * placed[0].k;
      const h = source.h * placed[0].k;
      const x = placed[0].x;
      const y = placed[0].y;
      if (h > plan.logo.h + 1 || y < plan.logo.y - 1 || y + h > plan.logo.y + plan.logo.h + 1) {
        throw new Error(`${id} logo leaves its block ${Math.round(w)}×${Math.round(h)} at ${Math.round(x)},${Math.round(y)} zone ${Math.round(plan.logo.w)}×${Math.round(plan.logo.h)}`);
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

test("320×100 and 300×100 keep the full disclaimer inside and off the logo", () => {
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
    if (!copy.includes("140 дней") || !copy.includes("ОЦЕНИВАЙТЕ")) throw new Error("disclaimer words were dropped");
    if (legalTextHeight(copy.length, 4, legal.w) > legal.h + 1) {
      throw new Error(`${id} 4px legal line is taller than the band ${legal.h}`);
    }
    const hits = (box: { x: number; y: number; w: number; h: number }) => {
      const overlapW = Math.min(box.x + box.w, legal.x + legal.w) - Math.max(box.x, legal.x);
      const overlapH = Math.min(box.y + box.h, legal.y + legal.h) - Math.max(box.y, legal.y);
      return overlapW > 1 && overlapH > 1;
    };
    if (hits(logo) || hits(head)) throw new Error(`${id} logo or headline overlaps the disclaimer`);
  }
});

test("Avito 50×50 headline stays inside the frame", () => {
  const format = STARTER_FORMATS.find((item) => item.id === "dig-avito-logo-50x50");
  if (!format) throw new Error("missing 50×50");
  if (aspectOf(format.widthPx, format.heightPx) === "strip") throw new Error("50×50 was treated as a strip");
  const plan = planFrame({
    width: format.widthPx,
    height: format.heightPx,
    safePx: format.safePx,
    logoAspect: 6.5,
    stackedLogo: false,
    ageW: 0,
    ageH: 0,
    legal: false,
  });
  if (plan.composition === "row") throw new Error("50×50 is still a row");
  const box = plan.text;
  if (box.x < -0.5 || box.y < -0.5 || box.x + box.w > format.widthPx + 0.5 || box.y + box.h > format.heightPx + 0.5) {
    throw new Error(`headline leaves 50×50 ${Math.round(box.x)},${Math.round(box.y)} ${Math.round(box.w)}×${Math.round(box.h)}`);
  }
});

function boxesHit(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number },
): boolean {
  return a.x < b.x + b.w - 1 && a.x + a.w > b.x + 1 && a.y < b.y + b.h - 1 && a.y + a.h > b.y + 1;
}

test("DBB 720×360 and 576×288 use the sheet disclaimer, not a derived 53 px digit", () => {
  // ТТ_Цифра: DBB 6×3 720×360 (5 с и 10 с) и 576×288 — колонка «Дисклеймер» 30 px.
  // Высоты цифры 18+ в этих строках нет. 53 px — это round(30 × 1,75), отношение ТТ-1
  // (35 px цифры / 20 px буквы) формата 1440×720, не цифра этих кадров.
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
      legalChars: copy.length,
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
      legalChars: copy.length,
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
    "dig-scan-728x90",
  ];
  for (const id of ids) {
    const format = STARTER_FORMATS.find((item) => item.id === id);
    if (!format) throw new Error(id);
    const master = pickMaster([{ width: 1920, height: 1080 }, { width: 1080, height: 1920 }], format.widthPx, format.heightPx);
    const squareLogo = format.id === "dig-avito-logo-50x50";
    const stacked = squareLogo ? false : master.height > master.width;
    const aspect = squareLogo ? 6.5 : (stacked ? 0.4 : 6.5);
    const row = compositionOf(format.widthPx, format.heightPx) === "row";
    const short = Math.min(format.widthPx, format.heightPx);
    const ageFont = format.ageMark === false
      ? 0
      : Math.max(8, Math.round(row ? format.heightPx * 0.16 : short * 0.03), format.ageDigitPx ? Math.ceil(format.ageDigitPx / 0.7) : 0);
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
      insets: custom ? safeInsets(format.widthPx, format.heightPx, format) : undefined,
      legalFontPx: copy ? fontPx : 0,
      legalChars: copy.length,
    };
    const plan = planFrame(input, format.disclaimerMinPx ?? 0);
    const ceiling = achievableCard(input, format.disclaimerMinPx ?? 0);
    const source = { x: 0, y: 0, w: stacked ? 400 : 520, h: stacked ? 62 : 80 };
    const placed = placeLogoCluster([source], plan.logo, format.widthPx);
    const logo = {
      x: placed[0].x,
      y: placed[0].y,
      w: source.w * placed[0].k,
      h: source.h * placed[0].k,
    };
    const legalH = plan.legal ? (plan.legal.fixedH ?? plan.legal.minH) : 0;
    const legalY = plan.legal ? (plan.legal.fixedY ?? Math.max(0, plan.legal.bottom - legalH)) : format.heightPx;
    const legalBox = plan.legal
      ? { x: plan.legal.x, y: legalY, w: plan.legal.w, h: Math.max(4, Math.min(legalH, format.heightPx - legalY)) }
      : null;
    const blocks = [
      { slot: "logo", ...logo },
      { slot: "headline", ...plan.text },
      ...(legalBox ? [{ slot: "disclaimer", ...legalBox }] : []),
      ...(ageW > 0 ? [{ slot: "age", x: plan.age.x, y: plan.age.y, w: ageW, h: ageH }] : []),
    ];
    const cell = brandKvCell(format.widthPx, format.heightPx, blocks, plan.composition);
    const content = placeKv(master.width, master.height, cell, format.widthPx, format.heightPx).content;
    const share = (content.w * content.h) / (format.widthPx * format.heightPx);
    if (cardMissesRoom(share, ceiling.share)) {
      throw new Error(`${id} card ${(share * 100).toFixed(1)}% is under the ${(ceiling.share * 100).toFixed(1)}% ceiling`);
    }
    if (kvContained(content, cell, format.widthPx, format.heightPx)) {
      throw new Error(`${id} ${kvContained(content, cell, format.widthPx, format.heightPx)}`);
    }
    if (id === "dig-scan-728x90") {
      if (!legalBox || legalBox.x > 24) throw new Error(`728×90 disclaimer is not left-aligned x=${legalBox?.x}`);
      if (legalBox.w < format.widthPx * 0.75) throw new Error(`728×90 disclaimer is not full width ${legalBox.w}`);
      if (share + 0.005 < 0.07) throw new Error(`728×90 card fell to ${(share * 100).toFixed(1)}%`);
    }
    if (id === "dig-prg-320x100" || id === "dig-prg-300x100") {
      if (!legalBox) throw new Error(`${id} lost the disclaimer`);
      if (legalBox.x < -0.5 || legalBox.y < -0.5 || legalBox.x + legalBox.w > format.widthPx + 0.5 || legalBox.y + legalBox.h > format.heightPx + 0.5) {
        throw new Error(`${id} disclaimer leaves the frame`);
      }
      if (boxesHit(logo, legalBox) || boxesHit(plan.text, legalBox)) throw new Error(`${id} disclaimer overlaps the logo or headline`);
    }
    if (id === "dooh-dss-900x300" && share + 0.005 < 0.17) throw new Error(`DSS 900×300 card ${(share * 100).toFixed(1)}%`);
    if (id === "dig-prg-970x250" && share + 0.005 < 0.15) throw new Error(`970×250 card ${(share * 100).toFixed(1)}%`);
  }
});

test("wide DBB cards at the disclaimer ceiling are not a red stamp", () => {
  const shares: string[] = [];
  for (const id of ["dooh-dbb-720x360-5", "dooh-dbb-720x360-10", "dooh-dbb-576x288"]) {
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
      legal: true,
      legalFontPx: laid.fontPx,
      legalChars: disclaimerText(format.channel).length,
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
  if (!wideStampIssue(0.09, 0.3, "split", 2)?.includes("маркой")) throw new Error("a card under a real ceiling stays red");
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
      insets: custom ? safeInsets(format.widthPx, format.heightPx, format) : undefined,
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
      insets: custom ? safeInsets(format.widthPx, format.heightPx, format) : undefined,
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
  const AI_FILM = DOOH_FILM;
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
  eq(kvLayerRole("Спираль"), "spiral");
  eq(kvLayerRole("монеты"), "coins");
  eq(kvLayerRole("подложка"), "backdrop");
  const list = shotListText("1080x1920_ролик_mp4.mp4", AI_FILM, false, true);
  if (!list.includes("140") || /мошен/.test(list)) throw new Error(list);
  if (!list.includes("меняются") && !list.includes("масштаб")) throw new Error(list);
});

test("the portrait film plate covers 1080×1920 with no side gap", () => {
  eq(AI_FILM.width, 1080);
  eq(AI_FILM.height, 1920);
  const masters = [
    { name: "KV_Trail", width: 1920, height: 1080, rotation: 0 },
    { name: "KV_Trail1", width: 1920, height: 1080, rotation: -90 },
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
    { name: "KV_Trail1", width: 1920, height: 1080 },
  ];
  eq(filmMasterPick(unturned), 1);
  if (filmMasterPick(unturned.map((item) => ({ ...item, rotation: 0 }))) < 0) {
    throw new Error("KV_Trail1 was dropped");
  }
  const native = filmPosterBoxes(1080, 1920, AI_FILM.width, AI_FILM.height, 0);
  const turned = filmPosterBoxes(1920, 1080, AI_FILM.width, AI_FILM.height, -90);
  for (const laid of [native, turned]) {
    if (!filmPlateCovers(laid.plate, AI_FILM.width, AI_FILM.height)) {
      throw new Error(`plate leaves a gap ${laid.plate.x},${laid.plate.y} ${laid.plate.w}×${laid.plate.h}`);
    }
    if (laid.plate.w + 0.5 < AI_FILM.width || laid.plate.x > 0.5) throw new Error("side gap");
    if (laid.plate.h + 0.5 < AI_FILM.height || laid.plate.y > 0.5) throw new Error("vertical gap");
    const inside = (box: { x: number; y: number; w: number; h: number }, name: string) => {
      if (box.x < -1 || box.y < -1 || box.x + box.w > AI_FILM.width + 1 || box.y + box.h > AI_FILM.height + 1) {
        throw new Error(`${name} is cropped ${box.x},${box.y} ${box.w}×${box.h}`);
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
  const resolved = new Map<string, { removed?: boolean; packed?: boolean } | null>([
    ["78:4123", null],
    ["3:9", { removed: true }],
    ["4:2", { removed: false, packed: true }],
    ["12:1", { removed: false }],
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
    flux: "black-forest-labs/flux-3-1-image",
  } as const;
  for (const choice of ["seedream", "recraft", "flux"] as const) {
    const settings = { ...DEFAULT_AI, generator: choice, seedance: true, apiKey: "sk-or-test", baseUrl: "" };
    const request = buildFilmImageRequest(settings, prompt, image);
    if (!request) throw new Error(`${choice} did not build a request`);
    eq(request.url, "https://openrouter.ai/api/v1/images");
    if (request.url.includes("/videos")) throw new Error(`${choice} used the video endpoint`);
    eq(request.headers.Authorization, "Bearer sk-or-test");
    if (request.body.includes("sk-or-test")) throw new Error(`${choice} copied the key into the body`);
    const body = JSON.parse(request.body) as {
      model?: string;
      n?: number;
      aspect_ratio?: string;
      response_format?: string;
      prompt?: string;
      input_references?: Array<{ type?: string; image_url?: { url?: string } }>;
    };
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
    const bareBody = JSON.parse(bare.body) as { input_references?: unknown };
    if (bareBody.input_references) throw new Error(`${choice} attached an empty reference`);
    const status = filmImageSentStatus(choice, true);
    if (!status.includes(ids[choice]) || !status.includes("кредиты OpenRouter") || status.includes("sk-or-test")) throw new Error(status);
  }
  const flux = { ...DEFAULT_AI, generator: "flux" as const, seedance: true, apiKey: "sk-or-test" };
  if (buildSeedanceRequest(flux, image) !== null) throw new Error("choosing Flux also built a Seedance video request");
  const video = { ...DEFAULT_AI, generator: "seedance" as const, seedance: true, apiKey: "sk-or-test", baseUrl: "https://openrouter.ai/api/v1" };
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
  globalThis.fetch = (async (url: unknown, init?: { body?: string }) => {
    posts += 1;
    const target = String(url);
    if (target !== "https://openrouter.ai/api/v1/images") throw new Error(target);
    const body = JSON.parse(String(init?.body));
    if (body.model !== "black-forest-labs/flux-3-1-image" || body.n !== 1) throw new Error(JSON.stringify(body));
    return new Response(JSON.stringify({
      error: { message: `Insufficient credits for ${secret}`, code: 402 },
    }), { status: 402, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  try {
    let caught = "";
    try {
      await fetchFilmImage(
        { ...DEFAULT_AI, generator: "flux", seedance: true, apiKey: secret },
        "one vertical commercial frame",
        "iVBORw0KGgo",
        () => undefined,
        () => false,
      );
    } catch (error) {
      caught = error instanceof Error ? error.message : String(error);
    }
    if (posts !== 1) throw new Error(`flux posts: ${posts}`);
    if (!caught.includes("Flux") || !caught.includes("black-forest-labs/flux-3-1-image") || !caught.includes("HTTP 402")) throw new Error(caught);
    if (caught.includes(secret)) throw new Error("key leaked");
    if (!caught.includes("кредитов")) throw new Error(caught);
  } finally {
    globalThis.fetch = previous;
  }
});

test("a generator failure still emits the master motion storyboard", () => {
  const moderation = "Запрос ушёл в Flux (black-forest-labs/flux-3-1-image). Запрос ушёл в OpenRouter. HTTP 400: Black Forest Labs blocked this request through content moderation.";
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
    motionOk: true,
  });
  if (!status.includes("заблокирован модерацией провайдера") || !status.includes("HTTP 400")) throw new Error(status);
  if (!status.includes("Кредиты на видео не списаны") || !status.includes("ролик не заказывался")) throw new Error(status);
  if (!status.includes("KV_Trail1") || !status.includes("Кредитная карта") || !status.includes("до 140 дней")) throw new Error(status);
  if (!status.endsWith(AI_PLAY_GESTURE)) throw new Error(status);
  if (status.includes("Nano Banana") || status.includes("не пришли")) throw new Error(status);
  const http = masterLayoutAfterGeneratorStatus({
    label: "Flux",
    failure: "Запрос ушёл в Flux (black-forest-labs/flux-3-1-image). HTTP 502: bad gateway",
    placed: 0,
    total: shots,
    motionOk: true,
  });
  if (!http.includes("KV_Trail1") || !http.includes("HTTP 502") || !http.endsWith(AI_PLAY_GESTURE)) throw new Error(http);
  const proto = masterLayoutAfterGeneratorStatus({
    label: "Flux",
    failure: moderation,
    placed: 0,
    total: shots,
    motionOk: false,
  });
  if (!proto.endsWith(AI_PROTOTYPE_GESTURE) || proto.includes(AI_PLAY_GESTURE)) throw new Error(proto);
});


test("client delivery: static size folder with jpg and tiff, DOOH pixel folder with mp4, digital contractor folders", () => {
  const ooh = STARTER_FORMATS.find((format) => format.channel === "ooh");
  const dooh = STARTER_FORMATS.find((format) => format.id === "dooh-dbb-1152x576");
  if (!ooh || !dooh) throw new Error("missing formats");
  const still = filesFor(ooh, "Кредитная карта", "");
  eq(still.length, 2);
  eq(still[0].folder, ooh.sizeLabel);
  eq(still[0].filename, `${ooh.sizeLabel}_Кредитная_карта_jpg`);
  eq(still[1].filename, `${ooh.sizeLabel}_Кредитная_карта_tiff`);
  const [film] = filesFor(dooh, "Кредитная карта", "");
  eq(film.folder, "1152x576");
  eq(film.filename, "1152x576_Кредитная_карта_mp4");
  const owners = new Set<string>();
  for (const format of STARTER_FORMATS.filter((item) => item.channel === "digital")) {
    if (!format.contractor) throw new Error(`${format.id} has no contractor`);
    const [file] = filesFor(format, "Кредитная карта", "");
    eq(file.folder, format.contractor);
    eq(file.filename, `${format.contractor}_${format.widthPx}x${format.heightPx}`);
    owners.add(file.folder);
  }
  for (const name of ["VK", "Avito", "Programmatic", "Банкирос", "Scanners"]) {
    if (!owners.has(name)) throw new Error(`no ${name} folder`);
  }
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


test("18+ sits on the logo margin on the right, not on 3% of the width", () => {
  const plan = planFrame({
    width: 1280, height: 720, safePx: 0, logoAspect: 6.5, stackedLogo: false, ageW: 40, ageH: 30, legal: true,
    legalFontPx: 0, legalChars: disclaimerText("digital").length,
  }, 0);
  const seat = ageSeat(plan.composition, 40, 30, null, 1280, plan.text.y, plan.gap, 720, {
    right: plan.marginRight,
    top: plan.logo.y + (plan.logo.h - 30) / 2,
  });
  eq(1280 - (seat.x + 40), plan.logo.x);
  if (Math.abs(seat.y + 15 - (plan.logo.y + plan.logo.h / 2)) > 0.5) throw new Error(`18+ left the logo line at y=${seat.y}`);
  const legacy = ageSeat(plan.composition, 40, 30, null, 1280, plan.text.y, plan.gap, 720);
  if (1280 - (legacy.x + 40) === plan.logo.x) throw new Error("the default seat should differ, or the test proves nothing");
});

void pending.reduce((chain, run) => chain.then(run), Promise.resolve()).then(() => {
  if (failed > 0) throw new Error(`${failed} failed`);
});
