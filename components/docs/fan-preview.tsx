"use client";

import { useState } from "react";
import { FanControls, type FanVariants } from "@/components/ha-ui/fan-controls";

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
            <FanControls {...controls} variant={variant} />
        </div>
    );
}
