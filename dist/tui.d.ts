import { Plugin } from "@opencode/plugin/tui";
import { LocalLLM } from "./rpc.js";
import { type Model, type ModelRef, type Registry, type Server } from "./types.js";
export interface PluginStatusEntry {
    id: string;
    state?: {
        status?: string;
        error?: string;
    };
}
export declare function withRpcRetry<T>(call: () => Promise<T>, inspect?: () => Promise<readonly PluginStatusEntry[] | undefined>, delays?: readonly number[]): Promise<T>;
declare function createAPI(ctx: Plugin.Context): {
    list: (input: Parameters<(input: Record<string, never>, options?: import("@opencode/client").RpcCallOptions | undefined) => Promise<{
        version: 1;
        revision: number;
        servers: {
            id: string;
            name: string;
            baseURL: string;
            backend: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai";
            models: {
                name: string;
                contextWindow: number | null;
                maxOutputTokens: number | null;
                tools: boolean | null;
                reasoning: boolean | null;
                vision: boolean | null;
                loaded: boolean | null;
                id: string;
            }[];
            enabledModelIDs: string[];
            favorites: string[];
            overrides: Record<string, {
                name?: string | undefined;
                contextWindow?: number | null | undefined;
                maxOutputTokens?: number | null | undefined;
                tools?: boolean | null | undefined;
                reasoning?: boolean | null | undefined;
                vision?: boolean | null | undefined;
            }>;
            runtime: {
                state: "unknown" | "online" | "offline";
                checkedAt: string | null;
                lastSuccess: string | null;
                error: string | null;
            };
            apiKeyEnv?: string | undefined;
            hasApiKey?: boolean | undefined;
            backendHint?: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai" | undefined;
        }[];
    }>>[0]) => Promise<{
        version: 1;
        revision: number;
        servers: {
            id: string;
            name: string;
            baseURL: string;
            backend: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai";
            models: {
                name: string;
                contextWindow: number | null;
                maxOutputTokens: number | null;
                tools: boolean | null;
                reasoning: boolean | null;
                vision: boolean | null;
                loaded: boolean | null;
                id: string;
            }[];
            enabledModelIDs: string[];
            favorites: string[];
            overrides: Record<string, {
                name?: string | undefined;
                contextWindow?: number | null | undefined;
                maxOutputTokens?: number | null | undefined;
                tools?: boolean | null | undefined;
                reasoning?: boolean | null | undefined;
                vision?: boolean | null | undefined;
            }>;
            runtime: {
                state: "unknown" | "online" | "offline";
                checkedAt: string | null;
                lastSuccess: string | null;
                error: string | null;
            };
            apiKeyEnv?: string | undefined;
            hasApiKey?: boolean | undefined;
            backendHint?: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai" | undefined;
        }[];
    }>;
    probe: (input: Parameters<(input: {
        name: string;
        address: string;
        apiKeyEnv?: string | undefined;
        backendHint?: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai" | undefined;
        apiKey?: string | undefined;
        clearApiKey?: boolean | undefined;
    }, options?: import("@opencode/client").RpcCallOptions | undefined) => Promise<{
        backend: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai";
        models: {
            name: string;
            contextWindow: number | null;
            maxOutputTokens: number | null;
            tools: boolean | null;
            reasoning: boolean | null;
            vision: boolean | null;
            loaded: boolean | null;
            id: string;
        }[];
    }>>[0]) => Promise<{
        backend: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai";
        models: {
            name: string;
            contextWindow: number | null;
            maxOutputTokens: number | null;
            tools: boolean | null;
            reasoning: boolean | null;
            vision: boolean | null;
            loaded: boolean | null;
            id: string;
        }[];
    }>;
    add: (input: Parameters<(input: {
        server: {
            name: string;
            address: string;
            apiKeyEnv?: string | undefined;
            backendHint?: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai" | undefined;
            apiKey?: string | undefined;
            clearApiKey?: boolean | undefined;
        };
        enabled: string[];
    }, options?: import("@opencode/client").RpcCallOptions | undefined) => Promise<{
        version: 1;
        revision: number;
        servers: {
            id: string;
            name: string;
            baseURL: string;
            backend: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai";
            models: {
                name: string;
                contextWindow: number | null;
                maxOutputTokens: number | null;
                tools: boolean | null;
                reasoning: boolean | null;
                vision: boolean | null;
                loaded: boolean | null;
                id: string;
            }[];
            enabledModelIDs: string[];
            favorites: string[];
            overrides: Record<string, {
                name?: string | undefined;
                contextWindow?: number | null | undefined;
                maxOutputTokens?: number | null | undefined;
                tools?: boolean | null | undefined;
                reasoning?: boolean | null | undefined;
                vision?: boolean | null | undefined;
            }>;
            runtime: {
                state: "unknown" | "online" | "offline";
                checkedAt: string | null;
                lastSuccess: string | null;
                error: string | null;
            };
            apiKeyEnv?: string | undefined;
            hasApiKey?: boolean | undefined;
            backendHint?: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai" | undefined;
        }[];
    }>>[0]) => Promise<{
        version: 1;
        revision: number;
        servers: {
            id: string;
            name: string;
            baseURL: string;
            backend: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai";
            models: {
                name: string;
                contextWindow: number | null;
                maxOutputTokens: number | null;
                tools: boolean | null;
                reasoning: boolean | null;
                vision: boolean | null;
                loaded: boolean | null;
                id: string;
            }[];
            enabledModelIDs: string[];
            favorites: string[];
            overrides: Record<string, {
                name?: string | undefined;
                contextWindow?: number | null | undefined;
                maxOutputTokens?: number | null | undefined;
                tools?: boolean | null | undefined;
                reasoning?: boolean | null | undefined;
                vision?: boolean | null | undefined;
            }>;
            runtime: {
                state: "unknown" | "online" | "offline";
                checkedAt: string | null;
                lastSuccess: string | null;
                error: string | null;
            };
            apiKeyEnv?: string | undefined;
            hasApiKey?: boolean | undefined;
            backendHint?: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai" | undefined;
        }[];
    }>;
    refresh: (input: Parameters<(input: {
        serverID?: string | undefined;
    }, options?: import("@opencode/client").RpcCallOptions | undefined) => Promise<{
        version: 1;
        revision: number;
        servers: {
            id: string;
            name: string;
            baseURL: string;
            backend: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai";
            models: {
                name: string;
                contextWindow: number | null;
                maxOutputTokens: number | null;
                tools: boolean | null;
                reasoning: boolean | null;
                vision: boolean | null;
                loaded: boolean | null;
                id: string;
            }[];
            enabledModelIDs: string[];
            favorites: string[];
            overrides: Record<string, {
                name?: string | undefined;
                contextWindow?: number | null | undefined;
                maxOutputTokens?: number | null | undefined;
                tools?: boolean | null | undefined;
                reasoning?: boolean | null | undefined;
                vision?: boolean | null | undefined;
            }>;
            runtime: {
                state: "unknown" | "online" | "offline";
                checkedAt: string | null;
                lastSuccess: string | null;
                error: string | null;
            };
            apiKeyEnv?: string | undefined;
            hasApiKey?: boolean | undefined;
            backendHint?: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai" | undefined;
        }[];
    }>>[0]) => Promise<{
        version: 1;
        revision: number;
        servers: {
            id: string;
            name: string;
            baseURL: string;
            backend: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai";
            models: {
                name: string;
                contextWindow: number | null;
                maxOutputTokens: number | null;
                tools: boolean | null;
                reasoning: boolean | null;
                vision: boolean | null;
                loaded: boolean | null;
                id: string;
            }[];
            enabledModelIDs: string[];
            favorites: string[];
            overrides: Record<string, {
                name?: string | undefined;
                contextWindow?: number | null | undefined;
                maxOutputTokens?: number | null | undefined;
                tools?: boolean | null | undefined;
                reasoning?: boolean | null | undefined;
                vision?: boolean | null | undefined;
            }>;
            runtime: {
                state: "unknown" | "online" | "offline";
                checkedAt: string | null;
                lastSuccess: string | null;
                error: string | null;
            };
            apiKeyEnv?: string | undefined;
            hasApiKey?: boolean | undefined;
            backendHint?: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai" | undefined;
        }[];
    }>;
    edit: (input: Parameters<(input: {
        serverID: string;
        server: {
            name: string;
            address: string;
            apiKeyEnv?: string | undefined;
            backendHint?: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai" | undefined;
            apiKey?: string | undefined;
            clearApiKey?: boolean | undefined;
        };
    }, options?: import("@opencode/client").RpcCallOptions | undefined) => Promise<{
        version: 1;
        revision: number;
        servers: {
            id: string;
            name: string;
            baseURL: string;
            backend: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai";
            models: {
                name: string;
                contextWindow: number | null;
                maxOutputTokens: number | null;
                tools: boolean | null;
                reasoning: boolean | null;
                vision: boolean | null;
                loaded: boolean | null;
                id: string;
            }[];
            enabledModelIDs: string[];
            favorites: string[];
            overrides: Record<string, {
                name?: string | undefined;
                contextWindow?: number | null | undefined;
                maxOutputTokens?: number | null | undefined;
                tools?: boolean | null | undefined;
                reasoning?: boolean | null | undefined;
                vision?: boolean | null | undefined;
            }>;
            runtime: {
                state: "unknown" | "online" | "offline";
                checkedAt: string | null;
                lastSuccess: string | null;
                error: string | null;
            };
            apiKeyEnv?: string | undefined;
            hasApiKey?: boolean | undefined;
            backendHint?: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai" | undefined;
        }[];
    }>>[0]) => Promise<{
        version: 1;
        revision: number;
        servers: {
            id: string;
            name: string;
            baseURL: string;
            backend: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai";
            models: {
                name: string;
                contextWindow: number | null;
                maxOutputTokens: number | null;
                tools: boolean | null;
                reasoning: boolean | null;
                vision: boolean | null;
                loaded: boolean | null;
                id: string;
            }[];
            enabledModelIDs: string[];
            favorites: string[];
            overrides: Record<string, {
                name?: string | undefined;
                contextWindow?: number | null | undefined;
                maxOutputTokens?: number | null | undefined;
                tools?: boolean | null | undefined;
                reasoning?: boolean | null | undefined;
                vision?: boolean | null | undefined;
            }>;
            runtime: {
                state: "unknown" | "online" | "offline";
                checkedAt: string | null;
                lastSuccess: string | null;
                error: string | null;
            };
            apiKeyEnv?: string | undefined;
            hasApiKey?: boolean | undefined;
            backendHint?: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai" | undefined;
        }[];
    }>;
    remove: (input: Parameters<(input: {
        serverID: string;
    }, options?: import("@opencode/client").RpcCallOptions | undefined) => Promise<{
        version: 1;
        revision: number;
        servers: {
            id: string;
            name: string;
            baseURL: string;
            backend: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai";
            models: {
                name: string;
                contextWindow: number | null;
                maxOutputTokens: number | null;
                tools: boolean | null;
                reasoning: boolean | null;
                vision: boolean | null;
                loaded: boolean | null;
                id: string;
            }[];
            enabledModelIDs: string[];
            favorites: string[];
            overrides: Record<string, {
                name?: string | undefined;
                contextWindow?: number | null | undefined;
                maxOutputTokens?: number | null | undefined;
                tools?: boolean | null | undefined;
                reasoning?: boolean | null | undefined;
                vision?: boolean | null | undefined;
            }>;
            runtime: {
                state: "unknown" | "online" | "offline";
                checkedAt: string | null;
                lastSuccess: string | null;
                error: string | null;
            };
            apiKeyEnv?: string | undefined;
            hasApiKey?: boolean | undefined;
            backendHint?: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai" | undefined;
        }[];
    }>>[0]) => Promise<{
        version: 1;
        revision: number;
        servers: {
            id: string;
            name: string;
            baseURL: string;
            backend: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai";
            models: {
                name: string;
                contextWindow: number | null;
                maxOutputTokens: number | null;
                tools: boolean | null;
                reasoning: boolean | null;
                vision: boolean | null;
                loaded: boolean | null;
                id: string;
            }[];
            enabledModelIDs: string[];
            favorites: string[];
            overrides: Record<string, {
                name?: string | undefined;
                contextWindow?: number | null | undefined;
                maxOutputTokens?: number | null | undefined;
                tools?: boolean | null | undefined;
                reasoning?: boolean | null | undefined;
                vision?: boolean | null | undefined;
            }>;
            runtime: {
                state: "unknown" | "online" | "offline";
                checkedAt: string | null;
                lastSuccess: string | null;
                error: string | null;
            };
            apiKeyEnv?: string | undefined;
            hasApiKey?: boolean | undefined;
            backendHint?: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai" | undefined;
        }[];
    }>;
    clear: (input: Parameters<(input: Record<string, never>, options?: import("@opencode/client").RpcCallOptions | undefined) => Promise<{
        version: 1;
        revision: number;
        servers: {
            id: string;
            name: string;
            baseURL: string;
            backend: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai";
            models: {
                name: string;
                contextWindow: number | null;
                maxOutputTokens: number | null;
                tools: boolean | null;
                reasoning: boolean | null;
                vision: boolean | null;
                loaded: boolean | null;
                id: string;
            }[];
            enabledModelIDs: string[];
            favorites: string[];
            overrides: Record<string, {
                name?: string | undefined;
                contextWindow?: number | null | undefined;
                maxOutputTokens?: number | null | undefined;
                tools?: boolean | null | undefined;
                reasoning?: boolean | null | undefined;
                vision?: boolean | null | undefined;
            }>;
            runtime: {
                state: "unknown" | "online" | "offline";
                checkedAt: string | null;
                lastSuccess: string | null;
                error: string | null;
            };
            apiKeyEnv?: string | undefined;
            hasApiKey?: boolean | undefined;
            backendHint?: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai" | undefined;
        }[];
    }>>[0]) => Promise<{
        version: 1;
        revision: number;
        servers: {
            id: string;
            name: string;
            baseURL: string;
            backend: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai";
            models: {
                name: string;
                contextWindow: number | null;
                maxOutputTokens: number | null;
                tools: boolean | null;
                reasoning: boolean | null;
                vision: boolean | null;
                loaded: boolean | null;
                id: string;
            }[];
            enabledModelIDs: string[];
            favorites: string[];
            overrides: Record<string, {
                name?: string | undefined;
                contextWindow?: number | null | undefined;
                maxOutputTokens?: number | null | undefined;
                tools?: boolean | null | undefined;
                reasoning?: boolean | null | undefined;
                vision?: boolean | null | undefined;
            }>;
            runtime: {
                state: "unknown" | "online" | "offline";
                checkedAt: string | null;
                lastSuccess: string | null;
                error: string | null;
            };
            apiKeyEnv?: string | undefined;
            hasApiKey?: boolean | undefined;
            backendHint?: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai" | undefined;
        }[];
    }>;
    enable: (input: Parameters<(input: {
        serverID: string;
        enabled: string[];
    }, options?: import("@opencode/client").RpcCallOptions | undefined) => Promise<{
        version: 1;
        revision: number;
        servers: {
            id: string;
            name: string;
            baseURL: string;
            backend: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai";
            models: {
                name: string;
                contextWindow: number | null;
                maxOutputTokens: number | null;
                tools: boolean | null;
                reasoning: boolean | null;
                vision: boolean | null;
                loaded: boolean | null;
                id: string;
            }[];
            enabledModelIDs: string[];
            favorites: string[];
            overrides: Record<string, {
                name?: string | undefined;
                contextWindow?: number | null | undefined;
                maxOutputTokens?: number | null | undefined;
                tools?: boolean | null | undefined;
                reasoning?: boolean | null | undefined;
                vision?: boolean | null | undefined;
            }>;
            runtime: {
                state: "unknown" | "online" | "offline";
                checkedAt: string | null;
                lastSuccess: string | null;
                error: string | null;
            };
            apiKeyEnv?: string | undefined;
            hasApiKey?: boolean | undefined;
            backendHint?: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai" | undefined;
        }[];
    }>>[0]) => Promise<{
        version: 1;
        revision: number;
        servers: {
            id: string;
            name: string;
            baseURL: string;
            backend: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai";
            models: {
                name: string;
                contextWindow: number | null;
                maxOutputTokens: number | null;
                tools: boolean | null;
                reasoning: boolean | null;
                vision: boolean | null;
                loaded: boolean | null;
                id: string;
            }[];
            enabledModelIDs: string[];
            favorites: string[];
            overrides: Record<string, {
                name?: string | undefined;
                contextWindow?: number | null | undefined;
                maxOutputTokens?: number | null | undefined;
                tools?: boolean | null | undefined;
                reasoning?: boolean | null | undefined;
                vision?: boolean | null | undefined;
            }>;
            runtime: {
                state: "unknown" | "online" | "offline";
                checkedAt: string | null;
                lastSuccess: string | null;
                error: string | null;
            };
            apiKeyEnv?: string | undefined;
            hasApiKey?: boolean | undefined;
            backendHint?: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai" | undefined;
        }[];
    }>;
    preference: (input: Parameters<(input: {
        serverID: string;
        modelID: string;
        favorite?: boolean | undefined;
        override?: {
            name?: string | undefined;
            contextWindow?: number | null | undefined;
            maxOutputTokens?: number | null | undefined;
            tools?: boolean | null | undefined;
            reasoning?: boolean | null | undefined;
            vision?: boolean | null | undefined;
        } | undefined;
    }, options?: import("@opencode/client").RpcCallOptions | undefined) => Promise<{
        version: 1;
        revision: number;
        servers: {
            id: string;
            name: string;
            baseURL: string;
            backend: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai";
            models: {
                name: string;
                contextWindow: number | null;
                maxOutputTokens: number | null;
                tools: boolean | null;
                reasoning: boolean | null;
                vision: boolean | null;
                loaded: boolean | null;
                id: string;
            }[];
            enabledModelIDs: string[];
            favorites: string[];
            overrides: Record<string, {
                name?: string | undefined;
                contextWindow?: number | null | undefined;
                maxOutputTokens?: number | null | undefined;
                tools?: boolean | null | undefined;
                reasoning?: boolean | null | undefined;
                vision?: boolean | null | undefined;
            }>;
            runtime: {
                state: "unknown" | "online" | "offline";
                checkedAt: string | null;
                lastSuccess: string | null;
                error: string | null;
            };
            apiKeyEnv?: string | undefined;
            hasApiKey?: boolean | undefined;
            backendHint?: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai" | undefined;
        }[];
    }>>[0]) => Promise<{
        version: 1;
        revision: number;
        servers: {
            id: string;
            name: string;
            baseURL: string;
            backend: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai";
            models: {
                name: string;
                contextWindow: number | null;
                maxOutputTokens: number | null;
                tools: boolean | null;
                reasoning: boolean | null;
                vision: boolean | null;
                loaded: boolean | null;
                id: string;
            }[];
            enabledModelIDs: string[];
            favorites: string[];
            overrides: Record<string, {
                name?: string | undefined;
                contextWindow?: number | null | undefined;
                maxOutputTokens?: number | null | undefined;
                tools?: boolean | null | undefined;
                reasoning?: boolean | null | undefined;
                vision?: boolean | null | undefined;
            }>;
            runtime: {
                state: "unknown" | "online" | "offline";
                checkedAt: string | null;
                lastSuccess: string | null;
                error: string | null;
            };
            apiKeyEnv?: string | undefined;
            hasApiKey?: boolean | undefined;
            backendHint?: "llamacpp" | "unsloth" | "ollama" | "lmstudio" | "vllm" | "sglang" | "openai" | undefined;
        }[];
    }>;
    resolve: (input: Parameters<(input: {
        serverID: string;
        modelID: string;
    }, options?: import("@opencode/client").RpcCallOptions | undefined) => Promise<{
        providerID: string;
        modelID: string;
    }>>[0]) => Promise<{
        providerID: string;
        modelID: string;
    }>;
};
export type API = Pick<ReturnType<typeof createAPI>, keyof typeof LocalLLM.methods>;
type Context = Plugin.Context;
export interface MenuContext {
    ui: {
        dialog: Pick<Context["ui"]["dialog"], "select" | "prompt" | "alert" | "confirm">;
        toast: Context["ui"]["toast"];
        router: Pick<Context["ui"]["router"], "current" | "navigate">;
        model: Pick<Context["ui"]["model"], "current">;
    };
    client: {
        session: {
            switchModel(input: {
                sessionID: string;
                model: {
                    providerID: string;
                    id: string;
                };
            }): Promise<void>;
            create(input: {
                model: {
                    providerID: string;
                    id: string;
                };
                location?: {
                    directory: string;
                };
            }): Promise<{
                id: string;
            }>;
        };
    };
    data: {
        session: Pick<Context["data"]["session"], "sync">;
        location: {
            provider: Pick<Context["data"]["location"]["provider"], "sync">;
            model: Pick<Context["data"]["location"]["model"], "sync">;
        };
    };
    location: Context["location"];
}
export declare function modelDescription(server: Server, model: Model): string;
export declare function missingActive(registry: Registry, current: {
    providerID: string;
    modelID: string;
} | undefined): string | undefined;
export declare class LocalLLMMenu {
    private readonly ctx;
    private readonly api;
    private busy;
    constructor(ctx: MenuContext, api: API);
    open(): Promise<void>;
    private select;
    private sync;
    private pickServer;
    private connection;
    private chooseModels;
    private add;
    private serverMenu;
    private enable;
    private edit;
    private remove;
    private refresh;
    switch(ref: ModelRef): Promise<void>;
    private browse;
    private overrides;
}
declare const _default: Plugin.Definition;
export default _default;
