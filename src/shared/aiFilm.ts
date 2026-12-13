/**
 * Сценарий AI-ролика из ТЗ (лист «AI Ролик»): страховка от мошенничества в приложении, не оффер «140 дней».
 * Строка AI_FILM_JSON — единственный источник сценария. Плагин собирает ролик на странице «Ресайзы»
 * одним кадром «AI-ролик · Motion»: пять стиллов 9:16 от Nano Banana на общем таймлайне Figma Motion.
 * Картинки не рисуются вектором. Склейка — короткий наплыв. Внутри шота — медленный Ken Burns.
 * Субтитры — одна белая строка на плашке #005AFF снизу: это текст, не часть картинки.
 * Логотип на последнем кадре — отдельный слой, модель его не рисует.
 * Смотреть: выделить этот кадр и нажать Play на таймлайне Motion. В API нет play(). Видеослой плагин не пишет.
 * scripts/assemble-ai-film.mjs читает тот же сценарий, если нужен файл MP4 на диске.
 *
 * Как устроено:
 * - shots — что видно в кадре. Пять шотов, у каждого свой план и ракурс.
 *   prompt — описание кадра для Nano Banana, по-английски. fullPrompt добавляет character, style и negative.
 *   На картинке промпта нет: он лежит в шоплисте рядом.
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
/** Плашка субтитров: белый текст на фирменном синем, одна строка снизу. */
export const AI_SUBTITLE_BAR = "#005AFF";

/** Высота плашки. Одна строка, чтобы не закрывать кадр и логотип. */
export const AI_SUBTITLE_BAR_H = 120;

/** Запасной замок последнего кадра, если в файле нет знака. Это наборное слово, не новый товарный знак. */
export const AI_WORDMARK = "Ozon Банк";

/** Вертикальный кадр, который просим у Nano Banana на каждый шот. */
export const AI_STILL_RATIO = "9:16";

/** Строка на кадре и в статусе, если ключа нет или стилл не пришёл. Векторного персонажа вместо него нет. */
export const AI_STILL_NEED_KEY =
  "Коммерческие кадры ролика нужны от Gemini: укажите ключ Nano Banana.";

export const AI_PLAYBACK =
  `Кадры ролика — стиллы Nano Banana. AI-ролик на странице «Ресайзы», секция «${AI_FILM_SECTION}». ${AI_PLAY_GESTURE} Сборка кадров может занять время. Субтитры совпадают с репликами. Видеослой в файл не вставлен.`;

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

/** Полный промпт кадра для Nano Banana: рекламный стилл, героиня, стиль и негатив. */
export function fullPrompt(shot: AiShot, film: AiFilm = AI_FILM): string {
  return `A single polished Ozon Bank TV commercial frame, vertical 9:16, stylized 3D. ${shot.prompt} Character: ${film.character}. Style: ${film.style}. Avoid: ${film.negative}.`;
}

/** Ключ кэша стилла на сессию плагина. Ключ Gemini сюда не входит. */
export function filmStillCacheKey(index: number, prompt: string, model: string, size: string, apiMode: string): string {
  return `${index}\n${model}\n${size}\n${apiMode}\n${prompt}`;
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

export type AnimEase = "HOLD" | "EASE_IN" | "EASE_OUT" | "EASE_IN_AND_OUT" | "EASE_OUT_BACK";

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
 * Дорожки ролика из стиллов. Роли совпадают с plugin data `anim` на слоях кадра.
 * Картинка шота — медленный Ken Burns: лёгкий масштаб и сдвиг, ease-in-out, не выше 1.04.
 * Склейка шотов — наплыв opacity, её пишет shotOpacityKeys. Субтитры и логотип — отдельные слои.
 */
export function filmAnimClips(film: AiFilm = AI_FILM): AnimClip[] {
  if (film.shots.length < 1) return [];
  const t = shotStarts(film);
  const end = (index: number) => roundSec(t[index] + film.shots[index].durationSec);
  const clips: AnimClip[] = [];
  film.shots.forEach((shot, index) => {
    const move = kenBurns(index);
    const begin = t[index] ?? 0;
    const stop = end(index);
    clips.push({
      role: `still-${shot.index}`,
      tracks: [
        ...scaleTracks([
          { t: begin, value: move.scale0, ease: "HOLD" },
          { t: stop, value: move.scale1, ease: "EASE_IN_AND_OUT" },
        ]),
        track("TRANSLATION_X", [
          { t: begin, value: move.x0, ease: "HOLD" },
          { t: stop, value: move.x1, ease: "EASE_IN_AND_OUT" },
        ]),
        track("TRANSLATION_Y", [
          { t: begin, value: move.y0, ease: "HOLD" },
          { t: stop, value: move.y1, ease: "EASE_IN_AND_OUT" },
        ]),
      ],
    });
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

/** Лёгкий наезд и сдвиг. Масштаб не ниже 1 и не выше 1.04, чтобы обрезка кадра не показала края. */
function kenBurns(index: number): { scale0: number; scale1: number; x0: number; y0: number; x1: number; y1: number } {
  const moves = [
    { scale0: 1, scale1: 1.035, x0: 12, y0: 16, x1: -14, y1: -10 },
    { scale0: 1.03, scale1: 1, x0: -16, y0: 8, x1: 12, y1: -6 },
    { scale0: 1, scale1: 1.04, x0: 8, y0: 18, x1: -8, y1: -14 },
    { scale0: 1.03, scale1: 1.005, x0: -14, y0: -10, x1: 16, y1: 8 },
    { scale0: 1, scale1: 1.02, x0: -6, y0: 8, x1: 0, y1: 0 },
  ];
  return moves[index] ?? moves[moves.length - 1];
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

export function shotListText(deliveryFile: string, film: AiFilm = AI_FILM): string {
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
  lines.push("Кадры — стиллы Nano Banana, 9:16: медленный Ken Burns и наплыв между шотами. Субтитры — белая строка на плашке, в картинку не вшиты. Видеослой в файл не вставлен.");
  lines.push(AI_STILL_NEED_KEY);
  lines.push(`Файл MP4 на диске, если он нужен отдельно: node scripts/assemble-ai-film.mjs --shots <папка 01.mp4–05.mp4> --audio <голос.wav> --logo <logo.png> --out 1080x1920/${deliveryFile}`);
  return lines.join("\n").trim();
}
