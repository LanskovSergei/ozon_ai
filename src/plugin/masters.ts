import {
  chooseContractorMasters,
  contractorMasterKind,
  DOCUMENT_MASTER_SOURCE,
  diagramRefusal,
  isFallbackMasterName,
  isLayoutDiagram,
  masterPageNote,
} from "../shared/masters";
import { isMasterNode } from "./slots";

export type MasterNode = FrameNode | ComponentNode | InstanceNode;

export async function findContractorMasters(): Promise<MasterNode[]> {
  const found: MasterNode[] = [];
  for (const page of figma.root.children) {
    if (page.type !== "PAGE") continue;
    await page.loadAsync();
    const nodes = page.findAll((child) => isMasterNode(child)) as MasterNode[];
    for (const node of nodes) {
      if (node.removed || isPreviousPackNode(node)) continue;
      if (contractorMasterKind(node.name)) found.push(node);
    }
  }
  return chooseContractorMasters(found);
}

export async function resolveMasters(selected: MasterNode[]): Promise<{ masters: MasterNode[]; source: string }> {
  const diagram = selected.find((node) => isLayoutDiagram(node.name));
  if (diagram) throw new Error(diagramRefusal(diagram.name));

  const usable = selected.filter((node) => node.getPluginData("fallback") !== "1" && !isFallbackMasterName(node.name));
  const picked = usable.filter((node) => contractorMasterKind(node.name));
  const fromFile = await findContractorMasters();
  const masters = chooseContractorMasters([...picked, ...fromFile], picked.length > 0 ? new Set(picked) : undefined);
  if (masters.length === 0) return { masters: [], source: "" };

  const pageNote = masterPageNote(
    masters.map((node) => ({ name: node.name, page: pageOf(node)?.name })),
    figma.currentPage.name,
  );
  const source = pageNote ?? (picked.length === 0 ? DOCUMENT_MASTER_SOURCE : "");
  return { masters, source };
}

/**
 * Клон прошлой сборки: кадр ролика или ресайза с plugin data `pack`, либо узел уже снят.
 * Такой KV_Trail1 нельзя держать как мастер — clearPack снимет его, и чтение rotation оборвёт сборку.
 */
export function isPreviousPackNode(node: BaseNode): boolean {
  let current: BaseNode | null = node;
  while (current && current.type !== "PAGE" && current.type !== "DOCUMENT") {
    if (current.removed) return true;
    if ("getPluginData" in current && (current as SceneNode).getPluginData("pack")) return true;
    current = current.parent;
  }
  return false;
}

export function pageOf(node: BaseNode): PageNode | null {
  let parent: BaseNode | null = node.parent;
  while (parent && parent.type !== "PAGE") parent = parent.parent;
  return parent && parent.type === "PAGE" ? parent : null;
}

/** Если KV_Trail / KV_Trail1 уже в файле, выделяет их. Иначе кладёт подписанный черновик. */
export async function focusContractorMasters(drawFallback: () => Promise<void>): Promise<string> {
  const found = await findContractorMasters();
  if (found.length === 0) {
    await drawFallback();
    return "В файле нет KV_Trail и KV_Trail1. На холст положен черновик — это не продакшен-мастер. Откройте «Исходники для подрядчиков» и выделите эти фреймы.";
  }
  const home = pageOf(found[0]);
  if (!home) {
    return "KV_Trail найден, но не лежит на странице. Выделите фрейм вручную.";
  }
  await figma.setCurrentPageAsync(home);
  const here = found.filter((node) => pageOf(node) === home);
  figma.currentPage.selection = here;
  figma.viewport.scrollAndZoomIntoView(here);
  const names = here.map((node) => node.name).join(" и ");
  const missing = found.length - here.length;
  const extra = missing > 0 ? " Второй мастер лежит на другой странице." : "";
  return `В файле есть ${names}. Черновик не создан — выделены эти мастера.${extra}`;
}
