/**
 * Сценарий AI-ролика из ТЗ (лист «AI Ролик»): страховка от мошенничества в приложении, не оффер «140 дней».
 * Строка AI_FILM_JSON — единственный источник сценария: его же читает scripts/assemble-ai-film.mjs.
 *
 * Как устроено:
 * - shots — что видно в кадре. Пять шотов, у каждого свой план и ракурс, чтобы удерживать внимание.
 *   prompt — текст для видеомодели (image-to-video), по-английски: так модели понимают точнее.
 *   В каждый промпт добавляются character и style, чтобы героиня и стиль не менялись между шотами.
 * - cues — голос за кадром и субтитры. Голос идёт поверх монтажа и не обязан начинаться на склейке.
 *   Темп ~3 слова в секунду: читать спокойно, без ускорения.
 * - Логотип не генерируется моделью: он накладывается файлом при сборке (logoFromSec).
 *
 * Текст ГЗК сокращён минимально, чтобы уложиться в 10 с: в третьей реплике убрано
 * «которую можно оформить». Полная версия сценария в обычном темпе занимает 13–14 с.
 */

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
  "character": "the same young woman in every shot: about 25, shoulder-length chestnut hair, warm friendly face, chunky bright blue (#005AFF) knitted sweater",
  "style": "stylized 3D animated feature film look, soft matte plastic and glass materials, natural soft daylight, bright positive mood, Ozon Bank palette: primary blue #005AFF with pink #FF0078 and lime #9BF050 accents, vertical 9:16",
  "negative": "neon lighting, dark moody scene, text, letters, watermark, logos, credit card, extra fingers, deformed hands, distorted face, flicker, morphing",
  "logoFromSec": 8.6,
  "shots": [
    {
      "index": 1,
      "durationSec": 2.6,
      "angle": "Средний план, статичная камера, гостиная",
      "action": "Девушка сидит в уютном доме и строит горочку из бумажных купюр.",
      "prompt": "She sits on a soft rug by a low wooden coffee table in a cozy bright living room and carefully places the last paper banknote on top of a small neat pyramid of banknotes, gentle smile. Banknotes are plain, no readable numbers. Medium shot, static camera."
    },
    {
      "index": 2,
      "durationSec": 1.2,
      "angle": "Крупный план руки, сбоку",
      "action": "Достаёт волшебную палочку и взмахивает ею.",
      "prompt": "Close-up of her hand pulling a slim wooden magic wand from behind her back and flicking it, small pink and lime sparkles. Side angle, shallow depth of field."
    },
    {
      "index": 3,
      "durationSec": 1.8,
      "angle": "Нижний ракурс, камера поднимается",
      "action": "Над ней и деньгами образуется защитный купол.",
      "prompt": "Low angle, camera slowly tilting up: a transparent glass protective dome with a soft blue #005AFF sheen grows over her and the banknote pyramid, blue light on her face, cozy room around."
    },
    {
      "index": 4,
      "durationSec": 2.4,
      "angle": "Общий план снаружи купола, фирменный синий градиент",
      "action": "О купол разбиваются молнии, звонки и сообщения.",
      "prompt": "Wide shot from outside the glass dome against a soft blue-to-light-blue gradient: matte plastic lightning bolts, glossy pink phone-call icons and lime chat bubbles fly in and shatter against the dome into sparks, she stays calm inside. No text on the bubbles."
    },
    {
      "index": 5,
      "durationSec": 1.8,
      "angle": "Крупный план лица, наезд; пэкшот",
      "action": "Улыбается, появляется логотип Ozon Банка.",
      "prompt": "Close-up of her face inside the dome, she smiles and winks at the camera, slow push-in, background softly fills with blue #005AFF. Leave the left half of the lower frame clear for the logo.",
      "lockup": "Ozon Банк"
    }
  ],
  "cues": [
    { "startSec": 0.2, "endSec": 2.6, "text": "Приятно откладывать деньги на планы и мечты." },
    { "startSec": 2.9, "endSec": 5.6, "text": "А ещё приятно знать, что деньги под защитой от мошенников." },
    { "startSec": 5.7, "endSec": 8.0, "text": "В этом поможет страховка в приложении Ozon Банка." },
    { "startSec": 8.1, "endSec": 9.7, "text": "А палочка — это так, для красоты." }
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

/** Полный промпт для видеомодели: шот + героиня + стиль + негатив. */
export function fullPrompt(shot: AiShot, film: AiFilm = AI_FILM): string {
  return `${shot.prompt} Character: ${film.character}. Style: ${film.style}. Avoid: ${film.negative}.`;
}

/** Субтитр, который виден в середине шота. */
export function shotSubtitle(shot: AiShot, film: AiFilm = AI_FILM): string {
  const start = shotStartSec(shot, film.shots);
  const mid = start + shot.durationSec / 2;
  const cue = film.cues.find((item) => item.startSec <= mid && mid < item.endSec)
    ?? film.cues.find((item) => item.startSec < start + shot.durationSec && item.endSec > start);
  return cue ? cue.text : "";
}

export function durationToken(sec: number): string {
  const rounded = Math.round(sec * 10) / 10;
  return `${rounded.toFixed(1)}s`;
}

export function shotFrameName(stem: string, shot: AiShot): string {
  return `${stem}_${String(shot.index).padStart(2, "0")}_${durationToken(shot.durationSec)}`;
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
    "ШОТЫ (видеомодель, image-to-video: кадр из Figma как стартовый)",
  ];
  for (const shot of film.shots) {
    const start = shotStartSec(shot, film.shots);
    lines.push(`${String(shot.index).padStart(2, "0")} · ${clock(start)}–${clock(start + shot.durationSec)} · ${shot.angle}`);
    lines.push(shot.action);
    lines.push("");
  }
  lines.push("ГОЛОС ЗА КАДРОМ (спокойный темп, без ускорения)");
  for (const cue of film.cues) lines.push(`${clock(cue.startSec)}–${clock(cue.endSec)} ${cue.text}`);
  lines.push("");
  lines.push(`Логотип — файлом при сборке, с ${film.logoFromSec} с. Модель логотип не рисует.`);
  lines.push(`node scripts/assemble-ai-film.mjs --shots <папка 01.mp4–05.mp4> --audio <голос.wav> --logo <logo.png> --out 1080x1920/${deliveryFile}`);
  return lines.join("\n").trim();
}
