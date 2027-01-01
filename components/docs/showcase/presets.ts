import type { PresetBase, PresetConfig } from "shadcn/preset";

export const bases = {
    base: "Base UI",
    radix: "Radix",
    "ui-sdk": "UI SDK",
    aria: "React Aria",
} satisfies Record<PresetBase, string>;

// Primary colours from shadcn's init presets, kept local so changing the preview needs no network.
export const themes = {
    neutral: ["oklch(0.205 0 0)", "oklch(0.922 0 0)"],
    blue: ["oklch(0.488 0.243 264.376)", "oklch(0.424 0.199 265.638)"],
    violet: ["oklch(0.491 0.27 292.581)", "oklch(0.432 0.232 292.759)"],
    rose: ["oklch(0.514 0.222 16.935)", "oklch(0.455 0.188 13.697)"],
    orange: ["oklch(0.553 0.195 38.402)", "oklch(0.47 0.157 37.304)"],
    emerald: ["oklch(0.508 0.118 165.612)", "oklch(0.432 0.095 166.913)"],
    teal: ["oklch(0.511 0.096 186.391)", "oklch(0.437 0.078 188.216)"],
    pink: ["oklch(0.525 0.223 3.958)", "oklch(0.459 0.187 3.815)"],
};

// The dark card and light border also supply the monochrome theme's primary colours.
export const surfaces = {
    neutral: ["#fafafa", "#0a0a0a", ...themes.neutral],
    zinc: ["#fafafa", "#09090b", "oklch(0.21 0.006 285.885)", "oklch(0.92 0.004 286.32)"],
    stone: ["#fafaf9", "#0c0a09", "oklch(0.216 0.006 56.043)", "oklch(0.923 0.003 48.717)"],
    mist: ["#f9fbfb", "#070d0f", "oklch(0.218 0.008 223.9)", "oklch(0.925 0.005 214.3)"],
    mauve: ["#fcf9fc", "#0f090f", "oklch(0.212 0.019 322.12)", "oklch(0.922 0.005 325.62)"],
    olive: ["#fafbf8", "#0c0d09", "oklch(0.228 0.013 107.4)", "oklch(0.93 0.007 106.5)"],
    taupe: ["#fbfaf9", "#0c0a09", "oklch(0.214 0.009 43.1)", "oklch(0.922 0.005 34.3)"],
};

export type Settings = {
    base: PresetBase;
    style: PresetConfig["style"];
    baseColor: keyof typeof surfaces;
    theme: keyof typeof themes;
    radius: PresetConfig["radius"];
};

export const defaults: Settings = {
    base: "base",
    style: "nova",
    baseColor: "neutral",
    theme: "blue",
    radius: "default",
};

// Sizes and shapes for the controls used in the showcase. The HA switch always keeps its custom travel.
const styles = {
    nova: ["0.625rem", "2rem", "0.625rem", "0.875rem", "999px"],
    vega: ["0.375rem", "2.25rem", "0.625rem", "0.875rem", "999px"],
    maia: ["2rem", "2.25rem", "0.75rem", "0.875rem", "999px"],
    lyra: ["0px", "2rem", "0.625rem", "0.75rem", "999px"],
    mira: ["0.375rem", "1.75rem", "0.5rem", "0.75rem", "999px"],
    luma: ["2rem", "2.25rem", "0.75rem", "0.875rem", "999px"],
    sera: ["0px", "2.5rem", "1.5rem", "0.75rem", "0px"],
    rhea: ["1rem", "2rem", "0.75rem", "0.875rem", "1rem"],
} satisfies Record<Settings["style"], string[]>;

export function previewStyle({ style, baseColor, radius, theme }: Settings) {
    const [shape, height, padding, fontSize, track] = styles[style];
    const [background, darkBackground, darkCard, border] = surfaces[baseColor];
    const [primary, darkPrimary] = theme === "neutral" ? [darkCard, border] : themes[theme];
    const radii = { default: shape, none: "0px", small: "0.45rem", medium: "0.625rem", large: "0.875rem" };
    return {
        "--background": `light-dark(color-mix(in srgb, ${background}, black 14%), ${darkBackground})`,
        "--card": `light-dark(white, ${darkCard})`,
        "--border": `light-dark(color-mix(in srgb, ${border}, black 11%), color-mix(in oklab, ${darkCard}, white 12%))`,
        "--input": `light-dark(${border}, color-mix(in oklab, ${darkCard}, white 20%))`,
        "--secondary": "color-mix(in oklab, var(--card), var(--border) 55%)",
        "--accent": "var(--secondary)",
        "--muted": "var(--secondary)",
        "--primary": `light-dark(${primary}, ${darkPrimary})`,
        "--primary-foreground": theme === "neutral" ? "light-dark(white, black)" : "white",
        "--ring": "var(--primary)",
        "--radius": radii[radius],
        "--control-height": height,
        "--control-padding": padding,
        "--control-font": fontSize,
        "--track-radius": track,
    } as React.CSSProperties;
}
