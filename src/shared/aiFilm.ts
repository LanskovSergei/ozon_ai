/**
 * Сценарий AI-ролика из ТЗ (лист «AI Ролик»): страховка от мошенничества в приложении, не оффер «140 дней».
 * Строка AI_FILM_JSON — единственный источник сценария. Плагин собирает ролик на странице «Ресайзы»
 * одним кадром «AI-ролик · Motion»: пять шотов 9:16 от Nano Banana на общем таймлайне Figma Motion.
 * Картинки не рисуются вектором. Склейка — короткий наплыв.
 * Внутри шота — 2.5D как в banana3-25d-parallax: общий кадр режется на непрозрачный фон
 * и прозрачные планы, камера medium двигает ближний план сильнее дальнего.
 * Субтитры — белый текст на синей плашке #005AFF, по ширине строки, не на всю ширину кадра. Это текст, не часть картинки.
 * Логотип на последнем кадре — отдельный слой поверх планов, модель его не рисует.
 * Смотреть: выделить этот кадр и нажать Play на таймлайне Motion. В API нет play(). Видеослой плагин не пишет.
 * scripts/assemble-ai-film.mjs читает тот же сценарий, если нужен файл MP4 на диске.
 *
 * Как устроено:
 * - shots — что видно в кадре. Пять шотов, у каждого свой план и ракурс.
 *   prompt — описание целого кадра для Nano Banana, по-английски. fullPrompt добавляет character, style и negative.
 *   depthLayers — планы этого кадра. layerPrompt просит у модели непрозрачный фон или честный RGBA,
 *   как в prompting-and-depth-guide этого репозитория. На картинке промпта нет: он лежит в шоплисте рядом.
 * - cues — голос за кадром и субтитры. Голос идёт поверх монтажа и не обязан начинаться на склейке.
 *   Полный текст ТЗ уложен в 10 с, темп реплик не быстрее 4 слов в секунду.
 * - Героиня одна: молодая женщина в объёмном свитере #005AFF. Её рисует модель, не плагин.
 * - Логотип не рисуется заново. На последнем кадре плагин ставит картинку знака из файла
 *   с охранным полем в высоту знака, в свободном поле слева снизу. Если знака нет — слово «Ozon Банк»,
 *   без нового знака.
 * - Без ключа Gemini кадр остаётся тёплым, с субтитром и строкой, что коммерческие кадры нужны от Gemini.
 */

import { edgeMarginPx } from "./layout";

/** Секция на странице «Ресайзы», в которой лежит ролик. */
export const AI_FILM_SECTION = "AI-ролик · играть";

