function isSecure(url: URL) {
    switch (url.protocol) {
        case "https:":
        case "wss:":
            return true;
        case "http:":
        case "ws:":
            return false;
        default:
            throw new Error("Expected an http, https, ws or wss URL");
    }
}

// Keep proxy path prefixes. Only scheme-less hosts get the service's legacy port.
function serviceBaseUrl(address: string, defaultPort: string, port?: string) {
    const input = address.trim();
    const scheme = input.match(/^[a-z][a-z\d+.-]*:\/\//i)?.[0];
    if (!scheme && /^(?:https?|wss?):\//i.test(input)) throw new Error("Expected :// after the URL scheme");
    const url = new URL(scheme ? input : `http://${input}`);
    if (url.username || url.password || input.includes("?") || input.includes("#")) {
        throw new Error("Service base URLs cannot include credentials, a query or a fragment");
    }
    url.protocol = isSecure(url) ? "https:" : "http:";

    // URL.port omits an explicit :80 or :443, which must also take precedence.
    const authority = input.slice(scheme?.length ?? 0).split("/")[0];
    const fallback = port?.trim() || (scheme ? undefined : defaultPort);
    if (fallback && !/:\d+$/.test(authority)) {
        if (!/^\d+$/.test(fallback) || Number(fallback) < 1 || Number(fallback) > 65535) {
            throw new Error("Expected a port between 1 and 65535");
        }
        url.port = fallback;
    }
    return url.href.replace(/\/+$/, "");
}

export function haBaseUrl(address: string, port?: string) {
    return serviceBaseUrl(address, "8123", port).replace(/\/api\/websocket$/, "");
}

function socketUrl(address: string) {
    const url = new URL(address, typeof document === "undefined" ? undefined : document.baseURI);
    url.protocol = isSecure(url) ? "wss:" : "ws:";
    return url;
}

export function haWebSocketUrl(baseUrl: string, useProxy = false) {
    const url = socketUrl(useProxy || baseUrl.includes("://") ? baseUrl : haBaseUrl(baseUrl));
    url.pathname = url.pathname.replace(/\/+$/, "") + (useProxy ? "/ha" : "/api/websocket");
    return url.href;
}

export function go2rtcUrl(haBase: string, entity: string, address?: string) {
    const ha = new URL(haBase);
    const base = address
        ? serviceBaseUrl(address, "11984").replace(/\/api\/ws$/, "")
        : `${ha.protocol}//${ha.hostname}:11984`;
    const url = socketUrl(`${base}/api/ws`);
    url.searchParams.set("src", entity);
    return url.href;
}

export function streamWebSocketUrl(source: string, proxy?: string) {
    const target = socketUrl(source);
    if (!proxy) return target.href;
    const url = socketUrl(proxy);
    url.searchParams.set("target", target.href);
    return url.href;
}
