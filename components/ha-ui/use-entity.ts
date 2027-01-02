"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { type HAEntityState, haWebSocket } from "@/lib/haWebsocket";
import type { EntityId } from "@/types/entity-types";

export function useEntityState(entity: EntityId) {
    const [snapshot, setSnapshot] = useState<HAEntityState | null>(null);

    useEffect(() => {
        setSnapshot(null);
        let acceptSnapshot = true;
        function update(next: HAEntityState) {
            acceptSnapshot = false;
            setSnapshot(next);
        }
        haWebSocket.addStateListener(entity, update);
        haWebSocket.getState(entity).then((initial) => {
            if (acceptSnapshot) setSnapshot(initial);
        });
        return () => {
            acceptSnapshot = false;
            haWebSocket.removeStateListener(entity, update);
        };
    }, [entity]);

    return snapshot?.entity_id === entity ? snapshot : null;
}

// Keep dragging local, then let the next HA report (including a rounded value) take over.
export function usePercentage(state: HAEntityState | null, enabled: boolean) {
    const [draft, setDraft] = useState<number | null>(null);
    const pending = useRef<number | undefined>(undefined);
    const expiry = useRef<number | undefined>(undefined);

    const cancel = useCallback(() => {
        window.clearTimeout(pending.current);
        window.clearTimeout(expiry.current);
        pending.current = undefined;
        setDraft(null);
    }, []);

    useEffect(() => {
        if (!enabled || !state) cancel();
        else if (pending.current === undefined) setDraft(null);
    }, [state, enabled, cancel]);

    useEffect(
        () => () => {
            window.clearTimeout(pending.current);
            window.clearTimeout(expiry.current);
        },
        [],
    );

    function change(value: number, send: () => void) {
        cancel();
        setDraft(value);
        pending.current = window.setTimeout(() => {
            pending.current = undefined;
            send();
            // A skipped or rejected service call may never produce a state event.
            expiry.current = window.setTimeout(() => setDraft(null), 2000);
        }, 150);
    }

    return { draft, change, cancel };
}
