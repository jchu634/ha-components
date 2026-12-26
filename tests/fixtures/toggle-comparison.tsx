import { useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { Toggle } from "@/components/ha-ui/toggle";
import { Button } from "@/components/ui/button";
import { Toggle as LegacyToggle } from "./legacy-toggle";
import { entityId, mockEntity } from "./mock-ha-websocket";

function Comparison() {
    const [dark, setDark] = useState(false);
    const { state, calls } = useSyncExternalStore(mockEntity.subscribe, mockEntity.getSnapshot);
    const lastCall = calls.at(-1);

    return (
        <main className={`comparison space-y-5 text-foreground ${dark ? "dark" : ""}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground">Same mocked HA entity · click either switch</p>
                <Button variant="outline" size="sm" onClick={() => setDark(!dark)}>
                    {dark ? "Light theme" : "Dark theme"}
                </Button>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <section className="rounded-xl border bg-card p-4 text-card-foreground">
                    <p className="text-xs font-medium text-muted-foreground">LEGACY</p>
                    <h2 className="mt-1 text-lg font-semibold">Custom Switch</h2>
                    <p className="mt-1 text-sm text-muted-foreground">6rem × 2rem · custom geometry</p>
                    <div className="mt-6 flex min-h-12 items-center justify-between gap-2">
                        <label htmlFor="legacy" className="text-sm">
                            Living room lamp
                        </label>
                        <LegacyToggle id="legacy" entity={entityId} domain="light" />
                    </div>
                    <div className="mt-5 flex min-h-10 items-center justify-between gap-2 border-t pt-4">
                        <label htmlFor="legacy-disabled" className="text-sm text-muted-foreground">
                            Disabled
                        </label>
                        <LegacyToggle id="legacy-disabled" entity={entityId} domain="light" disabled />
                    </div>
                </section>
                <section className="rounded-xl border bg-card p-4 text-card-foreground">
                    <p className="text-xs font-medium text-muted-foreground">MIGRATED</p>
                    <h2 className="mt-1 text-lg font-semibold">Shadcn Switch</h2>
                    <p className="mt-1 text-sm text-muted-foreground">6rem × 2rem · sizing wrapper</p>
                    <div className="mt-6 flex min-h-12 items-center justify-between gap-2">
                        <label htmlFor="migrated" className="text-sm">
                            Living room lamp
                        </label>
                        <Toggle id="migrated" entity={entityId} domain="light" />
                    </div>
                    <div className="mt-5 flex min-h-10 items-center justify-between gap-2 border-t pt-4">
                        <label htmlFor="migrated-disabled" className="text-sm text-muted-foreground">
                            Disabled
                        </label>
                        <Toggle id="migrated-disabled" entity={entityId} domain="light" disabled />
                    </div>
                </section>
            </div>
            <section className="space-y-3 rounded-xl border bg-card p-4 text-card-foreground">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm">
                        HA state: <strong data-testid="entity-state">{state}</strong>
                    </p>
                    <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="outline" onClick={() => mockEntity.setState("on")}>
                            Set HA on
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => mockEntity.setState("off")}>
                            Set HA off
                        </Button>
                        <Button size="sm" variant="ghost" onClick={mockEntity.reset}>
                            Reset
                        </Button>
                    </div>
                </div>
                <p className="text-xs text-muted-foreground">
                    External updates sync both switches without a service call.
                </p>
                <div className="rounded-md bg-muted p-3 text-xs">
                    <p>
                        Service calls: <strong data-testid="call-count">{calls.length}</strong>
                    </p>
                    <p className="mt-1 break-all font-mono" data-testid="last-call">
                        {lastCall ? `${lastCall.domain}.${lastCall.service} → ${lastCall.entity_id}` : "No calls yet"}
                    </p>
                </div>
            </section>
        </main>
    );
}

const root = document.getElementById("root");
if (!root) throw new Error("Missing comparison root");
createRoot(root).render(<Comparison />);
