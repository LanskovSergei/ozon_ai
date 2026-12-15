import { AI_SETTINGS_REV, baseUrlFieldValue, DEFAULT_AI, readFilmGenerator, type AiSettings, type FilmGenerator, type GeminiApiMode, type ImageSize, type OutpaintAnchor } from "../shared/ai";
import { filmProgressText } from "../shared/aiFilm";
import { AGE_MARK, DISCLAIMER, disclaimerText, OFFER_TITLE } from "../shared/brand";
import { parseFormats, STARTER_FORMATS } from "../shared/formats";
import { buildManifest, deliveryTree } from "../shared/naming";
import { diagramRefusal, isLayoutDiagram, NO_CONTRACTOR_MASTERS, SELECT_MASTERS_COPY, selectionBlockReason, type MasterLookup } from "../shared/masters";
import { ROLE_LABEL } from "../shared/roles";
import type { Channel, DisclaimerMode, FormatSpec } from "../shared/types";
import type { MasterInfo, PluginToUi, QaIssue, UiToPlugin } from "../shared/messages";
import { generateStill, outpaintImage, settleGeminiFetch } from "./gemini";

const GROUPS: { channel: Channel; title: string; meta: string }[] = [
  { channel: "ooh", title: "OOH · статика", meta: "TIFF и JPG-превью, лист «ТТ_Статика»" },
  { channel: "dooh", title: "DOOH · цифра", meta: "кадр под MP4; Play на таймлайне Motion держит длительность" },
  { channel: "digital", title: "Digital", meta: "папка подрядчика, без первой строки дисклеймера" },
  { channel: "ai", title: "AI-ролик", meta: "5 с из макета Master_KK-140day на «Ресайзы»: Play на таймлайне Motion. Генерация по умолчанию выключена" },
];

const NEED_FORMATS = "Включите хотя бы один формат на вкладке «Форматы».";

let formats: FormatSpec[] = STARTER_FORMATS.map((format) => ({ ...format }));
let selected = new Set(formats.filter((format) => format.defaultOn).map((format) => format.id));
let overrides: Record<string, DisclaimerMode> = {};
let masters: MasterInfo[] = [];
let issues: QaIssue[] = [];
let applyingAi = false;
let busy = false;
let selectionKnown = false;
let scope: MasterLookup = "pending";
let origin = "";
let shownBlock = "";
let shownInfo = "";
let qaRan = false;
let statusCore = "";
let statusTail = "";
let statusWarnings = 0;
let buildProgress = "";

const selection = must<HTMLDivElement>("selection");
const slots = must<HTMLDivElement>("slots");
const formatList = must<HTMLDivElement>("format-list");
const qaList = must<HTMLDivElement>("qa-list");
const tree = must<HTMLPreElement>("tree");
const status = must<HTMLDivElement>("status");
const generate = must<HTMLButtonElement>("generate");
const campaign = must<HTMLInputElement>("campaign");
const contractor = must<HTMLInputElement>("contractor");
const search = must<HTMLInputElement>("search");
const custom = must<HTMLTextAreaElement>("custom");
const guides = must<HTMLInputElement>("guides");
const aiEnabled = must<HTMLInputElement>("ai-enabled");
const aiFilm = must<HTMLInputElement>("ai-film");
const aiSeedance = must<HTMLSelectElement>("ai-seedance");
const aiKey = must<HTMLInputElement>("ai-key");
const aiModel = must<HTMLInputElement>("ai-model");
const aiSize = must<HTMLSelectElement>("ai-size");
const aiAnchor = must<HTMLSelectElement>("ai-anchor");
const aiKeep = must<HTMLInputElement>("ai-keep");
const aiExtra = must<HTMLTextAreaElement>("ai-extra");
const aiMode = must<HTMLSelectElement>("ai-mode");
const aiBase = must<HTMLInputElement>("ai-base");
const logBox = must<HTMLPreElement>("log");
const stop = must<HTMLButtonElement>("stop");

must<HTMLElement>("legal").textContent = `${OFFER_TITLE}\n\n${DISCLAIMER}\n\nDigital, без первой строки:\n${disclaimerText("digital")}\n\nВозрастная отметка: ${AGE_MARK}`;

