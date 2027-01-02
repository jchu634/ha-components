import { clearTokens, ENV, getTimeToExpiryMs, InvalidRefreshTokenError, login, refreshAccessToken } from "@/lib/haAuth";
import { haWebSocketUrl } from "@/lib/haUrl";

export interface HAEntityState {
    entity_id: string;
    state: string;
    attributes: Record<string, unknown>;
}

type StateListener<T = HAEntityState> = (state: T) => void;

interface Session {
    url: string;
    token: string;
    resolve: () => void;
    reject: (error: Error) => void;
    retryDelay: number;
}

const TIMEOUT_MS = 10_000;
const HEARTBEAT_MS = 30_000;

class HAWebSocket {
    private session: Session | null = null;
    private ws: WebSocket | null = null;
    private ready = false;
    private msgId = 0;
    private timer?: number;
    private refreshTimer?: number;
    private refreshing?: AbortController;
    private pingId?: number;
    private pending = new Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void }>();
    private stateListeners = new Map<string, StateListener<never>[]>();

    connect(baseUrl: string, token: string, useProxy = false): Promise<void> {
        this.disconnect();
        return new Promise((resolve, reject) => {
            this.session = { url: haWebSocketUrl(baseUrl, useProxy), token, resolve, reject, retryDelay: 1000 };
            window.addEventListener("online", this.resume);
            window.addEventListener("pageshow", this.resume);
            document.addEventListener("visibilitychange", this.resume);
            this.open();
        });
    }

    disconnect(error = new Error("WebSocket disconnected")) {
        if (!this.session) return;
        window.removeEventListener("online", this.resume);
        window.removeEventListener("pageshow", this.resume);
        document.removeEventListener("visibilitychange", this.resume);
        this.session.reject(error);
        this.session = null;
        this.closeSocket();
    }

    private closeSocket() {
        window.clearTimeout(this.timer);
        window.clearTimeout(this.refreshTimer);
        this.refreshing?.abort();
        this.refreshing = undefined;
        this.ready = false;
        this.pingId = undefined;
        const socket = this.ws;
        this.ws = null;
        socket?.close();
        for (const request of this.pending.values()) request.reject(new Error("WebSocket disconnected"));
        this.pending.clear();
    }

    private retry(reason: string) {
        const session = this.session;
        if (!session) return;
        this.closeSocket();
        console.warn("[HA WS]", reason, "Retrying in", session.retryDelay / 1000, "s");
        this.timer = window.setTimeout(() => this.open(), session.retryDelay);
        session.retryDelay = Math.min(session.retryDelay * 2, 30_000);
    }

    private open() {
        const session = this.session;
        if (!session) return;
        window.clearTimeout(this.timer);
        if (!session.token || (getTimeToExpiryMs() ?? Infinity) <= 0) {
            this.refresh();
            return;
        }

        let socket: WebSocket;
        try {
            socket = new WebSocket(session.url);
        } catch {
            this.retry("Could not open socket");
            return;
        }
        this.ws = socket;
        this.timer = window.setTimeout(() => this.retry("Handshake timed out"), TIMEOUT_MS);
        socket.onclose = (event) => {
            if (socket === this.ws) this.retry(`Closed (${event.code})`);
        };
        socket.onerror = () => {
            if (socket === this.ws) this.retry("Connection error");
        };
        socket.onmessage = (event) => {
            if (socket !== this.ws) return;
            const msg = JSON.parse(event.data);
            switch (msg.type) {
                case "auth_required":
                    socket.send(JSON.stringify({ type: "auth", access_token: session.token }));
                    break;
                case "auth_invalid":
                    if (ENV.LONG_LIVED_TOKEN) {
                        this.disconnect(new Error("Home Assistant rejected the long-lived token"));
                        return;
                    }
                    session.token = "";
                    this.retry("Access token rejected");
                    break;
                case "auth_ok":
                    this.subscribe(socket);
                    break;
                case "result": {
                    const request = this.pending.get(msg.id);
                    this.pending.delete(msg.id);
                    if (msg.success) request?.resolve(msg.result);
                    else request?.reject(msg.error ?? new Error("Home Assistant command failed"));
                    break;
                }
                case "pong":
                    if (this.pingId !== undefined && msg.id === this.pingId) this.schedulePing();
                    break;
                case "event":
                    if (msg.event?.event_type === "state_changed" && msg.event.data.new_state) {
                        this.notifyStateListeners(msg.event.data.new_state);
                    }
                    break;
            }
        };
    }

    private async subscribe(socket: WebSocket) {
        try {
            await this.request({ type: "subscribe_events", event_type: "state_changed" });
            if (socket !== this.ws) return;
            window.clearTimeout(this.timer);
            // Subscribe first so no changes are lost between the snapshot and live updates.
            if (this.stateListeners.size) await this.syncStates(socket);
        } catch {
            if (socket === this.ws) this.retry("State subscription or sync failed");
            return;
        }
        if (!this.session || socket !== this.ws) return;
        this.ready = true;
        this.session.retryDelay = 1000;
        this.schedulePing();
        this.scheduleRefresh();
        console.log("[HA WS] Connected and subscribed");
        this.session.resolve();
    }

    private async syncStates(socket: WebSocket) {
        const states = await this.request<HAEntityState[]>({ type: "get_states" });
        if (socket !== this.ws) return;
        for (const state of states) this.notifyStateListeners(state);
    }

    private resume = () => {
        if (document.visibilityState === "hidden") return;
        const socket = this.ws;
        if (!socket && !this.refreshing) this.open();
        if (!socket || !this.ready || this.pingId !== undefined) return;
        this.ping();
        if (this.stateListeners.size) {
            this.syncStates(socket).catch(() => {
                if (socket === this.ws) this.retry("State sync failed on resume");
            });
        }
    };

    private schedulePing() {
        this.pingId = undefined;
        window.clearTimeout(this.timer);
        this.timer = window.setTimeout(() => this.ping(), HEARTBEAT_MS);
    }

    private ping() {
        window.clearTimeout(this.timer);
        this.pingId = ++this.msgId;
        this.timer = window.setTimeout(() => this.retry("Heartbeat timed out"), TIMEOUT_MS);
        this.ws?.send(JSON.stringify({ id: this.pingId, type: "ping" }));
    }

    private scheduleRefresh() {
        const expiry = getTimeToExpiryMs();
        if (expiry === null) return;
        this.refreshTimer = window.setTimeout(() => this.refresh(), Math.max(expiry - 5 * 60_000, TIMEOUT_MS));
    }

    private async refresh() {
        const session = this.session;
        if (!session) return;
        const controller = new AbortController();
        this.refreshing = controller;
        const timeout = window.setTimeout(() => controller.abort(), TIMEOUT_MS);
        try {
            const tokens = await refreshAccessToken(controller.signal);
            if (this.refreshing !== controller) return;
            session.token = tokens.access_token;
            // A healthy authenticated socket can stay open. Use the new token on the next handshake.
            if (this.ready) this.scheduleRefresh();
            else this.open();
        } catch (error) {
            if (this.refreshing !== controller) return;
            if (error instanceof InvalidRefreshTokenError) {
                this.disconnect(error);
                clearTokens();
                login();
            } else if (this.ready) {
                console.warn("[HA WS] Token refresh failed, retrying in 30 s");
                this.refreshTimer = window.setTimeout(() => this.refresh(), 30_000);
            } else {
                this.retry("Token refresh failed");
            }
        } finally {
            window.clearTimeout(timeout);
            if (this.refreshing === controller) this.refreshing = undefined;
        }
    }

    private request<T>(command: { type: string; [key: string]: unknown }): Promise<T> {
        return new Promise((resolve, reject) => {
            const socket = this.ws;
            if (!socket || socket.readyState !== WebSocket.OPEN) {
                reject(new Error("WebSocket is not connected"));
                return;
            }
            const id = ++this.msgId;
            socket.send(JSON.stringify({ id, ...command }));
            const timeout = window.setTimeout(() => {
                this.pending.delete(id);
                reject(new Error(`${command.type} timed out`));
            }, TIMEOUT_MS);
            this.pending.set(id, {
                resolve: (value) => {
                    window.clearTimeout(timeout);
                    resolve(value as T);
                },
                reject: (error) => {
                    window.clearTimeout(timeout);
                    reject(error);
                },
            });
        });
    }

    async getState<T = HAEntityState>(entityId: string): Promise<T | null> {
        if (!this.ready) return null;
        try {
            const states = await this.request<HAEntityState[]>({ type: "get_states" });
            return (states.find((state) => state.entity_id === entityId) as T) ?? null;
        } catch {
            // Mounted listeners will receive the new snapshot after recovery.
            return null;
        }
    }

    addStateListener<T = HAEntityState>(entityId: string, cb: StateListener<T>) {
        const listeners = this.stateListeners.get(entityId) ?? [];
        listeners.push(cb as StateListener<never>);
        this.stateListeners.set(entityId, listeners);
    }

    removeStateListener<T = HAEntityState>(entityId: string, cb: StateListener<T>) {
        const listeners = this.stateListeners.get(entityId)?.filter((fn) => fn !== cb);
        if (listeners?.length) this.stateListeners.set(entityId, listeners);
        else this.stateListeners.delete(entityId);
    }

    private notifyStateListeners(state: HAEntityState) {
        for (const fn of this.stateListeners.get(state.entity_id) ?? []) {
            try {
                (fn as StateListener<HAEntityState>)(state);
            } catch (error) {
                console.error("[HA WS] State listener failed", error);
            }
        }
    }

    callService(domain: string, service: string, serviceData: Record<string, unknown>) {
        if (!this.ready || this.ws?.readyState !== WebSocket.OPEN) {
            console.warn("[HA WS] Offline, service call skipped");
            return;
        }
        this.ws.send(
            JSON.stringify({ id: ++this.msgId, type: "call_service", domain, service, service_data: serviceData }),
        );
    }

    callServiceWithResponse<T = unknown>(
        domain: string,
        service: string,
        serviceData: Record<string, unknown> = {},
    ): Promise<T> {
        if (!this.ready) return Promise.reject(new Error("WebSocket is not connected"));
        return this.request({
            type: "call_service",
            domain,
            service,
            service_data: serviceData,
            return_response: true,
        });
    }

    async fireEvent(eventType: string, eventData: Record<string, unknown> = {}): Promise<void> {
        if (!this.ready) throw new Error("WebSocket is not connected");
        await this.request({ type: "fire_event", event_type: eventType, event_data: eventData });
    }
}

export const haWebSocket = new HAWebSocket();
