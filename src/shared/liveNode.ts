/**
 * Слой, у которого нельзя читать rotation и relativeTransform.
 * Пустой id, lookup null, removed или клон прошлого кадра (packed) — Figma иначе
 * отвечает «in get_rotation: The node with id … does not exist» и обрывает сборку.
 */
export function skipMissingNode(
  id: string | null | undefined,
  found: { removed?: boolean; packed?: boolean } | null | undefined,
): boolean {
  if (id == null || id.trim() === "") return true;
  if (found == null) return true;
  if (found.removed === true) return true;
  if (found.packed === true) return true;
  return false;
}

/** Оставляет id, которые ещё находятся. Снятый id пропускается, остальные слои остаются. */
export function keepLiveIds<T extends { removed?: boolean; packed?: boolean }>(
  ids: readonly string[],
  resolved: ReadonlyMap<string, T | null | undefined>,
): string[] {
  const kept: string[] = [];
  for (const id of ids) {
    if (skipMissingNode(id, resolved.get(id) ?? null)) continue;
    kept.push(id);
  }
  return kept;
}