document.querySelectorAll<HTMLButtonElement>(".tab").forEach((tab) => {
  tab.addEventListener("click", () => showTab(tab.dataset.tab ?? "master"));
});
campaign.addEventListener("input", renderTree);
contractor.addEventListener("input", renderTree);
search.addEventListener("input", applySearch);
generate.addEventListener("click", onGenerate);
stop.addEventListener("click", () => send({ type: "cancel" }));
for (const node of [aiEnabled, aiFilm, aiSeedance, aiKey, aiModel, aiSize, aiAnchor, aiKeep, aiExtra, aiMode, aiBase]) {
  node.addEventListener("change", () => {
    if (!applyingAi) send({ type: "save-ai", ai: readAi() });
  });
}
aiKey.addEventListener("input", () => {
  if (!applyingAi) send({ type: "save-ai", ai: readAi() });
});
must<HTMLButtonElement>("template").addEventListener("click", () => send({ type: "template" }));
must<HTMLButtonElement>("copy").addEventListener("click", copyManifest);
must<HTMLButtonElement>("geometry").addEventListener("click", () => send({ type: "geometry" }));
must<HTMLButtonElement>("apply-formats").addEventListener("click", applyCustom);
must<HTMLButtonElement>("reset-formats").addEventListener("click", () => send({ type: "reset-formats" }));
guides.addEventListener("change", () => send({ type: "guides", visible: guides.checked }));

applyAi(DEFAULT_AI);
renderFormats();
renderSlots();
renderTree();
renderQa();

window.onmessage = (event: MessageEvent) => {
  const message = event.data.pluginMessage as PluginToUi | undefined;
  if (!message) return;
  if (message.type === "init") {
    if (message.ai) applyAi(keepTypedKey(message.ai));
    formats = (message.formats ?? STARTER_FORMATS).map((format) => ({ ...format }));
    selected = new Set(formats.filter((format) => format.defaultOn).map((format) => format.id));
    overrides = {};
    renderFormats();
    renderTree();
    return;
  }
  if (message.type === "selection") {
    selectionKnown = true;
    masters = message.masters;
    scope = message.scope;
    origin = message.origin ?? "";
    renderSlots();
    return;
  }
  if (message.type === "progress") {
    buildProgress = `Сборка ${message.done} из ${message.total}`;
    setStatus(buildProgress);
    return;
  }
  if (message.type === "film-progress") {
    // Пока Nano Banana рисует, статус говорит, что кадры в работе, а не что они «не пришли».
    const film = filmProgressText(message.done, message.total);
    setStatus(buildProgress ? `${buildProgress}. ${film}` : film);
    return;
  }
  if (message.type === "log") {
    logLine(message.text);
    if (/Seedance|Seedream|Recraft|Flux/.test(message.text)) {
      setStatus(message.text, /HTTP |не вставлен|не отправлен|не вызывался|не скачивает/.test(message.text));
    }
    return;
  }
  if (message.type === "generated") {
    if (message.source) logLine(message.source);
    for (const warning of message.warnings) logLine(warning);
    if (message.playback) logLine(message.playback);
    const painted = message.painted > 0 ? ` Фонов дорисовано: ${message.painted}.` : "";
    const notes = (message.notes ?? []).join(" ");
    const note = notes ? ` ${notes}` : "";
    const from = message.source ? `${message.source} ` : "";
    statusWarnings = message.warnings.length;
    statusCore = `${from}Собрано кадров: ${message.count}.${painted}${note}`;
    statusTail = message.playback ? ` ${message.playback}` : "";
    publishPackStatus(statusWarnings);
    return;
  }
  if (message.type === "done") {
    setBusy(false);
    return;
  }
  if (message.type === "gen") {
    void replyImage(message);
    return;
  }
  if (message.type === "gen-still") {
    void replyStill(message);
    return;
  }
  if (message.type === "gemini-image") {
    settleGeminiFetch(message.id, message.error, message.data, message.mime);
    return;
  }
  if (message.type === "geometry") {
    void copyText(message.json, `Отчёт о геометрии скопирован, ${Math.ceil(message.json.length / 1024)} КБ`);
    return;
  }
  if (message.type === "qa") {
    issues = message.issues;
    qaRan = true;
    renderQa();
    publishPackStatus(statusWarnings + issues.filter((item) => !item.text.startsWith("Формат вмещает карточку")).length);
    showTab(issues.length > 0 ? "qa" : "ship");
    return;
  }
  if (message.type === "error") setStatus(message.message, true);
};

function blockReason(): string | null {
  return selectionBlockReason(scope, masters.map((item) => item.name));
}

function refuse(text: string): void {
  setStatus(text, true);
  logLine(text);
}

