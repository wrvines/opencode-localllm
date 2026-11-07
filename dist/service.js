import { randomUUID } from "node:crypto";
import { discover } from "./adapters.js";
import { normalizeBaseURL } from "./url.js";
import { Registry, ServerInput, emptyRegistry, } from "./types.js";
export const REGISTRY_KEY = "registry";
// Storage is scoped to the plugin ID, so different OpenCode locations share it.
const queueKey = Symbol.for("opencode-localllm.registry.v1.queue");
const processState = globalThis;
const sharedQueue = (processState[queueKey] ??= { pending: Promise.resolve() });
export class LocalLLMService {
    storage;
    reload;
    options;
    env;
    registry = emptyRegistry();
    needsReload = false;
    constructor(storage, reload, options = {}, env = process.env) {
        this.storage = storage;
        this.reload = reload;
        this.options = options;
        this.env = env;
    }
    async initialize() {
        const saved = await this.storage.get(REGISTRY_KEY);
        // Reject corrupt/newer state rather than silently replacing saved endpoints.
        if (saved !== undefined)
            this.registry = Registry.parse(saved);
    }
    snapshot() {
        return structuredClone(this.registry);
    }
    serial(run) {
        const task = sharedQueue.pending.then(async () => {
            const revision = this.registry.revision;
            await this.initialize();
            if (revision !== this.registry.revision)
                this.needsReload = true;
            return run();
        });
        sharedQueue.pending = task.catch(() => { });
        return task;
    }
    read() {
        return this.serial(async () => {
            await this.retryRegistration();
            return this.snapshot();
        });
    }
    async commit(next, signal) {
        signal?.throwIfAborted();
        next.revision = this.registry.revision + 1;
        // OpenCode RPC/storage accepts JSON, so optional keys must be omitted, not undefined.
        const checked = Registry.parse(JSON.parse(JSON.stringify(next)));
        await this.storage.set(REGISTRY_KEY, checked);
        this.registry = checked;
        this.needsReload = true;
        await this.retryRegistration();
        return this.snapshot();
    }
    async retryRegistration() {
        if (!this.needsReload)
            return;
        try {
            await this.reload();
            this.needsReload = false;
        }
        catch {
            throw new Error("Changes were saved, but OpenCode could not reload the model registry. Use Refresh model lists or select the saved model again to retry registration. Do not add a duplicate connection.");
        }
    }
    key(server) {
        if (!server.apiKeyEnv)
            return undefined;
        const value = this.env[server.apiKeyEnv];
        if (!value)
            throw new Error(`Set ${server.apiKeyEnv} in the OpenCode server environment, then retry.`);
        return value;
    }
    async probe(input, signal) {
        const checked = ServerInput.parse(input);
        return discover(normalizeBaseURL(checked.address), this.key(checked), {
            ...this.options,
            backendHint: checked.backendHint,
            signal,
        });
    }
    async add(input, enabled, signal) {
        return this.serial(async () => {
            const checked = ServerInput.parse(input);
            const baseURL = normalizeBaseURL(checked.address);
            if (this.registry.servers.some((s) => s.baseURL === baseURL))
                throw new Error("This URL is already saved. Edit or refresh the existing server.");
            // Revalidate live inventory at Save, rather than trusting client-supplied metadata.
            const found = await this.probe(checked, signal);
            const known = new Set(found.models.map((m) => m.id));
            if (enabled.some((id) => !known.has(id)))
                throw new Error("The model list changed during setup. Refresh and select models again.");
            const now = new Date().toISOString();
            const server = {
                id: randomUUID(),
                name: checked.name,
                baseURL,
                apiKeyEnv: checked.apiKeyEnv,
                backend: found.backend,
                backendHint: checked.backendHint,
                models: found.models,
                enabledModelIDs: [...new Set(enabled)],
                favorites: [],
                overrides: {},
                runtime: {
                    state: "online",
                    checkedAt: now,
                    lastSuccess: now,
                    error: null,
                },
            };
            const next = this.snapshot();
            next.servers.push(server);
            return this.commit(next, signal);
        });
    }
    async refresh(serverID, signal) {
        return this.serial(async () => {
            const next = this.snapshot();
            if (serverID && !next.servers.some((s) => s.id === serverID))
                throw new Error("Server no longer exists.");
            await Promise.all(next.servers
                .filter((s) => !serverID || s.id === serverID)
                .map(async (server) => {
                const now = new Date().toISOString();
                try {
                    const found = await discover(server.baseURL, this.key(server), {
                        ...this.options,
                        backendHint: server.backendHint,
                        signal,
                    });
                    server.backend = found.backend;
                    server.models = found.models;
                    server.runtime = {
                        state: "online",
                        checkedAt: now,
                        lastSuccess: now,
                        error: null,
                    };
                }
                catch (error) {
                    if (signal?.aborted)
                        throw error;
                    server.runtime = {
                        ...server.runtime,
                        state: "offline",
                        checkedAt: now,
                        error: error instanceof Error ? error.message : "Discovery failed.",
                    };
                }
            }));
            return this.commit(next, signal);
        });
    }
    server(next, id) {
        const server = next.servers.find((s) => s.id === id);
        if (!server)
            throw new Error("Server no longer exists.");
        return server;
    }
    async edit(id, input, signal) {
        return this.serial(async () => {
            const checked = ServerInput.parse(input), next = this.snapshot(), server = this.server(next, id);
            const baseURL = normalizeBaseURL(checked.address);
            if (next.servers.some((s) => s.id !== id && s.baseURL === baseURL))
                throw new Error("Another saved server already uses this URL.");
            // Names and metadata hints can be edited while offline. Connection edits must be verified.
            const connectionChanged = server.baseURL !== baseURL || server.apiKeyEnv !== checked.apiKeyEnv;
            if (connectionChanged) {
                const found = await this.probe(checked, signal);
                server.models = found.models;
                server.backend = found.backend;
                const now = new Date().toISOString();
                server.runtime = {
                    state: "online",
                    checkedAt: now,
                    lastSuccess: now,
                    error: null,
                };
            }
            server.name = checked.name;
            server.baseURL = baseURL;
            server.apiKeyEnv = checked.apiKeyEnv;
            server.backendHint = checked.backendHint;
            if (checked.backendHint)
                server.backend = checked.backendHint;
            return this.commit(next, signal);
        });
    }
    async remove(id) {
        return this.serial(async () => {
            const next = this.snapshot();
            this.server(next, id);
            next.servers = next.servers.filter((s) => s.id !== id);
            return this.commit(next);
        });
    }
    async enable(id, enabled) {
        return this.serial(async () => {
            const next = this.snapshot(), server = this.server(next, id);
            const allowed = new Set([
                ...server.models.map((m) => m.id),
                ...server.enabledModelIDs,
            ]);
            if (enabled.some((model) => !allowed.has(model)))
                throw new Error("Unknown model ID. Refresh first.");
            server.enabledModelIDs = [...new Set(enabled)];
            return this.commit(next);
        });
    }
    async preference(ref, input) {
        return this.serial(async () => {
            const next = this.snapshot(), server = this.server(next, ref.serverID);
            if (!server.models.some((m) => m.id === ref.modelID) &&
                !server.enabledModelIDs.includes(ref.modelID))
                throw new Error("Model no longer exists. Refresh first.");
            if (input.favorite !== undefined)
                server.favorites = [
                    ...new Set([
                        ...server.favorites.filter((id) => id !== ref.modelID),
                        ...(input.favorite ? [ref.modelID] : []),
                    ]),
                ];
            if (input.override !== undefined)
                server.overrides[ref.modelID] = input.override;
            return this.commit(next);
        });
    }
    selectable(ref) {
        const server = this.server(this.registry, ref.serverID);
        if (!server.enabledModelIDs.includes(ref.modelID) ||
            !server.models.some((m) => m.id === ref.modelID))
            throw new Error("Model is unavailable or disabled. Refresh or enable it first.");
        if (server.runtime.state === "offline")
            throw new Error("Server is offline. Refresh it before switching.");
        return structuredClone(server);
    }
}
