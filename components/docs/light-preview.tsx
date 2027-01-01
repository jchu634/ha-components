"use client";

import { useState } from "react";
import { LightControls, type LightVariants } from "@/components/ha-ui/light-controls";

const defaultBrightness = 130;
const defaultRgb: [number, number, number] = [87, 150, 245];

export function useMockLight(initialBrightness = defaultBrightness, initialTemperature = 3500) {
    const [on, setOn] = useState(initialBrightness > 0);
    const [lastBrightness, setLastBrightness] = useState(initialBrightness || defaultBrightness);
    const [colorTempK, setColorTempK] = useState(initialTemperature);
    const [rgbColor, setRgbColor] = useState(defaultRgb);
    const [activeMode, setActiveMode] = useState("color_temp");

    return {
        on,
        onToggle: () => setOn((current) => !current),
        brightness: on ? lastBrightness : 0,
        setBrightness(value: number) {
            setOn(value > 0);
            if (value > 0) setLastBrightness(value);
        },
        applyPreset(brightness: number, temperature: number) {
            setOn(brightness > 0);
            setLastBrightness(brightness || defaultBrightness);
            setColorTempK(temperature);
            setRgbColor(defaultRgb);
            setActiveMode("color_temp");
        },
        colorTempK,
        setColorTempK(value: number) {
            setOn(true);
            setColorTempK(value);
        },
        rgbColor,
        setRgbColor(value: [number, number, number]) {
            setOn(true);
            setRgbColor(value);
        },
        activeMode,
        setActiveMode,
        minTemp: 2000,
        maxTemp: 6500,
        supportsColor: true,
        supportsColorTemp: true,
    };
}

export default function LightPreview({ variant = "Default" }: { variant?: LightVariants }) {
    const light = useMockLight();
    return <LightControls {...light} variant={variant} />;
}
