import { PRESET_STYLES } from "shadcn/preset";

export const registryBases = ["base", "radix", "ui-sdk", "aria"];
export const legacyStyles = ["default", "new-york", "new-york-v4"];
export const registryUrl = "https://hacomponents.keshuac.com/r/{style}/{name}.json";

export function getRegistryStyles(base) {
    return [...PRESET_STYLES.map((style) => `${base}-${style}`), ...(base === "radix" ? legacyStyles : [])];
}
