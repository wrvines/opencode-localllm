import type { Backend, Discovery, Model } from "./types.js";
type ObjectValue = Record<string, unknown>;
export interface Probe {
    get(path: string): Promise<unknown>;
    post(path: string, body: ObjectValue): Promise<unknown>;
    aborted?: () => boolean;
}
export interface Adapter {
    backend: Backend;
    discover(probe: Probe, inventory: unknown): Promise<Model[] | undefined>;
}
export declare const llamaCpp: Adapter;
export declare const lmStudio: Adapter;
export declare const sglang: Adapter;
export declare const ollama: Adapter;
export declare const vllm: Adapter;
export declare const unsloth: Adapter;
export declare const adapters: Adapter[];
export interface DiscoverOptions {
    fetch?: typeof globalThis.fetch;
    timeoutMs?: number;
    signal?: AbortSignal;
    backendHint?: Backend;
}
export declare function discover(baseURL: string, apiKey: string | undefined, options?: DiscoverOptions): Promise<Discovery>;
export {};
