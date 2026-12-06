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
        this.registry =
            saved === undefined ? emptyRegistry() : Registry.parse(saved);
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
    async authorization(id) {
        if (!id.startsWith("localllm-"))
            return undefined;
        const saved = await this.storage.get(REGISTRY_KEY);
        if (saved !== undefined) {
            const latest = Registry.parse(saved);
            if (latest.revision !== this.registry.revision) {
                this.registry = latest;
                this.needsReload = true;
            }
        }
        const server = this.registry.servers.find((s) => `localllm-${s.id}` === id);
        if (!server)
            return undefined;
        const key = this.key(server);
        return key ? `Bearer ${key}` : undefined;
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
        const checked = ServerInput.parse(input);
        const baseURL = normalizeBaseURL(checked.address);
        await this.serial(async () => {
            if (this.registry.servers.some((s) => s.baseURL === baseURL))
                throw new Error("This URL is already saved. Edit or refresh the existing server.");
        });
        // Revalidate live inventory outside the write lock rather than trusting client metadata.
        const found = await this.probe(checked, signal);
        const known = new Set(found.models.map((m) => m.id));
        if (enabled.some((id) => !known.has(id)))
            throw new Error("The model list changed during setup. Refresh and select models again.");
        return this.serial(async () => {
            if (this.registry.servers.some((s) => s.baseURL === baseURL))
                throw new Error("This URL is already saved. Edit or refresh the existing server.");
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
        const targets = await this.serial(async () => {
            if (serverID && !this.registry.servers.some((s) => s.id === serverID))
                throw new Error("Server no longer exists.");
            return this.registry.servers
                .filter((s) => !serverID || s.id === serverID)
                .map((s) => ({
                id: s.id,
                baseURL: s.baseURL,
                apiKeyEnv: s.apiKeyEnv,
                backendHint: s.backendHint,
            }));
        });
        // Probe endpoints outside the write lock so slow/offline servers never stall other RPCs.
        const results = await Promise.all(targets.map(async (target) => {
            const now = new Date().toISOString();
            try {
                const found = await discover(target.baseURL, this.key(target), {
                    ...this.options,
                    backendHint: target.backendHint,
                    signal,
                });
                return { target, now, ok: true, found };
            }
            catch (error) {
                if (signal?.aborted)
                    throw error;
                return {
                    target,
                    now,
                    ok: false,
                    error: error instanceof Error ? error.message : "Discovery failed.",
                };
            }
        }));
        return this.serial(async () => {
            const next = this.snapshot();
            for (const result of results) {
                const server = next.servers.find((s) => s.id === result.target.id);
                if (!server ||
                    server.baseURL !== result.target.baseURL ||
                    server.apiKeyEnv !== result.target.apiKeyEnv)
                    continue;
                if (result.ok) {
                    server.backend = server.backendHint ?? result.found.backend;
                    server.models = result.found.models;
                    server.runtime = {
                        state: "online",
                        checkedAt: result.now,
                        lastSuccess: result.now,
                        error: null,
                    };
                }
                else {
                    server.runtime = {
                        ...server.runtime,
                        state: "offline",
                        checkedAt: result.now,
                        error: result.error,
                    };
                }
            }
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
        const checked = ServerInput.parse(input);
        const baseURL = normalizeBaseURL(checked.address);
        const plan = await this.serial(async () => {
            const server = this.server(this.registry, id);
            if (this.registry.servers.some((s) => s.id !== id && s.baseURL === baseURL))
                throw new Error("Another saved server already uses this URL.");
            return {
                connectionChanged: server.baseURL !== baseURL || server.apiKeyEnv !== checked.apiKeyEnv,
                hintCleared: Boolean(server.backendHint) && !checked.backendHint,
            };
        });
        // Names and metadata hints can be edited while offline. Connection edits must be verified.
        let found;
        if (plan.connectionChanged) {
            found = await this.probe(checked, signal);
        }
        else if (plan.hintCleared) {
            try {
                found = await this.probe(checked, signal);
            }
            catch (error) {
                if (signal?.aborted)
                    throw error;
            }
        }
        return this.serial(async () => {
            const next = this.snapshot(), server = this.server(next, id);
            if (next.servers.some((s) => s.id !== id && s.baseURL === baseURL))
                throw new Error("Another saved server already uses this URL.");
            if (found) {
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
    async clear() {
        return this.serial(async () => {
            if (this.storage.remove) {
                await this.storage.remove(REGISTRY_KEY);
                this.registry = emptyRegistry();
                this.needsReload = true;
                await this.retryRegistration();
                return this.snapshot();
            }
            return this.commit({
                ...emptyRegistry(),
                revision: this.registry.revision,
            });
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
            if (input.override !== undefined) {
                if (Object.keys(input.override).length === 0)
                    delete server.overrides[ref.modelID];
                else
                    server.overrides[ref.modelID] = input.override;
            }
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
