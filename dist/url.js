// URL flow adapted from pi-localllm-provider (MIT, Eric Qian); see THIRD_PARTY_NOTICES.
export function normalizeBaseURL(raw) {
    const input = raw.trim();
    if (!input || /\s/.test(input))
        throw new Error("Enter a hostname/IP and port, or an HTTP(S) URL.");
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(input) ? input : `http://${input}`);
    if (!["http:", "https:"].includes(url.protocol))
        throw new Error("Only HTTP and HTTPS inference URLs are supported.");
    if (url.username || url.password || url.search || url.hash)
        throw new Error("Use a plain endpoint URL. Store API keys in an environment variable.");
    let path = url.pathname.replace(/\/+$/, "");
    const endpoint = /\/(?:chat\/completions|completions|models)$/.test(path);
    path = path.replace(/\/(?:chat\/completions|completions|models)$/, "");
    // An explicit completion/catalog URL defines its own API prefix. In particular,
    // /api/v1 is not interchangeable with /v1, and Studio also serves /api/inference.
    url.pathname =
        path.endsWith("/v1") ||
            (endpoint && path) ||
            path.endsWith("/api/inference")
            ? path
            : `${path}/v1`;
    return url.toString().replace(/\/$/, "");
}
export const apiRoot = (baseURL) => baseURL.replace(/\/(?:api\/)?v1$/, "");