function syncBlockStatus(): void {
  if (!selectionKnown || busy) return;
  const note = blockReason() ?? "";
  const current = status.textContent ?? "";
  const showingBlock = shownBlock !== "" && current === shownBlock;
  const showingInfo = shownInfo !== "" && current === shownInfo;
  if (note) {
    if (current === "" || showingBlock || showingInfo) setStatus(note, true);
    shownBlock = note;
    shownInfo = "";
    return;
  }
  if (origin) {
    if (current === "" || showingBlock || showingInfo) setStatus(origin, false);
    shownInfo = origin;
    shownBlock = "";
    return;
  }
  if (showingBlock || showingInfo) setStatus("");
  shownBlock = "";
  shownInfo = "";
}

function onGenerate(): void {
  if (busy) {
    refuse("Сборка уже идёт. Нажмите «Стоп», чтобы прервать.");
    return;
  }
  const diagram = scope === "selection" ? masters.find((item) => isLayoutDiagram(item.name)) : undefined;
  if (diagram) {
    refuse(diagramRefusal(diagram.name));
    return;
  }
  const chosen = chosenFormats();
  if (chosen.length === 0) {
    refuse(NEED_FORMATS);
    showTab("formats");
    return;
  }
  if (masters.length > 0 && chosen.some((format) => format.channel === "digital" && !format.contractor) && contractor.value.trim() === "") {
    refuse("Для digital нужно имя подрядчика.");
    showTab("master");
    return;
  }
  logBox.textContent = "";
  buildProgress = "";
  const ai = readAi();
  setStatus("Собираю кадры…");
  setBusy(true);
  send({
    type: "generate",
    masterIds: masters.map((item) => item.id),
    campaign: campaign.value,
    contractor: contractor.value,
    formats: chosen,
    overrides,
    ai,
  });
}

function chosenFormats(): FormatSpec[] {
  return formats.filter((format) => selected.has(format.id)).map((format) => ({
    ...format,
    disclaimer: overrides[format.id] ?? format.disclaimer,
  }));
}

function renderSlots(): void {
  const diagram = scope === "selection" ? masters.find((item) => isLayoutDiagram(item.name)) : undefined;
  syncBlockStatus();
  selection.classList.toggle("bad", Boolean(diagram) || scope === "missing");
  if (diagram) {
    selection.textContent = diagramRefusal(diagram.name);
    slots.innerHTML = "";
    return;
  }
  if (masters.length === 0) {
    selection.textContent = scope === "missing" ? NO_CONTRACTOR_MASTERS : SELECT_MASTERS_COPY;
    slots.innerHTML = "";
    return;
  }
  selection.innerHTML = masters
    .map((item) => {
      const page = item.page ? ` · страница «${escapeHtml(item.page)}»` : "";
      return `<strong>${escapeHtml(item.name)}</strong> — ${item.width}×${item.height}${page}`;
    })
    .join("<br>");
  const roles = masters[0].slots.map((slot) => slot.role);
  slots.innerHTML = roles.map((role) => {
    const found = masters.some((item) => item.slots.some((slot) => slot.role === role && slot.found));
    return `<span class="chip${found ? " on" : ""}">${escapeHtml(ROLE_LABEL[role])}</span>`;
  }).join("");
}

function renderFormats(): void {
  const query = search.value.trim().toLowerCase();
  formatList.innerHTML = GROUPS.map((group) => {
    const items = formats.filter((format) => format.channel === group.channel);
    if (items.length === 0) return "";
    const rows = items.map((format) => {
      const haystack = `${format.title} ${format.sizeLabel} ${format.hint ?? ""}`.toLowerCase();
      const hidden = query !== "" && !haystack.includes(query);
      const mode = overrides[format.id] ?? format.disclaimer;
      return `<div class="fmt${hidden ? " hidden" : ""}">
        <label>
          <input type="checkbox" data-id="${escapeHtml(format.id)}" ${selected.has(format.id) ? "checked" : ""} />
          <span><b>${escapeHtml(format.title)}</b><small>${escapeHtml(meta(format))}${format.hint ? ` · ${escapeHtml(format.hint)}` : ""}</small></span>
        </label>
        <button class="linkish" type="button" data-legal="${escapeHtml(format.id)}">${mode === "omit" ? "без legal" : "legal"}</button>
      </div>`;
    }).join("");
    return `<div class="group" data-channel="${group.channel}">
      <div class="group-head"><strong>${group.title}</strong><button type="button" data-all="${group.channel}">все</button></div>
      <div class="hint">${group.meta}</div>
      ${rows}
    </div>`;
  }).join("");

  formatList.querySelectorAll<HTMLInputElement>("input[type=checkbox]").forEach((input) => {
    input.addEventListener("change", () => {
      const id = input.dataset.id ?? "";
      if (input.checked) selected.add(id);
      else selected.delete(id);
      renderTree();
    });
  });
  formatList.querySelectorAll<HTMLButtonElement>("[data-all]").forEach((button) => {
    button.addEventListener("click", () => toggleGroup(button.dataset.all as Channel));
  });
  formatList.querySelectorAll<HTMLButtonElement>("[data-legal]").forEach((button) => {
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      toggleLegal(button.dataset.legal ?? "");
    });
  });
}

