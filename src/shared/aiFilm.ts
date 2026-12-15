/**
 * Два ролика, два сценария:
 * - AI_FILM — AI-ролик по ТЗ (лист «AI Ролик»): страховка от мошенников, девушка, палочка, купол, улыбка,
 *   до 10 с, субтитры и голос за кадром, без дисклеймера. Кадры — стиллы Nano Banana, нарезанные на планы
 *   глубины (2.5D-параллакс), когда включена галка «Рисовать кадры Nano Banana».
 *   Файл MP4 с голосом: scripts/parallax (film/LAYERS.md) + scripts/assemble-ai-film.mjs.
 * - DOOH_FILM — анимация мастера заказчика Master_KK-140day_1080х1920 (5 с, «Кредитная карта», «до 140 дней»).
 *   Это DOOH, не AI-ролик. Плагин собирает её из слоёв KV_Trail / KV_Trail1, когда Nano Banana выключена.
 * Обе строки JSON — единственный источник сценариев. Скрипты читают AI_FILM_JSON.
 * Смотреть: выделить кадр Motion и нажать Play на таймлайне Motion. В API нет play().
 *
 * Как устроено:
 * - shots — что видно в кадре; prompt — описание целого кадра для Nano Banana, по-английски.
 *   depthLayers — планы кадра; layerPrompt просит у модели непрозрачный фон или честный RGBA.
 * - cues — реплики голоса и субтитры (AI) или строки на экране (DOOH). Темп не быстрее 4 слов в секунду.
 * - Логотип модель не рисует: в AI-ролике он выходит файлом в конце, в DOOH уже стоит в мастере.
 */

import { edgeMarginPx, masterKvFractions } from "./layout";
import { contractorMasterKind } from "./masters";

/** Секция на странице «Ресайзы», в которой лежит ролик. */
export const AI_FILM_SECTION = "AI-ролик · играть";

/** Верхний кадр, на таймлайне которого играют шоты ролика. */
export const AI_MOTION_FRAME = "AI-ролик · Motion";

/** Один жест после сборки. В API нет метода play: включение — кнопка Play таймлайна Motion. */
export const AI_PLAY_GESTURE =
  "Выделите кадр «AI-ролик · Motion» и нажмите Play на таймлайне Motion.";

/**
 * Если запись ключей не встала, ролик остаётся прототипом.
 * Это не Figma Motion: у прототипа другой просмотр.
 */
export const AI_PROTOTYPE_GESTURE =
  "Снимите выделение и нажмите Prototype → Present: это анимация прототипа, запись на таймлайн Motion не встала.";

/** Статус после сборки: где ролик и как его включить. Видеослой в файл не пишется. */
/** Плашка субтитров: белый текст на фирменном синем. Ширина по строке, длинная реплика на две строки. */
export const AI_SUBTITLE_BAR = "#005AFF";

/** Нижняя полоса, в которой сидит плашка субтитров. Сама плашка уже строки и не на всю ширину кадра. */
export const AI_SUBTITLE_BAR_H = 120;

/** Запасной замок последнего кадра, если в файле нет знака. Это наборное слово, не новый товарный знак. */
export const AI_WORDMARK = "Ozon Банк";

/** Вертикальный кадр, который просим у Nano Banana на каждый шот. */
export const AI_STILL_RATIO = "9:16";

/**
 * Камера medium из scene_config.json репозитория maobao-ai/banana3-25d-parallax.
 * Это пресет по умолчанию: amp 44/14, dolly 68, yaw −1.55°, pitch 0.55°,
 * фокус 1400, base_zoom 1.14, цикл 8 с. Больший Z — дальше и медленнее.
 * Z взяты из их шаблона: фон 2400, середина 1500, герой 960, ближний план 620.
 */
export const PARALLAX = {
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
  nearZ: 620,
} as const;

/**
 * Запас сверх base_zoom. На Z=620 к 1.5 с сдвиг medium уже шире кропа 1.14,
 * и край кадра показал бы тёплый фон. 8% держат план внутри рамки.
 */
export const PARALLAX_EDGE = 1.08;

/** Обязательная фраза pixel-lock из prompting-and-depth-guide. */
export const PARALLAX_LOCK =
  "Preserve the exact original framing, perspective, lighting, brushwork, and exact pixel coordinates—do not crop, zoom, pan, add borders, or shift any element.";

/** Обязательная фраза честного RGBA из SKILL.md. Зелёного экрана в промпте нет. */
export const PARALLAX_ALPHA =
  "Output a PNG with a 100% true transparent alpha background (no solid color fill, no white background, no black background, no checkerboard pattern).";

/** Сколько слоёв Nano Banana просит за раз. В репозитории потолок — 3, чтобы не словить 429. */
export const PARALLAX_BATCH = 3;

/** Строка на кадре и в статусе, только если ключ Gemini пустой. Векторного персонажа вместо него нет. */
export const AI_STILL_NEED_KEY =
  "Коммерческие кадры ролика нужны от Gemini: укажите ключ Nano Banana.";

/** Ключ уже есть, но слои не пришли. Это не просьба ввести ключ ещё раз. */
export const AI_STILL_FAILED =
  "Коммерческие кадры от Gemini не пришли. Ключ Nano Banana уже указан.";

/** Стоит в статусе вместо причины, если её никто не записал. Пустого места после «уже указан.» не бывает. */
export const AI_STILL_NO_REASON =
  "Причина не записана: плагин не получил от Gemini ни картинки, ни текста ошибки. Пришлите журнал с вкладки «Макет».";

function sentence(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return "";
  const head = `${clean.charAt(0).toUpperCase()}${clean.slice(1)}`;
  return /[.!?…»)]$/.test(head) ? head : `${head}.`;
}

/**
 * Причина одной строкой: где остановилось, что сделать и что ответил Google.
 * hint — совет человеку, он идёт первым и не обрезается. detail — текст ошибки, длинный хвост срезается.
 * Ключа в detail быть не должно: его вырезает filmStills до вызова.
 */
export function stillReason(where: string, detail: string, hint = ""): string {
  const place = where.replace(/\s+/g, " ").trim();
  const raw = detail.replace(/\s+/g, " ").trim();
  const cut = raw.slice(0, 239);
  const space = cut.lastIndexOf(" ");
  const text = raw.length > 240 ? `${space > 200 ? cut.slice(0, space) : cut}…` : raw;
  const advice = sentence(hint);
  const body = advice
    ? `${advice} Текст ошибки: ${text || "пустой"}`
    : (text || "ошибка без текста");
  return sentence(place ? `${place}: ${body}` : body);
}

/** Статус, когда кадры не пришли: общая фраза и причина. Ключ в reason быть не должен. */
export function stillFailure(reason: string): string {
  const clean = reason.replace(/\s+/g, " ").trim();
  return `${AI_STILL_FAILED} ${clean || AI_STILL_NO_REASON}`.slice(0, 760);
}

