import { useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { Curtain } from "@/components/ha-ui/curtain";
import { Fan } from "@/components/ha-ui/fan";
import { Light } from "@/components/ha-ui/light";
import { Toggle } from "@/components/ha-ui/toggle";
import { Trigger } from "@/components/ha-ui/trigger";
import { RetryButton } from "@/components/ha-ui/ui/retry-button";
import { StatusIndicator } from "@/components/ha-ui/ui/status-indicator";
import { Weather } from "@/components/ha-ui/weather";
import { coverId, entityId, fanId, mockEntity } from "./mock-ha-websocket";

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
            <output hidden data-testid="services">
                {JSON.stringify(calls)}
            </output>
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
            <div data-testid="fan">
                <Fan entity={fanId} />
            </div>
            <div data-testid="fan-dial">
                <Fan entity={fanId} variant="SpeedDial" />
            </div>
            <div data-testid="curtain">
                <Curtain entity={coverId} controls={["toggle", "slider", "rocker"]} />
            </div>
            <button
                type="button"
                onClick={() => {
                    mockEntity.setState("on", { brightness: 185 });
                    mockEntity.updateDevice(fanId, "on", { supported_features: 51, percentage: 75, oscillating: true });
                    mockEntity.updateDevice(coverId, "closed", { supported_features: 15, current_position: 0 });
                }}
            >
                Update devices
            </button>
            <button
                type="button"
                onClick={() => {
                    mockEntity.updateDevice(fanId, "off", { supported_features: 48 });
                    mockEntity.updateDevice(coverId, "open", { supported_features: 3 });
                }}
            >
                Basic devices
            </button>
            <button
                type="button"
                onClick={() =>
                    mockEntity.updateDevice(fanId, "off", { supported_features: 49, percentage_step: 100 / 3 })
                }
            >
                Three-speed fan
            </button>
            <button
                type="button"
                onClick={() => {
                    mockEntity.updateDevice(fanId, "unavailable", {});
                    mockEntity.updateDevice(coverId, "unknown", {});
                }}
            >
                Unavailable devices
            </button>
        </>
    );
}

const root = document.getElementById("root");
if (!root) throw new Error("Missing test root");
createRoot(root).render(<RegistryControls />);
