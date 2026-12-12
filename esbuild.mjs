import esbuild from "esbuild";
import { copyFileSync, mkdirSync } from "node:fs";

const watch = process.argv.includes("--watch");

function copyUi() {
  mkdirSync("dist", { recursive: true });
  copyFileSync("src/ui/ui.html", "dist/ui.html");
  copyFileSync("src/ui/ui.css", "dist/ui.css");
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
