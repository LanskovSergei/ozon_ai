/** Мастера из файла «Исходники для подрядчиков». Слайды 16:9 — схема сетки, не реклама. */

export const SELECT_MASTERS_COPY =
  "Откройте файл «Исходники для подрядчиков» и выделите KV_Trail и KV_Trail1. Слайды «Slide 16:9» — схема сетки, их выделять не нужно.";

const FALLBACK_NAMES = new Set([
  "мастер — кредитная карта",
  "черновик — не kv_trail",
]);

function normalize(name: string): string {
  return name.trim().toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ");
}

/** Слайды дизайн-системы: «Slide 16:9 - 78», «86», «87». */
export function isLayoutDiagram(name: string): boolean {
  return normalize(name).startsWith("slide 16:9");
}

export function diagramRefusal(name: string): string {
  return `«${name}» — это схема сетки, а не мастер. Выделите KV_Trail или KV_Trail1.`;
}

/** Горизонтальный KV_Trail или вертикальный KV_Trail1. KV_Trail1 проверяется первым. */
export function contractorMasterKind(name: string): "horizontal" | "vertical" | null {
  const normalized = normalize(name);
  if (normalized === "kv_trail1" || normalized.startsWith("kv_trail1 ") || normalized.startsWith("kv_trail1_")) {
    return "vertical";
  }
  if (normalized === "kv_trail" || normalized.startsWith("kv_trail ") || normalized.startsWith("kv_trail_")) {
    return "horizontal";
  }
  return null;
}

export function isFallbackMasterName(name: string): boolean {
  return FALLBACK_NAMES.has(normalize(name));
}

export interface NamedFrame {
  name: string;
  width: number;
  height: number;
}

function masterScore(node: NamedFrame): number {
  const kind = contractorMasterKind(node.name);
  const exact = kind === "vertical" ? "kv_trail1" : "kv_trail";
  const bonus = normalize(node.name) === exact ? 1e12 : 0;
  return bonus + Math.max(0, node.width) * Math.max(0, node.height);
}

/**
 * По одному кадру на ориентацию.
 * Если передан набор выделенных узлов, он побеждает другой кадр того же имени.
 */
export function chooseContractorMasters<T extends NamedFrame>(nodes: T[], preferred?: ReadonlySet<T>): T[] {
  const best = new Map<"horizontal" | "vertical", T>();
  for (const node of nodes) {
    const kind = contractorMasterKind(node.name);
    if (!kind) continue;
    const current = best.get(kind);
    if (!current || preferMaster(node, current, preferred)) best.set(kind, node);
  }
  const ordered: T[] = [];
  const horizontal = best.get("horizontal");
  const vertical = best.get("vertical");
  if (horizontal) ordered.push(horizontal);
  if (vertical) ordered.push(vertical);
  return ordered;
}

function preferMaster<T extends NamedFrame>(candidate: T, current: T, preferred?: ReadonlySet<T>): boolean {
  const candidatePick = preferred?.has(candidate) ? 1 : 0;
  const currentPick = preferred?.has(current) ? 1 : 0;
  if (candidatePick !== currentPick) return candidatePick > currentPick;
  return masterScore(candidate) > masterScore(current);
}
