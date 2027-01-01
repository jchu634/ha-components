"use client";

import { useState } from "react";
import { LightControls, type LightVariants } from "@/components/ha-ui/light-controls";

export function useMockLight(initialBrightness = 130) {
    const [on, setOn] = useState(true);
    const [brightness, setBrightness] = useState(initialBrightness);
    const [colorTempK, setColorTempK] = useState(3500);
    const [rgbColor, setRgbColor] = useState<[number, number, number]>([87, 150, 245]);
    const [activeMode, setActiveMode] = useState("color_temp");

    return {
        on,
        setOn,
        onToggle: () => setOn(!on),
        brightness,
        setBrightness(value: number) {
            setOn(value > 0);
            setBrightness(value);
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
