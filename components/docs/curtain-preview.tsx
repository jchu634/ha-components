"use client";

import { useEffect, useState } from "react";
import type { CurtainProps } from "@/components/ha-ui/curtain";
import { CurtainControls } from "@/components/ha-ui/curtain-controls";

function advance(position: number, destination: number) {
    const next = position + Math.sign(destination - position);
    return { position: next, target: next === destination ? null : destination };
}

export function useMockCurtain() {
    const [{ position, target }, setTravel] = useState<{ position: number; target: number | null }>({
        position: 60,
        target: null,
    });

    useEffect(() => {
        if (target === null) return;
        const timer = setInterval(() => {
            setTravel((current) => (current.target === target ? advance(current.position, target) : current));
        }, 30);
        return () => clearInterval(timer);
    }, [target]);

    function move(open: boolean) {
        setTravel(advance(position, open ? 100 : 0));
    }

    return {
        position,
        onPositionChange: (value: number) => setTravel({ position: value, target: null }),
        toggle: { open: (target ?? position) > 0, onOpenChange: move },
        rocker: {
            onMove: (direction: "open" | "close") => move(direction === "open"),
            onStop: () => setTravel({ position, target: null }),
        },
    };
}

export default function CurtainPreview({ preview, controls = ["slider"] }: Pick<CurtainProps, "preview" | "controls">) {
    const { position, onPositionChange, toggle, rocker } = useMockCurtain();
    return (
        <CurtainControls
            preview={preview}
            position={position}
            onPositionChange={controls.includes("slider") ? onPositionChange : undefined}
            toggle={controls.includes("toggle") ? toggle : undefined}
            rocker={controls.includes("rocker") ? rocker : undefined}
        />
    );
}