function toggleGroup(channel: Channel): void {
  const items = formats.filter((format) => format.channel === channel);
  const allOn = items.every((format) => selected.has(format.id));
  for (const format of items) {
    if (allOn) selected.delete(format.id);
    else selected.add(format.id);
  }
  renderFormats();
  renderTree();
}

function toggleLegal(id: string): void {
  const format = formats.find((item) => item.id === id);
  if (!format) return;
  const current = overrides[id] ?? format.disclaimer;
  const next: DisclaimerMode = current === "omit" ? "required" : "omit";
  if (next === format.disclaimer) delete overrides[id];
  else overrides[id] = next;
  renderFormats();
  renderTree();
}

function applySearch(): void {
  const query = search.value.trim().toLowerCase();
  formatList.querySelectorAll<HTMLLabelElement>(".fmt").forEach((row) => {
    const text = row.textContent?.toLowerCase() ?? "";
    row.classList.toggle("hidden", query !== "" && !text.includes(query));
  });
}

function renderTree(): void {
  const chosen = chosenFormats();
  if (chosen.length === 0) {
    tree.textContent = "Форматы не выбраны";
    return;
  }
  const manifest = buildManifest(chosen, campaign.value, contractor.value);
  tree.textContent = deliveryTree(manifest.files);
}

function publishPackStatus(remarkCount: number): void {
  if (!statusCore) return;
  setStatus(`${statusCore} Замечания: ${remarkCount}.${statusTail}`);
}

function renderQa(): void {
  if (issues.length === 0) {
    qaList.innerHTML = qaRan
      ? `<div class="hint">Замечаний нет.</div>`
      : `<div class="hint">После сборки здесь появятся ошибки охранных полей, иерархии, дисклеймера и полноты пакета.</div>`;
    return;
  }
  qaList.innerHTML = issues.map((item, index) => {
    const info = item.text.startsWith("Формат вмещает карточку");
    const tag = item.level === "error" ? "Ошибка" : info ? "Справка" : "Замечание";
    const tone = info ? "info" : item.level;
    return `<button class="issue ${tone}" type="button" data-index="${index}">
      <span>${tag} · ${escapeHtml(item.frameName)}</span>
      <span>${escapeHtml(item.text)}</span>
    </button>`;
  }).join("");
  qaList.querySelectorAll<HTMLButtonElement>(".issue").forEach((button) => {
    button.addEventListener("click", () => {
      const item = issues[Number(button.dataset.index)];
      if (item?.nodeId) send({ type: "focus", nodeId: item.nodeId });
    });
  });
}

function applyCustom(): void {
  try {
    const next = parseFormats(custom.value);
    send({ type: "save-formats", formats: next });
    setStatus(`Список заменён: ${next.length}`);
  } catch (error) {
    setStatus(error instanceof Error ? error.message : String(error), true);
  }
}

async function copyText(text: string, ok: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    setStatus(ok);
  } catch {
    setStatus("Не удалось скопировать. Выделите текст и скопируйте его вручную.", true);
  }
}

async function copyManifest(): Promise<void> {
  const manifest = buildManifest(chosenFormats(), campaign.value, contractor.value);
  await copyText(JSON.stringify(manifest, null, 2), "Манифест скопирован");
}

function showTab(name: string): void {
  document.querySelectorAll<HTMLButtonElement>(".tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.tab === name);
  });
  document.querySelectorAll<HTMLElement>(".panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `tab-${name}`);
  });
}

