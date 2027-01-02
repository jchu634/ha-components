"use client";

import { useState } from "react";
import { FanControls, type FanVariants } from "@/components/ha-ui/fan-controls";
import { Switch } from "@/components/ha-ui/ui/switch";

export function useMockFan() {
    const [on, setOn] = useState(true);
    const [speed, setSpeed] = useState(75);
    const [oscillating, setOscillating] = useState(true);

    return {
        on,
        onPowerChange: setOn,
        speed: on ? speed : 0,
        onSpeedChange(value: number) {
            setOn(value > 0);
            if (value > 0) setSpeed(value);
        },
        oscillating,
        onOscillate: () => setOscillating((value) => !value),
    };
}

export default function FanPreview({ variant = "VerticalSlider" }: { variant?: FanVariants }) {
    const controls = useMockFan();
    return (
        <div className="grid gap-4">
            <div className="flex items-center justify-between gap-3">
                Ceiling fan
                <Switch
                    aria-label="Ceiling fan"
                    checked={controls.on}
                    onCheckedChange={controls.onPowerChange}
                    style={{ "--switch-width": "4rem", "--switch-height": "1.75rem" }}
                />
            </div>
            <FanControls {...controls} variant={variant} />
        </div>
    );
}
