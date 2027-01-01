import { createContext, useContext } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

// Radix mounts the open menu outside the gallery, so it needs the same theme explicitly.
export const PreviewTheme = createContext<"light" | "dark" | undefined>(undefined);

export function ChoiceSelect<T extends string>({
    id,
    label,
    value,
    values,
    names,
    onChange,
    className,
}: {
    id?: string;
    label: string;
    value: T;
    values: readonly T[];
    names?: Record<T, string>;
    onChange: (value: T) => void;
    className?: string;
}) {
    const mode = useContext(PreviewTheme);
    return (
        <Select
            value={value}
            onValueChange={(next) => {
                const option = values.find((item) => item === next);
                if (option) onChange(option);
            }}
        >
            <SelectTrigger id={id} size="sm" aria-label={label} className={className}>
                <SelectValue />
            </SelectTrigger>
            <SelectContent data-preview-theme={mode} position="popper" align="end" className="border-foreground/30">
                {values.map((option) => (
                    <SelectItem key={option} value={option}>
                        {names?.[option] ?? option.charAt(0).toUpperCase() + option.slice(1)}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
