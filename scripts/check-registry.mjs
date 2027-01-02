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
import { controlStyles } from "../registry/variants/control-styles.mjs";
import { getRegistryStyles, legacyStyles, registryBases, registryUrl } from "./registry-config.mjs";

const root = process.cwd();
const output = path.join(root, "artifacts", "registry-check");
const run = promisify(execFile);
const cli = path.join(root, "node_modules", "shadcn", "dist", "index.js");
const requests = [];
const components = ["toggle", "camera", "trigger", "light", "weather", "fan", "curtain"];
const installItems = [...components, "switch", "entity-state", "auth", "type-generator"];
const presets = { base: "nova", radix: "sera", "ui-sdk": "luma", aria: "lyra" };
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
        for (const animation of document.getAnimations()) {
            if (animation.effect?.getComputedTiming().endTime !== Infinity) animation.finish();
        }
    });
}

// Only static corner utilities and the dial's SVG geometry may vary across presets.
function normalizeCorners(content) {
    return content
        .replace(/rounded-(?:full|none|md|lg|xl|[234]xl)\b/g, "rounded")
        .replace(' className="**:rounded!"', "")
        .replace('strokeLinecap="butt"', 'strokeLinecap="round"')
        .replace('rx="0"', 'rx="8"');
}

try {
    browser = await chromium.launch();
    const flatIndex = JSON.parse(await readFile(path.join(root, "public", "r", "registry.json"), "utf8"));
    for (const item of flatIndex.items) {
        assert.ok(item.registryDependencies?.every((dependency) => !dependency.startsWith("@ha-components/")) ?? true);
    }
    for (const base of registryBases) {
        const style = `${base}-${presets[base]}`;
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
                const variant = JSON.parse(
                    await readFile(path.join(root, "public", "r", alias, `${item.name}.json`), "utf8"),
                );
                if (!legacyStyles.includes(alias) && alias !== `${base}-nova`) {
                    const preset = alias.slice(base.length + 1);
                    for (const [i, file] of variant.files.entries()) {
                        if (!file.path.startsWith("components/ha-ui/")) continue;
                        if (file.path.endsWith("-controls.tsx")) {
                            assert.ok(file.content.includes(`rounded-${controlStyles[preset].slider}`), alias);
                        }
                        assert.equal(normalizeCorners(file.content), normalizeCorners(built.files[i].content), alias);
                        file.content = built.files[i].content;
                    }
                }
                assert.deepEqual(variant, built);
            }
        }

        for (const name of installItems) {
            const item = JSON.parse(await readFile(path.join(root, "public", "r", style, `${name}.json`), "utf8"));
            assert.ok(item.files.length, `${base}/${name} must install files`);
            for (const file of item.files) {
                assert.doesNotMatch(
                    file.content,
                    /rounded-ha-|control-style|ControlStyle|popoverButtonVariants|useButtonVariants|SwitchPreview|components\/docs/,
                );
                await writeSource(directory, file.target ?? file.path, file.content);
            }
        }
        const upstream = await getRegistryItems(["switch", "button"], { config: { style }, useCache: false });
        for (const item of upstream) {
            await writeSource(directory, `components/ui/${item.name}.tsx`, item.files[0].content);
        }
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
            [
                cli,
                "add",
                ...components.map((name) => `@ha-components/${name}`),
                "--dry-run",
                "--yes",
                "--cwd",
                directory,
            ],
            { cwd: root, windowsHide: true, maxBuffer: 2_000_000 },
        );
        await writeSource(directory, "dry-run.txt", dryRun.stdout + dryRun.stderr);
        for (const name of installItems) {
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
            entryPoints: [path.join(root, "tests", "fixtures", "registry-controls.tsx")],
            bundle: true,
            write: false,
            minify: true,
            jsx: "automatic",
            format: "iife",
            define: { "process.env.NODE_ENV": '"production"' },
            alias: {
                "@/components": path.join(directory, "components"),
                "@/lib/haWebsocket": path.join(root, "tests", "fixtures", "mock-ha-websocket.ts"),
            },
        });
        const cssPath = path.join(root, "tests", "fixtures", "registry-controls.tsx");
        const source = `@import "tailwindcss" source(none);
            @source "./registry-controls.tsx";
            @source "${directory.split(path.sep).join("/")}/components";`;
        const css = await postcss([tailwindcss()]).process(source, { from: cssPath });
        const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><style>${css.css}</style></head><body><div id="root"></div><script>${bundle.outputFiles[0].text.replaceAll("</script", "<\\/script")}</script></body></html>`;
        const page = await browser.newPage({ viewport: { width: 728, height: 720 } });
        const errors = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await page.setContent(html);
        const control = page.getByRole("switch").first();
        const light = page.getByTestId("light").locator(":scope > div");
        const power = light.getByRole("button", { name: "Toggle power" });
        const brightness = light.getByRole("slider", { name: "Brightness" });
        const calls = async () => JSON.parse(await page.getByTestId("services").textContent());
        const track = page.locator('[data-slot="switch"]').first();
        await expect(control).toBeChecked();
        await expect(power).toHaveAttribute("aria-pressed", "true");
        await expect(brightness).toHaveValue("130");
        const square = ["sera", "lyra"].includes(presets[base]);
        const sliderRadii = await page.locator('[data-slot="slider-track"]').evaluateAll((tracks) =>
            tracks.map((track) => {
                const radius = getComputedStyle(track).borderTopLeftRadius;
                return {
                    square: radius === "0px",
                    aligned: Array.from(track.children).every(
                        (part) => part.matches("input") || getComputedStyle(part).borderTopLeftRadius === radius,
                    ),
                };
            }),
        );
        assert.deepEqual(sliderRadii, Array(4).fill({ square, aligned: true }), style);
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
        await expect(power).toHaveAttribute("aria-pressed", "false");
        await expect(page.getByTestId("call-count")).toHaveText("0");
        await track.click();
        await expect(control).toBeChecked();
        await expect(power).toHaveAttribute("aria-pressed", "true");
        await expect(page.getByTestId("call-count")).toHaveText("1");
        await expect(page.getByTestId("last-call")).toHaveText("light.toggle → placeholder.placeholder");
        const kitchen = page.getByRole("switch").nth(1);
        await expect(kitchen).toBeDisabled();
        await expect(kitchen).toHaveAccessibleName("Kitchen light");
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
        await page.getByRole("button", { name: "Run automation" }).click();
        await expect(page.getByTestId("last-call")).toHaveText("automation.trigger → placeholder.placeholder");
        const indicator = page.getByRole("button", { name: "Disconnected", exact: true });
        const tooltip = page.getByRole("tooltip");
        await indicator.hover();
        await expect(tooltip).toBeVisible();
        const tip = await tooltip.getByText("Disconnected").boundingBox();
        assert.ok(tip);
        await page.mouse.move(tip.x + tip.width / 2, tip.y + tip.height / 2, { steps: 12 });
        await expect(tooltip).toBeVisible();
        await page.mouse.move(0, 0);
        await expect(tooltip).toBeHidden();
        await page.keyboard.press("Tab");
        await expect(indicator).toBeFocused();
        await expect(tooltip).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(indicator).toBeFocused();
        await expect(tooltip).toBeHidden();
        await indicator.hover();
        await expect(tooltip).toBeVisible();
        await page.getByRole("button", { name: "Retry Connection" }).click();
        await expect(page.getByRole("button", { name: "Connected", exact: true })).toBeVisible();

        await brightness.press("ArrowUp");
        await brightness.press("ArrowUp");
        await expect(brightness).toHaveValue("140");
        await expect
            .poll(async () => (await calls()).at(-1))
            .toEqual({
                domain: "light",
                service: "turn_on",
                entity_id: "placeholder.placeholder",
                brightness: 140,
            });
        await page.getByRole("button", { name: "Light controls" }).click();
        const popup = page.getByRole("dialog", { name: "Light controls" });
        await expect(popup).toBeVisible();
        const bounds = await light.boundingBox();
        const overlay = await popup.boundingBox();
        assert.ok(bounds && overlay);
        assert.ok(overlay.y <= bounds.y && overlay.y + overlay.height >= bounds.y + bounds.height);
        assert.ok(overlay.x <= bounds.x && overlay.x + overlay.width >= bounds.x + bounds.width);
        const temperature = popup.getByRole("slider", { name: "Color temperature" });
        await expect(temperature).toHaveValue("3500");
        await temperature.press("ArrowUp");
        await expect
            .poll(async () => (await calls()).at(-1))
            .toEqual({
                domain: "light",
                service: "turn_on",
                entity_id: "placeholder.placeholder",
                color_temp_kelvin: 3550,
            });
        await page.keyboard.press("Escape");
        await expect(popup).toBeHidden();

        const forecast = page.getByTestId("forecast");
        await expect(forecast).toContainText("sunny");
        await forecast.getByRole("button").click();
        await expect(forecast).toContainText("rainy");

        const fan = page.getByTestId("fan");
        const dial = page.getByTestId("fan-dial");
        const curtain = page.getByTestId("curtain");
        const speed = fan.getByRole("slider");
        const position = curtain.getByRole("slider");
        const oscillate = fan.getByRole("button", { name: "Oscillate" });
        await page.getByRole("button", { name: "Reset", exact: true }).click();
        await expect(speed).toHaveValue("42");
        await expect(position).toHaveValue("55");
        await speed.press("ArrowUp");
        await speed.press("ArrowUp");
        await expect
            .poll(calls)
            .toEqual([{ domain: "fan", service: "set_percentage", entity_id: "fan.living_room", percentage: 44 }]);
        await oscillate.click();
        await expect
            .poll(async () => (await calls()).at(-1))
            .toEqual({
                domain: "fan",
                service: "oscillate",
                entity_id: "fan.living_room",
                oscillating: true,
            });
        const sliderLeft = await speed.evaluate((element) => element.getBoundingClientRect().left);
        await speed.press("End");
        await expect(speed).toHaveValue("100");
        assert.equal(await speed.evaluate((element) => element.getBoundingClientRect().left), sliderLeft);
        await fan.getByRole("button", { name: "Turn off" }).click();
        await expect(page.getByTestId("last-call")).toHaveText("fan.turn_off → fan.living_room");
        await position.press("ArrowRight");
        await expect
            .poll(async () => (await calls()).at(-1))
            .toEqual({
                domain: "cover",
                service: "set_cover_position",
                entity_id: "cover.living_room",
                position: 56,
            });
        await curtain.getByRole("switch").press("Space");
        await expect(page.getByTestId("last-call")).toHaveText("cover.close_cover → cover.living_room");
        await curtain.getByRole("button", { name: "Open" }).press("Space");
        assert.deepEqual((await calls()).slice(-2), [
            { domain: "cover", service: "open_cover", entity_id: "cover.living_room" },
            { domain: "cover", service: "stop_cover", entity_id: "cover.living_room" },
        ]);
        await page.getByRole("button", { name: "Update devices" }).click();
        await expect(brightness).toHaveValue("185");
        await expect(speed).toHaveValue("75");
        await expect(oscillate).toHaveAttribute("aria-pressed", "true");
        await expect(position).toHaveValue("0");
        await expect(curtain.getByRole("switch")).not.toBeChecked();
        await page.getByRole("button", { name: "Basic devices" }).click();
        await expect(speed).toHaveCount(0);
        await expect(oscillate).toHaveCount(0);
        await expect(position).toHaveCount(0);
        await expect(curtain.getByRole("button")).toHaveCount(0);
        await expect(curtain.getByRole("switch")).toBeChecked();
        await fan.getByRole("switch").press("Space");
        await expect(page.getByTestId("last-call")).toHaveText("fan.turn_on → fan.living_room");
        await page.getByRole("button", { name: "Three-speed fan" }).click();
        await page.getByRole("button", { name: "Reset", exact: true }).click();
        await dial.getByRole("button", { name: "Turn on" }).click();
        assert.deepEqual(await calls(), [{ domain: "fan", service: "turn_on", entity_id: "fan.living_room" }]);
        await speed.press("ArrowUp");
        await speed.press("ArrowUp");
        await expect
            .poll(async () => (await calls()).at(-1))
            .toEqual({
                domain: "fan",
                service: "turn_on",
                entity_id: "fan.living_room",
                percentage: 66,
            });
        await page.getByRole("button", { name: "Unavailable devices" }).click();
        await expect(fan).toHaveText("Fan unavailable");
        await expect(curtain).toHaveText("Curtain unavailable");
        await page.getByRole("button", { name: "Update devices" }).click();
        await expect(speed).toHaveValue("75");
        await expect(position).toHaveValue("0");
        assert.deepEqual(errors, []);
        await page.close();
        report.push({
            base,
            style,
            passed: [
                "registry schemas",
                "style aliases",
                "slider track, fill and thumb radii",
                "placeholders",
                "CLI dependency resolution",
                "consumer TypeScript",
                "initial state",
                "accessible label",
                "implicit label",
                "geometry",
                "external updates",
                "service calls",
                "disabled",
                "keyboard",
                "custom dimensions",
                "RTL",
                "trigger service",
                "camera retry",
                "status tooltip hover and keyboard dismissal",
                "light popup coverage and temperature",
                "forecast refresh",
                "fan power, speed and oscillation",
                "curtain position, toggle and press-and-hold",
                "device capabilities and recovery",
            ],
        });
        console.log(`PASS ${base}`);
    }
    await writeFile(path.join(output, "results.json"), `${JSON.stringify(report, null, 4)}\n`);
} finally {
    await browser?.close();
    await new Promise((resolve) => server.close(resolve));
}
