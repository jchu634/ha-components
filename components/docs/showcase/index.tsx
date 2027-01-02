"use client";

import { Check, Copy, Dice5, Moon, RotateCcw, SlidersHorizontal, Sun, Terminal } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { encodePreset, PRESET_RADII, PRESET_STYLES } from "shadcn/preset";
import { Button } from "@/components/ui/button";
import { ChoiceSelect } from "@/components/ui/choice-select";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import { Gallery } from "./gallery";
import { bases, defaults, type Settings, surfaces, themes } from "./presets";
import css from "./preview.module.css";

function keys<T extends object>(map: T) {
    return Object.keys(map) as (keyof T & string)[];
}

function random<T>(values: readonly T[]) {
    return values[Math.floor(Math.random() * values.length)];
}

function CopyCommand({ command }: { command: string }) {
    const [message, setMessage] = useState("");
    async function copy() {
        try {
            await navigator.clipboard.writeText(command);
            setMessage("Copied");
        } catch {
            setMessage("Select the command to copy it manually.");
        }
    }
    return (
        <div>
            <div className="flex items-center justify-between gap-2 rounded-lg border bg-muted px-3 py-2">
                <code className="min-w-0 select-all break-all text-xs">{command}</code>
                <Button size="icon" variant="ghost" onClick={copy} aria-label="Copy command">
                    {message === "Copied" ? <Check /> : <Copy />}
                </Button>
            </div>
            <span role="status" className="text-xs text-muted-foreground">
                {message}
            </span>
        </div>
    );
}

function Setup({ settings }: { settings: Settings }) {
    const { base, ...preset } = settings;
    // shadcn requires a monochrome theme and chart palette to match the base colour.
    const code = encodePreset({
        ...preset,
        theme: preset.theme === "neutral" ? preset.baseColor : preset.theme,
        chartColor: preset.baseColor,
    });
    return (
        <Dialog>
            <DialogTrigger render={<Button size="sm" className="@5xl:flex-1" />}>
                <Terminal className="max-[360px]:hidden" />
                Use preset
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Use preset</DialogTitle>
                    <DialogDescription>
                        These commands use your selected shadcn base, style, colours and radius.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-3 text-sm">
                    <p>For a new project, initialise shadcn with this preset.</p>
                    <CopyCommand command={`pnpm dlx shadcn@latest init --base ${base} --preset ${code}`} />
                    <p>
                        Follow the{" "}
                        <Link className="underline" href="/docs/installation/registry">
                            registry setup
                        </Link>{" "}
                        in your project, then install the previewed components.
                    </p>
                    <CopyCommand command="pnpm dlx shadcn@latest add @ha-components/light @ha-components/fan @ha-components/curtain @ha-components/toggle @ha-components/camera @ha-components/weather" />
                </div>
            </DialogContent>
        </Dialog>
    );
}

function RadioOptions<T extends string>({
    label,
    value,
    values,
    onChange,
    names,
}: {
    label: string;
    value: T;
    values: readonly T[];
    onChange: (value: T) => void;
    names?: Record<T, string>;
}) {
    const id = useId();
    return (
        <div className="space-y-2">
            <p id={id} className="text-sm font-medium">
                {label}
            </p>
            <RadioGroup
                aria-labelledby={id}
                value={value}
                onValueChange={(next) => {
                    const option = values.find((item) => item === next);
                    if (option) onChange(option);
                }}
                className="grid-cols-2 gap-1.5"
            >
                {values.map((option) => (
                    <Label
                        key={option}
                        htmlFor={`${id}-${option}`}
                        className="cursor-pointer rounded-md border border-foreground/30 px-2 py-2.5 font-normal capitalize transition-colors hover:bg-muted has-aria-checked:border-foreground has-aria-checked:bg-muted"
                    >
                        <RadioGroupItem id={`${id}-${option}`} value={option} className="border-foreground/40" />
                        {names?.[option] ?? option}
                    </Label>
                ))}
            </RadioGroup>
        </div>
    );
}

