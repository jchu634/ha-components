"use client";
import type * as React from "react";
import { Switch } from "@/components/ha-ui/ui/switch";
export default function TriggerButtonPreview({ ...props }: React.ComponentProps<typeof Switch>) {
    return (
        <Switch
            title="Button that Triggers Stuff"
            {...props}
            style={{ "--switch-width": "6rem", "--switch-height": "2rem" } as React.CSSProperties}
        ></Switch>
    );
}
