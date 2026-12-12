import { isPlate, outpaintPlan, pickMaster, placeLayer, shouldStretch } from "../src/shared/adapt";
import { DISCLAIMER, disclaimerMatches, disclaimerText, legalBoldRanges } from "../src/shared/brand";
import { offerMissing, outsideSafe, readingOrderIssues } from "../src/shared/checks";
import { parseFormats, STARTER_FORMATS } from "../src/shared/formats";
import { aspectOf, disclaimerBandPx, fitCluster, layoutBoxes, needsReflow, shiftLogoBlock, type Aspect } from "../src/shared/layout";
import { chooseContractorMasters, contractorMasterKind, diagramRefusal, isFallbackMasterName, isLayoutDiagram } from "../src/shared/masters";
import { AI_FILM, fullPrompt, shotFrameName, shotSubtitle, toSrt, totalDurationSec, voiceoverText, wordsPerSecond } from "../src/shared/aiFilm";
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
      note: "Тот же кадр. Figma отдаёт JPG-превью, в сдачу кладётся TIFF.",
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
});

test("starter list follows the TT sheets", () => {
  const count = (channel: string) => STARTER_FORMATS.filter((format) => format.channel === channel).length;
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

test("aspect and layout stay inside the safe box", () => {
  const aspects: Aspect[] = ["landscape", "portrait", "square", "strip", "skyscraper"];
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
      if (boxes.logo && boxes.logo.x !== 0) throw new Error(`${aspect} logo should sit on the left`);
    }
  }
  const band = disclaimerBandPx(1000, 1000, 1000, 10);
  if (band < 50) throw new Error(`band ${band} is under 5%`);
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

test("same aspect keeps the master, other aspects use the design zones", () => {
  if (needsReflow(1920, 1080, 1440, 720)) throw new Error("16:9 stays on KV_Trail");
  if (needsReflow(1920, 1080, 1200, 628)) throw new Error("close landscape stays");
  if (!needsReflow(1920, 1080, 1080, 1920)) throw new Error("portrait must reflow when only the wide master is used");
  if (!needsReflow(1920, 1080, 728, 90)) throw new Error("strip follows the layout diagram");
  const stacked = layoutBoxes("landscape", true, true);
  if (!stacked.logo || stacked.logo.x !== 0 || stacked.logo.w > 0.22) throw new Error(JSON.stringify(stacked.logo));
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
  eq(total, 9.8);
  eq(AI_FILM.cues.map((cue) => cue.text), [
    "Приятно откладывать деньги на планы и мечты.",
    "А ещё приятно знать, что деньги под защитой от мошенников.",
    "В этом поможет страховка в приложении Ozon Банка.",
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
  eq(shotFrameName(stem, AI_FILM.shots[4]), "1080x1920_ролик_mp4_05_1.8s");
  const srt = toSrt();
  if (!srt.includes("00:00:00,200 --> 00:00:02,600")) throw new Error(srt);
  if (!srt.includes("00:00:08,100 --> 00:00:09,700")) throw new Error(srt);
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
    if (/dark|neon/i.test(shot.prompt)) throw new Error(`shot ${shot.index} is dark`);
  }
  if (!/neon/.test(AI_FILM.negative) || !/logos/.test(AI_FILM.negative)) throw new Error(AI_FILM.negative);
  eq(shotSubtitle(AI_FILM.shots[0]), "Приятно откладывать деньги на планы и мечты.");
  eq(shotSubtitle(AI_FILM.shots[4]), "А палочка — это так, для красоты.");
});

if (failed > 0) throw new Error(`${failed} failed`);