/** Верхний кадр, на таймлайне которого играют пять шотов. */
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
}): { playback: string; gesture: string } {
  const gesture = input.motionOk ? AI_PLAY_GESTURE : AI_PROTOTYPE_GESTURE;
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

export const AI_PLAYBACK =
  `Кадры ролика — слои глубины Nano Banana, параллакс 2.5D. AI-ролик на странице «Ресайзы», секция «${AI_FILM_SECTION}». ${AI_PLAY_GESTURE} Сборка слоёв может занять время. Субтитры совпадают с репликами. Видеослой в файл не вставлен.`;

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

export const AI_FILM_JSON = `
{
  "width": 1080,
  "height": 1920,
  "maxSec": 10,
  "maxMb": 50,
  "character": "the same young woman whenever she is in frame, natural proportions, one face, a chunky #005AFF sweater",
  "style": "polished Ozon Bank TV commercial frame, stylized 3D, warm off-white room, soft window light, vertical 9:16, Ozon Bank blue #005AFF and deep blue #001EBE with sparing pink #FF0078 and lime #9BF050",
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

export const AI_FILM: AiFilm = JSON.parse(AI_FILM_JSON) as AiFilm;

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
 * Планы шота. Число слоёв берётся из того, что реально стоит на разной глубине:
 * пустое синее поле не режется, богатый кадр с символами — четыре плана.
 * Порядок — от дальнего к ближнему, им же плагин кладёт слои.
 */
export function depthLayers(shot: AiShot): readonly DepthLayer[] {
  return DEPTH[shot.index] ?? [];
}

const DEPTH: Record<number, readonly DepthLayer[]> = {
  1: [
    {
      id: "L1",
      name: "фон",
      kind: "plate",
      z: PARALLAX.farZ,
      prompt: "Quiet warm off-white room with one tall window of soft light. Remove the young woman and the stack of paper banknotes completely. Seamlessly inpaint the continuous warm floor and the wall through every place they occupied, all the way to the bottom edge. No person and no banknotes.",
    },
    {
      id: "L2",
      name: "купюры",
      kind: "rgba",
      z: PARALLAX.midZ,
      prompt: "Only the small neat stack of plain paper banknotes, each a plain rounded rectangle with no numbers, in the lower middle of this same frame. No woman and no room.",
    },
    {
      id: "L3",
      name: "героиня",
      kind: "rgba",
      z: PARALLAX.heroZ,
      hero: true,
      prompt: "Only the same young woman from behind, sitting in this same frame, head well above the lower third. No banknotes and no room.",
    },
  ],
  2: [
    {
      id: "L1",
      name: "фон",
      kind: "plate",
      z: PARALLAX.farZ,
      prompt: "Same warm off-white room and one tall window of soft light. Remove the young woman, the wand and the spark completely. Seamlessly inpaint the continuous warm wall and floor where they were. No person, no wand and no spark.",
    },
    {
      id: "L2",
      name: "героиня",
      kind: "rgba",
      z: PARALLAX.heroZ,
      hero: true,
      prompt: "Only the same young woman, three-quarter view from behind, one hand lifted and empty. No wand, no spark and no room.",
    },
    {
      id: "L3",
      name: "палочка",
      kind: "rgba",
      z: PARALLAX.nearZ,
      bobY: 5,
      bobYFreq: 2,
      prompt: "Only a slim wand with a pink #FF0078 tip and one small lime #9BF050 spark at the tip, in the same lifted place. No woman and no room.",
    },
  ],
  3: [
    {
      id: "L1",
      name: "фон",
      kind: "plate",
      z: PARALLAX.farZ,
      prompt: "Low angle of the same warm off-white room. Remove the young woman, the banknote stack and the glass dome completely. Seamlessly inpaint the continuous warm floor and wall behind them. No person, no banknotes and no glass.",
    },
    {
      id: "L2",
      name: "героиня",
      kind: "rgba",
      z: PARALLAX.heroZ,
      hero: true,
      prompt: "Only the same young woman and the small plain banknote stack, low angle, in the same place the dome covers. No glass and no room.",
    },
    {
      id: "L3",
      name: "купол",
      kind: "rgba",
      z: PARALLAX.nearZ,
      prompt: "Only one clean glass dome with a soft #005AFF edge, fully covering the woman and the small banknote stack. No woman, no banknotes and no room.",
    },
  ],
  4: [
    {
      id: "L1",
      name: "фон",
      kind: "plate",
      z: PARALLAX.farZ,
      prompt: "A little wider view of the same quiet warm room. Remove the young woman, the glass dome, the lime bolt, the pink phone and the lime bubble. Seamlessly inpaint the continuous warm room where they were. No person, no glass and no symbols.",
    },
    {
      id: "L2",
      name: "героиня",
      kind: "rgba",
      z: PARALLAX.midZ,
      hero: true,
      prompt: "Only the same young woman, standing inside the space the dome covers. No dome, no symbols and no room.",
    },
    {
      id: "L3",
      name: "купол",
      kind: "rgba",
      z: PARALLAX.heroZ,
      prompt: "Only the clean glass dome with a soft #005AFF edge, seen from outside, a little wider. No woman, no symbols and no room.",
    },
    {
      id: "L4",
      name: "знаки",
      kind: "rgba",
      z: PARALLAX.nearZ,
      bobY: 8,
      bobYFreq: 2,
      prompt: "Only three simple symbols on one path as they fall away: a lime #9BF050 bolt, a pink #FF0078 phone and a lime #9BF050 bubble. No confetti, no woman, no dome and no room.",
    },
  ],
  5: [
    {
      id: "L1",
      name: "поле",
      kind: "plate",
      z: PARALLAX.farZ,
      prompt: "Clean end card, an almost empty #005AFF blue field. Remove the young woman completely and fill that place with the same blue. Leave a large empty space on the lower left for the logo. Fill the whole frame with that same blue.",
    },
    {
      id: "L2",
      name: "улыбка",
      kind: "rgba",
      z: PARALLAX.heroZ,
      hero: true,
      prompt: "Only the same young woman, close-up, three-quarter front, looking into the camera and smiling warmly. She sits on the right half of the frame. No logo and no background.",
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
    for (const layer of depthLayers(shot)) {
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
      applyStoryMotion(tracks, shot.index, layer.id, begin, shot.durationSec);
      clips.push({ role: stillRole(shot.index, layer.id), tracks });
    }
  });
  const card = t[Math.min(4, t.length - 1)] ?? 0;
  const from = film.logoFromSec;
  const arrived = roundSec(from + 0.55);
  clips.push({
    role: "logo",
    tracks: [
      track("OPACITY", [
        { t: card, value: 0, ease: "HOLD" },
        { t: from, value: 0, ease: "HOLD" },
        { t: arrived, value: 1, ease: "EASE_IN_AND_OUT" },
      ]),
    ],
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
 * Сюжет поверх параллакса, по film/scenes: купюра садится, палочка взмахивает,
 * купол вырастает, знаки переворачиваются, улыбка наезжает. Масштаб не падает ниже 1.
 */
function applyStoryMotion(tracks: AnimTrack[], shotIndex: number, layerId: string, begin: number, duration: number): void {
  const end = roundSec(begin + duration);
  const at = (share: number) => roundSec(begin + Math.min(duration, Math.max(0, duration * share)));
  if (shotIndex === 1 && layerId === "L2") {
    const drop = tracks.find((item) => item.property === "TRANSLATION_Y");
    if (drop) {
      drop.keys = drop.keys.map((key, index, all) => {
        const u = all.length <= 1 ? 1 : index / (all.length - 1);
        const settle = -110 * (1 - Math.min(1, u / 0.5));
        return { ...key, value: roundPx(key.value + settle) };
      });
    }
  }
  if (shotIndex === 2 && layerId === "L3") {
    tracks.push(track("ROTATION", [
      { t: begin, value: -40, ease: "HOLD" },
      { t: at(0.12), value: -40, ease: "HOLD" },
      { t: at(0.55), value: 25, ease: "EASE_IN_AND_OUT" },
      { t: end, value: 18, ease: "EASE_IN_AND_OUT" },
    ]));
  }
  if ((shotIndex === 3 && layerId === "L3") || (shotIndex === 5 && layerId === "L2")) {
    const growTo = shotIndex === 3 ? 1.32 : 1.12;
    for (const item of tracks) {
      if (item.property !== "SCALE_X" && item.property !== "SCALE_Y") continue;
      item.keys = item.keys.map((key, index, all) => {
        const u = all.length <= 1 ? 1 : index / (all.length - 1);
        return { ...key, value: roundScale(key.value * (1 + (growTo - 1) * u)) };
      });
    }
  }
  if (shotIndex === 4 && layerId === "L4") {
    tracks.push(track("ROTATION", [
      { t: begin, value: 28, ease: "HOLD" },
      { t: at(0.45), value: -12, ease: "EASE_IN_AND_OUT" },
      { t: end, value: 6, ease: "EASE_IN_AND_OUT" },
    ]));
  }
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

export function shotListText(deliveryFile: string, film: AiFilm = AI_FILM, missingKey = false): string {
  const lines = [
    `Файл сдачи: ${deliveryFile}`,
    `1080×1920, ${totalDurationSec(film.shots)} с, до 50 МБ. Субтитры и голос за кадром. Дисклеймера нет.`,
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
  lines.push("ГОЛОС ЗА КАДРОМ (спокойный темп, без ускорения)");
  for (const cue of film.cues) lines.push(`${clock(cue.startSec)}–${clock(cue.endSec)} ${cue.text}`);
  lines.push("");
  lines.push(`Логотип на последнем кадре с ${film.logoFromSec} с: картинка знака из файла, охранное поле равно высоте знака, слева снизу. Если картинки нет — слово «Ozon Банк», без нового знака. На синем кадре слово белое, на тёплом — синее.`);
  lines.push("");
  lines.push(`Смотреть в Figma: страница «Ресайзы», секция «${AI_FILM_SECTION}». ${AI_PLAY_GESTURE}`);
  lines.push("Кадры — слои Nano Banana 9:16: непрозрачный фон и прозрачные планы, камера medium (сдвиг 44/14, наезд 68, поворот −1,55°, масштаб 1,14, цикл 8 с). Ближний план едет сильнее дальнего. Субтитры — белая строка на плашке, в картинку не вшиты. Логотип — отдельный слой. Видеослой в файл не вставлен.");
  if (missingKey) lines.push(AI_STILL_NEED_KEY);
  lines.push(`Файл MP4 на диске, если он нужен отдельно: node scripts/assemble-ai-film.mjs --shots <папка 01.mp4–05.mp4> --audio <голос.wav> --logo <logo.png> --out 1080x1920/${deliveryFile}`);
  return lines.join("\n").trim();
}
