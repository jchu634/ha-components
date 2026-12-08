"use client";

import { type ReactNode, useEffect, useState } from "react";
import { ENV, exchangeCodeForToken, getAccessToken, login } from "@/lib/haAuth";
import { haWebSocket } from "@/lib/haWebsocket";

export function HomeAssistantProvider({ children, useProxy = false }: { children: ReactNode; useProxy?: boolean }) {
    const [ready, setReady] = useState(false);
    const [token, setToken] = useState<string | null>(() => getAccessToken());

    useEffect(() => {
        if (token) return;

        const searchParams = new URLSearchParams(window.location.search);
        const code = searchParams.get("code");

        if (code) {
            exchangeCodeForToken(code)
                .then(() => {
                    setToken(getAccessToken());
                    // Clean Code from URL
                    window.history.replaceState({}, "", window.location.pathname);
                })
                .catch((err) => {
                    console.error("Failed to exchange code for token:", err);
                });
        } else {
            login(); // redirect to HA OAuth2
        }
    }, [token]);

    useEffect(() => {
        if (!token) return;
        const currentToken = token;
        const wsUrl = useProxy ? ENV.PROXY_URL : `${ENV.HA_HOST}:${ENV.HA_PORT}`;
        if (useProxy && !wsUrl) {
            console.error("PROXY_URL is required when useProxy is enabled");
            return;
        }
        const targetUrl = wsUrl ?? `${ENV.HA_HOST}:${ENV.HA_PORT}`;

        async function connect() {
            try {
                await haWebSocket.connect(targetUrl, currentToken, useProxy);
                setReady(true);
            } catch (err) {
                console.error("Failed to connect to HA WebSocket:", err);
            }
        }

        connect();
    }, [token, useProxy]);

    if (!ready) {
        return <div>Connecting to Home Assistant...</div>;
    }

    return <>{children}</>;
}
