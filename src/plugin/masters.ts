import {
  chooseContractorMasters,
  contractorMasterKind,
  diagramRefusal,
  isFallbackMasterName,
  isLayoutDiagram,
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
      if (contractorMasterKind(node.name)) found.push(node);
    }
  }
  return chooseContractorMasters(found);
}

export async function resolveMasters(selected: MasterNode[]): Promise<{ masters: MasterNode[]; notes: string[] }> {
  const notes: string[] = [];
  const diagram = selected.find((node) => isLayoutDiagram(node.name));
  if (diagram) throw new Error(diagramRefusal(diagram.name));

  const usable = selected.filter((node) => node.getPluginData("fallback") !== "1" && !isFallbackMasterName(node.name));
  const picked = usable.filter((node) => contractorMasterKind(node.name));
  if (picked.length > 0) {
    const fromFile = await findContractorMasters();
    const masters = chooseContractorMasters([...picked, ...fromFile], new Set(picked));
    const extras = usable.filter((node) => !contractorMasterKind(node.name));
    const added = masters.filter((node) => !picked.includes(node));
    if (added.length > 0) {
      notes.push(`Из файла добавлены мастера: ${added.map((node) => node.name).join(", ")}.`);
    }
    return { masters: [...masters, ...extras], notes };
  }
  if (usable.length > 0) {
    notes.push("Для оффера «до 140 дней» выделите KV_Trail и KV_Trail1 из файла «Исходники для подрядчиков». Слайды «Slide 16:9» — схема сетки, не мастер.");
    return { masters: usable, notes };
  }
  const fromFile = await findContractorMasters();
  if (fromFile.length > 0) {
    notes.push("Черновик не используется: сборка идёт с KV_Trail и KV_Trail1 из файла.");
    return { masters: fromFile, notes };
  }
  if (selected.length > 0) {
    notes.push("Это черновик, не мастер из «Исходники для подрядчиков». Откройте файл и выделите KV_Trail и KV_Trail1.");
    return { masters: selected, notes };
  }
  return { masters: [], notes };
}

function pageOf(node: BaseNode): PageNode | null {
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
