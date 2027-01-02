"use client";

import { FoldHorizontal, GripVertical, UnfoldHorizontal } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useRef } from "react";
import { Switch } from "@/components/ha-ui/ui/switch";
import { cn } from "@/lib/utils";

export type CurtainPreview = "Curtain" | "Percentage";

type RockerProps = {
    onMove: (direction: "open" | "close") => void;
    onStop: () => void;
};

type CurtainControlsProps = {
    position: number;
    preview?: CurtainPreview;
    toggle?: { open: boolean; onOpenChange: (open: boolean) => void } | { open: boolean; control: ReactNode };
    onPositionChange?: (position: number) => void;
    rocker?: RockerProps;
};

function CurtainIcon({ position }: { position: number }) {
    const fraction = position / 100;
    const top = 88 - 54 * fraction;
    const waist = 88 - 73 * fraction;
    const hem = 88 - 62 * fraction;
    const panel = `M10 14 H${top} Q${top} 60 ${waist} 84 Q${hem} 100 ${hem} 116 H10 Z`;

    return (
        <svg
            viewBox="0 0 180 120"
            role="img"
            aria-label={`${position}% open`}
            className="h-28 w-auto fill-black dark:fill-white"
        >
            <rect x="3" y="2" width="174" height="8" rx="1" />
            <path d={panel} />
            <path d={panel} transform="translate(180 0) scale(-1 1)" />
        </svg>
    );
}

function Rocker({ position, onMove, onStop }: RockerProps & { position: number }) {
    const held = useRef(false);
    const stopRef = useRef(onStop);
    useEffect(() => {
        stopRef.current = onStop;
    }, [onStop]);

    const stop = useCallback(() => {
        if (!held.current) return;
        held.current = false;
        stopRef.current();
    }, []);

    useEffect(() => {
        window.addEventListener("blur", stop);
        return () => {
            window.removeEventListener("blur", stop);
            stop();
        };
    }, [stop]);

    return (
        <div className="grid gap-2">
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
                {(["open", "close"] as const).map((direction) => (
                    <button
                        type="button"
                        key={direction}
                        disabled={position === (direction === "open" ? 100 : 0)}
                        className="flex h-16 cursor-pointer touch-none flex-col items-center justify-center gap-1 rounded-lg border bg-card text-sm font-medium shadow-xs outline-ring select-none focus-visible:outline-2 active:bg-primary active:text-primary-foreground disabled:opacity-50"
                        onPointerDown={(event) => {
                            if (event.button !== 0 || !event.isPrimary) return;
                            event.currentTarget.focus();
                            event.currentTarget.setPointerCapture(event.pointerId);
                            held.current = true;
                            onMove(direction);
                        }}
                        onLostPointerCapture={stop}
                        onPointerUp={stop}
                        onPointerCancel={stop}
                        onKeyDown={(event) => {
                            if (event.key === " " || event.key === "Enter") {
                                event.preventDefault();
                                if (!event.repeat) {
                                    held.current = true;
                                    onMove(direction);
                                }
                            }
                        }}
                        onKeyUp={(event) => {
                            if (event.key === " " || event.key === "Enter") stop();
                        }}
                        onBlur={stop}
                    >
                        {direction === "open" ? (
                            <UnfoldHorizontal className="size-5" />
                        ) : (
                            <FoldHorizontal className="size-5" />
                        )}
                        {direction === "open" ? "Open" : "Close"}
                    </button>
                ))}
            </div>
            <span className="text-center text-xs text-muted-foreground">Hold to move · Release to stop</span>
        </div>
    );
}

export function CurtainControls({
    position,
    preview = "Curtain",
    toggle,
    onPositionChange,
    rocker,
}: CurtainControlsProps) {
    return (
        <div className="mx-auto grid w-full max-w-72 gap-5">
            <div className="grid h-28 place-items-center">
                {preview === "Curtain" ? (
                    <CurtainIcon position={position} />
                ) : (
                    <span className="flex items-baseline gap-2 text-4xl font-semibold tracking-tight tabular-nums">
                        {position}%{" "}
                        <span className="text-base font-normal tracking-normal text-muted-foreground">open</span>
                    </span>
                )}
            </div>
            {toggle && (
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-4 text-sm font-medium">
                    <span className={cn("text-right", toggle.open && "text-muted-foreground")}>Closed</span>
                    {"control" in toggle ? (
                        toggle.control
                    ) : (
                        <Switch
                            aria-label="Curtain open"
                            checked={toggle.open}
                            onCheckedChange={toggle.onOpenChange}
                            style={{ "--switch-width": "4rem", "--switch-height": "1.75rem" }}
                        />
                    )}
                    <span className={cn(!toggle.open && "text-muted-foreground")}>Open</span>
                </div>
            )}
            {onPositionChange && (
                <div className="relative flex h-9 items-center rounded-full bg-muted ring-1 ring-foreground/50 outline-ring outline-offset-4 focus-within:outline-2 active:outline-2">
                    <div
                        className="flex h-full items-center justify-end rounded-full bg-primary pr-2"
                        style={{ width: `calc(2.25rem + (100% - 2.25rem) * ${position / 100})` }}
                    >
                        <GripVertical className="size-5 text-primary-foreground" />
                    </div>
                    <input
                        type="range"
                        aria-label="Curtain position"
                        aria-valuetext={`${position}% open`}
                        value={position}
                        onChange={(event) => onPositionChange(event.currentTarget.valueAsNumber)}
                        className="absolute inset-0 size-full cursor-ew-resize touch-none appearance-none opacity-0 [&::-webkit-slider-thumb]:size-9 [&::-webkit-slider-thumb]:appearance-none [&::-moz-range-thumb]:size-9"
                    />
                </div>
            )}
            {rocker && <Rocker {...rocker} position={position} />}
        </div>
    );
}
