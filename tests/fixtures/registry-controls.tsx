import { useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { Light } from "@/components/ha-ui/light";
import { Toggle } from "@/components/ha-ui/toggle";
import { Trigger } from "@/components/ha-ui/trigger";
import { RetryButton } from "@/components/ha-ui/ui/retry-button";
import { StatusIndicator } from "@/components/ha-ui/ui/status-indicator";
import { Weather } from "@/components/ha-ui/weather";
import { entityId, mockEntity } from "./mock-ha-websocket";

function RegistryControls() {
    const { calls } = useSyncExternalStore(mockEntity.subscribe, mockEntity.getSnapshot);
    const last = calls.at(-1);
    const [connected, setConnected] = useState(false);
    return (
        <>
            <label htmlFor="lamp">Living room lamp</label>
            <Toggle id="lamp" entity={entityId} domain="light" />
            {/* biome-ignore lint/a11y/noLabelWithoutControl: Toggle renders the switch being implicitly labelled. */}
            <label>
                Kitchen light
                <Toggle entity={entityId} domain="light" disabled />
            </label>
            <button type="button" onClick={() => mockEntity.setState("off")}>
                Set HA off
            </button>
            <button type="button" onClick={mockEntity.reset}>
                Reset
            </button>
            <output data-testid="call-count">{calls.length}</output>
            <output data-testid="last-call">{last && `${last.domain}.${last.service} → ${last.entity_id}`}</output>
            <Trigger entity={entityId}>Run automation</Trigger>
            <div className="relative h-16">
                <StatusIndicator status={connected ? "connected" : "disconnected"} />
                <RetryButton status={connected ? "connected" : "disconnected"} onRetry={() => setConnected(true)} />
            </div>
            <div className="flex justify-center" data-testid="light">
                <Light entity={entityId} variant="Popup" />
            </div>
            <div data-testid="forecast">
                <Weather entity={entityId} refreshIntervalMinutes={0} />
            </div>
        </>
    );
}

const root = document.getElementById("root");
if (!root) throw new Error("Missing test root");
createRoot(root).render(<RegistryControls />);
