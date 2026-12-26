"use client";
import { Button } from "@/components/ui/button";
import { haWebSocket } from "@/lib/haWebsocket";
import type { EntityId } from "@/types/entity-types";

type TriggerProps = React.ComponentProps<typeof Button> & {
    /**
     * HomeAssistant Entity Name
     */
    entity: EntityId;
    description?: string;
    domain?: string;
    service?: string;
};

export function Trigger({
    entity,
    description,
    domain = "automation",
    service = "trigger",
    children,
    ...props // Button Props
}: TriggerProps) {
    const descriptionProps = { title: description, "aria-description": description };
    return (
        <Button
            onClick={() =>
                haWebSocket.callService(domain, service, {
                    entity_id: entity,
                })
            }
            {...descriptionProps}
            {...props}
        >
            {children}
        </Button>
    );
}
