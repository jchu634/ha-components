"use client";

import { FanControls, type FanVariants } from "@/components/ha-ui/fan-controls";
import { Switch } from "@/components/ha-ui/ui/switch";
import { useEntityState, usePercentage } from "@/components/ha-ui/use-entity";
import { haWebSocket } from "@/lib/haWebsocket";
import type { EntityId } from "@/types/entity-types";

export type { FanVariants } from "@/components/ha-ui/fan-controls";

export interface FanProps {
    entity: EntityId;
    variant?: FanVariants;
}

const SET_SPEED = 1;
const OSCILLATE = 2;
const TURN_OFF = 16;
const TURN_ON = 32;

export function Fan({ entity, variant = "VerticalSlider" }: FanProps) {
    const state = useEntityState(entity);
    const { supported_features, percentage, percentage_step, oscillating, friendly_name } = state?.attributes ?? {};
    const available = state?.state === "on" || state?.state === "off";
    const features = typeof supported_features === "number" ? supported_features : null;
    const canSetSpeed = features === null ? typeof percentage === "number" : !!(features & SET_SPEED);
    const canOscillate = features === null ? typeof oscillating === "boolean" : !!(features & OSCILLATE);
    const { draft, change, cancel } = usePercentage(state, available && canSetSpeed);
    if (!available) return <span className="text-sm text-muted-foreground">Fan unavailable</span>;

    const on = draft === null ? state.state === "on" : draft > 0;
    const speed = draft ?? (on && typeof percentage === "number" ? percentage : 0);
    const name = typeof friendly_name === "string" ? friendly_name : entity;
    // Older HA versions don't report separate power capabilities.
    const power = (features ?? 0) & (TURN_ON | TURN_OFF);
    const canTurnOn = !power || !!(power & TURN_ON);
    const canTurnOff = !power || !!(power & TURN_OFF);
    const canToggle = on ? canTurnOff : canTurnOn;
    const count =
        typeof percentage_step === "number" && percentage_step > 1
            ? Math.max(1, Math.round(100 / percentage_step))
            : 100;

    function setPower(next: boolean) {
        cancel();
        haWebSocket.callService("fan", next ? "turn_on" : "turn_off", { entity_id: entity });
    }

    function setSpeed(value: number) {
        if (value === 0 && canTurnOff) {
            setPower(false);
            return;
        }
        // HA represents discrete speeds as integer percentages, e.g. 33, 66, 100.
        const level = value === 0 ? 0 : Math.max(1, Math.round((value * count) / 100));
        const next = Math.floor((level * 100) / count);
        const service = state?.state === "off" && canTurnOn && next > 0 ? "turn_on" : "set_percentage";
        change(next, () => haWebSocket.callService("fan", service, { entity_id: entity, percentage: next }));
    }

    return (
        <div className="grid gap-4">
            <div className="flex items-center justify-between gap-3">
                <span>{name}</span>
                <Switch
                    aria-label={name}
                    checked={on}
                    disabled={!canToggle}
                    onCheckedChange={setPower}
                    style={{ "--switch-width": "4rem", "--switch-height": "1.75rem" }}
                />
            </div>
            <FanControls
                variant={variant}
                on={on}
                onPowerChange={canToggle ? setPower : undefined}
                speed={speed}
                step={100 / count}
                onSpeedChange={canSetSpeed ? setSpeed : undefined}
                oscillating={oscillating === true}
                onOscillate={
                    canOscillate
                        ? () =>
                              haWebSocket.callService("fan", "oscillate", {
                                  entity_id: entity,
                                  oscillating: !oscillating,
                              })
                        : undefined
                }
            />
        </div>
    );
}