/** Строка статуса, пока Nano Banana рисует: сколько изображений уже ответило из всех запрошенных. */
export function filmProgressText(done: number, total: number): string {
  return `Кадры AI-ролика: Nano Banana рисует изображения, готово ${done} из ${total}. Это может занять несколько минут.`;
}

/**
 * Итог по ролику для статуса и уведомления.
 * ready — шотов со слоями, total — всего шотов, failure — причина из loadFilmStills (пусто, если всё пришло).
 * motionOk — таймлайн Motion записался; иначе кадры остаются прототипом.
 */
export function filmStatus(input: {
  missingKey: boolean;
  ready: number;
  total: number;
  failure: string;
  motionOk: boolean;
  /** Картинка из макета, Nano Banana не вызывалась. */
  layout?: boolean;
}): { playback: string; gesture: string } {
  const gesture = input.motionOk ? AI_PLAY_GESTURE : AI_PROTOTYPE_GESTURE;
  if (input.layout) {
    const playback = input.motionOk ? AI_LAYOUT_PLAYBACK : AI_LAYOUT_PLAYBACK.replace(AI_PLAY_GESTURE, gesture);
    return { playback, gesture };
  }
  const place = `AI-ролик на странице «Ресайзы», секция «${AI_FILM_SECTION}».`;
  const reason = input.failure.replace(/\s+/g, " ").trim();
  if (input.ready > 0 && !reason) {
    if (input.motionOk) return { playback: AI_PLAYBACK, gesture };
    return { playback: `Кадры ролика — стиллы Nano Banana. ${place} ${gesture}`, gesture };
  }
  if (input.ready > 0) {
    const head = `Кадры ролика от Nano Banana пришли не все: шотов со слоями ${input.ready} из ${input.total}. ${reason}`.slice(0, 760);
    return { playback: `${head} ${place} ${gesture}`, gesture };
  }
  const gap = input.missingKey ? AI_STILL_NEED_KEY : stillFailure(reason);
  if (input.motionOk) return { playback: `${gap} ${gesture}`, gesture };
  return { playback: `${gap} ${place} ${gesture}`, gesture };
}

/**
 * Сбой генератора не оставляет кадр ролика пустым.
 * Пока картинки не закрыли все шоты, на таймлайне собирается ролик из слоёв мастера.
 * Пустая ошибка и полный комплект картинок мастер поверх не кладут.
 */
export function masterMotionAfterGeneratorFailure(failure: string, placed: number, total: number): boolean {
  const text = failure.replace(/\s+/g, " ").trim();
  if (!text) return false;
  const count = Number.isFinite(total) && total > 0 ? Math.floor(total) : 0;
  const done = Number.isFinite(placed) && placed > 0 ? Math.floor(placed) : 0;
  if (count > 0 && done >= count) return false;
  return true;
}

/**
 * Статус после сбоя картинки или видео. Кредиты на видео не списаны: этот прогон ролик не заказывает.
 * Жест Play ведёт на кадр, в котором уже лежат слои мастера.
 */
export function masterLayoutAfterGeneratorStatus(input: {
  label: string;
  failure: string;
  placed: number;
  total: number;
  motionOk: boolean;
}): string {
  const gesture = input.motionOk ? AI_PLAY_GESTURE : AI_PROTOTYPE_GESTURE;
  const label = input.label.replace(/\s+/g, " ").trim() || "Генератор";
  const failure = input.failure.replace(/\s+/g, " ").trim();
  const blocked = /content moderation|модерац|blocked this request/i.test(failure);
  const http = /HTTP\s+\d{3}/.exec(failure);
  const done = Number.isFinite(input.placed) && input.placed > 0 ? Math.floor(input.placed) : 0;
  const total = Number.isFinite(input.total) && input.total > 0 ? Math.floor(input.total) : 0;
  const head = done > 0 && total > 0
    ? `${label}: готово ${done} из ${total}, остальные шоты собраны из мастера${blocked ? ", запрос заблокирован модерацией провайдера" : ""}.`
    : blocked
      ? `${label} заблокирован модерацией провайдера${http ? ` (${http[0]})` : ""}.`
      : `${label} не поставил кадры.`;
  const video = "Кредиты на видео не списаны: ролик не заказывался.";
  const film = "На таймлайне Motion — ролик из слоёв мастера KV_Trail1: логотип и дисклеймер уже в кадре, заголовок «Кредитная карта» проявляется, карточка целиком вырастает с «до 140 дней», дальше удержание.";
  const detail = blocked || done > 0 ? "" : failure;
  const tail = `${film} ${gesture}`;
  const body = [head, video, detail].filter(Boolean).join(" ");
  const room = 760 - tail.length - 1;
  const clipped = room > 40 && body.length > room ? `${body.slice(0, room - 1)}…` : body;
  return `${clipped} ${tail}`.replace(/\s+/g, " ").trim();
}

export const AI_PLAYBACK =
  `Кадры ролика — слои глубины Nano Banana, параллакс 2.5D. AI-ролик на странице «Ресайзы», секция «${AI_FILM_SECTION}». ${AI_PLAY_GESTURE} Сборка слоёв может занять время. Субтитры совпадают с репликами. Видеослой в файл не вставлен.`;

/** Статус, когда галка Nano Banana выключена: ролик собран из макета, платные кадры не запрашивались. */
export const AI_LAYOUT_PLAYBACK =
  `Это DOOH-ролик из мастера, не AI-ролик по ТЗ. Ролик собран из слоёв макета KV_Trail / KV_Trail1 по Master_KK-140day: 5 с, логотип уже в кадре, заголовок «Кредитная карта» проявляется, карточка целиком вырастает с «до 140 дней», монеты, подложка и спираль меняют место и масштаб, дальше удержание. Nano Banana выключена: платные кадры не запрашиваются, пока не включена галка «Рисовать кадры Nano Banana». AI-ролик на странице «Ресайзы», секция «${AI_FILM_SECTION}». ${AI_PLAY_GESTURE} Видеослой в файл не вставлен.`;

export interface AiShot {
  index: number;
  durationSec: number;
  /** План и ракурс камеры. */
  angle: string;
  /** Что происходит в кадре, по сценарию. */
  action: string;
  /** Промпт шота для видеомодели, без героини и стиля (их добавляет fullPrompt). */
  prompt: string;
  lockup?: string;
}

export interface AiCue {
  startSec: number;
  endSec: number;
  text: string;
}

export interface AiFilm {
  /** "ai" — ролик по ТЗ, "dooh-140" — анимация мастера Master_KK-140day. */
  id: string;
  width: number;
  height: number;
  maxSec: number;
  maxMb: number;
  character: string;
  style: string;
  negative: string;
  logoFromSec: number;
  shots: AiShot[];
  cues: AiCue[];
}

