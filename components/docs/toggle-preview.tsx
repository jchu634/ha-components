"use client";
import type * as React from "react";
import { Switch } from "@/components/ha-ui/ui/switch";

export default function TogglePreview({ style, ...props }: React.ComponentProps<typeof Switch>) {
    return (
        <Switch
            aria-label="Toggle entity preview"
            style={{ "--switch-width": "6rem", "--switch-height": "2rem", ...style }}
            {...props}
        />
    );
}
