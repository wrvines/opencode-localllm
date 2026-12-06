import { apiRoot } from "./url.js";
const object = (v) => typeof v === "object" && v !== null && !Array.isArray(v)
    ? v
    : {};
const array = (v) => (Array.isArray(v) ? v : []);
const string = (v) => typeof v === "string" && v ? v : undefined;
const number = (v) => typeof v === "number" && Number.isSafeInteger(v) && v > 0 ? v : null;
const boolean = (v) => typeof v === "boolean" ? v : null;
const blank = (id) => ({
    id,
    name: id.split(/[\\/]/).pop() || id,
    contextWindow: null,
    maxOutputTokens: null,
    tools: null,
    reasoning: null,
    vision: null,
    loaded: null,
});
function openAIModels(inventory) {
    const data = object(inventory).data;
    if (!Array.isArray(data))
        return undefined;
    if (data.some((item) => !string(object(item).id)))
        throw new Error("The endpoint returned a malformed model catalog. Previous inventory is preserved; check the server and refresh again.");
    return data.flatMap((item) => {
        const m = object(item), id = string(m.id);
        if (!id)
            return [];
        const caps = object(m.capabilities), meta = object(m.meta), architecture = object(m.architecture);
        return [
            {
                ...blank(id),
                name: string(m.name) ?? blank(id).name,
                contextWindow: number(m.max_model_len) ??
                    number(m.context_length) ??
                    number(meta.n_ctx_train),
                maxOutputTokens: number(m.max_output_tokens),
                tools: boolean(caps.tools),
                reasoning: boolean(caps.reasoning),
                vision: boolean(caps.vision) ??
                    (Array.isArray(architecture.input_modalities)
                        ? architecture.input_modalities.includes("image")
                        : null),
                loaded: boolean(m.loaded) ?? boolean(object(m.status).loaded),
            },
        ];
    });
}
// Native metadata first, generic catalog fallback; adapted from Pi's detection approach.
// Never generate tokens, apply templates, or call model lifecycle APIs during discovery.
export const llamaCpp = {
    backend: "llamacpp",
    async discover(probe, inventory) {
        const props = object(await probe.get("/props"));
        const defaults = object(props.default_generation_settings);
        const catalog = openAIModels(inventory);
        const nativeResponse = await probe.get("/models");
        const native = array(object(nativeResponse).data).map(object);
        if (!("default_generation_settings" in props ||
            "chat_template" in props ||
            native.some((m) => "status" in m && "id" in m)))
            return undefined;
        const nativeModels = openAIModels(nativeResponse);
        const merged = new Map((nativeModels ?? []).map((m) => [m.id, m]));
        for (const m of catalog ?? []) {
            const previous = merged.get(m.id);
            merged.set(m.id, previous
                ? {
                    ...m,
                    contextWindow: m.contextWindow ?? previous.contextWindow,
                    maxOutputTokens: m.maxOutputTokens ?? previous.maxOutputTokens,
                    tools: m.tools ?? previous.tools,
                    vision: m.vision ?? previous.vision,
                    reasoning: m.reasoning ?? previous.reasoning,
                    loaded: m.loaded ?? previous.loaded,
                }
                : m);
        }
        const models = catalog === undefined && nativeModels === undefined
            ? undefined
            : [...merged.values()];
        if (!models)
            return undefined;
        return models.map((m) => {
            const state = native.find((n) => n.id === m.id);
            // Global /props describe a single served model, never every model in a router.
            const single = models.length === 1 && typeof props.model_path === "string";
            const caps = single ? object(props.chat_template_caps) : {};
            return {
                ...m,
                contextWindow: single
                    ? (number(defaults.n_ctx) ?? m.contextWindow)
                    : m.contextWindow,
                tools: boolean(caps.supports_tool_calls) ?? m.tools,
                vision: single
                    ? (boolean(object(props.modalities).vision) ?? m.vision)
                    : m.vision,
                loaded: boolean(object(state?.status).loaded) ??
                    (object(state?.status).value === "loaded"
                        ? true
                        : object(state?.status).value === "unloaded"
                            ? false
                            : m.loaded),
            };
        });
    },
};
const generic = {
    backend: "openai",
    discover: async (_, inventory) => openAIModels(inventory),
};
export const lmStudio = {
    backend: "lmstudio",
    async discover(probe) {
        const response = object(await probe.get("/api/v1/models"));
        if (!Array.isArray(response.models))
            return undefined;
        return response.models.flatMap((item) => {
            const m = object(item), id = string(m.key);
            if (!id || !["llm", "vlm"].includes(String(m.type)))
                return [];
            const caps = object(m.capabilities), instances = Array.isArray(m.loaded_instances)
                ? m.loaded_instances
                : undefined;
            const runtime = instances?.length === 1 ? object(object(instances[0]).config) : {};
            return [
                {
                    ...blank(id),
                    name: string(m.display_name) ?? id,
                    contextWindow: number(runtime.context_length) ?? number(m.max_context_length),
                    tools: boolean(caps.trained_for_tool_use) ?? boolean(caps.tools),
                    reasoning: boolean(caps.reasoning),
                    vision: boolean(caps.vision) ?? (m.type === "vlm" ? true : null),
                    loaded: instances ? instances.length > 0 : null,
                },
            ];
        });
    },
};
export const sglang = {
    backend: "sglang",
    async discover(probe, inventory) {
        const info = object((await probe.get("/model_info")) ?? (await probe.get("/get_model_info")));
        if (!string(info.model_path) || info.is_generation !== true)
            return undefined;
        const runtime = object((await probe.get("/server_info")) ??
            (await probe.get("/get_server_info")));
        const models = openAIModels(inventory);
        // Exact served aliases come only from /v1/models; a filesystem path is not a served ID.
        if (!models)
            return undefined;
        return models.map((m) => ({
            ...m,
            contextWindow: number(runtime.context_length) ?? m.contextWindow,
            vision: boolean(info.has_image_understanding) ?? m.vision,
            reasoning: typeof runtime.reasoning_parser === "string"
                ? Boolean(runtime.reasoning_parser)
                : m.reasoning,
        }));
    },
};
export const ollama = {
    backend: "ollama",
    async discover(probe) {
        const response = object(await probe.get("/api/tags"));
        if (!Array.isArray(response.models))
            return undefined;
        const ps = object(await probe.get("/api/ps"));
        const running = Array.isArray(ps.models)
            ? ps.models.map(object)
            : undefined;
        const models = [];
        // Bound native metadata concurrency; /api/show is read-only and never loads weights.
        const tags = response.models.map(object);
        for (let i = 0; i < tags.length; i += 6) {
            if (probe.aborted?.())
                return undefined;
            const batch = await Promise.all(tags.slice(i, i + 6).map(async (m) => {
                const id = string(m.model) ?? string(m.name);
                if (!id)
                    return undefined;
                const show = object(await probe.post("/api/show", { model: id }));
                const caps = Array.isArray(show.capabilities)
                    ? show.capabilities
                    : undefined;
                if (caps &&
                    caps.includes("embedding") &&
                    !caps.includes("completion"))
                    return undefined;
                const live = running?.find((r) => r.model === id || r.name === id);
                const configuredContext = typeof show.parameters === "string"
                    ? number(Number(show.parameters.match(/^\s*num_ctx\s+(\d+)\s*$/m)?.[1]))
                    : null;
                return {
                    ...blank(id),
                    name: string(m.name) ?? id,
                    contextWindow: number(live?.context_length) ?? configuredContext,
                    tools: caps ? caps.includes("tools") : null,
                    reasoning: caps ? caps.includes("thinking") : null,
                    vision: caps ? caps.includes("vision") : null,
                    loaded: running ? Boolean(live) : null,
                };
            }));
            if (probe.aborted?.())
                return undefined;
            for (const model of batch)
                if (model)
                    models.push(model);
        }
        return models;
    },
};
export const vllm = {
    backend: "vllm",
    async discover(probe, inventory) {
        const version = object(await probe.get("/version"));
        const models = openAIModels(inventory);
        if (!string(version.version) ||
            !models?.some((m) => m.contextWindow !== null))
            return undefined;
        return models;
    },
};
export const unsloth = {
    backend: "unsloth",
    async discover(_probe, inventory) {
        // Studio can front several engines. Only an explicit identity signal qualifies;
        // neither port 8888 nor a model ID containing "unsloth" identifies the server.
        if (!array(object(inventory).data).some((m) => object(m).owned_by === "unsloth-studio"))
            return undefined;
        return openAIModels(inventory);
    },
};
// SGLang must precede Ollama: SGLang also exposes an Ollama-compatible shim.
export const adapters = [
    unsloth,
    lmStudio,
    llamaCpp,
    sglang,
    ollama,
    vllm,
    generic,
];
export async function discover(baseURL, apiKey, options = {}) {
    const request = options.fetch ?? globalThis.fetch;
    const deadline = AbortSignal.timeout(options.timeoutMs ?? 8000);
    const signal = options.signal
        ? AbortSignal.any([options.signal, deadline])
        : deadline;
    const cleanup = new AbortController();
    const root = apiRoot(baseURL);
    const failures = [];
    let oversized = false;
    let redirected = false;
    const cache = new Map();
    async function fetchJSON(path, body) {
        try {
            const probeSignal = path === "/v1/models"
                ? AbortSignal.any([signal, cleanup.signal])
                : AbortSignal.any([
                    signal,
                    cleanup.signal,
                    AbortSignal.timeout(1500),
                ]);
            const response = await request(path === "/v1/models" ? `${baseURL}/models` : root + path, {
                method: body ? "POST" : "GET",
                signal: probeSignal,
                redirect: "error",
                headers: {
                    Accept: "application/json",
                    ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
                    ...(body ? { "Content-Type": "application/json" } : {}),
                },
                ...(body ? { body: JSON.stringify(body) } : {}),
            });
            if (!response.ok) {
                failures.push(response.status);
                return undefined;
            }
            // Bound discovery responses, including chunked bodies.
            const reader = response.body?.getReader();
            if (!reader)
                return undefined;
            const chunks = [];
            let size = 0;
            while (true) {
                const part = await reader.read();
                if (part.done)
                    break;
                size += part.value.byteLength;
                if (size > 4 * 1024 * 1024) {
                    await reader.cancel();
                    oversized = true;
                    return undefined;
                }
                chunks.push(part.value);
            }
            return JSON.parse(Buffer.concat(chunks).toString("utf8"));
        }
        catch (error) {
            const detail = error instanceof Error
                ? `${error.message} ${error.cause instanceof Error ? error.cause.message : ""}`
                : "";
            if (/redirect/i.test(detail))
                redirected = true;
            return undefined;
        }
    }
    const probe = {
        get(path) {
            if (!cache.has(path))
                cache.set(path, fetchJSON(path));
            return cache.get(path);
        },
        post: fetchJSON,
        aborted: () => signal.aborted,
    };
    try {
        const catalog = await probe.get("/v1/models");
        if (options.signal?.aborted)
            throw new Error("Discovery cancelled. No connection changes were saved.");
        if (catalog === undefined &&
            (failures.includes(401) || failures.includes(403)))
            throw new Error("Authentication rejected. Check the API key environment variable and endpoint permissions.");
        const first = adapters[0];
        const initialModels = await first.discover(probe, catalog);
        if (initialModels !== undefined) {
            return {
                backend: options.backendHint ?? first.backend,
                models: [...new Map(initialModels.map((m) => [m.id, m])).values()],
            };
        }
        // Prefetch primary read-only fingerprint routes concurrently so dropping proxies
        // do not exhaust the 8s deadline with sequential 1.5s probe timeouts.
        for (const path of [
            "/api/v1/models",
            "/props",
            "/models",
            "/model_info",
            "/api/tags",
            "/version",
        ])
            void probe.get(path);
        for (const adapter of adapters.slice(1)) {
            if (options.signal?.aborted)
                throw new Error("Discovery cancelled. No connection changes were saved.");
            if (deadline.aborted)
                break;
            const models = await adapter.discover(probe, catalog);
            if (options.signal?.aborted)
                throw new Error("Discovery cancelled. No connection changes were saved.");
            if (deadline.aborted)
                break;
            if (models !== undefined) {
                return {
                    backend: options.backendHint ?? adapter.backend,
                    models: [...new Map(models.map((m) => [m.id, m])).values()],
                };
            }
        }
        if (failures.includes(401) || failures.includes(403))
            throw new Error("Authentication rejected. Check the API key environment variable and endpoint permissions.");
        if (oversized)
            throw new Error("Model metadata response exceeded 4 MiB. Check that the URL points to an inference API endpoint.");
        if (redirected)
            throw new Error("Endpoint responded with a redirect, which is rejected to avoid forwarding credentials. Enter the final direct API URL.");
        throw new Error(signal.aborted
            ? "Discovery timed out or was cancelled. The saved connection is preserved."
            : "No model catalog found. Check the host, port, API base path, and server availability.");
    }
    finally {
        cleanup.abort();
    }
}
