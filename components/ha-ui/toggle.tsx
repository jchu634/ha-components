"use client";
import { Switch } from "@/components/ha-ui/ui/switch";
import { useEntityState } from "@/components/ha-ui/use-entity";
import { haWebSocket } from "@/lib/haWebsocket";
import type { EntityId } from "@/types/entity-types";

type ToggleProps = React.ComponentProps<typeof Switch> & {
    /**
     * HomeAssistant Entity Name
     */
    entity: EntityId;
    domain: string;
    service?: string;
};

export function Toggle({
    entity,
    domain,
    service = "toggle",
    style,
    ...props // Switch Props
}: ToggleProps) {
    const state = useEntityState(entity);

    return (
        <Switch
            checked={state?.state === "on"}
            onCheckedChange={() =>
                haWebSocket.callService(domain, service, {
                    entity_id: entity,
                })
            }
            style={{ "--switch-width": "6rem", "--switch-height": "2rem", ...style }}
            {...props}
        />
    );
}
