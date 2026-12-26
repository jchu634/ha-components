import type { CSSProperties } from "react";

export type SwitchStyle = CSSProperties & {
    "--switch-width"?: string;
    "--switch-height"?: string;
    "--switch-padding"?: string;
    "--switch-thumb-size"?: string;
    "--switch-thumb-travel"?: string;
};

export const switchClassName =
    "h-(--switch-height)! w-(--switch-width)! border-(length:--switch-padding)! [&_[data-slot=switch-thumb]]:size-(--switch-thumb-size)! [&_[data-slot=switch-thumb]]:translate-x-0! [&:not([aria-checked=true],[data-checked],[data-selected])_[data-slot=switch-thumb]]:bg-indigo-950! dark:[&:not([aria-checked=true],[data-checked],[data-selected])_[data-slot=switch-thumb]]:bg-foreground! [&:is([aria-checked=true],[data-checked],[data-selected])_[data-slot=switch-thumb]]:translate-x-(--switch-thumb-travel)! rtl:[&:is([aria-checked=true],[data-checked],[data-selected])_[data-slot=switch-thumb]]:-translate-x-(--switch-thumb-travel)!";

export function getSwitchStyle(style?: SwitchStyle): SwitchStyle {
    return {
        "--switch-width": "4rem",
        "--switch-height": "calc(var(--switch-width) * (23 / 40))",
        "--switch-padding": "1px",
        "--switch-thumb-size": "calc(var(--switch-height) - 2 * var(--switch-padding))",
        "--switch-thumb-travel": "calc(var(--switch-width) - 2 * var(--switch-padding) - var(--switch-thumb-size))",
        ...style,
    };
}
