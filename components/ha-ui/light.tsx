"use client";
import { useEffect, useRef, useState } from "react";
import { LightControls, type LightVariants } from "@/components/ha-ui/light-controls";
import { useEntityState } from "@/components/ha-ui/use-entity";
import { haWebSocket } from "@/lib/haWebsocket";
import type { EntityId } from "@/types/entity-types";

export type { LightVariants } from "@/components/ha-ui/light-controls";

export interface LightProps {
    /**
     * HomeAssistant Entity Name
     */
    entity: EntityId;
    /**
     * Shows the RGB Colour Picker, overriding Home Assistant's supportedfeatures
     */
    overrideSupportColorRGB?: boolean;
    /**
     * Variant of controls UI
     */
    variant?: LightVariants;
}

type RGB = [number, number, number];

interface LightEntityAttributes {
    brightness?: number | null;
    color_temp_kelvin?: number | null;
    rgb_color?: RGB | null;
    color_mode?: string | null;
    supported_color_modes?: string[];
    min_color_temp_kelvin?: number;
    max_color_temp_kelvin?: number;
}

function withinTolerance(reported: number | RGB, pending: number | RGB, tolerance: number) {
    if (typeof reported === "number" && typeof pending === "number") {
        return Math.abs(reported - pending) <= tolerance;
    }
    return (
        Array.isArray(reported) &&
        Array.isArray(pending) &&
        reported.every((channel, index) => Math.abs(channel - pending[index]) <= tolerance)
    );
}

// Send the first change immediately and keep the latest input visible while HA catches up.
function useLightValue<K extends "brightness" | "color_temp_kelvin" | "rgb_color">(
    entity: EntityId,
    attributes: LightEntityAttributes | undefined,
    name: K,
    interval: number,
    tolerance: number,
) {
    type Value = NonNullable<LightEntityAttributes[K]>;
    const [value, setValue] = useState<Value | null>(null);
    const pending = useRef<{ value: Value; expires: number } | null>(null);
    const queued = useRef<Value | null>(null);
    const timer = useRef<number | undefined>(undefined);

    useEffect(() => {
        const reported = attributes?.[name];
        if (reported == null || (Array.isArray(reported) && reported.length !== 3)) return;
        const request = pending.current;
        if (request && Date.now() < request.expires && !withinTolerance(reported, request.value, tolerance)) return;
        pending.current = null;
        setValue(reported);
    }, [attributes, name, tolerance]);

    useEffect(() => () => window.clearTimeout(timer.current), []);

    function send(next: Value) {
        haWebSocket.callService("light", "turn_on", { entity_id: entity, [name]: next });
    }

    function change(next: Value) {
        setValue(next);
        // A failed or heavily rounded request must not block future HA updates indefinitely.
        pending.current = { value: next, expires: Date.now() + 2000 };
        if (timer.current !== undefined) {
            queued.current = next;
            return;
        }
        send(next);
        timer.current = window.setTimeout(() => {
            timer.current = undefined;
            if (queued.current !== null) {
                send(queued.current);
                queued.current = null;
            }
        }, interval);
    }

    return [value, change] as const;
}

export function Light(props: LightProps) {
    return <EntityLight key={props.entity} {...props} />;
}

function EntityLight({ entity, overrideSupportColorRGB = false, variant = "Default" }: LightProps) {
    const state = useEntityState(entity);
    const attributes = state?.attributes as LightEntityAttributes | undefined;
    const [brightness, setBrightness] = useLightValue(entity, attributes, "brightness", 150, 2);
    const [colorTempK, setColorTempK] = useLightValue(entity, attributes, "color_temp_kelvin", 200, 50);
    const [rgbColor, setRgbColor] = useLightValue(entity, attributes, "rgb_color", 200, 2);
    const [activeMode, setActiveMode] = useState<string | null>(null);
    const modes = attributes?.supported_color_modes ?? [];
    const supportsColor = modes.some((mode) => ["hs", "rgb", "rgbw", "rgbww", "xy"].includes(mode));

    return (
        <LightControls
            variant={variant}
            on={state?.state === "on"}
            onToggle={() => haWebSocket.callService("light", "toggle", { entity_id: entity })}
            brightness={brightness ?? 128}
            setBrightness={setBrightness}
            supportsColor={supportsColor || overrideSupportColorRGB}
            supportsColorTemp={modes.includes("color_temp")}
            minTemp={attributes?.min_color_temp_kelvin ?? 2000}
            maxTemp={attributes?.max_color_temp_kelvin ?? 6500}
            colorTempK={colorTempK}
            setColorTempK={setColorTempK}
            rgbColor={rgbColor}
            setRgbColor={setRgbColor}
            activeMode={activeMode ?? attributes?.color_mode ?? null}
            setActiveMode={setActiveMode}
        />
    );
}
