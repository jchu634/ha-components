import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { transformSync } from "esbuild";

const source = readFileSync(new URL("../lib/haAuth.ts", import.meta.url), "utf8");

function loadAuth(viteEnv, processEnv) {
    const { code } = transformSync(source, {
        loader: "ts",
        format: "cjs",
        define: { "import.meta.env": JSON.stringify(viteEnv) ?? "undefined" },
    });
    const module = {};
    runInNewContext(code, { module, process: processEnv && { env: processEnv } });
    return { ...module.exports.ENV };
}

const vite = {
    VITE_HA_URL: "ha.local",
    VITE_HA_PORT: "8123",
    VITE_HA_CLIENT_ID: "http://localhost:3000",
    VITE_HA_LONG_LIVED_TOKEN: "test-token",
    VITE_PROXY_URL: "wss://proxy.local",
};

test("Vite SSR reads the same settings as the browser when Node provides process", () => {
    const expected = {
        HA_HOST: vite.VITE_HA_URL,
        HA_PORT: vite.VITE_HA_PORT,
        CLIENT_ID: vite.VITE_HA_CLIENT_ID,
        LONG_LIVED_TOKEN: vite.VITE_HA_LONG_LIVED_TOKEN,
        PROXY_URL: vite.VITE_PROXY_URL,
    };
    assert.deepEqual(loadAuth(vite), expected);
    assert.deepEqual(loadAuth(vite, {}), expected);
    assert.deepEqual(loadAuth(vite, { NEXT_PUBLIC_HA_URL: "other.local" }), expected);
});

test("Next.js settings work without Vite and validation still rejects missing settings", () => {
    const next = { NEXT_PUBLIC_HA_URL: "ha.local", NEXT_PUBLIC_HA_PORT: "8123" };
    assert.throws(() => loadAuth(undefined, next), /Missing required environment variables: CLIENT_ID/);
    const env = loadAuth(undefined, { ...next, NEXT_PUBLIC_HA_CLIENT_ID: "http://localhost:3000" });
    assert.equal(env.HA_HOST, next.NEXT_PUBLIC_HA_URL);
    assert.equal(env.CLIENT_ID, "http://localhost:3000");
});