export default function Showcase() {
    const [settings, setSettings] = useState(defaults);
    const [expanded, setExpanded] = useState(false);
    const [mode, setMode] = useState<"light" | "dark">();
    // Start with the docs appearance, then keep the preview independent.
    useEffect(() => {
        setMode(document.documentElement.classList.contains("dark") ? "dark" : "light");
    }, []);
    const nextMode = mode === "dark" ? "light" : "dark";
    function shuffle() {
        setSettings({
            base: random(keys(bases)),
            style: random(PRESET_STYLES),
            theme: random(keys(themes)),
            baseColor: random(keys(surfaces)),
            radius: random(PRESET_RADII),
        });
    }

    return (
        <div
            className={cn(
                css.showcase,
                "not-prose @container isolate overflow-clip rounded-xl border bg-background text-foreground",
            )}
        >
            <div className="relative flex flex-col gap-4 p-2 @sm:p-4 @5xl:flex-row-reverse">
                <aside
                    aria-label="Customise"
                    className="sticky top-[calc(var(--fd-docs-row-3)+1rem)] z-30 max-h-[calc(100dvh-var(--fd-docs-row-3)-2rem)] shrink-0 overflow-y-auto rounded-xl border bg-card shadow-md @5xl:w-72 @5xl:self-start"
                >
                    <div className="flex flex-wrap items-center justify-between gap-y-4 p-3 sm:p-4">
                        <h2 className="hidden font-semibold @5xl:block">Customise</h2>
                        <Button
                            variant="outline"
                            size="sm"
                            className="@5xl:hidden"
                            aria-controls="preset-options"
                            aria-expanded={expanded}
                            onClick={() => setExpanded(!expanded)}
                        >
                            <SlidersHorizontal className="max-[360px]:hidden" />
                            {expanded ? "Hide settings" : "Customise"}
                        </Button>
                        <div
                            className={cn(
                                "ml-auto items-center gap-1 @max-lg:order-last @lg:flex",
                                expanded ? "flex" : "hidden",
                            )}
                        >
                            <Button
                                variant="ghost"
                                size="icon"
                                aria-label="Reset preset"
                                title="Reset preset"
                                onClick={() => setSettings(defaults)}
                            >
                                <RotateCcw />
                            </Button>
                            <Button variant="outline" size="sm" onClick={shuffle}>
                                <Dice5 className="max-[360px]:hidden" />
                                Shuffle
                            </Button>
                        </div>
                        <div className="ml-auto flex items-center gap-2 @lg:ml-2 @5xl:order-last @5xl:ml-0 @5xl:w-full @5xl:border-t @5xl:pt-4">
                            <Button
                                variant="outline"
                                size="icon"
                                className="size-8"
                                aria-label={`Preview in ${nextMode} mode`}
                                title={`Preview in ${nextMode} mode`}
                                onClick={() => setMode(nextMode)}
                            >
                                {mode === "dark" ? <Sun /> : <Moon />}
                            </Button>
                            <Setup settings={settings} />
                        </div>
                        <div
                            id="preset-options"
                            className={cn(
                                "w-full gap-4 @max-5xl:max-h-[50dvh] @max-5xl:overflow-y-auto @max-5xl:px-1 @3xl:grid-cols-3 @5xl:grid @5xl:grid-cols-1",
                                expanded ? "grid" : "hidden",
                            )}
                        >
                            <RadioOptions
                                label="Component base"
                                values={keys(bases)}
                                names={bases}
                                value={settings.base}
                                onChange={(base) => setSettings({ ...settings, base })}
                            />
                            <RadioOptions
                                label="Style"
                                values={PRESET_STYLES}
                                value={settings.style}
                                onChange={(style) => setSettings({ ...settings, style })}
                            />
                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="showcase-base-colour">Base colour</Label>
                                    <ChoiceSelect
                                        id="showcase-base-colour"
                                        label="Base colour"
                                        className="w-28"
                                        value={settings.baseColor}
                                        values={keys(surfaces)}
                                        onChange={(baseColor) => setSettings({ ...settings, baseColor })}
                                    />
                                </div>
                                <div className="space-y-3">
                                    <p className="text-sm font-medium">
                                        Theme{" "}
                                        <span className="float-right font-normal capitalize text-muted-foreground">
                                            {settings.theme === "neutral" ? settings.baseColor : settings.theme}
                                        </span>
                                    </p>
                                    <RadioGroup
                                        aria-label="Theme"
                                        className="flex flex-wrap justify-between gap-x-0 gap-y-2"
                                        value={settings.theme}
                                        onValueChange={(value) => {
                                            const theme = keys(themes).find((item) => item === value);
                                            if (theme) setSettings({ ...settings, theme });
                                        }}
                                    >
                                        {keys(themes).map((theme) => (
                                            <RadioGroupItem
                                                key={theme}
                                                value={theme}
                                                aria-label={theme}
                                                title={theme}
                                                style={{ backgroundColor: themes[theme]["--primary"][0] }}
                                                className={cn(
                                                    "size-6 cursor-pointer border-transparent text-white ring-offset-background after:inset-0 data-checked:ring-1 data-checked:ring-foreground data-checked:ring-offset-2 [&_[data-slot=radio-group-indicator]>span]:bg-white",
                                                    theme === "neutral" && "dark:border-white/40",
                                                )}
                                            />
                                        ))}
                                    </RadioGroup>
                                </div>
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="showcase-radius">Radius</Label>
                                    <ChoiceSelect
                                        id="showcase-radius"
                                        label="Radius"
                                        className="w-28"
                                        value={settings.radius}
                                        values={PRESET_RADII}
                                        onChange={(radius) => setSettings({ ...settings, radius })}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </aside>
                <Gallery settings={settings} mode={mode} />
            </div>
        </div>
    );
}
