/**
 * Сценарий AI-ролика из ТЗ (лист «AI Ролик»).
 * Это страховка от мошенничества в приложении, не оффер «140 дней».
 * Строка AI_FILM_JSON — единственный текст сценария: его же читает scripts/assemble-ai-film.mjs.
 */

export interface AiShot {
  index: number;
  durationSec: number;
  action: string;
  voice: string;
  subtitle: string;
  prompt: string;
  lockup?: string;
}

export interface AiFilm {
  width: number;
  height: number;
  maxSec: number;
  maxMb: number;
  shots: AiShot[];
}

export const AI_FILM_JSON = `
{
  "width": 1080,
  "height": 1920,
  "maxSec": 10,
  "maxMb": 50,
  "shots": [
    {
      "index": 1,
      "durationSec": 2,
      "action": "Девушка сидит в уютном доме и строит горочку из бумажных купюр.",
      "voice": "Приятно откладывать деньги на планы и мечты.",
      "subtitle": "Приятно откладывать деньги на планы и мечты.",
      "prompt": "Вертикальный кадр 9:16, уютная комната, основной синий #005AFF. Девушка складывает бумажные купюры горочкой. Без надписей, без кредитной карты, без юридического текста."
    },
    {
      "index": 2,
      "durationSec": 2.5,
      "action": "Достаёт волшебную палочку, взмахивает ею — и над ней и деньгами образуется защитный купол.",
      "voice": "А ещё приятно знать, что деньги под защитой от мошенников.",
      "subtitle": "А ещё приятно знать, что деньги под защитой от мошенников.",
      "prompt": "Вертикальный кадр 9:16, синий #005AFF. Девушка взмахивает волшебной палочкой, над ней и купюрами появляется прозрачный защитный купол. Без надписей и без кредитной карты."
    },
    {
      "index": 3,
      "durationSec": 4,
      "action": "О купол разбиваются молнии, звонки и сообщения.",
      "voice": "В этом поможет страховка, которую можно оформить в приложении Ozon Банка. А палочка — это так, для красоты.",
      "subtitle": "В этом поможет страховка, которую можно оформить в приложении Ozon Банка. А палочка — это так, для красоты.",
      "prompt": "Вертикальный кадр 9:16, тёмно-синий #001EBE. Защитный купол, о него разбиваются молнии, значки звонков и сообщений. Девушка и купюры внутри купола. Без надписей и без кредитной карты."
    },
    {
      "index": 4,
      "durationSec": 1.5,
      "action": "Улыбается + появляется логотип Ozon Банка",
      "voice": "",
      "subtitle": "Ozon Банк",
      "lockup": "Ozon Банк",
      "prompt": "Вертикальный кадр 9:16, заливка #005AFF. Девушка улыбается, рядом знак Ozon Банка. Без юридического текста и без кредитной карты."
    }
  ]
}
`;

export const AI_FILM: AiFilm = JSON.parse(AI_FILM_JSON) as AiFilm;

export function totalDurationSec(shots: readonly AiShot[] = AI_FILM.shots): number {
  return shots.reduce((sum, shot) => sum + shot.durationSec, 0);
}

export function durationToken(sec: number): string {
  const rounded = Math.round(sec * 10) / 10;
  return `${rounded.toFixed(1)}s`;
}

export function shotFrameName(stem: string, shot: AiShot): string {
  return `${stem}_${String(shot.index).padStart(2, "0")}_${durationToken(shot.durationSec)}`;
}

export function voiceoverText(shots: readonly AiShot[] = AI_FILM.shots): string {
  return shots.map((shot) => shot.voice.trim()).filter(Boolean).join("\n");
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

export function toSrt(shots: readonly AiShot[] = AI_FILM.shots): string {
  let cursor = 0;
  const blocks: string[] = [];
  for (const shot of shots) {
    const start = cursor;
    cursor += Math.round(shot.durationSec * 1000);
    const line = shot.voice.trim();
    if (!line) continue;
    blocks.push(`${blocks.length + 1}\n${srtStamp(start)} --> ${srtStamp(cursor)}\n${line}\n`);
  }
  return `${blocks.join("\n")}\n`;
}

function clock(ms: number): string {
  const total = Math.max(0, Math.round(ms));
  const minutes = Math.floor(total / 60000);
  const seconds = Math.floor((total % 60000) / 1000);
  const tenth = Math.floor((total % 1000) / 100);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}.${tenth}`;
}

export function shotListText(deliveryFile: string, shots: readonly AiShot[] = AI_FILM.shots): string {
  const lines = [
    `Файл сдачи: ${deliveryFile}`,
    "1080×1920, 10 с, до 50 МБ. Субтитры и голос за кадром. Дисклеймера нет.",
    "",
  ];
  let cursor = 0;
  for (const shot of shots) {
    const start = cursor;
    cursor += Math.round(shot.durationSec * 1000);
    lines.push(`${clock(start)}–${clock(cursor)} · ${durationToken(shot.durationSec).replace("s", " с")}`);
    lines.push(shot.voice.trim() || "—");
    lines.push(shot.action);
    lines.push("");
  }
  lines.push("Экспорт PNG 1× в папку: 01.png–04.png или имя фрейма.");
  lines.push(`node scripts/assemble-ai-film.mjs --shots <папка> --audio <озвучка> --out 1080x1920/${deliveryFile}`);
  return lines.join("\n").trim();
}
