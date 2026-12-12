import type { Role } from "./roles";

export type Aspect = "landscape" | "portrait" | "square" | "strip" | "skyscraper";

export interface RelBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function aspectOf(width: number, height: number): Aspect {
  const ratio = width / height;
  if (height <= 120 || (height <= 250 && ratio >= 4)) return "strip";
  if (ratio <= 0.45) return "skyscraper";
  if (ratio >= 1.2) return "landscape";
  if (ratio <= 0.85) return "portrait";
  return "square";
}

const RECIPES: Record<Aspect, Partial<Record<Role, RelBox>>> = {
  landscape: {
    logo: { x: 0, y: 0, w: 0.2, h: 0.12 },
    headline: { x: 0, y: 0.14, w: 0.52, h: 0.34 },
    subhead: { x: 0, y: 0.5, w: 0.5, h: 0.16 },
    cta: { x: 0, y: 0.68, w: 0.3, h: 0.1 },
    visual: { x: 0.56, y: 0, w: 0.44, h: 0.78 },
    disclaimer: { x: 0, y: 0.8, w: 1, h: 0.2 },
  },
  portrait: {
    logo: { x: 0, y: 0, w: 0.42, h: 0.08 },
    headline: { x: 0, y: 0.09, w: 1, h: 0.16 },
    subhead: { x: 0, y: 0.26, w: 1, h: 0.08 },
    visual: { x: 0.08, y: 0.35, w: 0.84, h: 0.38 },
    cta: { x: 0.2, y: 0.74, w: 0.6, h: 0.06 },
    disclaimer: { x: 0, y: 0.82, w: 1, h: 0.18 },
  },
  square: {
    logo: { x: 0, y: 0, w: 0.36, h: 0.1 },
    headline: { x: 0, y: 0.12, w: 0.54, h: 0.28 },
    subhead: { x: 0, y: 0.42, w: 0.52, h: 0.14 },
    cta: { x: 0, y: 0.58, w: 0.4, h: 0.1 },
    visual: { x: 0.58, y: 0.1, w: 0.42, h: 0.58 },
    disclaimer: { x: 0, y: 0.78, w: 1, h: 0.22 },
  },
  strip: {
    logo: { x: 0, y: 0, w: 0.14, h: 0.6 },
    headline: { x: 0.16, y: 0, w: 0.5, h: 0.34 },
    subhead: { x: 0.16, y: 0.36, w: 0.5, h: 0.24 },
    visual: { x: 0.68, y: 0, w: 0.32, h: 0.6 },
    disclaimer: { x: 0, y: 0.64, w: 1, h: 0.36 },
  },
  skyscraper: {
    logo: { x: 0.08, y: 0, w: 0.84, h: 0.07 },
    headline: { x: 0.04, y: 0.09, w: 0.92, h: 0.16 },
    subhead: { x: 0.04, y: 0.26, w: 0.92, h: 0.09 },
    visual: { x: 0.06, y: 0.37, w: 0.88, h: 0.32 },
    cta: { x: 0.1, y: 0.71, w: 0.8, h: 0.07 },
    disclaimer: { x: 0.02, y: 0.8, w: 0.96, h: 0.2 },
  },
};

export function layoutBoxes(aspect: Aspect, legal: boolean): Partial<Record<Role, RelBox>> {
  const source = RECIPES[aspect];
  const boxes: Partial<Record<Role, RelBox>> = {};
  for (const role of Object.keys(source) as Role[]) {
    const box = source[role];
    if (!box) continue;
    if (!legal && role === "disclaimer") continue;
    boxes[role] = { ...box };
  }
  return boxes;
}

export function safeBounds(width: number, height: number, inset: number): RelBox {
  const safe = Math.max(0, Math.min(inset, Math.floor(width / 4), Math.floor(height / 4)));
  return {
    x: safe,
    y: safe,
    w: Math.max(1, width - safe * 2),
    h: Math.max(1, height - safe * 2),
  };
}

export function placeBox(safe: RelBox, rel: RelBox): RelBox {
  return {
    x: safe.x + rel.x * safe.w,
    y: safe.y + rel.y * safe.h,
    w: Math.max(1, rel.w * safe.w),
    h: Math.max(1, rel.h * safe.h),
  };
}

export interface TypeLimit {
  min: number;
  max: number;
}

export function typeLimits(shortSide: number): Record<"headline" | "subhead" | "cta" | "disclaimer", TypeLimit> {
  const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
  return {
    headline: {
      max: Math.round(clamp(shortSide * 0.12, 14, 280)),
      min: Math.round(clamp(shortSide * 0.045, 10, 64)),
    },
    subhead: {
      max: Math.round(clamp(shortSide * 0.06, 11, 120)),
      min: Math.round(clamp(shortSide * 0.028, 8, 40)),
    },
    cta: {
      max: Math.round(clamp(shortSide * 0.045, 11, 72)),
      min: Math.round(clamp(shortSide * 0.025, 9, 28)),
    },
    disclaimer: {
      max: Math.round(clamp(shortSide * 0.032, 8, 42)),
      min: Math.round(clamp(shortSide * 0.016, 6, 18)),
    },
  };
}
