import { isPlate, outpaintPlan, pickMaster, placeLayer } from "../src/shared/adapt";
import { DISCLAIMER, disclaimerMatches } from "../src/shared/brand";
import { offerMissing, outsideSafe, readingOrderIssues } from "../src/shared/checks";
import { parseFormats, STARTER_FORMATS } from "../src/shared/formats";
import { aspectOf, layoutBoxes, type Aspect } from "../src/shared/layout";
import { buildManifest, filesFor, sanitizeFilePart } from "../src/shared/naming";
import { roleFromName } from "../src/shared/roles";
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

test("ooh names follow the brief", () => {
  const city = STARTER_FORMATS.find((format) => format.id === "ooh-city");
  if (!city) throw new Error("no city format");
  eq(filesFor(city, "кредитная карта", ""), [
    { folder: "1200x1800", filename: "1200x1800_кредитная_карта_jpg.jpg", kind: "preview-jpg" },
    {
      folder: "1200x1800",
      filename: "1200x1800_кредитная_карта_tiff.tiff",
      kind: "print-tiff",
      note: "Тот же кадр. Figma отдаёт JPG-превью, в сдачу кладётся TIFF.",
    },
  ]);
  eq(city.widthPx, mmToPx(1200, 30));
  eq(city.heightPx, mmToPx(1800, 30));
});

test("dooh folder is the pixel size", () => {
  const screen = STARTER_FORMATS.find((format) => format.id === "dooh-fhd");
  if (!screen) throw new Error("no dooh");
  const [file] = filesFor(screen, "кредитная-карта", "");
  eq(file.folder, "1920x1080");
  eq(file.filename, "1920x1080_кредитная-карта_mp4.mp4");
});

test("digital name is contractor and size, not weight", () => {
  const banner = STARTER_FORMATS.find((format) => format.id === "d-300x250");
  if (!banner) throw new Error("no banner");
  const [file] = filesFor(banner, "что угодно", "Мастерская");
  eq(file.folder, "Мастерская");
  eq(file.filename, "Мастерская_300x250.jpg");
});

test("ai file carries no disclaimer", () => {
  const ai = STARTER_FORMATS.find((format) => format.id === "ai-fhd");
  if (!ai) throw new Error("no ai");
  eq(ai.disclaimer, "omit");
  const [file] = filesFor(ai, "ролик", "");
  if (!file.note || !file.note.includes("Без дисклеймера")) throw new Error(file.note);
});

test("sanitize strips path characters", () => {
  eq(sanitizeFilePart(" a/b:c "), "abc");
});

test("disclaimer keeps the brief wording", () => {
  const loose = DISCLAIMER.replace("БАНК»", "БАНК»  ");
  if (!disclaimerMatches(loose)) throw new Error("extra spaces should not change the legal text");
  if (disclaimerMatches(DISCLAIMER.replace("ОЗОН БАНК", "Озон Банк"))) throw new Error("case should matter");
  if (!DISCLAIMER.includes("01.08.2026") || !DISCLAIMER.includes("140 дней")) throw new Error("offer facts missing");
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
    }
  }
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
