"use client";

import { CurtainControls, type CurtainPreview } from "@/components/ha-ui/curtain-controls";
import { useEntityState, usePercentage } from "@/components/ha-ui/use-entity";
import { haWebSocket } from "@/lib/haWebsocket";
import type { EntityId } from "@/types/entity-types";

export type { CurtainPreview } from "@/components/ha-ui/curtain-controls";
export type CurtainControl = "toggle" | "slider" | "rocker";

export interface CurtainProps {
    entity: EntityId;
    preview?: CurtainPreview;
    controls?: readonly CurtainControl[];
}

const OPEN = 1;
const CLOSE = 2;
const SET_POSITION = 4;
const STOP = 8;

export function Curtain({ entity, preview = "Curtain", controls = ["toggle", "slider"] }: CurtainProps) {
    const state = useEntityState(entity);
    const { current_position, supported_features } = state?.attributes ?? {};
    const available = state && ["open", "closed", "opening", "closing"].includes(state.state);
    const features = typeof supported_features === "number" ? supported_features : null;
    const canMove = features === null || (features & (OPEN | CLOSE)) === (OPEN | CLOSE);
    const canStop = features !== null && !!(features & STOP);
    const canSetPosition = features === null ? typeof current_position === "number" : !!(features & SET_POSITION);
    const slider = controls.includes("slider") && canSetPosition;
    const { draft, change, cancel } = usePercentage(state, !!available && slider);
    if (!available) return <span className="text-sm text-muted-foreground">Curtain unavailable</span>;

    const position =
        draft ?? (typeof current_position === "number" ? current_position : state.state === "closed" ? 0 : 100);
    const open = draft !== null ? draft > 0 : state.state === "opening" || state.state === "open";

    function move(direction: "open" | "close" | "stop") {
        cancel();
        haWebSocket.callService("cover", `${direction}_cover`, { entity_id: entity });
    }

    function setPosition(value: number) {
        change(value, () =>
            haWebSocket.callService("cover", "set_cover_position", { entity_id: entity, position: value }),
        );
    }

    return (
        <CurtainControls
            preview={preview}
            position={position}
            toggle={
                controls.includes("toggle") && canMove
                    ? { open, onOpenChange: (next) => move(next ? "open" : "close") }
                    : undefined
            }
            onPositionChange={slider ? setPosition : undefined}
            rocker={
                controls.includes("rocker") && canMove && canStop
                    ? { onMove: move, onStop: () => move("stop") }
                    : undefined
            }
        />
    );
}
