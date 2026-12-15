import { describeThrown, readAiSettings, withSavedApiKey } from "./shared/ai";
import { skipMissingNode } from "./shared/liveNode";
import { fetchGemini } from "./plugin/geminiHttp";
import { parseFormats } from "./shared/formats";
import { chooseContractorMasters, contractorMasterKind, isLayoutDiagram, masterPageNote } from "./shared/masters";
import type { MasterInfo, PluginToUi, UiToPlugin } from "./shared/messages";
import { settleImage } from "./plugin/bridge";
import { cancelGeneration, generatePack } from "./plugin/generate";
import { findContractorMasters, pageOf } from "./plugin/masters";
import { collectGeometry } from "./plugin/geometryReport";
import { auditPack, setGuidesVisible } from "./plugin/qa";
import { describeMaster, describeSelection } from "./plugin/slots";
import { useContractorMasters } from "./plugin/template";

let running = false;
let documentMasters: MasterInfo[] | null = null;

figma.showUI(__html__, { width: 400, height: 780, themeColors: true });
void boot();

figma.on("selectionchange", () => {
  publishMasters();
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
  publishMasters();
  void scanDocumentMasters();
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
        const saved = readAiSettings(await figma.clientStorage.getAsync("ai-settings"));
        const ai = withSavedApiKey(message.ai, saved);
        await figma.clientStorage.setAsync("ai-settings", ai);
        const result = await generatePack({ ...message, ai });
        post({ type: "generated", count: result.count, warnings: result.warnings, notes: result.notes, painted: result.painted, source: result.source, playback: result.playback });
        const qa = await auditPack();
        post({ type: "qa", issues: qa.issues, frames: qa.frames });
        const from = result.source ? `${result.source} ` : "";
        const note = result.painted > 0 ? ` Фонов дорисовано: ${result.painted}.` : "";
        const head = `${from}Собрано кадров: ${result.count}.${note}`;
        figma.notify(result.gesture ? `${head} ${result.gesture}` : head);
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
    if (message.type === "gemini-fetch") {
      const id = message.id;
      const apiKey = message.settings.apiKey;
      try {
        const image = await fetchGemini(message.settings, message.prompt, message.ratio, message.imageBase64);
        post({ type: "gemini-image", id, data: image.data, mime: image.mime });
      } catch (error) {
        post({ type: "gemini-image", id, error: hideKey(describeThrown(error), apiKey) });
      }
      return;
    }
    if (message.type === "cancel") {
      cancelGeneration();
      return;
    }
    if (message.type === "save-ai") {
      // Пустое поле ключа (или ключ, который сейчас перепечатывают) не стирает сохранённый.
      const saved = readAiSettings(await figma.clientStorage.getAsync("ai-settings"));
      await figma.clientStorage.setAsync("ai-settings", withSavedApiKey(readAiSettings(message.ai), saved));
      return;
    }
    if (message.type === "audit") {
      const qa = await auditPack();
      post({ type: "qa", issues: qa.issues, frames: qa.frames });
      return;
    }
    if (message.type === "geometry") {
      const report = await collectGeometry();
      post({ type: "geometry", json: JSON.stringify(report) });
      return;
    }
    if (message.type === "template") {
      const note = await useContractorMasters();
      figma.notify(note);
      post({ type: "log", text: note });
      publishMasters();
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
  if (!node || skipMissingNode(nodeId, { removed: node.removed })) return;
  if (node.type === "DOCUMENT" || node.type === "PAGE") return;
  let parent: BaseNode | null = node.parent;
  while (parent && parent.type !== "PAGE") parent = parent.parent;
  if (parent?.type === "PAGE") await figma.setCurrentPageAsync(parent);
  figma.currentPage.selection = [node];
  figma.viewport.scrollAndZoomIntoView([node]);
}

function publishMasters(): void {
  const selected = describeSelection();
  if (selected.some((item) => isLayoutDiagram(item.name))) {
    post({ type: "selection", masters: selected, scope: "selection" });
    return;
  }
  const picked = selected.filter((item) => contractorMasterKind(item.name));
  if (documentMasters === null && picked.length === 0) {
    post({ type: "selection", masters: [], scope: "pending" });
    return;
  }
  const chosen = chooseContractorMasters(
    [...picked, ...(documentMasters ?? [])],
    picked.length > 0 ? new Set(picked) : undefined,
  );
  if (chosen.length === 0) {
    post({ type: "selection", masters: [], scope: "missing" });
    return;
  }
  const scope = picked.length > 0 ? "selection" : "document";
  const origin = masterPageNote(chosen, figma.currentPage.name) ?? undefined;
  post(origin ? { type: "selection", masters: chosen, scope, origin } : { type: "selection", masters: chosen, scope });
}

async function scanDocumentMasters(): Promise<void> {
  try {
    const nodes = await findContractorMasters();
    documentMasters = nodes.map((node) => describeMaster(node, pageOf(node)?.name));
    publishMasters();
  } catch (error) {
    const text = error instanceof Error ? error.message : String(error);
    post({ type: "error", message: text });
  }
}

function post(message: PluginToUi): void {
  figma.ui.postMessage(message);
}

function hideKey(text: string, apiKey: string): string {
  const secret = apiKey.trim();
  const clean = secret ? text.split(secret).join("…") : text;
  return clean.replace(/\s+/g, " ").slice(0, 240);
}
