"use client";

import { Check, Fan, Power } from "lucide-react";
import type { PointerEvent } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type FanVariants = "VerticalSlider" | "SpeedDial" | "SpeedSteps";

type SpeedProps = {
    speed: number;
    step?: number;
    onSpeedChange: (speed: number) => void;
};

type FanControlsProps = {
    variant?: FanVariants;
    on: boolean;
    onPowerChange?: (on: boolean) => void;
    oscillating?: boolean;
    onOscillate?: () => void;
    speed: number;
    step?: number;
    onSpeedChange?: (speed: number) => void;
};

function Rotor({ speed, className }: { speed: number; className: string }) {
    return (
        <Fan
            className={cn(className, speed ? "motion-safe:animate-spin text-primary" : "text-muted-foreground")}
            style={{ animationDuration: speed ? `${120 / speed}s` : undefined }}
        />
    );
}

function SpeedDial({ speed, step, onSpeedChange }: SpeedProps) {
    function turn(event: PointerEvent<HTMLInputElement>) {
        const bounds = event.currentTarget.getBoundingClientRect();
        const x = event.clientX - bounds.left - bounds.width / 2;
        const y = event.clientY - bounds.top - bounds.height / 2;
        if (Math.hypot(x, y) < bounds.width * 0.25) return;
        const angle = (Math.atan2(x, -y) * 180) / Math.PI;
        onSpeedChange(Math.max(0, Math.min(100, Math.round((angle + 135) / 2.7))));
    }

    return (
        <div className="relative mx-auto size-40 rounded-full has-focus-visible:ring-2 has-focus-visible:ring-ring">
            <svg aria-hidden="true" viewBox="0 0 160 160" className="size-full">
                <g
                    transform="rotate(135 80 80)"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="13"
                    strokeLinecap="round"
                >
                    <circle cx="80" cy="80" r="66" pathLength="400" strokeDasharray="300 400" className="text-muted" />
                    {speed > 0 && (
                        <circle
                            cx="80"
                            cy="80"
                            r="66"
                            pathLength="400"
                            strokeDasharray={`${speed * 3} 400`}
                            className="text-primary"
                        />
                    )}
                    <rect
                        x="138"
                        y="72"
                        width="16"
                        height="16"
                        rx="8"
                        transform={`rotate(${speed * 2.7} 80 80)`}
                        strokeWidth="4"
                        className="fill-white text-primary drop-shadow-sm"
                    />
                </g>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5">
                <Rotor speed={speed} className="size-8" />
                <span className="text-2xl font-semibold tracking-tight tabular-nums">
                    {speed ? `${speed}%` : "Off"}
                </span>
            </div>
            <div className="absolute inset-x-7 bottom-1 flex justify-between text-xs text-muted-foreground">
                <span>0</span>
                <span>100</span>
            </div>
            <input
                type="range"
                aria-label="Fan speed"
                aria-valuetext={`${speed}%`}
                step={step}
                value={speed}
                className="absolute inset-0 size-full cursor-grab touch-none opacity-0 active:cursor-grabbing"
                onChange={(event) => onSpeedChange(event.currentTarget.valueAsNumber)}
                onPointerDown={(event) => {
                    event.preventDefault();
                    event.currentTarget.focus();
                    event.currentTarget.setPointerCapture(event.pointerId);
                    turn(event);
                }}
                onPointerMove={(event) => {
                    if (event.currentTarget.hasPointerCapture(event.pointerId)) turn(event);
                }}
            />
        </div>
    );
}

const levels = [
    { name: "Low", speed: 33, height: "h-10" },
    { name: "Med", speed: 67, height: "h-20" },
    { name: "High", speed: 100, height: "h-30" },
];