/**
 * AI-ролик по ТЗ: страховка от мошенников в приложении Ozon Банка. Девушка, горка купюр, палочка, купол,
 * угрозы разбиваются о купол, улыбка и логотип. До 10 с, субтитры и голос за кадром.
 * Кадры — стиллы Nano Banana, нарезанные на планы глубины (2.5D-параллакс), или film/ + scripts/parallax.
 */
export const AI_FILM_JSON = `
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
      "angle": "Средний план сзади, тихая комната",
      "action": "Девушка сидит в уютном доме и строит горочку из бумажных купюр.",
      "prompt": "Quiet medium view from behind in a warm off-white room with one tall window of soft light. Polished commercial frame: the same young woman in a chunky #005AFF sweater and a small neat stack of plain paper banknotes, each a plain rounded rectangle with no numbers. Her head sits well above the lower third. Large quiet areas."
    },
    {
      "index": 2,
      "durationSec": 1,
      "angle": "Три четверти сзади, палочка",
      "action": "Достаёт волшебную палочку и взмахивает ею.",
      "prompt": "Same warm room, three-quarter view from behind. One hand lifts a slim wand with a pink tip, and one small lime spark sits at the tip. Lots of empty space. Polished commercial frame."
    },
    {
      "index": 3,
      "durationSec": 2.5,
      "angle": "Нижний план, купол вырастает",
      "action": "Над ней и деньгами вырастает защитный купол.",
      "prompt": "Low angle in the same warm room. One clean glass dome with a soft blue edge grows until it covers her and the small banknote stack. Large quiet areas. Polished commercial frame."
    },
    {
      "index": 4,
      "durationSec": 2.4,
      "angle": "Шире, снаружи купола",
      "action": "О купол разбиваются молнии, звонки и сообщения.",
      "prompt": "A little wider, outside the glass dome, still in the quiet warm room. Three simple symbols only, a lime bolt, a pink phone and a lime bubble, travel on one path and fall away. No confetti and no shaking. She stays in the chunky #005AFF sweater. Polished commercial frame."
    },
    {
      "index": 5,
      "durationSec": 1.5,
      "angle": "Крупный план лица на синем, улыбка",
      "action": "Улыбается. Слева, в свободном месте, появляется логотип Ozon Банка.",
      "prompt": "Close-up, three-quarter front: the same young woman looks into the camera and smiles warmly, natural soft light, plain soft blue #005AFF background behind her. She sits on the right half of the frame. Leave a large empty space on the lower left for the logo. Large quiet area.",
      "lockup": "Ozon Банк"
    }
  ],
  "cues": [
    { "startSec": 0.2, "endSec": 2.45, "text": "Приятно откладывать деньги на планы и мечты." },
    { "startSec": 2.6, "endSec": 5.5, "text": "А ещё приятно знать, что деньги под защитой от мошенников." },
    { "startSec": 5.55, "endSec": 8.35, "text": "В этом поможет страховка, которую можно оформить в приложении Ozon Банка." },
    { "startSec": 8.4, "endSec": 9.95, "text": "А палочка — это так, для красоты." }
  ]
}
`;

/**
 * DOOH-ролик из мастера заказчика Master_KK-140day_1080х1920 (5 с): «Кредитная карта», «до 140 дней».
 * Это не AI-ролик по ТЗ, а анимация KV для DOOH. Плагин собирает его из слоёв KV_Trail / KV_Trail1,
 * когда галка Nano Banana выключена.
 */
export const DOOH_FILM_JSON = `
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
      "angle": "Вход: заголовок и карточка справа",
      "action": "Логотип «ozon банк» и дисклеймер мастера уже в кадре. Появляется заголовок «Кредитная карта». Карточка целиком, меньше и правее, монеты справа сверху, спираль ниже.",
      "prompt": "Opening of the vertical Ozon Bank credit-card key visual. The bank mark is already at the top and the legal block is already at the bottom. The headline is appearing. A whole uncropped purple credit card is smaller and sits to the right. Two ruble coins are arriving at the upper right. The green backdrop comes in from the right and the blue spiral is still low."
    },
    {
      "index": 2,
      "durationSec": 0.6,
      "angle": "Карточка встаёт с «до 140 дней»",
      "action": "Карточка вырастает и остаётся целиком в кадре. На ней читается «до 140 дней». Монеты садятся на верхний правый край, подложка и спираль доходят до своих мест. Заголовок «Кредитная карта» остаётся.",
      "prompt": "The same whole credit card grows toward its final size and stays fully inside the frame. The 3D 140-day offer is readable on the card. Two ruble coins settle on the upper right of the card. The green backdrop and the blue spiral reach their places. The headline stays."
    },
    {
      "index": 3,
      "durationSec": 3.8,
      "angle": "Удержание до 5 секунд",
      "action": "Кадр держится до конца пяти секунд. Карточка целая и на месте. Монеты и спираль слегка дышат. Текст не сменяется: «Кредитная карта» и «до 140 дней».",
      "prompt": "Hold the settled key visual through the rest of the five-second film. The whole credit card stays inside the frame. The coins and the blue spiral drift a little. The headline and the 140-day offer stay. No end card."
    }
  ],
  "cues": [
    { "startSec": 0.08, "endSec": 0.62, "text": "Кредитная карта" },
    { "startSec": 0.62, "endSec": 5, "text": "до 140 дней" }
  ]
}
`;

export const AI_FILM: AiFilm = JSON.parse(AI_FILM_JSON) as AiFilm;

export const DOOH_FILM: AiFilm = JSON.parse(DOOH_FILM_JSON) as AiFilm;

/** Ролик из слоёв мастера — DOOH 140 дней; ролик из кадров модели — AI-ролик по ТЗ. */
export function filmFor(layout: boolean): AiFilm {
  return layout ? DOOH_FILM : AI_FILM;
}

export function filmById(id: string): AiFilm {
  return id === DOOH_FILM.id ? DOOH_FILM : AI_FILM;
}

/** Верхний кадр DOOH-ролика из мастера. */
export const DOOH_MOTION_FRAME = "DOOH-ролик 140 дней · Motion";

export function motionFrameName(film: AiFilm): string {
  return film.id === DOOH_FILM.id ? DOOH_MOTION_FRAME : AI_MOTION_FRAME;
}

export type KvMotionRole = "backdrop" | "card" | "coins" | "spiral";

export interface KvMotionPose {
  cx: number;
  cy: number;
  scale: number;
}

/**
 * Три постановки слоёв KV по Master_KK-140day.
 * Карточка въезжает справа и вырастает, но даже слой во весь кадр не вылезает за край.
 * Монеты садятся сверху справа, спираль поднимается, подложка чуть сдвигается.
 */
