"use client";

import {
    ChevronRightIcon,
    PaintbrushVerticalIcon,
    PowerIcon,
    SettingsIcon,
    ThermometerIcon,
    XIcon,
} from "lucide-react";
import { useId, useState } from "react";
import { RgbColorPicker } from "react-colorful";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type LightVariants = "Default" | "Accordion" | "Popup" | "SeperatePopups";

// Approximate conversion Kelvin → RGB
// Valid for ~1000K - 40000K
function kelvinToRGB(kelvin: number): [number, number, number] {
    const temperature = kelvin / 100;
    let red: number;
    let green: number;
    let blue: number;

    if (temperature <= 66) {
        red = 255;
        green = 99.4708025861 * Math.log(temperature) - 161.1195681661;
        blue = temperature <= 19 ? 0 : 138.5177312231 * Math.log(temperature - 10) - 305.0447927307;
    } else {
        red = 329.698727446 * (temperature - 60) ** -0.1332047592;
        green = 288.1221695283 * (temperature - 60) ** -0.0755148492;
        blue = 255;
    }

    return [
        Math.min(255, Math.max(0, Math.round(red))),
        Math.min(255, Math.max(0, Math.round(green))),
        Math.min(255, Math.max(0, Math.round(blue))),
    ];
}

type RGB = [number, number, number];

interface LightControlsProps {
    variant: LightVariants;
    popoverButtonVariants?: typeof buttonVariants;
    on: boolean;
    onToggle: () => void;
    brightness: number;
    setBrightness: (value: number) => void;
    supportsColor: boolean;
    supportsColorTemp: boolean;
    minTemp: number;
    maxTemp: number;
    colorTempK: number | null;
    setColorTempK: (value: number) => void;
    rgbColor: RGB | null;
    setRgbColor: (value: RGB) => void;
    activeMode: string | null;
    setActiveMode: (mode: string) => void;
}

function LightSlider({
    label,
    min,
    max,
    step,
    value,
    onChange,
    disabled,
    gradient,
}: {
    label: string;
    min: number;
    max: number;
    step: number;
    value: number;
    onChange: (value: number) => void;
    disabled?: boolean;
    gradient?: string;
}) {
    const fraction = max > min ? Math.max(0, Math.min(1, (value - min) / (max - min))) : 0;
    return (
        <div
            className={cn(
                "relative min-h-44 w-7.5 shrink-0 rounded-full bg-muted",
                disabled ? "opacity-40" : "outline-ring outline-offset-4 focus-within:outline-2 active:outline-2",
            )}
            style={{ backgroundImage: gradient }}
        >
            <input
                type="range"
                aria-label={label}
                aria-orientation="vertical"
                min={min}
                max={max}
                step={step}
                value={value}
                disabled={disabled}
                onChange={(event) => onChange(event.currentTarget.valueAsNumber)}
                className="peer absolute inset-0 z-10 m-0 size-full cursor-pointer touch-none opacity-0 [direction:rtl] [writing-mode:vertical-lr] disabled:cursor-default"
            />
            {!gradient && (
                <span className="absolute inset-0 overflow-hidden rounded-full">
                    <span className="absolute inset-x-0 bottom-0 bg-primary" style={{ height: `${fraction * 100}%` }} />
                </span>
            )}
            <span
                className="pointer-events-none absolute left-1/2 h-[6px] w-[20px] -translate-x-1/2 rounded bg-indigo-950 shadow-sm outline-1 outline-white peer-hover:ring-2 peer-focus-visible:ring-4 peer-focus-visible:ring-ring"
                style={{ bottom: `calc(${fraction * 100}% - ${fraction * 6}px)` }}
            />
        </div>
    );
}

function ControlPopover({
    title,
    icon,
    children,
    variants = buttonVariants,
    onOpen,
    showTitle = false,
}: {
    title: string;
    icon: React.ReactNode;
    children: React.ReactNode;
    variants?: typeof buttonVariants;
    onOpen?: () => void;
    showTitle?: boolean;
}) {
    const id = useId();
    return (
        <>
            <button
                type="button"
                popoverTarget={id}
                aria-label={title}
                className={variants({ size: "icon", variant: "secondary" })}
            >
                {icon}
            </button>
            <div
                id={id}
                popover="auto"
                role="dialog"
                aria-label={title}
                onBeforeToggle={(event) => {
                    if (event.newState === "open") onOpen?.();
                }}
                className="fixed inset-0 m-auto w-fit max-w-[calc(100%-1rem)] rounded-md border bg-popover px-4 pb-4 text-popover-foreground shadow-md [position-anchor:--ha-light] supports-[justify-self:anchor-center]:m-0 supports-[justify-self:anchor-center]:[place-self:anchor-center]"
            >
                <div className="flex items-center justify-end gap-3 py-2">
                    {showTitle && <h3 className="mr-auto">Light Controls</h3>}
                    <button
                        type="button"
                        popoverTarget={id}
                        popoverTargetAction="hide"
                        aria-label="Close"
                        className={variants({ size: "icon", variant: "ghost" })}
                    >
                        <XIcon />
                    </button>
                </div>
                <div className="flex min-w-24 justify-center">{children}</div>
            </div>
        </>
    );
}

