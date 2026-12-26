"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { LightControls, type LightVariants } from "@/components/ha-ui/light-controls";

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

// ---------- Utility Functions ----------
function throttle<F extends (...args: never[]) => void>(fn: F, limit: number) {
    let inThrottle = false;
    let lastArgs: Parameters<F> | null = null;
    return (...args: Parameters<F>) => {
        if (!inThrottle) {
            fn(...args);
            inThrottle = true;
            setTimeout(() => {
                inThrottle = false;
                if (lastArgs) {
                    fn(...lastArgs);
                    lastArgs = null;
                }
            }, limit);
        } else {
            lastArgs = args;
        }
    };
}

interface LightEntityAttributes {
    brightness?: number | null;
    color_temp_kelvin?: number | null;
    rgb_color?: [number, number, number] | null;
    color_mode?: string | null;
    supported_color_modes?: string[];
    min_color_temp_kelvin?: number;
    max_color_temp_kelvin?: number;
}

interface LightEntityState {
    state: string;
    attributes?: LightEntityAttributes;
}

export function Light({ entity, overrideSupportColorRGB = false, variant = "Default" }: LightProps) {
    const [brightness, setBrightness] = useState(128);
    const [colorTempK, setColorTempK] = useState<number | null>(null);
    const [rgbColor, setRgbColor] = useState<[number, number, number] | null>(null);

    const [state, setState] = useState("off");
    const [activeMode, setActiveMode] = useState<string | null>(null);

    const [supportsColor, setSupportsColor] = useState(false);
    const [supportsColorTemp, setSupportsColorTemp] = useState(false);
    const [minTemp, setMinTemp] = useState(2000);
    const [maxTemp, setMaxTemp] = useState(6500);

    const pendingBrightness = useRef<number | null>(null);
    const pendingTemp = useRef<number | null>(null);
    const pendingRgb = useRef<[number, number, number] | null>(null);

    // Throttled API Calls

    const throttledSetBrightness = useMemo(
        () =>
            throttle((value: number) => {
                pendingBrightness.current = value;
                haWebSocket.callService("light", "turn_on", {
                    entity_id: entity,
                    brightness: value,
                });
            }, 150), // Throttle: 150ms per update
        [entity],
    );

    const throttledColorTemp = useMemo(
        () =>
            throttle((kelvin: number) => {
                pendingTemp.current = kelvin;
                haWebSocket.callService("light", "turn_on", {
                    entity_id: entity,
                    color_temp_kelvin: kelvin,
                });
            }, 200),
        [entity],
    );

    const throttledRgb = useMemo(
        () =>
            throttle((rgb: [number, number, number]) => {
                pendingRgb.current = rgb;
                haWebSocket.callService("light", "turn_on", {
                    entity_id: entity,
                    rgb_color: rgb,
                });
            }, 200),
        [entity],
    );

    useEffect(() => {
        // Load Initial State
        haWebSocket.getState<LightEntityState>(entity).then((data) => {
            if (data) {
                const { attributes } = data;
                setState(data.state);
                if (attributes?.brightness !== undefined && attributes?.brightness !== null) {
                    setBrightness(attributes.brightness);
                }
                if (attributes?.color_temp_kelvin && attributes?.color_temp_kelvin !== null) {
                    setColorTempK(attributes.color_temp_kelvin);
                }
                if (attributes?.rgb_color !== undefined && attributes?.rgb_color !== null) {
                    setRgbColor(attributes.rgb_color);
                }
                if (attributes?.color_mode) {
                    setActiveMode(attributes.color_mode);
                }

                // Detect supported Color Features
                const modes: string[] = attributes?.supported_color_modes || [];
                if (modes.includes("color_temp")) {
                    setSupportsColorTemp(true);
                    setMinTemp(attributes?.min_color_temp_kelvin || 2000);
                    setMaxTemp(attributes?.max_color_temp_kelvin || 6500);
                }
                if (
                    modes.includes("hs") ||
                    modes.includes("rgb") ||
                    modes.includes("rgbw") ||
                    modes.includes("rgbww") ||
                    modes.includes("xy")
                ) {
                    setSupportsColor(true);
                }
            }
        });
        // Subscribe to state updates
        const handler = (newState: LightEntityState) => {
            setState(newState.state);
            const { attributes } = newState;

            // Brightness confirm with tolerance
            if (attributes?.brightness !== undefined && attributes?.brightness !== null) {
                if (pendingBrightness.current !== null) {
                    if (Math.abs(attributes.brightness - pendingBrightness.current) <= 2) {
                        setBrightness(attributes.brightness);
                        pendingBrightness.current = null;
                    } else {
                        return; // rollback -> ignore
                    }
                } else {
                    setBrightness(attributes.brightness);
                }
            }

            // Color Temp confirm with tolerance
            if (attributes?.color_temp_kelvin !== undefined && attributes?.color_temp_kelvin !== null) {
                if (pendingTemp.current !== null) {
                    if (Math.abs(attributes.color_temp_kelvin - pendingTemp.current) <= 50) {
                        setColorTempK(attributes.color_temp_kelvin);
                        pendingTemp.current = null;
                    } else {
                        return;
                    }
                } else {
                    setColorTempK(attributes.color_temp_kelvin);
                }
            }

            // RGB confirm with tolerance
            if (
                attributes?.rgb_color !== undefined &&
                attributes?.rgb_color !== null &&
                attributes.rgb_color.length === 3
            ) {
                const [r, g, b] = attributes.rgb_color;
                if (pendingRgb.current !== null) {
                    const [pr, pg, pb] = pendingRgb.current;
                    if (Math.abs(r - pr) <= 2 && Math.abs(g - pg) <= 2 && Math.abs(b - pb) <= 2) {
                        setRgbColor([r, g, b]);
                        pendingRgb.current = null;
                    } else {
                        return;
                    }
                } else {
                    setRgbColor([r, g, b]);
                }
            }
        };
        haWebSocket.addStateListener(entity, handler);

        return () => haWebSocket.removeStateListener(entity, handler);
    }, [entity]);

    return (
        <LightControls
            variant={variant}
            on={state === "on"}
            onToggle={() => haWebSocket.callService("light", "toggle", { entity_id: entity })}
            brightness={brightness}
            setBrightness={(value) => {
                setBrightness(value);
                throttledSetBrightness(value);
            }}
            supportsColor={supportsColor || overrideSupportColorRGB}
            supportsColorTemp={supportsColorTemp}
            minTemp={minTemp}
            maxTemp={maxTemp}
            colorTempK={colorTempK}
            setColorTempK={(value) => {
                setColorTempK(value);
                throttledColorTemp(value);
            }}
            rgbColor={rgbColor}
            setRgbColor={(value) => {
                setRgbColor(value);
                throttledRgb(value);
            }}
            activeMode={activeMode}
            setActiveMode={setActiveMode}
        />
    );
}
