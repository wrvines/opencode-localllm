import { type Registry } from "./types.js";
export declare const FALLBACK_CONTEXT = 4096;
export declare const FALLBACK_OUTPUT = 1024;
export declare function providers(registry: Registry): {
    info: {
        name: string;
        activation: "enabled";
        package: string;
        settings: {
            baseURL: string;
        };
        compatibility: {
            maxTokensField: "max_tokens";
            supportsPromptCacheKey: boolean;
        };
        id: string & import("effect/Brand").Brand<"Provider.ID">;
        body?: {
            readonly [x: string]: any;
        } | undefined;
        headers?: {
            readonly [x: string]: string;
        } | undefined;
        canonical?: (string & import("effect/Brand").Brand<"Provider.ID">) | undefined;
        integrationID?: (string & import("effect/Brand").Brand<"Integration.ID">) | undefined;
    };
    models: {
        name: string;
        capabilities: {
            tools: boolean;
            input: string[];
            output: string[];
        };
        limit: {
            context: number;
            output: number;
        };
        id: string & import("effect/Brand").Brand<"Model.ID">;
        modelID: string & import("effect/Brand").Brand<"Model.ID">;
        providerID: string & import("effect/Brand").Brand<"Provider.ID">;
        variants: never[];
        time: {
            released: number;
        };
        cost: never[];
        status: "active";
        enabled: true;
    }[];
}[];
