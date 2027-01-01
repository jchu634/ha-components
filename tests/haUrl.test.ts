import assert from "node:assert/strict";
import test from "node:test";
import { go2rtcUrl, haBaseUrl, haWebSocketUrl, streamWebSocketUrl } from "@/lib/haUrl";

for (const [scheme, http, ws] of [
    ["http", "http", "ws"],
    ["ws", "http", "ws"],
    ["https", "https", "wss"],
    ["wss", "https", "wss"],
]) {
    test(`${scheme} supports direct connections and reverse proxy prefixes`, () => {
        const ha = haBaseUrl(`${scheme}://home.example:8443/ha/`);
        assert.equal(ha, `${http}://home.example:8443/ha`);
        assert.equal(haWebSocketUrl(ha), `${ws}://home.example:8443/ha/api/websocket`);
        assert.equal(go2rtcUrl(ha, "camera.door"), `${ws}://home.example:11984/api/ws?src=camera.door`);
        assert.equal(
            go2rtcUrl("http://ha.local:8123", "front & back", `${scheme}://video.example/rtc/`),
            `${ws}://video.example/rtc/api/ws?src=front+%26+back`,
        );
        assert.equal(
            streamWebSocketUrl(`${scheme}://video.example/custom?src=1`),
            `${ws}://video.example/custom?src=1`,
        );
    });
}

test("host-only configuration and explicit ports", () => {
    assert.equal(haBaseUrl("homeassistant.local"), "http://homeassistant.local:8123");
    assert.equal(haBaseUrl("homeassistant.local", "8124"), "http://homeassistant.local:8124");
    assert.equal(haBaseUrl("homeassistant.local:8125", "8124"), "http://homeassistant.local:8125");
    assert.equal(haBaseUrl("https://home.example", "8123"), "https://home.example:8123");
    assert.equal(haBaseUrl("wss://home.example:443", "8123"), "https://home.example");
    assert.equal(haBaseUrl("wss://[::1]/api/websocket"), "https://[::1]");
    assert.equal(go2rtcUrl("https://[::1]", "door"), "wss://[::1]:11984/api/ws?src=door");
    assert.equal(go2rtcUrl("https://ha", "door", "ws://rtc:1984/api/ws"), "ws://rtc:1984/api/ws?src=door");
});

test("legacy relays keep their own protocol, path and query parameters", () => {
    assert.equal(haWebSocketUrl("https://relay.example/base/", true), "wss://relay.example/base/ha");
    const proxy = new URL(streamWebSocketUrl("http://rtc/api/ws?src=door&audio=1", "https://relay/proxy?key=a"));
    assert.equal(proxy.protocol, "wss:");
    assert.equal(proxy.searchParams.get("key"), "a");
    assert.equal(proxy.searchParams.get("target"), "ws://rtc/api/ws?src=door&audio=1");
});

test("invalid configuration fails without falling back to plaintext", () => {
    assert.throws(() => haBaseUrl("ftp://ha.example"));
    assert.throws(() => haBaseUrl("https:/ha.example"));
    assert.throws(() => haBaseUrl("https://ha.example?query=1"));
    assert.throws(() => haBaseUrl("homeassistant.local", "65536"));
    assert.throws(() => streamWebSocketUrl("file:///camera"));
});
