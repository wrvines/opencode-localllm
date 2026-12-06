import { z } from "zod";
export declare const Backend: z.ZodEnum<{
    llamacpp: "llamacpp";
    unsloth: "unsloth";
    ollama: "ollama";
    lmstudio: "lmstudio";
    vllm: "vllm";
    sglang: "sglang";
    openai: "openai";
}>;
export type Backend = z.infer<typeof Backend>;
export declare const Metadata: z.ZodObject<{
    name: z.ZodString;
    contextWindow: z.ZodNullable<z.ZodNumber>;
    maxOutputTokens: z.ZodNullable<z.ZodNumber>;
    tools: z.ZodNullable<z.ZodBoolean>;
    reasoning: z.ZodNullable<z.ZodBoolean>;
    vision: z.ZodNullable<z.ZodBoolean>;
    loaded: z.ZodNullable<z.ZodBoolean>;
}, z.core.$strip>;
export declare const Model: z.ZodObject<{
    name: z.ZodString;
    contextWindow: z.ZodNullable<z.ZodNumber>;
    maxOutputTokens: z.ZodNullable<z.ZodNumber>;
    tools: z.ZodNullable<z.ZodBoolean>;
    reasoning: z.ZodNullable<z.ZodBoolean>;
    vision: z.ZodNullable<z.ZodBoolean>;
    loaded: z.ZodNullable<z.ZodBoolean>;
    id: z.ZodString;
}, z.core.$strip>;
export type Model = z.infer<typeof Model>;
export declare const Override: z.ZodObject<{
    name: z.ZodOptional<z.ZodString>;
    contextWindow: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    maxOutputTokens: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    tools: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    reasoning: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    vision: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
}, z.core.$strip>;
export type Override = z.infer<typeof Override>;
export declare const Server: z.ZodObject<{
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
}, z.core.$strip>;
export type Server = z.infer<typeof Server>;
export declare const Registry: z.ZodObject<{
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
export type Registry = z.infer<typeof Registry>;
export declare const ServerInput: z.ZodObject<{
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
export type ServerInput = z.infer<typeof ServerInput>;
export declare const Discovery: z.ZodObject<{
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
export type Discovery = z.infer<typeof Discovery>;
export declare const ModelRef: z.ZodObject<{
    serverID: z.ZodString;
    modelID: z.ZodString;
}, z.core.$strip>;
export type ModelRef = z.infer<typeof ModelRef>;
export declare const emptyRegistry: () => Registry;
export declare const providerID: (server: Pick<Server, "id">) => string;
export declare const effectiveModel: (server: Server, model: Model) => Model;
export declare const backendLabel: (b: Backend) => string;