const KV_MOTION: Record<number, Record<KvMotionRole, KvMotionPose>> = {
  1: {
    backdrop: { cx: 0.56, cy: 0.5, scale: 1.06 },
    card: { cx: 0.62, cy: 0.56, scale: 0.72 },
    coins: { cx: 0.74, cy: 0.32, scale: 0.55 },
    spiral: { cx: 0.5, cy: 0.68, scale: 0.55 },
  },
  2: {
    backdrop: { cx: 0.52, cy: 0.5, scale: 1.02 },
    card: { cx: 0.52, cy: 0.52, scale: 0.9 },
    coins: { cx: 0.68, cy: 0.34, scale: 0.82 },
    spiral: { cx: 0.48, cy: 0.58, scale: 0.82 },
  },
  3: {
    backdrop: { cx: 0.5, cy: 0.5, scale: 1 },
    card: { cx: 0.5, cy: 0.5, scale: 1 },
    coins: { cx: 0.64, cy: 0.36, scale: 1 },
    spiral: { cx: 0.5, cy: 0.5, scale: 1 },
  },
};

/** Имя слоя мастера → роль движения. Незнакомое имя остаётся null, его разложат по размеру. */
export function kvLayerRole(name: string): KvMotionRole | null {
  const normalized = name.trim().toLowerCase().replace(/ё/g, "е");
  if (/спирал|spiral/.test(normalized)) return "spiral";
  if (/монет|coin/.test(normalized)) return "coins";
  if (/подлож|backdrop|задник/.test(normalized)) return "backdrop";
  if (/(^|[\s._-])140|карточ|\bcard\b|(^|[\s._-])kv([\s._-]|$)/.test(normalized)) return "card";
  return null;
}

export function kvMotionPlace(shotIndex: number, role: KvMotionRole): KvMotionPose {
  const shot = KV_MOTION[shotIndex] ?? KV_MOTION[1];
  return shot[role];
}

/**
 * Слой, который в мастере занимает весь кадр, после масштаба и сдвига центра
 * остаётся внутри кадра. Карточка проходит эту проверку на каждом шоте.
 */
export function kvPoseKeepsLayer(pose: KvMotionPose): boolean {
  if (!(pose.scale > 0) || pose.scale > 1) return false;
  const half = pose.scale / 2;
  const inside = (center: number) => center >= half - 0.001 && center <= 1 - half + 0.001;
  return inside(pose.cx) && inside(pose.cy);
}

export interface FilmPlateBox {
  x: number;
  y: number;
  w: number;
  h: number;
  k: number;
}

export interface FilmMasterSize {
  name: string;
  width: number;
  height: number;
  rotation?: number;
}

/**
 * Видимый размер кадра. Поворот на ±90° меняет ширину и высоту местами:
 * KV_Trail1 в файле часто записан как 1920×1080 и повёрнут на −90°, на холсте это 1080×1920.
 * Без поворота 1920×1080 остаётся альбомом — имя «KV_Trail1» само по себе размер не переворачивает.
 */
export function turnedSize(width: number, height: number, rotation = 0): { width: number; height: number } {
  if (!(width > 0) || !(height > 0)) return { width: 0, height: 0 };
  const quarter = Math.abs(Math.round(rotation / 90)) % 2 === 1;
  return quarter ? { width: height, height: width } : { width, height };
}

/**
 * Мастер портретного ролика.
 * Видимый портрет (в том числе 1920×1080 при −90°) побеждает подпись.
 * Альбом 1920×1080 без поворота не считается кадром 1080×1920.
 * Если видимого портрета нет, берётся KV_Trail1, а не горизонтальный KV_Trail.
 */
export function filmMasterPick(masters: readonly FilmMasterSize[]): number {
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

/**
 * Мастер закрывает кадр ролика целиком, без пустой полосы сбоку.
 * Совпадающие 9:16 (видимые 1080×1920, в том числе после поворота 1920×1080) встают 1:1:
 * фон доходит до краёв, карточка и спираль не обрезаются.
 * Чужие пропорции не прижимаются к левому краю — кадр закрывается целиком.
 */
export function placeFilmPlate(
  masterW: number,
  masterH: number,
  frameW: number,
  frameH: number,
  rotation = 0,
): FilmPlateBox {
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
    y: (frameHeight - h) / 2,
  };
}

/** Пластина доходит до всех четырёх краёв кадра. Поле слева или справа — промах. */
export function filmPlateCovers(
  plate: { x: number; y: number; w: number; h: number },
  frameW: number,
  frameH: number,
): boolean {
  const tol = 0.51;
  return plate.x <= tol
    && plate.y <= tol
    && plate.x + plate.w >= frameW - tol
    && plate.y + plate.h >= frameH - tol;
}

/**
 * Пластина, карточка («до») и подложка со спиралью в координатах кадра.
 * Доли сняты с видимого мастера, уже после поворота.
 */
export function filmPosterBoxes(
  masterW: number,
  masterH: number,
  frameW: number,
  frameH: number,
  rotation = 0,
): {
  plate: FilmPlateBox;
  content: { x: number; y: number; w: number; h: number };
  art: { x: number; y: number; w: number; h: number };
} {
  const visual = turnedSize(masterW, masterH, rotation);
  const plate = placeFilmPlate(masterW, masterH, frameW, frameH, rotation);
  const frac = masterKvFractions(Math.max(1, visual.width), Math.max(1, visual.height));
  const map = (box: { x: number; y: number; w: number; h: number }) => ({
    x: plate.x + box.x * visual.width * plate.k,
    y: plate.y + box.y * visual.height * plate.k,
    w: box.w * visual.width * plate.k,
    h: box.h * visual.height * plate.k,
  });
  return { plate, content: map(frac.content), art: map(frac.art) };
}

export function totalDurationSec(shots: readonly AiShot[] = AI_FILM.shots): number {
  return Math.round(shots.reduce((sum, shot) => sum + shot.durationSec, 0) * 1000) / 1000;
}

export function shotStartSec(shot: AiShot, shots: readonly AiShot[] = AI_FILM.shots): number {
  let cursor = 0;
  for (const item of shots) {
    if (item.index === shot.index) return Math.round(cursor * 1000) / 1000;
    cursor += item.durationSec;
  }
  return cursor;
}

/** Полный промпт целого кадра: по нему Nano Banana рисует плоский оригинал, который потом режется на планы. */
export function fullPrompt(shot: AiShot, film: AiFilm = AI_FILM): string {
  return `A single polished Ozon Bank TV commercial frame, vertical 9:16, stylized 3D. ${shot.prompt} ${PARALLAX_LOCK} Character: ${film.character}. Style: ${film.style}. Avoid: ${film.negative}.`;
}

