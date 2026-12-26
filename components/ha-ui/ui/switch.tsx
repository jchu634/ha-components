"use client";

import type * as React from "react";
import { Switch as ShadcnSwitch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { getSwitchStyle, type SwitchStyle, switchClassName } from "./switch-style";

type SwitchProps = Omit<React.ComponentProps<typeof ShadcnSwitch>, "size" | "style" | "className"> & {
    className?: string;
    style?: SwitchStyle;
};

function Switch({ className, style, ...props }: SwitchProps) {
    return <ShadcnSwitch style={getSwitchStyle(style)} className={cn(switchClassName, className)} {...props} />;
}

export { Switch };
