import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import tailwindcss from "@tailwindcss/postcss";
import { build } from "esbuild";
import postcss from "postcss";

const root = process.cwd();
const output = path.join(root, "artifacts", "toggle-comparison.html");
const cssPath = path.join(root, "tests", "fixtures", "toggle-comparison.css");
const bundle = await build({
    entryPoints: ["tests/fixtures/toggle-comparison.tsx"],
    bundle: true,
    write: false,
    format: "iife",
    platform: "browser",
    jsx: "automatic",
    minify: true,
    define: { "process.env.NODE_ENV": '"production"' },
    alias: {
        "@/lib/haWebsocket": path.join(root, "tests", "fixtures", "mock-ha-websocket.ts"),
    },
});
const css = await postcss([tailwindcss()]).process(await readFile(cssPath, "utf8"), { from: cssPath });
const script = bundle.outputFiles[0].text.replaceAll("</script", "<\\/script");
const html = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Toggle migration comparison</title><style>${css.css}</style></head>
<body><div id="root"></div><script>${script}</script></body>
</html>`;

await mkdir(path.dirname(output), { recursive: true });
await writeFile(output, html);
console.log(output);
