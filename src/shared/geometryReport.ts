/** Узел для отчёта о геометрии. Координаты — от левого верхнего угла кадра. */
export interface GeomNode {
  name: string;
  type: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rot?: number;
  vis?: boolean;
  clips?: boolean;
  render?: [number, number, number, number] | null;
  fill?: string;
  font?: string;
  size?: number;
  lh?: string;
  chars?: number;
  lines?: number;
  textH?: number;
  glyph?: number;
  children?: GeomNode[];
}

export interface GeomFrame {
  id?: string;
  name: string;
  w: number;
  h: number;
  rot?: number;
  clips?: boolean;
  layers: GeomNode[];
}

export interface GeometryReport {
  masters: GeomFrame[];
  frames: GeomFrame[];
  truncated?: string;
}

const KEEP = /logo|headline|subhead|cta|disclaimer|age|visual|kv|card|до|монет/i;

function trim(nodes: GeomNode[], depth: number): GeomNode[] {
  return nodes.map((node) => {
    if (!node.children || node.children.length === 0) return node;
    if (depth <= 0 && !KEEP.test(node.name)) {
      const { children, ...rest } = node;
      return { ...rest, children: [{ name: `…${children.length}`, type: "omitted", x: 0, y: 0, w: 0, h: 0 }] };
    }
    return { ...node, children: trim(node.children, depth - 1) };
  });
}

/** Собирает компактный JSON. Глубже лимита декоративные ветки заменяются пометкой. */
export function buildGeometryReport(input: { masters: GeomFrame[]; frames: GeomFrame[] }): GeometryReport {
  const full: GeometryReport = { masters: input.masters, frames: input.frames };
  if (JSON.stringify(full).length <= 52000) return full;
  const cut: GeometryReport = {
    masters: input.masters.map((frame) => ({ ...frame, layers: trim(frame.layers, 2) })),
    frames: input.frames.map((frame) => ({ ...frame, layers: trim(frame.layers, 2) })),
    truncated: "Глубокие декоративные слои опущены, чтобы отчёт влез в чат",
  };
  return cut;
}
