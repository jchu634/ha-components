import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { promisify } from "node:util";
import { chromium, expect } from "@playwright/test";
import tailwindcss from "@tailwindcss/postcss";
import { build } from "esbuild";
import postcss from "postcss";
import { getRegistryItems } from "shadcn/registry";
import { registryItemSchema } from "shadcn/schema";
import { getRegistryStyles, registryBases, registryUrl } from "./registry-config.mjs";

const root = process.cwd();
const output = path.join(root, "artifacts", "registry-check");
const run = promisify(execFile);
const cli = path.join(root, "node_modules", "shadcn", "dist", "index.js");
const requests = [];
const projectConfig = JSON.parse(await readFile(path.join(root, "components.json"), "utf8"));
assert.equal(projectConfig.registries["@ha-components"], registryUrl);
const server = createServer(async (request, response) => {
    const pathname = new URL(request.url, "http://localhost").pathname;
    requests.push(pathname);
    if (!/^\/r\/[a-z0-9/-]+\.json$/.test(pathname)) {
        response.writeHead(404).end();
        return;
    }
    try {
        response.setHeader("Content-Type", "application/json");
        response.end(await readFile(path.join(root, "public", pathname.slice(1))));
    } catch {
        response.writeHead(404).end();
    }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
let browser;
const report = [];

async function writeSource(directory, target, content) {
    const destination = path.resolve(directory, target);
    const relative = path.relative(directory, destination);
    assert.ok(!relative.startsWith("..") && !path.isAbsolute(relative), `Invalid install target: ${target}`);
    await mkdir(path.dirname(destination), { recursive: true });
    await writeFile(destination, content);
}

async function finishAnimations(page) {
    await page.evaluate(async () => {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        for (const animation of document.getAnimations()) animation.finish();
    });
}

try {
    browser = await chromium.launch();
    const flatIndex = JSON.parse(await readFile(path.join(root, "public", "r", "registry.json"), "utf8"));
    for (const item of flatIndex.items) {
        assert.ok(item.registryDependencies?.every((dependency) => !dependency.startsWith("@ha-components/")) ?? true);
    }
    for (const base of registryBases) {
        const style = `${base}-nova`;
        const directory = path.join(output, base);
        await mkdir(directory, { recursive: true });
        const index = JSON.parse(await readFile(path.join(root, "public", "r", base, "registry.json"), "utf8"));
        for (const item of index.items) {
            const built = registryItemSchema.parse(
                JSON.parse(await readFile(path.join(root, "public", "r", base, `${item.name}.json`), "utf8")),
            );
            if (built.meta.status === "placeholder") {
                assert.deepEqual(built.files, []);
                assert.equal(built.dependencies?.length ?? 0, 0);
                assert.equal(built.registryDependencies?.length ?? 0, 0);
            }
            for (const alias of getRegistryStyles(base)) {
                assert.deepEqual(
                    JSON.parse(await readFile(path.join(root, "public", "r", alias, `${item.name}.json`), "utf8")),
                    built,
                );
            }
        }

        for (const name of ["toggle", "switch", "auth", "type-generator"]) {
            const item = JSON.parse(await readFile(path.join(root, "public", "r", base, `${name}.json`), "utf8"));
            for (const file of item.files) await writeSource(directory, file.target ?? file.path, file.content);
        }
        const [upstream] = await getRegistryItems(["switch"], { config: { style }, useCache: false });
        await writeSource(directory, "components/ui/switch.tsx", upstream.files[0].content);
        await writeSource(directory, "lib/utils.ts", await readFile(path.join(root, "lib", "utils.ts"), "utf8"));
        await writeSource(directory, "app/global.css", '@layer ui-sdk;\n@import "tailwindcss";\n');
        await writeSource(
            directory,
            "package.json",
            JSON.stringify({
                name: `registry-check-${base}`,
                private: true,
                dependencies: { react: "19.2.3", "react-dom": "19.2.3", next: "16.5.1", tailwindcss: "4.3.5" },
            }),
        );
        await writeSource(
            directory,
            "tsconfig.json",
            JSON.stringify({
                compilerOptions: {
                    target: "ESNext",
                    lib: ["DOM", "DOM.Iterable", "ESNext"],
                    strict: true,
                    skipLibCheck: true,
                    noEmit: true,
                    esModuleInterop: true,
                    module: "ESNext",
                    moduleResolution: "bundler",
                    jsx: "react-jsx",
                    paths: { "@/*": ["./*"] },
                },
                include: ["**/*.ts", "**/*.tsx"],
            }),
        );
        const config = JSON.parse(await readFile(path.join(root, "components.json"), "utf8"));
        config.style = style;
        config.registries["@ha-components"] = `${origin}/r/{style}/{name}.json`;
        await writeSource(directory, "components.json", JSON.stringify(config));
        const before = requests.length;
        const dryRun = await run(
            process.execPath,
            [cli, "add", "@ha-components/toggle", "--dry-run", "--yes", "--cwd", directory],
            { cwd: root, windowsHide: true, maxBuffer: 2_000_000 },
        );
        await writeSource(directory, "dry-run.txt", dryRun.stdout + dryRun.stderr);
        for (const name of ["toggle", "switch", "auth", "type-generator"]) {
            assert.ok(
                requests.slice(before).includes(`/r/${style}/${name}.json`),
                `Missing ${base} dependency: ${name}`,
            );
        }
        await run(
            process.execPath,
            [
                path.join(root, "node_modules", "typescript", "bin", "tsc"),
                "--project",
                path.join(directory, "tsconfig.json"),
                "--pretty",
                "false",
            ],
            { cwd: root, windowsHide: true },
        );

        const bundle = await build({
            entryPoints: [path.join(root, "tests", "fixtures", "toggle-comparison.tsx")],
            bundle: true,
            write: false,
            minify: true,
            jsx: "automatic",
            format: "iife",
            define: { "process.env.NODE_ENV": '"production"' },
            alias: {
                "@/components/ha-ui/toggle": path.join(directory, "components", "ha-ui", "toggle.tsx"),
                "@/components/ha-ui/ui/switch": path.join(directory, "components", "ha-ui", "ui", "switch.tsx"),
                "@/components/ha-ui/ui/switch-style": path.join(
                    directory,
                    "components",
                    "ha-ui",
                    "ui",
                    "switch-style.ts",
                ),
                "@/components/ui/switch": path.join(directory, "components", "ui", "switch.tsx"),
                "@/lib/haWebsocket": path.join(root, "tests", "fixtures", "mock-ha-websocket.ts"),
            },
        });
        const cssPath = path.join(root, "tests", "fixtures", "toggle-comparison.css");
        const source = `@layer ui-sdk;\n${await readFile(cssPath, "utf8")}\n@source "${directory.replaceAll("\\", "/")}";`;
        const css = await postcss([tailwindcss()]).process(source, { from: cssPath });
        const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${css.css}</style></head><body><div id="root"></div><script>${bundle.outputFiles[0].text.replaceAll("</script", "<\\/script")}</script></body></html>`;
        await writeSource(directory, "comparison.html", html);
        const page = await browser.newPage({ viewport: { width: 728, height: 720 } });
        const errors = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await page.setContent(html);
        const panel = page.locator("section").nth(1);
        const control = panel.getByRole("switch").first();
        const track = panel.locator('[data-slot="switch"]').first();
        await expect(control).toBeChecked();
        await expect(control).toHaveAccessibleName("Living room lamp");
        await finishAnimations(page);
        const geometry = async () =>
            track.evaluate((element) => {
                const bounds = element.getBoundingClientRect();
                const thumb = element.querySelector('[data-slot="switch-thumb"]').getBoundingClientRect();
                return {
                    width: bounds.width,
                    height: bounds.height,
                    thumb: thumb.width,
                    start: thumb.left - bounds.left,
                    end: bounds.right - thumb.right,
                };
            });
        const initial = await geometry();
        assert.equal(initial.width, 96);
        assert.equal(initial.height, 32);
        assert.equal(initial.thumb, 30);
        assert.ok(Math.abs(initial.end - 1) < 0.5, `${base}: checked thumb position ${JSON.stringify(initial)}`);
        await page.getByRole("button", { name: "Set HA off", exact: true }).click();
        await expect(control).not.toBeChecked();
        await expect(page.getByTestId("call-count")).toHaveText("0");
        await track.click();
        await expect(control).toBeChecked();
        await expect(page.getByTestId("call-count")).toHaveText("1");
        await expect(page.getByTestId("last-call")).toHaveText("light.toggle → placeholder.placeholder");
        await expect(panel.getByRole("switch").nth(1)).toBeDisabled();
        await control.focus();
        await control.press("Space");
        await expect(control).not.toBeChecked();
        await expect(page.getByTestId("call-count")).toHaveText("2");
        await page.getByRole("button", { name: "Reset", exact: true }).click();
        await track.evaluate((element) => {
            element.style.setProperty("--switch-width", "8rem");
            element.style.setProperty("--switch-height", "3rem");
        });
        await finishAnimations(page);
        const resized = await geometry();
        assert.equal(resized.width, 128);
        assert.equal(resized.height, 48);
        assert.equal(resized.thumb, 46);
        assert.ok(Math.abs(resized.end - 1) < 0.5);
        await track.evaluate((element) => {
            element.dir = "rtl";
        });
        await finishAnimations(page);
        assert.ok(Math.abs((await geometry()).start - 1) < 0.5, `${base}: RTL thumb position`);
        assert.deepEqual(errors, []);
        await track.evaluate((element) => {
            element.removeAttribute("dir");
            element.style.setProperty("--switch-width", "6rem");
            element.style.setProperty("--switch-height", "2rem");
        });
        await finishAnimations(page);
        await page.screenshot({ path: path.join(directory, "comparison.png"), fullPage: true });
        await page.close();
        report.push({
            base,
            style,
            passed: [
                "registry schemas",
                "style aliases",
                "placeholders",
                "CLI dependency resolution",
                "consumer TypeScript",
                "initial state",
                "accessible label",
                "geometry",
                "external updates",
                "service calls",
                "disabled",
                "keyboard",
                "custom dimensions",
                "RTL",
            ],
        });
        console.log(`PASS ${base}`);
    }
    await writeFile(path.join(output, "results.json"), `${JSON.stringify(report, null, 4)}\n`);
} finally {
    await browser?.close();
    await new Promise((resolve) => server.close(resolve));
}