export interface DepthLayer {
  id: string;
  /** Короткое имя слоя в панели Figma. */
  name: string;
  /** plate — непрозрачный фон с дорисовкой дыр. rgba — один план с честной прозрачностью. */
  kind: "plate" | "rgba";
  /** Дальше от камеры — больше. Ближний план едет сильнее. */
  z: number;
  /** На этом плане есть героиня: в промпт добавляется её описание. */
  hero?: boolean;
  /** Живой микросдвиг ближнего предмета, как motion.bob_y в их scene_config. На героине его нет. */
  bobY?: number;
  bobYFreq?: number;
  /** Что оставить на этом плане и чем затянуть дыры. Без зелёного экрана. */
  prompt: string;
}

/** Промпт одного плана. Для rgba — их фраза про честный альфа-канал, для всех — pixel-lock. */
export function layerPrompt(layer: DepthLayer, film: AiFilm = AI_FILM): string {
  const head = layer.kind === "plate"
    ? `Layer ${layer.id}, opaque background plate.`
    : `Layer ${layer.id}, one transparent depth plane. ${PARALLAX_ALPHA}`;
  const hero = layer.hero ? ` Character: ${film.character}.` : "";
  return `${head} ${layer.prompt} ${PARALLAX_LOCK} Aspect ratio 9:16.${hero} Style: ${film.style}. Avoid: ${film.negative}.`;
}

/** Роль дорожки Motion: шот и план, не плоский кадр целиком. */
export function stillRole(shotIndex: number, layerId: string): string {
  return `still-${shotIndex}-${layerId}`;
}

/**
 * Планы шота: подложка, карточка, монеты, на удержании ещё спираль.
 * Порядок — от дальнего к ближнему, им же плагин кладёт слои.
 */
export function depthLayers(shot: AiShot, film: AiFilm = AI_FILM): readonly DepthLayer[] {
  const depth = film.id === "dooh-140" ? DEPTH_DOOH : DEPTH_AI;
  return depth[shot.index] ?? [];
}

/** Планы AI-ролика по ТЗ. От дальнего к ближнему. Героиня одна и та же во всех шотах. */
const DEPTH_AI: Record<number, readonly DepthLayer[]> = {
  1: [
    { id: "L1", name: "комната", kind: "plate", z: PARALLAX.farZ, prompt: "The warm off-white room with the tall window only. Remove the woman and the banknotes and fill those places with the same room. No person." },
    { id: "L2", name: "героиня", kind: "rgba", z: PARALLAX.heroZ, hero: true, prompt: "Only the young woman, seated, exactly as in the frame. No room and no banknotes." },
    { id: "L3", name: "купюры", kind: "rgba", z: PARALLAX.nearZ, bobY: 3, bobYFreq: 2, prompt: "Only the small neat stack of plain paper banknotes. No woman and no room." },
  ],
  2: [
    { id: "L1", name: "комната", kind: "plate", z: PARALLAX.farZ, prompt: "The same warm room only. Remove the woman and the wand and fill those places with the room. No person." },
    { id: "L2", name: "героиня с палочкой", kind: "rgba", z: PARALLAX.heroZ, hero: true, prompt: "Only the young woman with her raised hand and the slim wand with the pink tip. No room." },
    { id: "L3", name: "искры", kind: "rgba", z: PARALLAX.nearZ, bobY: 8, bobYFreq: 3, prompt: "Only the small lime and pink sparks at the wand tip. Nothing else." },
  ],
  3: [
    { id: "L1", name: "комната", kind: "plate", z: PARALLAX.farZ, prompt: "The same warm room from a low angle only. Remove the woman, the banknotes and the dome and fill those places with the room. No person." },
    { id: "L2", name: "героиня и купюры", kind: "rgba", z: PARALLAX.heroZ, hero: true, prompt: "Only the young woman and the banknote stack beside her. No dome and no room." },
    { id: "L3", name: "купол", kind: "rgba", z: PARALLAX.nearZ, prompt: "Only the clean glass dome with the soft blue edge, semi-transparent glass. No woman and no room." },
  ],
  4: [
    { id: "L1", name: "комната", kind: "plate", z: PARALLAX.farZ, prompt: "The same warm room, a little wider, only. Remove the dome, the woman and the symbols and fill those places with the room. No person." },
    { id: "L2", name: "купол с героиней", kind: "rgba", z: PARALLAX.midZ, hero: true, prompt: "Only the glass dome with the calm young woman and the banknotes inside. No symbols and no room." },
    { id: "L3", name: "угрозы", kind: "rgba", z: PARALLAX.nearZ, bobY: 10, bobYFreq: 3, prompt: "Only the lime bolt, the pink phone and the lime message bubble near the dome edge. No dome and no room." },
  ],
  5: [
    { id: "L1", name: "синий фон", kind: "plate", z: PARALLAX.farZ, prompt: "The plain soft blue #005AFF background only. Remove the woman and fill her place with the same blue. No person." },
    { id: "L2", name: "героиня", kind: "rgba", z: PARALLAX.heroZ, hero: true, prompt: "Only the smiling young woman in close-up, exactly as in the frame. No background." },
  ],
};

/** Планы DOOH-ролика из мастера 140 дней. */
const DEPTH_DOOH: Record<number, readonly DepthLayer[]> = {
  1: [
    {
      id: "L1",
      name: "фон",
      kind: "plate",
      z: PARALLAX.farZ,
      prompt: "Blue and purple gradient field of the Ozon Bank key visual. Remove the credit card, the coins and the spiral completely and fill those places with the same gradient. Leave the top and the bottom of the frame clear. No card and no coins.",
    },
    {
      id: "L2",
      name: "карточка",
      kind: "rgba",
      z: PARALLAX.heroZ,
      prompt: "Only the whole purple Ozon Bank credit card, smaller and toward the right, uncropped, with the 3D 140-day offer still arriving. No coins, no spiral and no gradient.",
    },
    {
      id: "L3",
      name: "монеты",
      kind: "rgba",
      z: PARALLAX.nearZ,
      bobY: 6,
      bobYFreq: 2,
      prompt: "Only two silver ruble coins at the upper right, still arriving. No card and no gradient.",
    },
  ],
  2: [
    {
      id: "L1",
      name: "фон",
      kind: "plate",
      z: PARALLAX.farZ,
      prompt: "The same blue and purple gradient with the green rounded backdrop shapes behind the card. Remove the credit card, the coins and the spiral and fill those places with the gradient and the green shapes. No card and no coins.",
    },
    {
      id: "L2",
      name: "карточка",
      kind: "rgba",
      z: PARALLAX.midZ,
      prompt: "Only the whole purple credit card, nearly full size and fully inside the frame, with the 3D 140-day offer readable. No coins, no spiral and no backdrop.",
    },
    {
      id: "L3",
      name: "монеты",
      kind: "rgba",
      z: PARALLAX.heroZ,
      bobY: 4,
      bobYFreq: 2,
      prompt: "Only two silver ruble coins resting on the upper right of where the card sits. No card and no backdrop.",
    },
    {
      id: "L4",
      name: "спираль",
      kind: "rgba",
      z: PARALLAX.nearZ,
      prompt: "Only the blue spiral rising into the lower part of the frame. No card, no coins and no backdrop.",
    },
  ],
  3: [
    {
      id: "L1",
      name: "фон",
      kind: "plate",
      z: PARALLAX.farZ,
      prompt: "The settled blue and purple gradient with the green backdrop shapes. Remove the credit card, the coins and the spiral and fill those places with the same gradient. No card and no coins.",
    },
    {
      id: "L2",
      name: "карточка",
      kind: "rgba",
      z: PARALLAX.midZ,
      prompt: "Only the whole settled purple credit card, fully inside the frame, with the 3D 140-day offer. No coins, no spiral and no backdrop.",
    },
    {
      id: "L3",
      name: "монеты",
      kind: "rgba",
      z: PARALLAX.heroZ,
      bobY: 8,
      bobYFreq: 2,
      prompt: "Only two silver ruble coins drifting a little above the upper right of the card. No card and no backdrop.",
    },
    {
      id: "L4",
      name: "спираль",
      kind: "rgba",
      z: PARALLAX.nearZ,
      bobY: 5,
      bobYFreq: 1,
      prompt: "Only the blue spiral along the lower part of the frame, drifting a little. No card, no coins and no backdrop.",
    },
  ],
};