function safeLabel(format: FormatSpec): string {
  const left = format.safeLeftPx;
  const right = format.safeRightPx;
  const top = format.safeTopPx;
  const bottom = format.safeBottomPx;
  if (left == null && right == null && top == null && bottom == null) return `поле ${format.safePx}px`;
  const l = left ?? 0;
  const r = right ?? l;
  const t = top ?? 0;
  const b = bottom ?? t;
  if (l === r && t === b && l === t) return `поле ${l}px`;
  if (l === r && t === b) return `поле ${l}px по бокам, ${t}px сверху и снизу`;
  return `поле слева ${l}, справа ${r}, сверху ${t}, снизу ${b}`;
}

function meta(format: FormatSpec): string {
  const bits: string[] = [];
  if (format.channel === "ooh") {
    bits.push(`${format.sizeLabel} мм`, `кадр ${format.widthPx}×${format.heightPx}`, safeLabel(format));
    if (format.dpi) bits.push(`${format.dpi} dpi`);
  } else {
    bits.push(`${format.widthPx}×${format.heightPx}`, safeLabel(format), format.fileKind);
  }
  if (format.durationSec) bits.push(`${format.durationSec} с`);
  if (format.maxKb) bits.push(format.maxKb % 1024 === 0 ? `до ${format.maxKb / 1024} МБ` : `до ${format.maxKb} КБ`);
  return bits.join(" · ");
}

function readAi(): AiSettings {
  const size: ImageSize = aiSize.value === "1K" || aiSize.value === "4K" ? aiSize.value : "2K";
  const anchor: OutpaintAnchor = aiAnchor.value === "start" || aiAnchor.value === "end" ? aiAnchor.value : "center";
  const apiMode: GeminiApiMode = aiMode.value === "generateContent" ? "generateContent" : "interactions";
  const generator = readFilmGenerator(aiSeedance.value, false);
  return {
    enabled: aiEnabled.checked,
    filmStills: aiFilm.checked,
    seedance: generator === "seedance",
    generator,
    apiKey: aiKey.value.trim(),
    model: aiModel.value.trim() || DEFAULT_AI.model,
    size,
    anchor,
    keep: aiKeep.checked,
    extra: aiExtra.value.trim(),
    apiMode,
    baseUrl: aiBase.value.trim(),
    rev: AI_SETTINGS_REV,
  };
}

function keepTypedKey(ai: AiSettings): AiSettings {
  const typed = aiKey.value.trim();
  if (ai.apiKey.trim() || !typed) return ai;
  return { ...ai, apiKey: typed };
}

function generatorValue(value: FilmGenerator): FilmGenerator {
  if (value === "seedance" || value === "seedream" || value === "recraft" || value === "flux") return value;
  return "off";
}

function applyAi(ai: AiSettings): void {
  applyingAi = true;
  aiEnabled.checked = ai.enabled;
  aiFilm.checked = ai.filmStills;
  aiSeedance.value = generatorValue(ai.generator);
  aiKey.value = ai.apiKey;
  aiModel.value = ai.model;
  aiSize.value = ai.size;
  aiAnchor.value = ai.anchor;
  aiKeep.checked = ai.keep;
  aiExtra.value = ai.extra;
  aiMode.value = ai.apiMode;
  aiBase.value = baseUrlFieldValue(ai.baseUrl);
  applyingAi = false;
}

function setBusy(next: boolean): void {
  busy = next;
  generate.disabled = next;
  stop.disabled = !next;
  if (!next) syncBlockStatus();
}

function logLine(text: string): void {
  logBox.textContent += (logBox.textContent ? "\n" : "") + text;
  logBox.scrollTop = logBox.scrollHeight;
}

async function replyImage(message: Extract<PluginToUi, { type: "gen" }>): Promise<void> {
  try {
    const bytes = await outpaintImage(message.bytes, message.ratio, message.settings);
    send({ type: "gen-result", id: message.id, bytes });
  } catch (error) {
    send({
      type: "gen-result",
      id: message.id,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

async function replyStill(message: Extract<PluginToUi, { type: "gen-still" }>): Promise<void> {
  try {
    const bytes = await generateStill(message.prompt, message.ratio, message.settings, message.reference);
    send({ type: "gen-result", id: message.id, bytes });
  } catch (error) {
    send({
      type: "gen-result",
      id: message.id,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

function setStatus(text: string, bad = false): void {
  status.textContent = text;
  status.classList.toggle("bad", bad);
}

function send(message: UiToPlugin): void {
  parent.postMessage({ pluginMessage: message }, "*");
}

function must<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Нет элемента ${id}`);
  return node as T;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
