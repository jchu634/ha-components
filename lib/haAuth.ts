/**
 * Home Assistant Authentication Utility
 *
 * Supports OAuth2 token exchange, refresh, persistent storage in localStorage,
 * and an optional long-lived token override (NEXT_PUBLIC_HA_LONG_LIVED_TOKEN).
 */

import { haBaseUrl } from "@/lib/haUrl";

const viteEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
const hasProcess = typeof process !== "undefined";
const haUrl = viteEnv?.VITE_HA_URL ?? (hasProcess ? process.env.NEXT_PUBLIC_HA_URL : undefined);
const haPort = viteEnv?.VITE_HA_PORT ?? (hasProcess ? process.env.NEXT_PUBLIC_HA_PORT : undefined);

if (!haUrl) throw new Error("Missing NEXT_PUBLIC_HA_URL or VITE_HA_URL");
export const HA_HTTP_URL = haBaseUrl(haUrl, haPort);
const ha = new URL(HA_HTTP_URL);

export const ENV = {
    HA_HOST: ha.hostname,
    HA_PORT: ha.port || (ha.protocol === "https:" ? "443" : "80"),
    GO2RTC_URL: viteEnv?.VITE_GO2RTC_URL ?? (hasProcess ? process.env.NEXT_PUBLIC_GO2RTC_URL : undefined),

    // OAuth2 app credentials (must match Home Assistant config)
    CLIENT_ID: viteEnv?.VITE_HA_CLIENT_ID ?? (hasProcess ? process.env.NEXT_PUBLIC_HA_CLIENT_ID : undefined),

    // Optional override: if set, skip OAuth2
    LONG_LIVED_TOKEN:
        viteEnv?.VITE_HA_LONG_LIVED_TOKEN ?? (hasProcess ? process.env.NEXT_PUBLIC_HA_LONG_LIVED_TOKEN : undefined),

    PROXY_URL: viteEnv?.VITE_PROXY_URL ?? (hasProcess ? process.env.NEXT_PUBLIC_PROXY_URL : undefined),
};

if (!ENV.CLIENT_ID) throw new Error("Missing NEXT_PUBLIC_HA_CLIENT_ID or VITE_HA_CLIENT_ID");

const STORAGE_KEY = "ha_tokens";

export type Tokens = {
    access_token: string;
    refresh_token?: string;
    expires_in?: number; // in seconds
    token_type: string;
    created_at: number; // epoch ms
};

function log(...args: unknown[]) {
    console.log("[HA AUTH]", ...args);
}

/**
 * Save tokens into localStorage (with created_at timestamp).
 */
export function saveTokens(tokens: Omit<Tokens, "created_at"> & Partial<Pick<Tokens, "created_at">>) {
    const data: Tokens = {
        ...tokens,
        created_at: Date.now(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    log("Saved tokens to localStorage:", {
        access_token: !!data.access_token,
        refresh_token: !!data.refresh_token,
        expires_in: data.expires_in,
    });
}

/**
 * Load tokens from localStorage.
 */
export function loadTokens(): Tokens | null {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        return raw ? (JSON.parse(raw) as Tokens) : null;
    } catch {
        return null;
    }
}

/**
 * Clear stored tokens.
 */
export function clearTokens() {
    localStorage.removeItem(STORAGE_KEY);
    log("Cleared tokens");
}

/**
 * Redirect to Home Assistant OAuth2 login.
 */
export function login() {
    if (ENV.LONG_LIVED_TOKEN) {
        log("Using long-lived token; skipping OAuth login");
        return;
    }
    const authUrl =
        `${HA_HTTP_URL}/auth/authorize?response_type=code` +
        `&client_id=${encodeURIComponent(ENV.CLIENT_ID ?? "")}` +
        `&redirect_uri=${encodeURIComponent(window.location.href)}`;

    log("Redirecting to HA login:", authUrl);

    window.location.href = authUrl;
}

/**
 * Exchange authorization code for access + refresh tokens.
 */
export async function exchangeCodeForToken(code: string) {
    log("Exchanging code for token");
    const res = await fetch(`${HA_HTTP_URL}/auth/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
            grant_type: "authorization_code",
            code,
            client_id: ENV.CLIENT_ID ?? "",
            redirect_uri: window.location.href,
        }),
    });

    const text = await res.text();
    if (!res.ok) {
        log("Token exchange failed:", res.status, text);
        throw new Error(`Token exchange failed: ${res.status}`);
    }
    const data = JSON.parse(text);
    saveTokens(data);
    return data as Tokens;
}

export class InvalidRefreshTokenError extends Error {}

export async function refreshAccessToken(signal?: AbortSignal) {
    const tokens = loadTokens();
    if (!tokens?.refresh_token) throw new InvalidRefreshTokenError("No refresh token available");

    log("Refreshing access token...");
    const res = await fetch(`${HA_HTTP_URL}/auth/token`, {
        signal,
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
            grant_type: "refresh_token",
            refresh_token: tokens.refresh_token,
            client_id: ENV.CLIENT_ID ?? "",
        }),
    });

    const data = await res.json();
    if (!res.ok) {
        if (data.error === "invalid_grant" || data.error === "access_denied") {
            throw new InvalidRefreshTokenError("Refresh token rejected");
        }
        throw new Error(`Refresh failed: ${res.status}`);
    }
    if (!data.access_token || signal?.aborted) throw new Error("No usable access token");
    const refreshed = { ...data, refresh_token: data.refresh_token ?? tokens.refresh_token };
    saveTokens(refreshed);
    log("Refresh successful; new access token saved");
    return refreshed as Tokens;
}

/**
 * Get current access token (returns null if expired or missing).
 */
export function getAccessToken(): string | null {
    if (ENV.LONG_LIVED_TOKEN) return ENV.LONG_LIVED_TOKEN;

    const t = loadTokens();
    if (!t) return null;

    if (!t.expires_in) return t.access_token;

    const expiresAt = t.created_at + t.expires_in * 1000;
    if (Date.now() >= expiresAt) {
        log("Access token expired");
        return null;
    }
    return t.access_token;
}

/**
 * Get time (ms) until current access token expires.
 */
export function getTimeToExpiryMs(): number | null {
    if (ENV.LONG_LIVED_TOKEN) return null;
    const t = loadTokens();
    if (!t?.expires_in) return null;
    return t.created_at + t.expires_in * 1000 - Date.now();
}

/**
 * Force a refresh now (useful for debugging).
 */
export async function forceRefreshNow() {
    return refreshAccessToken();
}