function SpeedSteps({ speed, onSpeedChange }: SpeedProps) {
    const selected = speed === 0 ? -1 : Math.max(0, Math.round((speed * 3) / 100) - 1);
    return (
        <div className="mx-auto grid w-full max-w-64 gap-4">
            <div className="grid grid-cols-3 items-end gap-3">
                {levels.map((step, index) => (
                    <button
                        type="button"
                        key={step.name}
                        aria-pressed={index === selected}
                        className="group grid cursor-pointer gap-2 text-sm outline-ring outline-offset-2 focus-visible:outline-2 aria-pressed:font-semibold rounded-ha-button"
                        onClick={() => onSpeedChange(step.speed)}
                    >
                        <span
                            className={cn(
                                "grid place-items-center rounded-[inherit] border transition-colors",
                                step.height,
                                index === selected
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-foreground/50 bg-foreground/10 group-hover:bg-foreground/20",
                            )}
                        >
                            {index === selected && <Check aria-hidden className="size-5" strokeWidth={3} />}
                        </span>
                        {step.name}
                    </button>
                ))}
            </div>
            <Button
                type="button"
                size="lg"
                variant={speed === 0 ? "default" : "outline"}
                aria-pressed={speed === 0}
                onClick={() => onSpeedChange(0)}
            >
                <Power /> Off
            </Button>
        </div>
    );
}

function SpeedSlider({ speed, step, onSpeedChange }: SpeedProps) {
    return (
        <div
            data-slot="slider-track"
            className="relative min-h-44 w-7.5 shrink-0 bg-muted outline-ring outline-offset-4 focus-within:outline-2 active:outline-2 rounded-ha-slider"
        >
            <input
                type="range"
                aria-label="Fan speed"
                aria-orientation="vertical"
                aria-valuetext={`${speed}%`}
                step={step}
                value={speed}
                onChange={(event) => onSpeedChange(event.currentTarget.valueAsNumber)}
                className="peer absolute inset-0 z-10 m-0 size-full cursor-pointer touch-none opacity-0 [direction:rtl] [writing-mode:vertical-lr]"
            />
            <span className="absolute inset-0 overflow-hidden rounded-[inherit]">
                <span className="absolute inset-x-0 bottom-0 bg-primary" style={{ height: `${speed}%` }} />
            </span>
            <span
                className="pointer-events-none absolute left-1/2 h-[6px] w-[20px] -translate-x-1/2 rounded-[inherit] bg-indigo-950 shadow-sm outline-1 outline-white peer-hover:ring-2 peer-focus-visible:ring-4 peer-focus-visible:ring-ring"
                style={{ bottom: `calc(${speed}% - ${speed * 0.06}px)` }}
            />
        </div>
    );
}

export function FanControls({
    variant = "VerticalSlider",
    on,
    onPowerChange,
    oscillating = false,
    onOscillate,
    speed,
    step,
    onSpeedChange,
}: FanControlsProps) {
    const oscillate = onOscillate && (
        <Button
            type="button"
            size="lg"
            variant={oscillating ? "default" : "secondary"}
            aria-pressed={oscillating}
            onClick={onOscillate}
        >
            Oscillate
        </Button>
    );
    if (!onSpeedChange) return oscillate ?? null;
    const speedProps = { speed, step, onSpeedChange };
    if (variant === "SpeedSteps") return <SpeedSteps {...speedProps} />;
    const power = onPowerChange && (
        <Button type="button" size="lg" variant="outline" onClick={() => onPowerChange(!on)}>
            <Power /> {on ? "Turn off" : "Turn on"}
        </Button>
    );
    if (variant === "SpeedDial") {
        return (
            <div className="grid justify-items-center gap-2">
                <SpeedDial {...speedProps} />
                <div className="flex flex-wrap justify-center gap-2">
                    {power}
                    {oscillate}
                </div>
            </div>
        );
    }
    return (
        <div className="flex justify-center gap-6">
            <SpeedSlider {...speedProps} />
            <div className="flex min-w-28 flex-col justify-center gap-2 px-1">
                <span className="mb-2 flex items-center justify-center gap-2 text-xl font-semibold tabular-nums">
                    <Rotor speed={speed} className="size-6" />
                    {speed ? `${speed}%` : "Off"}
                </span>
                {power}
                {oscillate}
            </div>
        </div>
    );
}
