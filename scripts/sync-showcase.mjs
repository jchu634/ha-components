// Refresh the checked-in Tailwind classes and CSS variables without running remote code.
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import { DEFAULT_PRESET_CONFIG, encodePreset, PRESET_BASE_COLORS, PRESET_RADII, PRESET_STYLES } from "shadcn/preset";
import { getRegistryItems } from "shadcn/registry";
import ts from "typescript";
import { registryBases } from "./registry-config.mjs";

const accents = ["blue", "violet", "rose", "orange", "emerald", "teal", "pink"];

async function preset(overrides) {
    const code = encodePreset({ ...DEFAULT_PRESET_CONFIG, ...overrides });
    const response = await fetch(`https://ui.shadcn.com/init?base=base&preset=${code}`);
    if (!response.ok) throw new Error(`${response.status} fetching ${response.url}`);
    const { cssVars } = await response.json();
    assert(cssVars.light.primary && cssVars.dark.primary && cssVars.light.radius);
    return cssVars;
}

function palette({ light, dark }, include) {
    return Object.fromEntries(
        Object.keys(light)
            .filter(include)
            .map((key) => {
                assert(dark[key], `Missing dark value for ${key}`);
                return [`--${key}`, [light[key], dark[key]]];
            }),
    );
}

// Read the same CVA configuration and switch classes that shadcn installs.
function literal(node) {
    if (ts.isStringLiteral(node)) return node.text;
    assert(ts.isObjectLiteralExpression(node), "Expected a static CVA configuration");
    return Object.fromEntries(node.properties.map((prop) => [prop.name.text, literal(prop.initializer)]));
}

function extract(item) {
    const file = ts.createSourceFile(`${item.name}.tsx`, item.files[0].content, ts.ScriptTarget.Latest, true);
    const classes = [];
    function visit(node) {
        if (ts.isCallExpression(node) && node.expression.getText() === "cva") {
            const [root, config] = node.arguments;
            classes.push({ root: literal(root), ...literal(config).variants });
        }
        if (ts.isJsxAttribute(node) && node.name.getText() === "className") {
            const value = node.initializer;
            if (ts.isStringLiteral(value)) classes.push(value.text);
            else if (ts.isCallExpression(value.expression)) classes.push(value.expression.arguments[0].text);
        }
        ts.forEachChild(node, visit);
    }
    visit(file);
    return classes;
}

// Most bases share identical classes. Store each distinct set once.
const buttons = [];
const switches = [];
function store(list, value) {
    const key = JSON.stringify(value);
    const index = list.findIndex((item) => JSON.stringify(item) === key);
    return index < 0 ? list.push(value) - 1 : index;
}

const styles = {};
for (const style of PRESET_STYLES) {
    styles[style] = {};
    const groups = await Promise.all(
        registryBases.map((base) =>
            getRegistryItems(["button", "switch"], { config: { style: `${base}-${style}` }, useCache: false }),
        ),
    );
    for (const [i, items] of groups.entries()) {
        const [button] = extract(items.find((item) => item.name === "button"));
        const [track, thumb] = extract(items.find((item) => item.name === "switch"));
        assert(button.variant.default && button.size.icon && track && thumb, `Unexpected registry markup for ${style}`);
        styles[style][registryBases[i]] = { button: store(buttons, button), switch: store(switches, { track, thumb }) };
    }
}

const surfaces = {};
for (const baseColor of PRESET_BASE_COLORS) {
    // The CLI still decodes gray presets, but the init registry rejects them.
    if (baseColor === "gray") continue;
    const vars = await preset({ baseColor, theme: baseColor, chartColor: baseColor });
    surfaces[baseColor] = palette(vars, (key) => !/^(chart-|sidebar|radius)/.test(key));
}
const themes = {};
for (const theme of accents) {
    themes[theme] = palette(await preset({ theme }), (key) => /^(primary|secondary)/.test(key));
}
const radii = {};
for (const radius of PRESET_RADII) radii[radius] = (await preset({ radius })).light.radius;

await writeFile(
    "components/docs/showcase/registry.json",
    `${JSON.stringify({ surfaces, themes, radii, styles, buttons, switches }, null, 4)}\n`,
);
