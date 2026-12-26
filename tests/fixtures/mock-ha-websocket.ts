import type { HAEntityState } from "@/lib/haWebsocket";
import type { EntityId } from "@/types/entity-types";

// The mock has its own entity, independent of the IDs generated from a real Home Assistant instance.
export const entityId = "placeholder.placeholder" as EntityId;
type StateListener = (state: HAEntityState) => void;
type ServiceCall = { domain: string; service: string; entity_id: string };

let entity: HAEntityState = {
    entity_id: entityId,
    state: "on",
    attributes: {
        friendly_name: "Living room lamp",
        supported_color_modes: ["rgb", "color_temp"],
        color_mode: "color_temp",
        brightness: 130,
        color_temp_kelvin: 3500,
        rgb_color: [87, 150, 245],
    },
};
let snapshot: { state: string; calls: ServiceCall[] } = { state: entity.state, calls: [] };
const stateListeners = new Map<string, Set<StateListener>>();
const viewListeners = new Set<() => void>();

function publish(state: string, calls = snapshot.calls) {
    entity = { ...entity, state };
    snapshot = { state, calls };
    for (const listener of stateListeners.get(entityId) ?? []) listener(entity);
    for (const listener of viewListeners) listener();
}

export const mockEntity = {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
        viewListeners.add(listener);
        return () => {
            viewListeners.delete(listener);
        };
    },
    setState: (state: "on" | "off") => publish(state),
    reset: () => publish("on", []),
};

let forecastRequests = 0;
export const haWebSocket = {
    async callServiceWithResponse(domain: string, service: string, data: { entity_id: string }) {
        if (domain !== "weather" || service !== "get_forecasts") throw new Error("Unexpected forecast request");
        const forecast = [{ datetime: "2026-01-01", condition: ++forecastRequests === 1 ? "sunny" : "rainy" }];
        return { response: { [data.entity_id]: { forecast } } };
    },
    getState: async (id: string) => (id === entityId ? entity : null),
    addStateListener(id: string, listener: StateListener) {
        const listeners = stateListeners.get(id) ?? new Set<StateListener>();
        listeners.add(listener);
        stateListeners.set(id, listeners);
    },
    removeStateListener(id: string, listener: StateListener) {
        stateListeners.get(id)?.delete(listener);
    },
    async callService(domain: string, service: string, data: { entity_id: string }) {
        if (data.entity_id !== entityId) throw new Error(`Unknown mock entity: ${data.entity_id}`);
        const state = service === "toggle" ? (entity.state === "on" ? "off" : "on") : entity.state;
        publish(state, [...snapshot.calls, { domain, service, entity_id: data.entity_id }]);
    },
};
