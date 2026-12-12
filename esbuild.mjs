import esbuild from "esbuild";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const watch = process.argv.includes("--watch");

function copyUi() {
  mkdirSync("dist", { recursive: true });
  let js = "";
  try {
    js = readFileSync("dist/ui.js", "utf8").replace(/<\/script/gi, "<\\/script");
  } catch {
    return;
  }
  const css = readFileSync("src/ui/ui.css", "utf8");
  const html = readFileSync("src/ui/ui.html", "utf8")
    .replace('<link rel="stylesheet" href="ui.css" />', () => `<style>\n${css}\n</style>`)
    .replace('<script src="ui.js"></script>', () => `<script>\n${js}\n</script>`);
  writeFileSync("dist/ui.html", html);
}

const copyPlugin = {
  name: "copy-ui",
  setup(build) {
    build.onEnd(() => copyUi());
  },
};

const code = {
  entryPoints: ["src/code.ts"],
  bundle: true,
  outfile: "dist/code.js",
  target: "es2017",
  logLevel: "info",
  plugins: [copyPlugin],
};

const ui = {
  entryPoints: ["src/ui/ui.ts"],
  bundle: true,
  outfile: "dist/ui.js",
  target: "es2017",
  logLevel: "info",
};

const tests = {
  entryPoints: ["test/rules.test.ts"],
  bundle: true,
  platform: "node",
  format: "cjs",
  outfile: "dist/rules.test.js",
  target: "node18",
  logLevel: "info",
};

if (watch) {
  const plugin = await esbuild.context(code);
  const panel = await esbuild.context(ui);
  await plugin.watch();
  await panel.watch();
  console.log("watching");
} else {
  await esbuild.build(code);
  await esbuild.build(ui);
  await esbuild.build(tests);
  copyUi();
}
