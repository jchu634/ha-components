import assert from "node:assert/strict";
import test from "node:test";
import { setImmediate } from "node:timers/promises";
import { runInNewContext } from "node:vm";
import { buildSync } from "esbuild";

const bundle = buildSync({
    entryPoints: ["lib/haWebsocket.ts"],
    bundle: true,
    write: false,
    format: "cjs",
    define: { "import.meta.env": JSON.stringify({ VITE_HA_URL: "ha.local", VITE_HA_CLIENT_ID: "http://dashboard" }) },
}).outputFiles[0].text;

function dashboard(t, tokens, fetch) {
    t.mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"] });
    const sockets = [];
    class Socket extends EventTarget {
        static OPEN = 1;
        readyState = 1;
        sent = [];
        constructor(url) {
            super();
            this.url = url;
            sockets.push(this);
        }
        send(text) {
            assert.equal(this.readyState, Socket.OPEN);
            this.sent.push(JSON.parse(text));
        }
        receive(message) {
            const event = new MessageEvent("message", { data: JSON.stringify(message) });
            this.onmessage?.(event);
            this.dispatchEvent(event);
        }
        close() {
            this.readyState = 3;
            this.onclose?.({ code: 1006 });
        }
        subscribe(token = "token") {
            this.receive({ type: "auth_required" });
            assert.deepEqual(this.sent[0], { type: "auth", access_token: token });
            this.receive({ type: "auth_ok" });
            this.reply("subscribe_events", null);
        }
        reply(type, result) {
            const command = this.sent.at(-1);
            assert.equal(command.type, type);
            this.receive({ id: command.id, type: "result", success: true, result });
        }
    }
    const window = Object.assign(new EventTarget(), {
        setTimeout,
        clearTimeout,
        setInterval,
        clearInterval,
        location: { href: "http://dashboard" },
    });
    const document = Object.assign(new EventTarget(), { visibilityState: "visible" });
    const storage = new Map();
    if (tokens) storage.set("ha_tokens", JSON.stringify({ created_at: Date.now(), ...tokens }));
    const module = {};
    runInNewContext(bundle, {
        module,
        window,
        document,
        WebSocket: Socket,
        URL,
        URLSearchParams,
        Date,
        AbortController,
        fetch,
        setTimeout,
        clearTimeout,
        setInterval,
        clearInterval,
        localStorage: {
            getItem: storage.get.bind(storage),
            setItem: storage.set.bind(storage),
            removeItem: storage.delete.bind(storage),
        },
    });
    const client = module.exports.haWebSocket;
    const ready = client.connect("https://ha.local", "token");
    return { client, sockets, ready, window, storage, tick: (ms) => t.mock.timers.tick(ms) };
}

test("a dropped connection resubscribes and restores an entity changed during the outage", async (t) => {
    const { client, sockets, ready, tick } = dashboard(t);
    const first = sockets[0];
    first.subscribe();
    await ready;
    const changes = [];
    client.addStateListener("light.desk", (entity) => changes.push(entity.state));
    first.close();
    tick(1000);
    assert.equal(sockets.length, 2);
    const second = sockets[1];
    assert.equal(second.url, first.url);
    second.subscribe();
    await setImmediate();
    second.reply("get_states", [{ entity_id: "light.desk", state: "on" }]);
    await setImmediate();
    assert.deepEqual(changes, ["on"]);
    const event = {
        type: "event",
        event: {
            event_type: "state_changed",
            data: { entity_id: "light.desk", new_state: { entity_id: "light.desk", state: "off" } },
        },
    };
    first.receive(event);
    second.receive(event);
    assert.deepEqual(changes, ["on", "off"]);
});

test("an open but silent connection recovers without a visibility or network event", async (t) => {
    const { sockets, ready, tick } = dashboard(t);
    const first = sockets[0];
    first.subscribe();
    await ready;
    tick(30000);
    const ping = first.sent.at(-1);
    assert.equal(ping.type, "ping");
    first.receive({ type: "pong", id: ping.id });
    tick(30000);
    assert.equal(sockets.length, 1);
    assert.notEqual(first.sent.at(-1).id, ping.id);
    first.receive({ type: "pong", id: ping.id });
    tick(10000);
    tick(1000);
    assert.equal(sockets.length, 2);
    sockets[1].subscribe();
});