/** Ключ кэша стилла на сессию плагина. Ключ Gemini сюда не входит. layerId разделяет планы одного шота. */
export function filmStillCacheKey(index: number, layerId: string, prompt: string, model: string, size: string, apiMode: string): string {
  return `${index}\n${layerId}\n${model}\n${size}\n${apiMode}\n${prompt}`;
}

/** Реплика, которая звучит в середине шота. Её текст попадает в имя слоя. */
export function shotCue(shot: AiShot, film: AiFilm = AI_FILM): AiCue | undefined {
  const start = shotStartSec(shot, film.shots);
  const mid = start + shot.durationSec / 2;
  return film.cues.find((item) => item.startSec <= mid && mid < item.endSec)
    ?? film.cues.find((item) => item.startSec < start + shot.durationSec && item.endSec > start);
}

/** Субтитр, который виден в середине шота. */
export function shotSubtitle(shot: AiShot, film: AiFilm = AI_FILM): string {
  return shotCue(shot, film)?.text ?? "";
}

export function durationToken(sec: number): string {
  const rounded = Math.round(sec * 10) / 10;
  return `${rounded.toFixed(1)}s`;
}

export function shotFrameName(stem: string, shot: AiShot): string {
  return `${stem}_${String(shot.index).padStart(2, "0")}_${durationToken(shot.durationSec)}`;
}

/** Имя кадра в слоях: длительность шота и субтитр, который на нём виден. */
export function playableShotName(stem: string, shot: AiShot, subtitle: string): string {
  const line = subtitle.replace(/\s+/g, " ").trim();
  const base = shotFrameName(stem, shot);
  return line ? `${base} · ${line}` : base;
}

/**
 * AFTER_TIMEOUT.timeout в API плагина — миллисекунды
 * (та же единица, что у триггера прототипа в REST).
 */
export function afterTimeoutMs(durationSec: number): number {
  const sec = Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 1;
  return Math.max(1, Math.round(sec * 1000));
}

export type AnimEase = "HOLD" | "LINEAR" | "EASE_IN" | "EASE_OUT" | "EASE_IN_AND_OUT" | "EASE_OUT_BACK";

export interface OpacityKeyframe {
  t: number;
  value: number;
  ease?: AnimEase;
}

/**
 * Ключи opacity одного шота на общем таймлайне.
 * Вход — короткий ease-in-out поверх ещё непрозрачного предыдущего шота, чтобы склейка не мигала фоном.
 * Гашение начинается, только когда следующий шот уже проявлен. У последнего шота гашения нет.
 * Субтитры сюда не входят: у них свои окна по репликам.
 */
export function shotOpacityKeys(
  startSec: number,
  durationSec: number,
  totalSec: number,
  last: boolean,
  fadeSec = 0.24,
): OpacityKeyframe[] {
  const total = roundSec(totalSec);
  const start = roundSec(Math.min(Math.max(0, startSec), total));
  const end = roundSec(Math.min(total, Math.max(start, startSec + durationSec)));
  const room = Math.max(0.05, end - start);
  const fade = Math.min(Math.max(0.05, fadeSec), room / 3);
  const keys: OpacityKeyframe[] = [];
  const push = (t: number, value: number, ease: AnimEase) => {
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

export type AnimProperty = "OPACITY" | "TRANSLATION_X" | "TRANSLATION_Y" | "SCALE_X" | "SCALE_Y" | "ROTATION";

export interface AnimKey {
  t: number;
  value: number;
  ease: AnimEase;
}

export interface AnimTrack {
  property: AnimProperty;
  keys: AnimKey[];
}

export interface AnimClip {
  role: string;
  tracks: AnimTrack[];
}

/** Окно субтитра совпадает с репликой: плашка проявляется на старте строки и гаснет на её конце. */
export function subtitleOpacityKeys(startSec: number, endSec: number): AnimKey[] {
  const fade = 0.16;
  const start = roundSec(startSec);
  const end = roundSec(endSec);
  return tidy([
    { t: 0, value: 0, ease: "HOLD" },
    { t: start - fade, value: 0, ease: "HOLD" },
    { t: start, value: 1, ease: "EASE_IN_AND_OUT" },
    { t: Math.max(start, end - fade), value: 1, ease: "HOLD" },
    { t: end, value: 0, ease: "EASE_IN_AND_OUT" },
  ]);
}

/**
 * Дорожки ролика. Роли совпадают с plugin data `anim` на слоях кадра.
 * Каждый план едет своей проекцией камеры medium: сдвиг и масштаб из их homography,
 * шаг 0.4 с по первым секундам цикла 8 с. Ближний Z смещается сильнее дальнего.
 * Склейка шотов — наплыв opacity, её пишет shotOpacityKeys. Субтитры и логотип — отдельные слои.
 */
export function filmAnimClips(film: AiFilm = AI_FILM): AnimClip[] {
  if (film.shots.length < 1) return [];
  const t = shotStarts(film);
  const clips: AnimClip[] = [];
  film.shots.forEach((shot, index) => {
    const begin = t[index] ?? 0;
    for (const layer of depthLayers(shot, film)) {
      const locals = sampleLocals(shot.durationSec);
      const pose = (local: number) => parallaxPose(layer.z, local, layer.bobY ?? 0, layer.bobYFreq ?? 2);
      const tracks: AnimTrack[] = [
        ...scaleTracks(locals.map((local, step) => ({
          t: roundSec(begin + local),
          value: roundScale(pose(local).scale / PARALLAX.baseZoom),
          ease: step === 0 ? "HOLD" as const : "LINEAR" as const,
        }))),
        track("TRANSLATION_X", locals.map((local, step) => ({
          t: roundSec(begin + local),
          value: roundPx(pose(local).x),
          ease: step === 0 ? "HOLD" : "LINEAR",
        }))),
        track("TRANSLATION_Y", locals.map((local, step) => ({
          t: roundSec(begin + local),
          value: roundPx(pose(local).y),
          ease: step === 0 ? "HOLD" : "LINEAR",
        }))),
      ];
      if (film.id === "dooh-140") applyStoryMotion(tracks, shot.index, layer.id);
      else applyAiStoryMotion(tracks, shot.index, layer.id);
      clips.push({ role: stillRole(shot.index, layer.id), tracks });
    }
  });
  if (film.id !== "dooh-140") {
    // AI-ролик: логотип выходит файлом в конце, kv-дорожек мастера нет.
    clips.push({
      role: "logo",
      tracks: [track("OPACITY", [
        { t: 0, value: 0, ease: "HOLD" },
        { t: roundSec(film.logoFromSec - 0.3), value: 0, ease: "HOLD" },
        { t: film.logoFromSec, value: 1, ease: "EASE_IN_AND_OUT" },
      ])],
    });
    film.cues.forEach((cue, index) => {
      clips.push({ role: `cue-${index + 1}`, tracks: [track("OPACITY", subtitleOpacityKeys(cue.startSec, cue.endSec))] });
    });
    return clips;
  }
  clips.push({
    role: "logo",
    tracks: [track("OPACITY", [{ t: 0, value: 1, ease: "HOLD" }])],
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
        { t: end, value: 4, ease: "EASE_IN_AND_OUT" },
      ])],
    });
    clips.push({
      role: "kv-3-spiral",
      tracks: [track("TRANSLATION_Y", [
        { t: begin, value: 6, ease: "HOLD" },
        { t: end, value: -8, ease: "EASE_IN_AND_OUT" },
      ])],
    });
  }
  clips.push({
    role: "kv-1-headline",
    tracks: [track("OPACITY", [
      { t: 0, value: 0, ease: "HOLD" },
      { t: 0.08, value: 0, ease: "HOLD" },
      { t: 0.5, value: 1, ease: "EASE_IN_AND_OUT" },
    ])],
  });
  film.cues.forEach((cue, index) => {
    clips.push({
      role: `cue-${index + 1}`,
      tracks: [track("OPACITY", subtitleOpacityKeys(cue.startSec, cue.endSec))],
    });
  });
  return clips;
}

