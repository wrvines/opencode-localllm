import { z } from "zod";
export declare const LocalLLM: {
    readonly id: "localllm";
    readonly methods: {
        readonly list: {
            readonly input: z.ZodObject<{}, z.core.$strip>;
            readonly output: z.ZodObject<{
                version: z.ZodLiteral<1>;
                revision: z.ZodNumber;
                servers: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    name: z.ZodString;
                    baseURL: z.ZodString;
                    apiKeyEnv: z.ZodOptional<z.ZodString>;
                    hasApiKey: z.ZodOptional<z.ZodBoolean>;
                    backend: z.ZodEnum<{
                        llamacpp: "llamacpp";
                        unsloth: "unsloth";
                        ollama: "ollama";
                        lmstudio: "lmstudio";
                        vllm: "vllm";
                        sglang: "sglang";
                        openai: "openai";
                    }>;
                    backendHint: z.ZodOptional<z.ZodEnum<{
                        llamacpp: "llamacpp";
                        unsloth: "unsloth";
                        ollama: "ollama";
                        lmstudio: "lmstudio";
                        vllm: "vllm";
                        sglang: "sglang";
                        openai: "openai";
                    }>>;
                    models: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        contextWindow: z.ZodNullable<z.ZodNumber>;
                        maxOutputTokens: z.ZodNullable<z.ZodNumber>;
                        tools: z.ZodNullable<z.ZodBoolean>;
                        reasoning: z.ZodNullable<z.ZodBoolean>;
                        vision: z.ZodNullable<z.ZodBoolean>;
                        loaded: z.ZodNullable<z.ZodBoolean>;
                        id: z.ZodString;
                    }, z.core.$strip>>;
                    enabledModelIDs: z.ZodArray<z.ZodString>;
                    favorites: z.ZodArray<z.ZodString>;
                    overrides: z.ZodRecord<z.ZodString, z.ZodObject<{
                        name: z.ZodOptional<z.ZodString>;
                        contextWindow: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                        maxOutputTokens: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                        tools: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                        reasoning: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                        vision: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                    }, z.core.$strip>>;
                    runtime: z.ZodObject<{
                        state: z.ZodEnum<{
                            unknown: "unknown";
                            online: "online";
                            offline: "offline";
                        }>;
                        checkedAt: z.ZodNullable<z.ZodString>;
                        lastSuccess: z.ZodNullable<z.ZodString>;
                        error: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>;
                }, z.core.$strip>>;
            }, z.core.$strip>;
            readonly errors: {
                operation: z.ZodObject<{}, z.core.$strip>;
            };
        };
        readonly probe: {
            readonly input: z.ZodObject<{
                name: z.ZodString;
                apiKeyEnv: z.ZodOptional<z.ZodString>;
                backendHint: z.ZodOptional<z.ZodEnum<{
                    llamacpp: "llamacpp";
                    unsloth: "unsloth";
                    ollama: "ollama";
                    lmstudio: "lmstudio";
                    vllm: "vllm";
                    sglang: "sglang";
                    openai: "openai";
                }>>;
                address: z.ZodString;
                apiKey: z.ZodOptional<z.ZodString>;
                clearApiKey: z.ZodOptional<z.ZodBoolean>;
            }, z.core.$strip>;
            readonly output: z.ZodObject<{
                backend: z.ZodEnum<{
                    llamacpp: "llamacpp";
                    unsloth: "unsloth";
                    ollama: "ollama";
                    lmstudio: "lmstudio";
                    vllm: "vllm";
                    sglang: "sglang";
                    openai: "openai";
                }>;
                models: z.ZodArray<z.ZodObject<{
                    name: z.ZodString;
                    contextWindow: z.ZodNullable<z.ZodNumber>;
                    maxOutputTokens: z.ZodNullable<z.ZodNumber>;
                    tools: z.ZodNullable<z.ZodBoolean>;
                    reasoning: z.ZodNullable<z.ZodBoolean>;
                    vision: z.ZodNullable<z.ZodBoolean>;
                    loaded: z.ZodNullable<z.ZodBoolean>;
                    id: z.ZodString;
                }, z.core.$strip>>;
            }, z.core.$strip>;
            readonly errors: {
                operation: z.ZodObject<{}, z.core.$strip>;
            };
        };
        readonly add: {
            readonly input: z.ZodObject<{
                server: z.ZodObject<{
                    name: z.ZodString;
                    apiKeyEnv: z.ZodOptional<z.ZodString>;
                    backendHint: z.ZodOptional<z.ZodEnum<{
                        llamacpp: "llamacpp";
                        unsloth: "unsloth";
                        ollama: "ollama";
                        lmstudio: "lmstudio";
                        vllm: "vllm";
                        sglang: "sglang";
                        openai: "openai";
                    }>>;
                    address: z.ZodString;
                    apiKey: z.ZodOptional<z.ZodString>;
                    clearApiKey: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strip>;
                enabled: z.ZodArray<z.ZodString>;
            }, z.core.$strip>;
            readonly output: z.ZodObject<{
                version: z.ZodLiteral<1>;
                revision: z.ZodNumber;
                servers: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    name: z.ZodString;
                    baseURL: z.ZodString;
                    apiKeyEnv: z.ZodOptional<z.ZodString>;
                    hasApiKey: z.ZodOptional<z.ZodBoolean>;
                    backend: z.ZodEnum<{
                        llamacpp: "llamacpp";
                        unsloth: "unsloth";
                        ollama: "ollama";
                        lmstudio: "lmstudio";
                        vllm: "vllm";
                        sglang: "sglang";
                        openai: "openai";
                    }>;
                    backendHint: z.ZodOptional<z.ZodEnum<{
                        llamacpp: "llamacpp";
                        unsloth: "unsloth";
                        ollama: "ollama";
                        lmstudio: "lmstudio";
                        vllm: "vllm";
                        sglang: "sglang";
                        openai: "openai";
                    }>>;
                    models: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        contextWindow: z.ZodNullable<z.ZodNumber>;
                        maxOutputTokens: z.ZodNullable<z.ZodNumber>;
                        tools: z.ZodNullable<z.ZodBoolean>;
                        reasoning: z.ZodNullable<z.ZodBoolean>;
                        vision: z.ZodNullable<z.ZodBoolean>;
                        loaded: z.ZodNullable<z.ZodBoolean>;
                        id: z.ZodString;
                    }, z.core.$strip>>;
                    enabledModelIDs: z.ZodArray<z.ZodString>;
                    favorites: z.ZodArray<z.ZodString>;
                    overrides: z.ZodRecord<z.ZodString, z.ZodObject<{
                        name: z.ZodOptional<z.ZodString>;
                        contextWindow: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                        maxOutputTokens: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                        tools: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                        reasoning: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                        vision: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                    }, z.core.$strip>>;
                    runtime: z.ZodObject<{
                        state: z.ZodEnum<{
                            unknown: "unknown";
                            online: "online";
                            offline: "offline";
                        }>;
                        checkedAt: z.ZodNullable<z.ZodString>;
                        lastSuccess: z.ZodNullable<z.ZodString>;
                        error: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>;
                }, z.core.$strip>>;
            }, z.core.$strip>;
            readonly errors: {
                operation: z.ZodObject<{}, z.core.$strip>;
            };
        };
        readonly refresh: {
            readonly input: z.ZodObject<{
                serverID: z.ZodOptional<z.ZodString>;
            }, z.core.$strip>;
            readonly output: z.ZodObject<{
                version: z.ZodLiteral<1>;
                revision: z.ZodNumber;
                servers: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    name: z.ZodString;
                    baseURL: z.ZodString;
                    apiKeyEnv: z.ZodOptional<z.ZodString>;
                    hasApiKey: z.ZodOptional<z.ZodBoolean>;
                    backend: z.ZodEnum<{
                        llamacpp: "llamacpp";
                        unsloth: "unsloth";
                        ollama: "ollama";
                        lmstudio: "lmstudio";
                        vllm: "vllm";
                        sglang: "sglang";
                        openai: "openai";
                    }>;
                    backendHint: z.ZodOptional<z.ZodEnum<{
                        llamacpp: "llamacpp";
                        unsloth: "unsloth";
                        ollama: "ollama";
                        lmstudio: "lmstudio";
                        vllm: "vllm";
                        sglang: "sglang";
                        openai: "openai";
                    }>>;
                    models: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        contextWindow: z.ZodNullable<z.ZodNumber>;
                        maxOutputTokens: z.ZodNullable<z.ZodNumber>;
                        tools: z.ZodNullable<z.ZodBoolean>;
                        reasoning: z.ZodNullable<z.ZodBoolean>;
                        vision: z.ZodNullable<z.ZodBoolean>;
                        loaded: z.ZodNullable<z.ZodBoolean>;
                        id: z.ZodString;
                    }, z.core.$strip>>;
                    enabledModelIDs: z.ZodArray<z.ZodString>;
                    favorites: z.ZodArray<z.ZodString>;
                    overrides: z.ZodRecord<z.ZodString, z.ZodObject<{
                        name: z.ZodOptional<z.ZodString>;
                        contextWindow: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                        maxOutputTokens: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                        tools: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                        reasoning: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                        vision: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                    }, z.core.$strip>>;
                    runtime: z.ZodObject<{
                        state: z.ZodEnum<{
                            unknown: "unknown";
                            online: "online";
                            offline: "offline";
                        }>;
                        checkedAt: z.ZodNullable<z.ZodString>;
                        lastSuccess: z.ZodNullable<z.ZodString>;
                        error: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>;
                }, z.core.$strip>>;
            }, z.core.$strip>;
            readonly errors: {
                operation: z.ZodObject<{}, z.core.$strip>;
            };
        };
        readonly edit: {
            readonly input: z.ZodObject<{
                serverID: z.ZodString;
                server: z.ZodObject<{
                    name: z.ZodString;
                    apiKeyEnv: z.ZodOptional<z.ZodString>;
                    backendHint: z.ZodOptional<z.ZodEnum<{
                        llamacpp: "llamacpp";
                        unsloth: "unsloth";
                        ollama: "ollama";
                        lmstudio: "lmstudio";
                        vllm: "vllm";
                        sglang: "sglang";
                        openai: "openai";
                    }>>;
                    address: z.ZodString;
                    apiKey: z.ZodOptional<z.ZodString>;
                    clearApiKey: z.ZodOptional<z.ZodBoolean>;
                }, z.core.$strip>;
            }, z.core.$strip>;
            readonly output: z.ZodObject<{
                version: z.ZodLiteral<1>;
                revision: z.ZodNumber;
                servers: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    name: z.ZodString;
                    baseURL: z.ZodString;
                    apiKeyEnv: z.ZodOptional<z.ZodString>;
                    hasApiKey: z.ZodOptional<z.ZodBoolean>;
                    backend: z.ZodEnum<{
                        llamacpp: "llamacpp";
                        unsloth: "unsloth";
                        ollama: "ollama";
                        lmstudio: "lmstudio";
                        vllm: "vllm";
                        sglang: "sglang";
                        openai: "openai";
                    }>;
                    backendHint: z.ZodOptional<z.ZodEnum<{
                        llamacpp: "llamacpp";
                        unsloth: "unsloth";
                        ollama: "ollama";
                        lmstudio: "lmstudio";
                        vllm: "vllm";
                        sglang: "sglang";
                        openai: "openai";
                    }>>;
                    models: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        contextWindow: z.ZodNullable<z.ZodNumber>;
                        maxOutputTokens: z.ZodNullable<z.ZodNumber>;
                        tools: z.ZodNullable<z.ZodBoolean>;
                        reasoning: z.ZodNullable<z.ZodBoolean>;
                        vision: z.ZodNullable<z.ZodBoolean>;
                        loaded: z.ZodNullable<z.ZodBoolean>;
                        id: z.ZodString;
                    }, z.core.$strip>>;
                    enabledModelIDs: z.ZodArray<z.ZodString>;
                    favorites: z.ZodArray<z.ZodString>;
                    overrides: z.ZodRecord<z.ZodString, z.ZodObject<{
                        name: z.ZodOptional<z.ZodString>;
                        contextWindow: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                        maxOutputTokens: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                        tools: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                        reasoning: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                        vision: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                    }, z.core.$strip>>;
                    runtime: z.ZodObject<{
                        state: z.ZodEnum<{
                            unknown: "unknown";
                            online: "online";
                            offline: "offline";
                        }>;
                        checkedAt: z.ZodNullable<z.ZodString>;
                        lastSuccess: z.ZodNullable<z.ZodString>;
                        error: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>;
                }, z.core.$strip>>;
            }, z.core.$strip>;
            readonly errors: {
                operation: z.ZodObject<{}, z.core.$strip>;
            };
        };
        readonly remove: {
            readonly input: z.ZodObject<{
                serverID: z.ZodString;
            }, z.core.$strip>;
            readonly output: z.ZodObject<{
                version: z.ZodLiteral<1>;
                revision: z.ZodNumber;
                servers: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    name: z.ZodString;
                    baseURL: z.ZodString;
                    apiKeyEnv: z.ZodOptional<z.ZodString>;
                    hasApiKey: z.ZodOptional<z.ZodBoolean>;
                    backend: z.ZodEnum<{
                        llamacpp: "llamacpp";
                        unsloth: "unsloth";
                        ollama: "ollama";
                        lmstudio: "lmstudio";
                        vllm: "vllm";
                        sglang: "sglang";
                        openai: "openai";
                    }>;
                    backendHint: z.ZodOptional<z.ZodEnum<{
                        llamacpp: "llamacpp";
                        unsloth: "unsloth";
                        ollama: "ollama";
                        lmstudio: "lmstudio";
                        vllm: "vllm";
                        sglang: "sglang";
                        openai: "openai";
                    }>>;
                    models: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        contextWindow: z.ZodNullable<z.ZodNumber>;
                        maxOutputTokens: z.ZodNullable<z.ZodNumber>;
                        tools: z.ZodNullable<z.ZodBoolean>;
                        reasoning: z.ZodNullable<z.ZodBoolean>;
                        vision: z.ZodNullable<z.ZodBoolean>;
                        loaded: z.ZodNullable<z.ZodBoolean>;
                        id: z.ZodString;
                    }, z.core.$strip>>;
                    enabledModelIDs: z.ZodArray<z.ZodString>;
                    favorites: z.ZodArray<z.ZodString>;
                    overrides: z.ZodRecord<z.ZodString, z.ZodObject<{
                        name: z.ZodOptional<z.ZodString>;
                        contextWindow: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                        maxOutputTokens: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                        tools: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                        reasoning: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                        vision: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                    }, z.core.$strip>>;
                    runtime: z.ZodObject<{
                        state: z.ZodEnum<{
                            unknown: "unknown";
                            online: "online";
                            offline: "offline";
                        }>;
                        checkedAt: z.ZodNullable<z.ZodString>;
                        lastSuccess: z.ZodNullable<z.ZodString>;
                        error: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>;
                }, z.core.$strip>>;
            }, z.core.$strip>;
            readonly errors: {
                operation: z.ZodObject<{}, z.core.$strip>;
            };
        };
        readonly clear: {
            readonly input: z.ZodObject<{}, z.core.$strip>;
            readonly output: z.ZodObject<{
                version: z.ZodLiteral<1>;
                revision: z.ZodNumber;
                servers: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    name: z.ZodString;
                    baseURL: z.ZodString;
                    apiKeyEnv: z.ZodOptional<z.ZodString>;
                    hasApiKey: z.ZodOptional<z.ZodBoolean>;
                    backend: z.ZodEnum<{
                        llamacpp: "llamacpp";
                        unsloth: "unsloth";
                        ollama: "ollama";
                        lmstudio: "lmstudio";
                        vllm: "vllm";
                        sglang: "sglang";
                        openai: "openai";
                    }>;
                    backendHint: z.ZodOptional<z.ZodEnum<{
                        llamacpp: "llamacpp";
                        unsloth: "unsloth";
                        ollama: "ollama";
                        lmstudio: "lmstudio";
                        vllm: "vllm";
                        sglang: "sglang";
                        openai: "openai";
                    }>>;
                    models: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        contextWindow: z.ZodNullable<z.ZodNumber>;
                        maxOutputTokens: z.ZodNullable<z.ZodNumber>;
                        tools: z.ZodNullable<z.ZodBoolean>;
                        reasoning: z.ZodNullable<z.ZodBoolean>;
                        vision: z.ZodNullable<z.ZodBoolean>;
                        loaded: z.ZodNullable<z.ZodBoolean>;
                        id: z.ZodString;
                    }, z.core.$strip>>;
                    enabledModelIDs: z.ZodArray<z.ZodString>;
                    favorites: z.ZodArray<z.ZodString>;
                    overrides: z.ZodRecord<z.ZodString, z.ZodObject<{
                        name: z.ZodOptional<z.ZodString>;
                        contextWindow: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                        maxOutputTokens: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                        tools: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                        reasoning: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                        vision: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                    }, z.core.$strip>>;
                    runtime: z.ZodObject<{
                        state: z.ZodEnum<{
                            unknown: "unknown";
                            online: "online";
                            offline: "offline";
                        }>;
                        checkedAt: z.ZodNullable<z.ZodString>;
                        lastSuccess: z.ZodNullable<z.ZodString>;
                        error: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>;
                }, z.core.$strip>>;
            }, z.core.$strip>;
            readonly errors: {
                operation: z.ZodObject<{}, z.core.$strip>;
            };
        };
        readonly enable: {
            readonly input: z.ZodObject<{
                serverID: z.ZodString;
                enabled: z.ZodArray<z.ZodString>;
            }, z.core.$strip>;
            readonly output: z.ZodObject<{
                version: z.ZodLiteral<1>;
                revision: z.ZodNumber;
                servers: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    name: z.ZodString;
                    baseURL: z.ZodString;
                    apiKeyEnv: z.ZodOptional<z.ZodString>;
                    hasApiKey: z.ZodOptional<z.ZodBoolean>;
                    backend: z.ZodEnum<{
                        llamacpp: "llamacpp";
                        unsloth: "unsloth";
                        ollama: "ollama";
                        lmstudio: "lmstudio";
                        vllm: "vllm";
                        sglang: "sglang";
                        openai: "openai";
                    }>;
                    backendHint: z.ZodOptional<z.ZodEnum<{
                        llamacpp: "llamacpp";
                        unsloth: "unsloth";
                        ollama: "ollama";
                        lmstudio: "lmstudio";
                        vllm: "vllm";
                        sglang: "sglang";
                        openai: "openai";
                    }>>;
                    models: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        contextWindow: z.ZodNullable<z.ZodNumber>;
                        maxOutputTokens: z.ZodNullable<z.ZodNumber>;
                        tools: z.ZodNullable<z.ZodBoolean>;
                        reasoning: z.ZodNullable<z.ZodBoolean>;
                        vision: z.ZodNullable<z.ZodBoolean>;
                        loaded: z.ZodNullable<z.ZodBoolean>;
                        id: z.ZodString;
                    }, z.core.$strip>>;
                    enabledModelIDs: z.ZodArray<z.ZodString>;
                    favorites: z.ZodArray<z.ZodString>;
                    overrides: z.ZodRecord<z.ZodString, z.ZodObject<{
                        name: z.ZodOptional<z.ZodString>;
                        contextWindow: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                        maxOutputTokens: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                        tools: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                        reasoning: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                        vision: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                    }, z.core.$strip>>;
                    runtime: z.ZodObject<{
                        state: z.ZodEnum<{
                            unknown: "unknown";
                            online: "online";
                            offline: "offline";
                        }>;
                        checkedAt: z.ZodNullable<z.ZodString>;
                        lastSuccess: z.ZodNullable<z.ZodString>;
                        error: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>;
                }, z.core.$strip>>;
            }, z.core.$strip>;
            readonly errors: {
                operation: z.ZodObject<{}, z.core.$strip>;
            };
        };
        readonly preference: {
            readonly input: z.ZodObject<{
                serverID: z.ZodString;
                modelID: z.ZodString;
                favorite: z.ZodOptional<z.ZodBoolean>;
                override: z.ZodOptional<z.ZodObject<{
                    name: z.ZodOptional<z.ZodString>;
                    contextWindow: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                    maxOutputTokens: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                    tools: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                    reasoning: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                    vision: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                }, z.core.$strip>>;
            }, z.core.$strip>;
            readonly output: z.ZodObject<{
                version: z.ZodLiteral<1>;
                revision: z.ZodNumber;
                servers: z.ZodArray<z.ZodObject<{
                    id: z.ZodString;
                    name: z.ZodString;
                    baseURL: z.ZodString;
                    apiKeyEnv: z.ZodOptional<z.ZodString>;
                    hasApiKey: z.ZodOptional<z.ZodBoolean>;
                    backend: z.ZodEnum<{
                        llamacpp: "llamacpp";
                        unsloth: "unsloth";
                        ollama: "ollama";
                        lmstudio: "lmstudio";
                        vllm: "vllm";
                        sglang: "sglang";
                        openai: "openai";
                    }>;
                    backendHint: z.ZodOptional<z.ZodEnum<{
                        llamacpp: "llamacpp";
                        unsloth: "unsloth";
                        ollama: "ollama";
                        lmstudio: "lmstudio";
                        vllm: "vllm";
                        sglang: "sglang";
                        openai: "openai";
                    }>>;
                    models: z.ZodArray<z.ZodObject<{
                        name: z.ZodString;
                        contextWindow: z.ZodNullable<z.ZodNumber>;
                        maxOutputTokens: z.ZodNullable<z.ZodNumber>;
                        tools: z.ZodNullable<z.ZodBoolean>;
                        reasoning: z.ZodNullable<z.ZodBoolean>;
                        vision: z.ZodNullable<z.ZodBoolean>;
                        loaded: z.ZodNullable<z.ZodBoolean>;
                        id: z.ZodString;
                    }, z.core.$strip>>;
                    enabledModelIDs: z.ZodArray<z.ZodString>;
                    favorites: z.ZodArray<z.ZodString>;
                    overrides: z.ZodRecord<z.ZodString, z.ZodObject<{
                        name: z.ZodOptional<z.ZodString>;
                        contextWindow: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                        maxOutputTokens: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
                        tools: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                        reasoning: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                        vision: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
                    }, z.core.$strip>>;
                    runtime: z.ZodObject<{
                        state: z.ZodEnum<{
                            unknown: "unknown";
                            online: "online";
                            offline: "offline";
                        }>;
                        checkedAt: z.ZodNullable<z.ZodString>;
                        lastSuccess: z.ZodNullable<z.ZodString>;
                        error: z.ZodNullable<z.ZodString>;
                    }, z.core.$strip>;
                }, z.core.$strip>>;
            }, z.core.$strip>;
            readonly errors: {
                operation: z.ZodObject<{}, z.core.$strip>;
            };
        };
        readonly resolve: {
            readonly input: z.ZodObject<{
                serverID: z.ZodString;
                modelID: z.ZodString;
            }, z.core.$strip>;
            readonly output: z.ZodObject<{
                providerID: z.ZodString;
                modelID: z.ZodString;
            }, z.core.$strip>;
            readonly errors: {
                operation: z.ZodObject<{}, z.core.$strip>;
            };
        };
    };
    readonly events: {};
};
