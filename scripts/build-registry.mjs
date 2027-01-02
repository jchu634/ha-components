import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { loadRegistry, loadRegistryItem } from "shadcn/registry";
import { registryItemSchema, registrySchema } from "shadcn/schema";
import { z } from "zod";
import { controlStyles } from "../registry/variants/control-styles.mjs";
import { getRegistryStyles, legacyStyles, registryBases } from "./registry-config.mjs";

const root = process.cwd();
const options = { cwd: root, registryFile: "registry.json" };
const catalog = await loadRegistry(options);
const items = await Promise.all(catalog.items.map((item) => loadRegistryItem(item.name, options)));
const statusSchema = z.enum(["shared", "ready", "legacy"]);
const variantsSchema = z.object({ radix: z.string(), base: z.string(), "ui-sdk": z.string(), aria: z.string() });

function styleFile(file, style) {
    if (!file.path.startsWith("components/ha-ui/")) return file;
    const corners = controlStyles[style];
    let content = file.content.replace(/rounded-ha-([\w-]+)/g, (_, role) => {
        if (!corners[role]) throw new Error(`Unknown corner role in ${file.path}: ${role}`);
        return `rounded-${corners[role]}`;
    });
    // The site switches button styles live. Installed popover buttons use the local shadcn export directly.
    if (file.path === "components/ha-ui/light-controls.tsx") {
        content = content
            .replace("Button, useButtonVariants", "Button, buttonVariants")
            .replace(/^[ \t]*const buttonVariants = useButtonVariants\(\);\r?\n/m, "");
    }
    if (corners.slider === "none") {
        switch (file.path) {
            case "components/ha-ui/light-controls.tsx":
                content = content.replace("<RgbColorPicker", '<RgbColorPicker className="**:rounded-none!"');
                break;
            case "components/ha-ui/fan-controls.tsx":
                content = content.replace('strokeLinecap="round"', 'strokeLinecap="butt"').replace('rx="8"', 'rx="0"');
                break;
            case "components/ha-ui/weather.tsx":
                content = content.replace("rounded-lg", "rounded-none");
                break;
            case "components/ha-ui/ui/status-indicator.tsx":
                content = content.replace("rounded-md", "rounded-none");
                break;
        }
    }
    return { ...file, content };
}

async function writeRegistry(directory, registryItems, style = "nova") {
    const destination = path.join(root, "public", "r", directory);
    await mkdir(destination, { recursive: true });
    for (const item of registryItems) {
        const parsed = registryItemSchema.parse({ ...item, files: item.files?.map((file) => styleFile(file, style)) });
        await writeFile(path.join(destination, `${parsed.name}.json`), `${JSON.stringify(parsed, null, 4)}\n`);
    }
    const index = registrySchema.parse({
        ...catalog,
        items: registryItems.map((item) => ({
            ...item,
            files: item.files?.map(({ content: _content, ...file }) => file),
        })),
    });
    await writeFile(path.join(destination, "registry.json"), `${JSON.stringify(index, null, 4)}\n`);
}

async function selectVariant(item, base) {
    const status = statusSchema.parse(item.meta?.status);
    if (status === "legacy") {
        return {
            $schema: "https://ui.shadcn.com/schema/registry-item.json",
            name: item.name,
            type: item.type,
            title: `${item.title ?? item.name} (migration pending)`,
            description: `Placeholder: ${item.name} has not been migrated for the new registries. No component files are installed.`,
            files: [],
            categories: ["migration-pending"],
            meta: { status: "placeholder", base, legacySources: item.files?.map((file) => file.path) ?? [] },
            docs: `The ${item.name} migration is tracked in TODO.md. This placeholder installs no files or dependencies.`,
        };
    }

    const { variants, ...meta } = item.meta;
    const result = { ...item, meta: { ...meta, base } };
    if (variants) {
        const source = variantsSchema.parse(variants)[base];
        const sourcePath = path.resolve(root, source);
        const relative = path.relative(root, sourcePath);
        if (relative.startsWith("..") || path.isAbsolute(relative)) {
            throw new Error(`Variant source must stay inside the project: ${source}`);
        }
        result.files = await Promise.all(
            item.files.map(async (file, index) =>
                index === 0 ? { ...file, path: source, content: await readFile(sourcePath, "utf8") } : file,
            ),
        );
    }
    return result;
}

await writeRegistry(
    "",
    items.map((item) => ({
        ...item,
        registryDependencies: item.registryDependencies?.map((dependency) =>
            dependency.startsWith("@ha-components/")
                ? `${catalog.homepage}/r/${dependency.slice("@ha-components/".length)}.json`
                : dependency,
        ),
    })),
);
for (const base of registryBases) {
    const variants = await Promise.all(items.map((item) => selectVariant(item, base)));
    for (const directory of [base, ...getRegistryStyles(base)]) {
        const style =
            directory === base || legacyStyles.includes(directory) ? "nova" : directory.slice(base.length + 1);
        await writeRegistry(directory, variants, style);
    }
    console.log(`Built ${base}: ${variants.length} items and ${getRegistryStyles(base).length} style aliases.`);
}
