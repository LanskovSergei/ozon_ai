/**
 * Проверки, которым нужен Node, а не песочница типов плагина:
 * логотип сборщика и конвертер TIFF/WEBP/GIF.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

function check(name, fn) {
  try {
    fn();
    console.log(`ok ${name}`);
  } catch (error) {
    console.error(`FAIL ${name}`);
    console.error(error);
    process.exitCode = 1;
  }
}

check("assembler logo follows the clear-space rule", () => {
  const source = readFileSync("scripts/assemble-ai-film.mjs", "utf8");
  if (source.includes("scale=520") || source.includes("overlay=96")) throw new Error("logo box is still hardcoded");
  if (!source.includes("marginFor") || !source.includes("subtitleTop")) {
    throw new Error("logo must use its height and clear the subtitle");
  }
});

check("delivery converter writes a real file or names the missing tool", () => {
  const usage = spawnSync(process.execPath, ["scripts/convert-delivery.mjs"], { encoding: "utf8" });
  if (usage.status === 0 || !String(usage.stderr).includes("--max-kb")) throw new Error(usage.stderr || usage.stdout);
  const bad = spawnSync(process.execPath, ["scripts/convert-delivery.mjs", "--in", "кадр.png", "--out", "сдача.webp", "--max-kb", "0"], { encoding: "utf8" });
  if (bad.status === 0 || !String(bad.stderr).includes("больше нуля")) throw new Error(bad.stderr || bad.stdout);
  const dir = mkdtempSync(join(tmpdir(), "ozon-conv-"));
  try {
    const input = join(dir, "frame.png");
    const output = join(dir, "frame.webp");
    writeFileSync(input, Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
      "base64",
    ));
    const result = spawnSync(process.execPath, [
      "scripts/convert-delivery.mjs",
      "--in", input,
      "--out", output,
      "--max-kb", "50",
    ], { encoding: "utf8" });
    const text = `${result.stderr}\n${result.stdout}`;
    if (result.status !== 0) {
      if (!text.includes("Сейчас нет ни ffmpeg, ни sharp")) throw new Error(text);
      return;
    }
    const bytes = readFileSync(output);
    if (bytes.subarray(0, 4).toString("ascii") !== "RIFF" || bytes.subarray(8, 12).toString("ascii") !== "WEBP") {
      throw new Error("output is not webp");
    }
    if (bytes.length > 50 * 1024) throw new Error("webp is over the cap");
    const tiff = join(dir, "frame.tiff");
    const printed = spawnSync(process.execPath, ["scripts/convert-delivery.mjs", "--in", input, "--out", tiff], { encoding: "utf8" });
    if (printed.status !== 0) throw new Error(printed.stderr || printed.stdout);
    const head = readFileSync(tiff).subarray(0, 4);
    const le = head[0] === 0x49 && head[1] === 0x49 && head[2] === 42;
    const be = head[0] === 0x4d && head[1] === 0x4d && head[3] === 42;
    if (!le && !be) throw new Error("output is not tiff");
    const gif = join(dir, "frame.gif");
    const animated = spawnSync(process.execPath, ["scripts/convert-delivery.mjs", "--in", input, "--out", gif, "--max-kb", "50"], { encoding: "utf8" });
    if (animated.status !== 0) throw new Error(animated.stderr || animated.stdout);
    if (readFileSync(gif).subarray(0, 3).toString("ascii") !== "GIF") throw new Error("output is not gif");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

check("gemini fetch runs in the plugin bundle, not the ui iframe", () => {
  const ui = readFileSync("dist/ui.js", "utf8");
  const code = readFileSync("dist/code.js", "utf8");
  if (/\bfetch\s*\(/.test(ui)) throw new Error("ui bundle still calls fetch");
  if (!/\bfetch\s*\(/.test(code)) throw new Error("plugin bundle does not call fetch");
  if (!code.includes("x-goog-api-key")) throw new Error("plugin does not send the api key header");
  if (!code.includes("Authorization") && !code.includes("Bearer")) throw new Error("plugin does not send the OpenRouter bearer header");
  if (ui.includes("x-goog-api-key") || ui.includes("Authorization: `Bearer")) throw new Error("ui bundle still builds the api key header");
  const manifest = JSON.parse(readFileSync("manifest.json", "utf8"));
  const hosts = manifest.networkAccess?.allowedDomains ?? [];
  if (!hosts.includes("https://generativelanguage.googleapis.com")) throw new Error("manifest dropped the Google host");
  if (!hosts.includes("https://openrouter.ai")) throw new Error("manifest does not allow openrouter.ai");
  if (!hosts.includes("https://*.openrouter.ai")) throw new Error("manifest does not allow OpenRouter regional hosts");
  const videoHosts = hosts.filter((host) => host !== "https://generativelanguage.googleapis.com" && host !== "https://openrouter.ai" && host !== "https://*.openrouter.ai");
  if (videoHosts.length > 0) throw new Error(`manifest allows an unexpected host: ${videoHosts.join(", ")}`);
  const panel = readFileSync("dist/ui.html", "utf8");
  const hint = "Ключ, начинающийся с sk-or-, идёт на OpenRouter, даже если адрес пустой.";
  if (!panel.includes(hint)) throw new Error("the base URL hint is missing from the plugin UI");
  const routeNote = "Запрос ушёл в OpenRouter.";
  const routeEscaped = routeNote.replace(/[^\x00-\x7f]/g, (char) => `\\u${char.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")}`);
  if (!code.includes(routeNote) && !code.includes(routeEscaped)) throw new Error("plugin bundle does not say the request went to OpenRouter");
});

check("the default film path does not request paid stills", () => {
  const generate = readFileSync("src/plugin/generate.ts", "utf8");
  const stills = readFileSync("src/plugin/filmStills.ts", "utf8");
  const panel = readFileSync("src/ui/ui.html", "utf8");
  const shared = readFileSync("src/shared/ai.ts", "utf8");
  if (!generate.includes("requestsPaidStills")) throw new Error("generate does not gate paid stills");
  if (!stills.includes("!settings.filmStills") || !stills.includes("requestsPaidStills")) throw new Error("filmStills can fetch with the flag off");
  if (!shared.includes("filmStills: false")) throw new Error("film stills are not off in the default settings");
  if (!panel.includes('id="ai-film"')) throw new Error("the Nano Banana checkbox is missing");
  if (/id="ai-film"[^>]*checked/.test(panel)) throw new Error("the Nano Banana checkbox is on by default");
  if (!shared.includes("seedance: false")) throw new Error("seedance is not off in the default settings");
  if (!generate.includes("requestsSeedance(request.ai)") && !generate.includes("requestsSeedance(settings)")) {
    throw new Error("generate does not gate Seedance");
  }
  if (!generate.includes("if (!requestsSeedance(settings))")) throw new Error("Seedance can fetch with the checkbox off");
  if (!panel.includes('id="ai-seedance"')) throw new Error("the Seedance checkbox is missing");
  if (/id="ai-seedance"[^>]*checked/.test(panel)) throw new Error("the Seedance checkbox is on by default");
  if (!panel.includes("Собрать ролик в Seedance")) throw new Error("the Seedance checkbox has no name");
  const code = readFileSync("dist/code.js", "utf8");
  if (!code.includes("bytedance/seedance-2.5")) throw new Error("plugin bundle dropped the Seedance model id");
  if (!code.includes("/videos")) throw new Error("plugin bundle dropped the Seedance videos path");
  if (!code.includes("bytedance-seed/seedream-5-5")) throw new Error("plugin bundle dropped the Seedream model id");
  if (!code.includes("recraft/recraft-v4.1")) throw new Error("plugin bundle dropped the Recraft model id");
  if (!code.includes("black-forest-labs/flux-3-1-image")) throw new Error("plugin bundle dropped the Flux model id");
  if (!code.includes("/images")) throw new Error("plugin bundle dropped the image endpoint");
  if (!panel.includes("Не генерировать")) throw new Error("the generator picker is missing");
  if (!panel.includes(">Seedream<") || !panel.includes(">Recraft<") || !panel.includes(">Flux<")) {
    throw new Error("the generator picker dropped a model");
  }
});

check("film stills go to gemini with CORS-safe headers and report progress and reasons", () => {
  const ui = readFileSync("dist/ui.js", "utf8");
  const code = readFileSync("dist/code.js", "utf8");
  // Google's preflight refuses any request header beyond Content-Type and x-goog-api-key.
  if (/["']api-revision["']\s*:/i.test(code)) throw new Error("plugin bundle sends the Api-Revision header again");
  if (!code.includes("figma.base64Decode")) throw new Error("plugin does not decode the still itself");
  if (!code.includes("film-progress") || !ui.includes("film-progress")) throw new Error("still progress does not reach the status");
  // esbuild writes Cyrillic as \uXXXX escapes, so the guard text is looked up in both spellings.
  const guard = "Причина не записана";
  const escaped = guard.replace(/[^\x00-\x7f]/g, (char) => `\\u${char.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")}`);
  if (!code.includes(guard) && !code.includes(escaped)) throw new Error("the empty-reason guard is gone from the plugin bundle");
});

if (process.exitCode) throw new Error("delivery checks failed");
