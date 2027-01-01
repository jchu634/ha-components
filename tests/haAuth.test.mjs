import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { buildSync } from "esbuild";

function loadAuth(viteEnv, processEnv) {
    const { outputFiles } = buildSync({
        entryPoints: [fileURLToPath(new URL("../lib/haAuth.ts", import.meta.url))],
        bundle: true,
        write: false,
        format: "cjs",
        define: { "import.meta.env": JSON.stringify(viteEnv) ?? "undefined" },
    });
    const module = {};
    runInNewContext(outputFiles[0].text, { module, URL, process: processEnv && { env: processEnv } });
    return { ...module.exports.ENV, HA_HTTP_URL: module.exports.HA_HTTP_URL };
}

const vite = {
    VITE_HA_URL: "ha.local",
    VITE_HA_PORT: "8123",
    VITE_GO2RTC_URL: "https://video.example/rtc",
    VITE_HA_CLIENT_ID: "http://localhost:3000",
    VITE_HA_LONG_LIVED_TOKEN: "test-token",
    VITE_PROXY_URL: "wss://proxy.local",
};

test("Vite SSR reads the same settings as the browser when Node provides process", () => {
    const expected = {
        HA_HTTP_URL: "http://ha.local:8123",
        HA_HOST: vite.VITE_HA_URL,
        HA_PORT: vite.VITE_HA_PORT,
        GO2RTC_URL: vite.VITE_GO2RTC_URL,
        CLIENT_ID: vite.VITE_HA_CLIENT_ID,
        LONG_LIVED_TOKEN: vite.VITE_HA_LONG_LIVED_TOKEN,
        PROXY_URL: vite.VITE_PROXY_URL,
    };
    assert.deepEqual(loadAuth(vite), expected);
    assert.deepEqual(loadAuth(vite, {}), expected);
    const other = { NEXT_PUBLIC_HA_URL: "other.local", NEXT_PUBLIC_HA_PORT: "80", NEXT_PUBLIC_GO2RTC_URL: "other" };
    assert.deepEqual(loadAuth(vite, other), expected);
});

test("Vite SSR and Next.js accept secure URLs without a separate port", () => {
    const url = "wss://ha.example/home/";
    const camera = vite.VITE_GO2RTC_URL;
    const env = loadAuth({ VITE_HA_URL: url, VITE_HA_CLIENT_ID: vite.VITE_HA_CLIENT_ID, VITE_GO2RTC_URL: camera }, {});
    const next = loadAuth(undefined, {
        NEXT_PUBLIC_HA_URL: url,
        NEXT_PUBLIC_HA_CLIENT_ID: vite.VITE_HA_CLIENT_ID,
        NEXT_PUBLIC_GO2RTC_URL: camera,
    });
    assert.deepEqual(env, next);
    assert.equal(env.HA_HTTP_URL, "https://ha.example/home");
    assert.equal(env.HA_HOST, "ha.example");
    assert.equal(env.HA_PORT, "443");
    assert.equal(env.GO2RTC_URL, camera);
});

test("Next.js settings work without Vite and validation still rejects missing settings", () => {
    const next = { NEXT_PUBLIC_HA_URL: "ha.local", NEXT_PUBLIC_HA_PORT: "8123" };
    assert.throws(() => loadAuth(undefined, {}), /Missing NEXT_PUBLIC_HA_URL or VITE_HA_URL/);
    assert.throws(() => loadAuth(undefined, next), /Missing NEXT_PUBLIC_HA_CLIENT_ID or VITE_HA_CLIENT_ID/);
    const env = loadAuth(undefined, { ...next, NEXT_PUBLIC_HA_CLIENT_ID: "http://localhost:3000" });
    assert.equal(env.HA_HOST, next.NEXT_PUBLIC_HA_URL);
    assert.equal(env.CLIENT_ID, "http://localhost:3000");
});
