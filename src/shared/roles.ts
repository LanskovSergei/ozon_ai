export const ROLES = [
  "bg",
  "logo",
  "headline",
  "subhead",
  "visual",
  "cta",
  "disclaimer",
] as const;

export type Role = (typeof ROLES)[number];

export const ROLE_LABEL: Record<Role, string> = {
  bg: "Фон",
  logo: "Логотип",
  headline: "Заголовок",
  subhead: "Подзаголовок",
  visual: "Визуал",
  cta: "Кнопка",
  disclaimer: "Дисклеймер",
};

const ALIASES: Record<Role, string[]> = {
  bg: ["bg", "background", "фон", "задник"],
  logo: ["logo", "лого", "логотип"],
  headline: ["headline", "title", "заголовок", "h1"],
  subhead: ["subhead", "subtitle", "подзаголовок", "оффер", "offer", "подзаг"],
  visual: ["visual", "keyvisual", "kv", "визуал", "продукт", "product", "иллюстрация"],
  cta: ["cta", "button", "кнопка", "btn"],
  disclaimer: ["disclaimer", "legal", "дисклеймер", "дискл", "юридический"],
};

const PHRASES: Array<[Role, string]> = [
  ["headline", "кредитная карта"],
  ["logo", "ozon_bank_line"],
  ["logo", "ozon bank line"],
  ["logo", "ic_m_multicolor_heart_filled"],
];

function normalize(name: string): string {
  return name.trim().toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ");
}

/**
 * Сплющенный оффер «140 1» и группа KV с ним.
 * Цифры нарисованы в картинке, их нельзя отдавать в перерисовку.
 */
export function isProtectedVisual(name: string): boolean {
  const normalized = normalize(name);
  if (normalized === "kv" || /^kv[\s._-]/.test(normalized)) return true;
  return /^140[\s._-]*1(?:\.[a-z0-9]+)?$/.test(normalized);
}

export function roleFromName(name: string): Role | null {
  const normalized = normalize(name);
  if (!normalized) return null;
  if (isProtectedVisual(normalized)) return "visual";
  for (const [role, phrase] of PHRASES) {
    if (normalized === phrase || normalized.startsWith(`${phrase} `) || normalized.startsWith(`${phrase}_`)) {
      return role;
    }
  }
  const token = normalized.split(/[\s/_|#.:-]+/)[0] ?? normalized;
  for (const role of ROLES) {
    if (ALIASES[role].some((alias) => alias === normalized || alias === token)) return role;
  }
  return null;
}

export interface RoleBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Имя слоя, а для безымянного прямоугольника во весь кадр — фон. */
export function roleOf(
  name: string,
  box: RoleBox | null,
  frame: { w: number; h: number } | null,
  type?: string,
  hasImage?: boolean,
): Role | null {
  const named = roleFromName(name);
  if (named) return named;
  if (!box || !frame || frame.w <= 0 || frame.h <= 0) return null;
  if (type === "TEXT" || hasImage) return null;
  const full = box.x <= frame.w * 0.03
    && box.y <= frame.h * 0.03
    && box.x + box.w >= frame.w * 0.97
    && box.y + box.h >= frame.h * 0.97;
  return full ? "bg" : null;
}

/** Слоты, которые обязаны оставаться в охранном поле. Визуал и фон могут кроиться. */
export const SAFE_ROLES: Role[] = ["logo", "headline", "subhead", "cta", "disclaimer"];

export const CONTENT_ROLES: Role[] = ["logo", "headline", "subhead", "visual", "cta"];