export interface ParallaxPose {
  /** Сдвиг центра кадра, px. Ось Y вниз, как в их рендере. */
  x: number;
  y: number;
  /** Проекция плоскости. В покое равна baseZoom. В ключе Figma делится на baseZoom. */
  scale: number;
}

/**
 * Центр плоскости Z в кадре их рендера.
 * t — секунды от начала цикла 8 с: cam = (amp sin θ, amp sin 2θ, dolly (1−cos θ)),
 * yaw и pitch — те же синусы. Это homography из render_25d_parallax.py, без частиц и виньетки.
 */
export function parallaxPose(z: number, t: number, bobY = 0, bobYFreq = 2): ParallaxPose {
  const width = AI_FILM.width;
  const height = AI_FILM.height;
  const theta = 2 * Math.PI * (t / PARALLAX.loopSec);
  const cam = {
    x: PARALLAX.ampX * Math.sin(theta),
    y: PARALLAX.ampY * Math.sin(2 * theta),
    z: PARALLAX.dollyZ * (1 - Math.cos(theta)),
    yaw: (PARALLAX.yawDeg * Math.sin(theta)) * Math.PI / 180,
    pitch: (PARALLAX.pitchDeg * Math.sin(2 * theta)) * Math.PI / 180,
  };
  const bob = bobY * Math.sin(bobYFreq * theta);
  const center = projectPlane(width / 2, height / 2, z, cam, 0, bob, width, height);
  const right = projectPlane(width / 2 + 100, height / 2, z, cam, 0, bob, width, height);
  const down = projectPlane(width / 2, height / 2 + 100, z, cam, 0, bob, width, height);
  return {
    x: center[0] - width / 2,
    y: center[1] - height / 2,
    scale: ((right[0] - center[0]) / 100 + (down[1] - center[1]) / 100) / 2,
  };
}

/** Прямоугольник плана: base_zoom и запас края, чтобы сдвиг не открыл фон кадра. */
export function parallaxFrame(frameW: number, frameH: number): { w: number; h: number; x: number; y: number } {
  const cover = PARALLAX.baseZoom * PARALLAX_EDGE;
  const w = Math.round(frameW * cover);
  const h = Math.round(frameH * cover);
  return {
    w,
    h,
    x: Math.round((frameW - w) / 2),
    y: Math.round((frameH - h) / 2),
  };
}

interface PlaneCamera {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
}

function projectPlane(
  u: number,
  v: number,
  z: number,
  cam: PlaneCamera,
  ox: number,
  oy: number,
  width: number,
  height: number,
): [number, number] {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const s = z / PARALLAX.focalLength;
  const turned = rotateCamera((u + ox - cx) * s - cam.x, (v + oy - cy) * s - cam.y, z - cam.z, cam.yaw, cam.pitch);
  const focal = PARALLAX.focalLength * PARALLAX.baseZoom;
  const depth = Math.max(turned[2], 10);
  return [cx + focal * (turned[0] / depth), cy + focal * (turned[1] / depth)];
}

function rotateCamera(x: number, y: number, z: number, yaw: number, pitch: number): [number, number, number] {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cp = Math.cos(pitch);
  const sp = Math.sin(pitch);
  const yx = cy * x + sy * z;
  const yy = y;
  const yz = -sy * x + cy * z;
  return [yx, cp * yy - sp * yz, sp * yy + cp * yz];
}

function sampleLocals(duration: number): number[] {
  const times: number[] = [];
  for (let t = 0; t < duration; t += 0.4) times.push(roundSec(t));
  const end = roundSec(duration);
  if (times[times.length - 1] !== end) times.push(end);
  return times;
}

function shotStarts(film: AiFilm): number[] {
  const starts: number[] = [];
  let cursor = 0;
  for (const shot of film.shots) {
    starts.push(roundSec(cursor));
    cursor += shot.durationSec;
  }
  return starts;
}

function track(property: AnimProperty, points: AnimKey[]): AnimTrack {
  return { property, keys: tidy(points) };
}

function scaleTracks(points: AnimKey[]): AnimTrack[] {
  const keys = tidy(points);
  return [
    { property: "SCALE_X", keys },
    { property: "SCALE_Y", keys },
  ];
}

/**
 * На входе карточка ещё дорастает поверх параллакса. Масштаб не падает ниже 1.
 */