test("a stalled handshake backs off, recovers early when online, and stops on cleanup", async (t) => {
    const { client, sockets, ready, tick, window } = dashboard(t);
    tick(10000);
    tick(1000);
    assert.equal(sockets.length, 2);
    sockets[1].onerror();
    sockets[1].close();
    tick(1500);
    assert.equal(sockets.length, 2);
    window.dispatchEvent(new Event("online"));
    window.dispatchEvent(new Event("pageshow"));
    assert.equal(sockets.length, 3);
    sockets[2].subscribe();
    await ready;
    tick(1000);
    assert.equal(sockets.length, 3);
    window.dispatchEvent(new Event("pageshow"));
    assert.equal(sockets[2].sent.at(-1).type, "ping");
    client.disconnect();
    window.dispatchEvent(new Event("online"));
    tick(60000);
    assert.equal(sockets.length, 3);
});

test("a failed subscription retries before reporting the dashboard ready", async (t) => {
    const { sockets, ready, tick } = dashboard(t);
    const first = sockets[0];
    first.receive({ type: "auth_ok" });
    first.receive({ id: first.sent[0].id, type: "result", success: false });
    await setImmediate();
    tick(1000);
    assert.equal(sockets.length, 2);
    sockets[1].subscribe();
    await ready;
});

test("pending requests settle on close and commands are never replayed", async (t) => {
    const { client, sockets, ready, tick } = dashboard(t);
    sockets[0].subscribe();
    await ready;
    const forecast = client.callServiceWithResponse("weather", "get_forecasts");
    const event = client.fireEvent("example");
    const state = client.getState("light.desk");
    sockets[0].close();
    await Promise.all([assert.rejects(forecast, /disconnected/), assert.rejects(event, /disconnected/)]);
    assert.equal(await state, null);
    client.callService("light", "toggle", {});
    tick(1000);
    sockets[1].subscribe();
    await setImmediate();
    assert.deepEqual(
        sockets[1].sent.map((msg) => msg.type),
        ["auth", "subscribe_events"],
    );
    const response = client.callServiceWithResponse("weather", "get_forecasts");
    sockets[1].reply("call_service", "forecast");
    assert.equal(await response, "forecast");
});

test("OAuth refresh survives transient failures and preserves the refresh token across reconnects", async (t) => {
    let attempts = 0;
    const tokens = { access_token: "token", refresh_token: "refresh", expires_in: 310 };
    const { sockets, ready, storage, window, tick } = dashboard(t, tokens, async (_url, init) => {
        assert.equal(init.body.get("refresh_token"), "refresh");
        if (++attempts === 1) throw new Error("temporary outage");
        return Response.json({ access_token: "new", expires_in: 1800 });
    });
    sockets[0].subscribe();
    await ready;
    tick(10000);
    await setImmediate();
    assert.equal(attempts, 1);
    assert.equal(window.location.href, "http://dashboard");
    assert.equal(JSON.parse(storage.get("ha_tokens")).refresh_token, "refresh");
    tick(20000);
    const ping = sockets[0].sent.at(-1);
    sockets[0].receive({ type: "pong", id: ping.id });
    tick(10000);
    await setImmediate();
    assert.equal(attempts, 2);
    assert.equal(JSON.parse(storage.get("ha_tokens")).refresh_token, "refresh");
    assert.equal(sockets.length, 1);
    sockets[0].close();
    tick(1000);
    sockets[1].subscribe("new");
});

test("an expired OAuth session logs in again only when the refresh grant is rejected", async (t) => {
    const { sockets, ready, window, storage, tick } = dashboard(
        t,
        { access_token: "token", refresh_token: "bad" },
        async () => Response.json({ error: "invalid_grant" }, { status: 400 }),
    );
    sockets[0].receive({ type: "auth_invalid" });
    sockets[0].close();
    tick(1000);
    await assert.rejects(ready, /Refresh token rejected/);
    assert.equal(storage.has("ha_tokens"), false);
    assert.match(window.location.href, /auth\/authorize/);
});

test("returning to a visible page restores state even when the socket still responds", async (t) => {
    const { client, sockets, ready, window, tick } = dashboard(t);
    const socket = sockets[0];
    socket.subscribe();
    await ready;
    const changes = [];
    client.addStateListener("light.desk", (entity) => changes.push(entity.state));
    window.dispatchEvent(new Event("pageshow"));
    window.dispatchEvent(new Event("online"));
    const ping = socket.sent.at(-2);
    assert.equal(ping.type, "ping");
    socket.receive({ type: "pong", id: ping.id });
    socket.reply("get_states", [{ entity_id: "light.desk", state: "off" }]);
    await setImmediate();
    tick(15000);
    assert.deepEqual(changes, ["off"]);
    assert.equal(sockets.length, 1);
});
