import { readAiSettings } from "./shared/ai";
import { parseFormats } from "./shared/formats";
import type { PluginToUi, UiToPlugin } from "./shared/messages";
import { settleImage } from "./plugin/bridge";
import { cancelGeneration, generatePack } from "./plugin/generate";
import { auditPack, setGuidesVisible } from "./plugin/qa";
import { describeSelection } from "./plugin/slots";
import { useContractorMasters } from "./plugin/template";

figma.showUI(__html__, { width: 400, height: 780, themeColors: true });
void boot();

let running = false;

figma.on("selectionchange", () => {
  post({ type: "selection", masters: describeSelection() });
});

figma.ui.onmessage = (message: UiToPlugin) => {
  void handle(message);
};

async function boot(): Promise<void> {
  const saved = await figma.clientStorage.getAsync("formats");
  let formats = null;
  if (saved) {
    try {
      formats = parseFormats(saved);
    } catch {
      formats = null;
    }
  }
  const ai = readAiSettings(await figma.clientStorage.getAsync("ai-settings"));
  post({ type: "init", formats, ai });
  post({ type: "selection", masters: describeSelection() });
}

async function handle(message: UiToPlugin): Promise<void> {
  try {
    if (message.type === "generate") {
      if (running) {
        post({ type: "error", message: "Сборка уже идёт. Нажмите «Стоп», чтобы прервать." });
        return;
      }
      running = true;
      try {
        await figma.clientStorage.setAsync("ai-settings", message.ai);
        const result = await generatePack(message);
        post({ type: "generated", count: result.count, warnings: result.warnings, painted: result.painted });
        const qa = await auditPack();
        post({ type: "qa", issues: qa.issues, frames: qa.frames });
        const note = result.painted > 0 ? ` Фонов дорисовано: ${result.painted}.` : "";
        figma.notify(`Собрано кадров: ${result.count}.${note}`);
      } finally {
        running = false;
        post({ type: "done" });
      }
      return;
    }
    if (message.type === "gen-result") {
      settleImage(message.id, message.error, message.bytes);
      return;
    }
    if (message.type === "cancel") {
      cancelGeneration();
      return;
    }
    if (message.type === "save-ai") {
      await figma.clientStorage.setAsync("ai-settings", message.ai);
      return;
    }
    if (message.type === "audit") {
      const qa = await auditPack();
      post({ type: "qa", issues: qa.issues, frames: qa.frames });
      return;
    }
    if (message.type === "template") {
      const note = await useContractorMasters();
      figma.notify(note);
      post({ type: "log", text: note });
      post({ type: "selection", masters: describeSelection() });
      return;
    }
    if (message.type === "save-formats") {
      const formats = parseFormats(message.formats);
      await figma.clientStorage.setAsync("formats", formats);
      post({ type: "init", formats });
      return;
    }
    if (message.type === "reset-formats") {
      await figma.clientStorage.deleteAsync("formats");
      post({ type: "init", formats: null });
      return;
    }
    if (message.type === "guides") {
      await setGuidesVisible(message.visible);
      return;
    }
    if (message.type === "focus") {
      await focusNode(message.nodeId);
    }
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    post({ type: "error", message: text });
    figma.notify(text, { error: true });
  }
}

async function focusNode(nodeId: string): Promise<void> {
  if (!nodeId) return;
  const node = await figma.getNodeByIdAsync(nodeId);
  if (!node || node.type === "DOCUMENT" || node.type === "PAGE") return;
  let parent: BaseNode | null = node.parent;
  while (parent && parent.type !== "PAGE") parent = parent.parent;
  if (parent?.type === "PAGE") await figma.setCurrentPageAsync(parent);
  figma.currentPage.selection = [node];
  figma.viewport.scrollAndZoomIntoView([node]);
}

function post(message: PluginToUi): void {
  figma.ui.postMessage(message);
}