function applyStoryMotion(tracks: AnimTrack[], shotIndex: number, layerId: string): void {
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

/**
 * Сюжет AI-ролика поверх камеры: купол вырастает (шот 3, L3), угрозы летят к куполу (шот 4, L3),
 * купюры чуть оседают (шот 1, L3). Только масштаб и сдвиг: поворот слоя Figma Motion не нужен.
 */
function applyAiStoryMotion(tracks: AnimTrack[], shotIndex: number, layerId: string): void {
  if (layerId !== "L3") return;
  const shape = (u: number) => {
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

function easeOutBack(u: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2;
}

function tidy(points: readonly AnimKey[], limit = 10): AnimKey[] {
  const sorted = points
    .map((key) => ({ ...key, t: roundSec(Math.max(0, Math.min(limit, key.t))) }))
    .sort((a, b) => a.t - b.t);
  const keys: AnimKey[] = [];
  for (const key of sorted) {
    const prev = keys[keys.length - 1];
    if (prev && prev.t === key.t) keys[keys.length - 1] = key;
    else keys.push(key);
  }
  return keys;
}

function roundSec(sec: number): number {
  return Math.round(sec * 1000) / 1000;
}

function roundPx(value: number): number {
  return Math.round(value * 10) / 10;
}

function roundScale(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export interface LogoClearBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Место логотипа на последнем кадре: свободное поле слева снизу, над плашкой субтитров.
 * Охранное поле — edgeMarginPx: у горизонтального знака отступ равен высоте, у вертикального — трети высоты.
 * Знак не касается плашки и не рисуется моделью.
 */
export function logoClearBox(frameW: number, frameH: number, widthOverHeight: number): LogoClearBox {
  const aspect = widthOverHeight > 0 ? widthOverHeight : 4;
  const stacked = aspect < 1;
  const ratio = 1 / aspect;
  const limit = Math.max(1, frameH - AI_SUBTITLE_BAR_H - 24);
  let width = Math.max(1, Math.round(frameW * 0.42));
  let height = Math.max(1, Math.round(width * ratio));
  const fit = (w: number, h: number): LogoClearBox => {
    const inset = edgeMarginPx(h, stacked);
    const yLow = limit - h;
    const y = Math.max(inset, Math.min(yLow, Math.max(inset, limit - h)));
    return {
      x: Math.max(0, Math.min(inset, Math.max(0, frameW - w))),
      y: Math.max(0, Math.min(y, Math.max(0, frameH - h))),
      w: Math.max(1, Math.min(w, frameW)),
      h: Math.max(1, Math.min(h, frameH)),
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

export function voiceoverText(cues: readonly AiCue[] = AI_FILM.cues): string {
  return cues.map((cue) => cue.text.trim()).filter(Boolean).join("\n");
}

export function wordsPerSecond(cue: AiCue): number {
  const words = cue.text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
  return words / Math.max(0.1, cue.endSec - cue.startSec);
}

function srtStamp(ms: number): string {
  const total = Math.max(0, Math.round(ms));
  const hours = Math.floor(total / 3600000);
  const minutes = Math.floor((total % 3600000) / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  const millis = total % 1000;
  const pad = (value: number, width = 2) => String(value).padStart(width, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)},${pad(millis, 3)}`;
}

export function toSrt(cues: readonly AiCue[] = AI_FILM.cues): string {
  const blocks = cues
    .filter((cue) => cue.text.trim())
    .map((cue, index) => `${index + 1}\n${srtStamp(cue.startSec * 1000)} --> ${srtStamp(cue.endSec * 1000)}\n${cue.text.trim()}\n`);
  return `${blocks.join("\n")}\n`;
}

function clock(sec: number): string {
  const total = Math.max(0, Math.round(sec * 1000));
  const minutes = Math.floor(total / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  const tenth = Math.floor((total % 1000) / 100);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${tenth}`;
}

export function shotListText(deliveryFile: string, film: AiFilm = AI_FILM, missingKey = false, layout = false): string {
  const dooh = film.id === "dooh-140";
  const lines = [
    dooh ? "DOOH-РОЛИК ИЗ МАСТЕРА 140 ДНЕЙ (не AI-ролик по ТЗ)" : "AI-РОЛИК ПО ТЗ: страховка от мошенников",
    `Файл сдачи: ${deliveryFile}`,
    dooh
      ? `1080×1920, ${totalDurationSec(film.shots)} с. Текст как в Master_KK-140day. Отдельный дисклеймер плагин не ставит.`
      : `1080×1920, ${totalDurationSec(film.shots)} с, до 50 МБ. Субтитры и голос за кадром. Дисклеймера нет.`,
    "",
    "ШОТЫ",
  ];
  for (const shot of film.shots) {
    const start = shotStartSec(shot, film.shots);
    lines.push(`${String(shot.index).padStart(2, "0")} · ${clock(start)}–${clock(start + shot.durationSec)} · ${shot.angle}`);
    lines.push(shot.action);
    lines.push(shot.prompt);
    lines.push("");
  }
  lines.push(dooh ? "ТЕКСТ НА ЭКРАНЕ" : "ГОЛОС ЗА КАДРОМ И СУБТИТРЫ");
  for (const cue of film.cues) lines.push(`${clock(cue.startSec)}–${clock(cue.endSec)} ${cue.text}`);
  lines.push("");
  lines.push(dooh
    ? "Логотип «ozon банк» стоит с первого кадра: он уже в мастере."
    : `Логотип — файлом с ${film.logoFromSec} с, слева, модель его не рисует. Если знака в файле нет — слово «Ozon Банк», без нового знака.`);
  lines.push("");
  lines.push(`Смотреть в Figma: страница «Ресайзы», секция «${AI_FILM_SECTION}», кадр «${motionFrameName(film)}». ${AI_PLAY_GESTURE}`);
  if (layout || dooh) {
    lines.push("Картинка — слои мастера KV_Trail или KV_Trail1: карточка, монеты, фон и спираль меняют место и масштаб от шота к шоту, карточка не обрезается. Nano Banana выключена. Для AI-ролика по ТЗ включите галку «Рисовать кадры Nano Banana».");
  } else {
    lines.push("Кадры — слои Nano Banana 9:16: непрозрачный фон и прозрачные планы, камера medium. Ближний план едет сильнее дальнего; купол растёт, угрозы летят к куполу. Субтитры — белая строка на плашке. Логотип — отдельный слой. Видеослой в файл не вставлен.");
    if (missingKey) lines.push(AI_STILL_NEED_KEY);
    lines.push("Файл MP4 с голосом: film/LAYERS.md → python scripts/parallax/render_film.py →");
  }
  lines.push(`node scripts/assemble-ai-film.mjs --shots <папка шотов> --audio <голос.wav> --logo <logo.png> --out 1080x1920/${deliveryFile}`);
  return lines.join("\n").trim();
}
