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

export function roleFromName(name: string): Role | null {
  const normalized = name.trim().toLowerCase().replace(/ё/g, "е");
  const token = normalized.split(/[\s/_|#.:-]+/)[0] ?? normalized;
  for (const role of ROLES) {
    if (ALIASES[role].some((alias) => alias === normalized || alias === token)) return role;
  }
  return null;
}

/** Слоты, которые обязаны оставаться в охранном поле. Визуал и фон могут кроиться. */
export const SAFE_ROLES: Role[] = ["logo", "headline", "subhead", "cta", "disclaimer"];

export const CONTENT_ROLES: Role[] = ["logo", "headline", "subhead", "visual", "cta"];
