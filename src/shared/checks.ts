export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function outsideSafe(box: Box, frame: { w: number; h: number }, inset: number, tolerance = 1): boolean {
  return (
    box.x < inset - tolerance ||
    box.y < inset - tolerance ||
    box.x + box.w > frame.w - inset + tolerance ||
    box.y + box.h > frame.h - inset + tolerance
  );
}

export function readingOrderIssues(sizes: { headline?: number; subhead?: number; disclaimer?: number }): string[] {
  const issues: string[] = [];
  const { headline, subhead, disclaimer } = sizes;
  if (headline != null && subhead != null && headline <= subhead) {
    issues.push("Заголовок должен быть крупнее подзаголовка");
  }
  if (subhead != null && disclaimer != null && subhead <= disclaimer) {
    issues.push("Подзаголовок должен быть крупнее дисклеймера");
  }
  if (headline != null && disclaimer != null && headline <= disclaimer) {
    issues.push("Заголовок должен быть крупнее дисклеймера");
  }
  return issues;
}

export function overlapRatio(a: Box, b: Box): number {
  const width = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const height = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const area = a.w * a.h;
  if (area <= 0) return 0;
  return (width * height) / area;
}

const PLACEHOLDER = /lorem|ipsum|\bxxx+\b|todo|placeholder|ваш текст|текст заголовка/i;

export function proofIssues(text: string): string[] {
  const issues: string[] = [];
  if (PLACEHOLDER.test(text)) issues.push("В тексте заглушка");
  if (/[ \t]{2,}/.test(text)) issues.push("В тексте двойной пробел");
  return issues;
}

export function offerMissing(text: string): boolean {
  return !/льгот/i.test(text) && !/140/.test(text);
}
