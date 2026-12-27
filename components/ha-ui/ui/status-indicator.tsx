"use client";

import { useState } from "react";

export interface StatusIndicatorProps {
    status: ConnectionStatus;
    error?: Error | null;
}

export type ConnectionStatus = "connecting" | "connected" | "disconnected" | "error";

export function StatusIndicator({ status, error }: StatusIndicatorProps) {
    const [dismissed, setDismissed] = useState(false);
    const statusConfig = {
        connecting: { color: "bg-yellow-500", text: "Connecting..." },
        connected: { color: "bg-green-500", text: "Connected" },
        disconnected: { color: "bg-orange-500", text: "Disconnected" },
        error: { color: "bg-red-500", text: error?.message || "Connection error" },
    };

    const config = statusConfig[status];

    return (
        <button
            type="button"
            aria-label={config.text}
            className={`group/status absolute top-2 right-2 z-20 size-3 cursor-help rounded-full focus-visible:ring-2 focus-visible:ring-ring ${config.color}`}
            onFocus={() => setDismissed(false)}
            onMouseEnter={() => setDismissed(false)}
            onKeyDown={(event) => {
                if (event.key === "Escape") setDismissed(true);
            }}
        >
            {!dismissed && (
                <span
                    role="tooltip"
                    className="absolute top-0 right-0 hidden w-max max-w-60 pt-5 group-hover/status:block group-focus-visible/status:block"
                >
                    <span className="block rounded-md bg-foreground px-3 py-1.5 text-xs text-background">
                        {config.text}
                    </span>
                </span>
            )}
        </button>
    );
}
