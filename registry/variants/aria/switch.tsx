"use client";

import type { ComponentProps } from "react";
import { getSwitchStyle, type SwitchStyle, switchClassName } from "@/components/ha-ui/ui/switch-style";
import { Switch as ShadcnSwitch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

type SwitchProps = Omit<
    ComponentProps<typeof ShadcnSwitch>,
    "size" | "style" | "className" | "isSelected" | "defaultSelected" | "onChange" | "isDisabled" | "isReadOnly"
> & {
    checked?: boolean;
    defaultChecked?: boolean;
    onCheckedChange?: (checked: boolean) => void;
    disabled?: boolean;
    readOnly?: boolean;
    className?: string;
    style?: SwitchStyle;
};

function Switch({
    checked,
    defaultChecked,
    onCheckedChange,
    disabled,
    readOnly,
    className,
    style,
    ...props
}: SwitchProps) {
    return (
        <ShadcnSwitch
            {...props}
            isSelected={checked}
            defaultSelected={defaultChecked}
            onChange={onCheckedChange}
            isDisabled={disabled}
            isReadOnly={readOnly}
            style={getSwitchStyle(style)}
            className={cn(switchClassName, className)}
        />
    );
}

export { Switch };
