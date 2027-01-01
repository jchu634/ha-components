"use client";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function ChoiceSelect<T extends string>({
    id,
    contentProps,
    label,
    value,
    values,
    names,
    onChange,
    className,
}: {
    id?: string;
    contentProps?: React.ComponentProps<typeof SelectContent>;
    label: string;
    value: T;
    values: readonly T[];
    names?: Record<T, string>;
    onChange: (value: T) => void;
    className?: string;
}) {
    const items = values.map((option) => ({
        value: option,
        label: names?.[option] ?? option.charAt(0).toUpperCase() + option.slice(1),
    }));
    return (
        <Select
            items={items}
            value={value}
            onValueChange={(next) => {
                if (next !== null) onChange(next);
            }}
        >
            <SelectTrigger id={id} size="sm" aria-label={label} className={className}>
                <SelectValue />
            </SelectTrigger>
            <SelectContent
                alignItemWithTrigger={false}
                align="end"
                className="border border-foreground/30"
                {...contentProps}
            >
                {items.map(({ value: option, label }) => (
                    <SelectItem key={option} value={option}>
                        {label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