function LightAccordion({ power, children }: { power: React.ReactNode; children: React.ReactNode }) {
    const [expanded, setExpanded] = useState(false);
    const id = useId();
    return (
        <div className="flex">
            <div className="flex flex-col justify-between">
                <button
                    type="button"
                    aria-label="Light controls"
                    aria-expanded={expanded}
                    aria-controls={id}
                    className="w-fit rounded-md bg-secondary p-2 outline-4 focus-visible:ring-4 focus-visible:ring-ring"
                    onClick={() => setExpanded(!expanded)}
                >
                    <ChevronRightIcon
                        className={cn("size-4 text-muted-foreground transition-transform", expanded && "rotate-180")}
                    />
                </button>
                {power}
            </div>
            <div
                id={id}
                inert={!expanded}
                className={cn(
                    "-my-4 grid overflow-hidden py-4 transition-[grid-template-columns] duration-200 motion-reduce:transition-none",
                    expanded ? "grid-cols-[1fr]" : "grid-cols-[0fr]",
                )}
            >
                <div className="min-w-0">
                    <div className="w-max px-4">{children}</div>
                </div>
            </div>
        </div>
    );
}

export function LightControls(props: LightControlsProps) {
    const { variant, supportsColor, supportsColorTemp, minTemp, maxTemp, setActiveMode } = props;
    const separate = variant === "SeperatePopups";
    const temperatureMode =
        supportsColorTemp && (!supportsColor || !props.activeMode || props.activeMode === "color_temp");
    const [r, g, b] = props.rgbColor ?? [255, 255, 255];
    const power = (
        <Button type="button" size="icon" aria-label="Toggle power" aria-pressed={props.on} onClick={props.onToggle}>
            <PowerIcon />
        </Button>
    );
    const temperature = supportsColorTemp && (
        <LightSlider
            label="Color temperature"
            min={minTemp}
            max={maxTemp}
            step={50}
            value={props.colorTempK ?? minTemp}
            disabled={!separate && !temperatureMode}
            gradient={`linear-gradient(to top, rgb(${kelvinToRGB(minTemp)}), rgb(${kelvinToRGB(maxTemp)}))`}
            onChange={(value) => {
                props.setColorTempK(value);
                setActiveMode("color_temp");
            }}
        />
    );
    const color = supportsColor && (
        <div inert={!separate && temperatureMode} className="inert:opacity-40">
            <RgbColorPicker
                color={{ r, g, b }}
                style={{ height: separate ? "11rem" : "7.75rem" }}
                onChange={(c) => {
                    props.setRgbColor([c.r, c.g, c.b]);
                    setActiveMode("rgb");
                }}
            />
        </div>
    );
    const controls = (
        <div className="flex gap-4">
            {temperature}
            <div className="flex flex-col justify-end gap-4">
                {color}
                <div className={cn("flex justify-between gap-2", variant === "Popup" && "justify-end")}>
                    {variant === "Default" && power}
                    {supportsColor && supportsColorTemp && (
                        <Button
                            type="button"
                            className={variant === "Accordion" ? "w-full" : undefined}
                            onClick={() => setActiveMode(temperatureMode ? "rgb" : "color_temp")}
                        >
                            Switch to {temperatureMode ? "RGB" : variant === "Popup" ? "Temperature" : "Temp"}
                        </Button>
                    )}
                </div>
            </div>
        </div>
    );

    return (
        <div className="flex w-fit gap-4 [anchor-name:--ha-light] [anchor-scope:--ha-light]">
            <LightSlider
                label="Brightness"
                min={0}
                max={255}
                step={5}
                value={props.brightness}
                onChange={props.setBrightness}
            />
            {variant === "Default" ? (
                controls
            ) : !supportsColor && !supportsColorTemp ? (
                <div className="self-end">{power}</div>
            ) : variant === "Accordion" ? (
                <LightAccordion power={power}>{controls}</LightAccordion>
            ) : (
                <div className="flex flex-col justify-between">
                    {separate ? (
                        <>
                            {supportsColorTemp && (
                                <ControlPopover
                                    title="Temperature"
                                    variants={props.popoverButtonVariants}
                                    icon={<ThermometerIcon className="size-6" />}
                                    onOpen={() => setActiveMode("color_temp")}
                                >
                                    {temperature}
                                </ControlPopover>
                            )}
                            {supportsColor && (
                                <ControlPopover
                                    title="RGB"
                                    variants={props.popoverButtonVariants}
                                    icon={<PaintbrushVerticalIcon className="size-6" />}
                                    onOpen={() => setActiveMode("rgb")}
                                >
                                    {color}
                                </ControlPopover>
                            )}
                        </>
                    ) : (
                        <ControlPopover
                            title="Light controls"
                            variants={props.popoverButtonVariants}
                            showTitle
                            icon={<SettingsIcon className="size-6" />}
                        >
                            {controls}
                        </ControlPopover>
                    )}
                    {power}
                </div>
            )}
        </div>
    );
}
