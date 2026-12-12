import { loadBrandFonts, uiFont } from "./fonts";
import { focusContractorMasters } from "./masters";

/** Черновик только если в файле нет KV_Trail и KV_Trail1. Это не продакшен-мастер. */
export async function useContractorMasters(): Promise<string> {
  return focusContractorMasters(createFallback);
}

async function createFallback(): Promise<void> {
  await loadBrandFonts();

  const frame = figma.createFrame();
  frame.name = "Черновик — не KV_Trail";
  frame.resize(960, 540);
  frame.clipsContent = true;
  frame.fills = [{ type: "SOLID", color: { r: 0.91, g: 0.92, b: 0.94 } }];
  frame.setPluginData("fallback", "1");

  const note = figma.createText();
  note.name = "note";
  note.fontName = uiFont("Regular");
  note.fontSize = 28;
  note.characters = "Это не мастер.\nОткройте файл «Исходники для подрядчиков»\nи выделите KV_Trail и KV_Trail1.";
  note.fills = [{ type: "SOLID", color: { r: 0.12, g: 0.14, b: 0.18 } }];
  note.textAlignHorizontal = "LEFT";
  note.lineHeight = { unit: "PERCENT", value: 120 };
  note.textAutoResize = "HEIGHT";
  note.resize(820, note.height);
  frame.appendChild(note);
  note.x = 64;
  note.y = 180;

  const center = figma.viewport.center;
  frame.x = Math.round(center.x - 480);
  frame.y = Math.round(center.y - 270);
  figma.currentPage.selection = [frame];
  figma.viewport.scrollAndZoomIntoView([frame]);
}
