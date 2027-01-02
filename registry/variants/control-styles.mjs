// Match the corners of the corresponding shadcn primitives, independently of the UI base.
const square = { slider: "none", button: "none", group: "none", popover: "none" };
export const controlStyles = {
    nova: { slider: "full", button: "lg", group: "xl", popover: "lg" },
    vega: { slider: "full", button: "md", group: "xl", popover: "md" },
    maia: { slider: "4xl", button: "4xl", group: "2xl", popover: "2xl" },
    lyra: square,
    mira: { slider: "md", button: "md", group: "lg", popover: "lg" },
    luma: { slider: "full", button: "4xl", group: "4xl", popover: "3xl" },
    sera: square,
    rhea: { slider: "2xl", button: "2xl", group: "3xl", popover: "3xl" },
};
