import type { HAEntityState } from "@/lib/haWebsocket";
import type { EntityId } from "@/types/entity-types";

// The mock has its own entity, independent of the IDs generated from a real Home Assistant instance.
export const entityId = "placeholder.placeholder" as EntityId;
export const fanId = "fan.living_room" as EntityId;
export const coverId = "cover.living_room" as EntityId;
const devices = new Map<string, HAEntityState>([
    [
        fanId,
        {
            entity_id: fanId,
            state: "on",
            attributes: { friendly_name: "Ceiling fan", supported_features: 51, percentage: 42, oscillating: false },
        },
    ],
    [coverId, { entity_id: coverId, state: "open", attributes: { supported_features: 15, current_position: 55 } }],
]);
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

function publish(state: string, calls = snapshot.calls, attributes: HAEntityState["attributes"] = {}) {
    entity = { ...entity, state, attributes: { ...entity.attributes, ...attributes } };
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
    setState: (state: "on" | "off", attributes?: HAEntityState["attributes"]) =>
        publish(state, snapshot.calls, attributes),
    updateDevice(entity_id: string, state: string, attributes: HAEntityState["attributes"]) {
        const next = { entity_id, state, attributes };
        devices.set(entity_id, next);
        for (const listener of stateListeners.get(entity_id) ?? []) listener(next);
    },
    reset: () => publish("on", []),
};

let forecastRequests = 0;
export const haWebSocket = {
    async callServiceWithResponse(domain: string, service: string, data: { entity_id: string }) {
        if (domain !== "weather" || service !== "get_forecasts") throw new Error("Unexpected forecast request");
        const forecast = [{ datetime: "2026-01-01", condition: ++forecastRequests === 1 ? "sunny" : "rainy" }];
        return { response: { [data.entity_id]: { forecast } } };
    },
    getState: async (id: string) => (id === entityId ? entity : (devices.get(id) ?? null)),
    addStateListener(id: string, listener: StateListener) {
        const listeners = stateListeners.get(id) ?? new Set<StateListener>();
        listeners.add(listener);
        stateListeners.set(id, listeners);
    },
    removeStateListener(id: string, listener: StateListener) {
        stateListeners.get(id)?.delete(listener);
    },
    async callService(domain: string, service: string, data: { entity_id: string }) {
        if (devices.has(data.entity_id)) {
            snapshot = { ...snapshot, calls: [...snapshot.calls, { domain, service, ...data }] };
            for (const listener of viewListeners) listener();
            return;
        }
        const { entity_id, ...attributes } = data;
        if (entity_id !== entityId) throw new Error(`Unknown mock entity: ${entity_id}`);
        const state = service === "toggle" ? (entity.state === "on" ? "off" : "on") : entity.state;
        publish(state, [...snapshot.calls, { domain, service, ...data }], domain === "light" ? attributes : {});
    },
};
