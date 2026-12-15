import type { Channel } from "./types";

/** Оффер статики и DOOH. Сценарий AI-ролика другой, в этот текст он не подмешивается. */
export const OFFER_TITLE = "Кредитная карта с льготным периодом";

/**
 * Дисклеймер оффера «Льготный период» со вкладки «Дисклеймер».
 * Первая строка отделена: для digital-баннеров её убирают.
 * В таблице последняя форма — «изменен», так и стоит в исходнике.
 */
export const DISCLAIMER_ENTITY = "ООО «ОЗОН БАНК»";

export const DISCLAIMER_WARNING = "ОЦЕНИВАЙТЕ СВОИ ФИНАНСОВЫЕ ВОЗМОЖНОСТИ И РИСКИ.";

export const DISCLAIMER_BODY = "Льготный период до 140 дней предоставляется Заемщику на покупки товаров на Ozon при наличии соответствующей информационной плашки и при выполнении Заемщиком условий, определенных в Общих условиях потребительского кредита «Кредитная Ozon Карта». Потребительский кредит «Кредитная Ozon Карта» предоставляет ООО «ОЗОН Банк». Информация действительна на 01.08.2026 и может быть изменен.";

export const DISCLAIMER = [DISCLAIMER_ENTITY, DISCLAIMER_WARNING, DISCLAIMER_BODY].join("\n");

/** Вкладка «Дисклеймер»: предупреждающая набивка занимает не меньше 5% площади кадра. */
export const DISCLAIMER_MIN_AREA = 0.05;

/** Вкладка «Дисклеймер»: возрастная отметка. Координаты в таблице не заданы. */
export const AGE_MARK = "18+";

/**
 * Дисклеймер, строка «Реклама…» и 18+ на синем фоне.
 * Брендбук, «Логотип → Цвет»: белый — на тёмном и ярком фоне.
 */
export const LEGAL_INK = "#FFFFFF";

/** Брендбук, «Типографика → Начертания»: GT Eesti Pro Display, Bold / Regular / Light. */
export const BRAND_FONT_FAMILY = "GT Eesti Pro Display";

/**
 * Брендбук, стр. «Цвет → Ozon Банк»: заливка свотчей.
 * Primary синий — основной цвет большинства макетов.
 */
export const BRAND_COLORS = {
  blueDark: "#001EBE",
  blue: "#005AFF",
  blueLight: "#3C82FF",
  blueSoft: "#8CB4FF",
  blueCalm: "#D7E6FF",
  magentaDark: "#CD0064",
  magenta: "#FF0078",
  magentaLight: "#FF4696",
  magentaSoft: "#FF7DB4",
  magentaCalm: "#FFBED7",
  greenDark: "#64D200",
  green: "#9BF050",
  greenLight: "#AFFA6D",
  greenSoft: "#C3FF7D",
  greenCalm: "#D7FFAF",
} as const;

const BOLD_PHRASES = [
  "ООО «ОЗОН БАНК»",
  "ООО «ОЗОН Банк»",
  "140 дней",
  "01.08.2026",
  "Ozon",
];

export function disclaimerText(channel: Channel): string {
  if (channel === "digital") return [DISCLAIMER_WARNING, DISCLAIMER_BODY].join("\n");
  return DISCLAIMER;
}

export function normalizeLegal(value: string): string {
  return value
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .trim();
}

export function disclaimerMatches(actual: string, channel?: Channel): boolean {
  const expected = channel === "digital" ? disclaimerText("digital") : DISCLAIMER;
  return normalizeLegal(actual) === normalizeLegal(expected);
}

/** Вкладка «Дисклеймер»: сроки, сайт и банк в предупреждающей набивке выделяются жирным. */
export function legalBoldRanges(text: string): Array<{ start: number; end: number }> {
  const ranges: Array<{ start: number; end: number }> = [];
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
  const merged: Array<{ start: number; end: number }> = [];
  for (const range of ranges) {
    const last = merged[merged.length - 1];
    if (last && range.start <= last.end) last.end = Math.max(last.end, range.end);
    else merged.push({ start: range.start, end: range.end });
  }
  return merged;
}
