"use client";
import type * as React from "react";
import { Button } from "@/components/ui/button";
export default function TriggerButtonPreview({ children, ...props }: React.ComponentProps<typeof Button>) {
    return (
        <Button title="Button that Triggers Stuff" {...props}>
            {children}
        </Button>
    );
}
