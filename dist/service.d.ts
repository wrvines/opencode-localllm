import { type DiscoverOptions } from "./adapters.js";
import { Registry, ServerInput, type Discovery, type ModelRef, type Override, type Server } from "./types.js";
export interface Storage {
    get(key: string): Promise<unknown>;
    set(key: string, value: Registry | Record<string, string>): Promise<void>;
    remove?(key: string): Promise<void>;
}
export declare const REGISTRY_KEY = "registry";
export declare const SECRETS_KEY = "secrets";
export declare class LocalLLMService {
    private readonly storage;
    private readonly reload;
    private readonly options;
    private readonly env;
    private registry;
    private needsReload;
    constructor(storage: Storage, reload: () => Promise<void>, options?: DiscoverOptions, env?: NodeJS.ProcessEnv);
    initialize(): Promise<void>;
    snapshot(): Registry;
    private serial;
    read(): Promise<Registry>;
    private loadSecrets;
    private setSecret;
    private serverKey;
    authorization(id: string): Promise<string | undefined>;
    private commit;
    retryRegistration(): Promise<void>;
    key(server: Pick<Server, "apiKeyEnv">): string | undefined;
    probe(input: ServerInput, signal?: AbortSignal): Promise<Discovery>;
    add(input: ServerInput, enabled: string[], signal?: AbortSignal): Promise<Registry>;
    refresh(serverID?: string, signal?: AbortSignal): Promise<Registry>;
    private server;
    edit(id: string, input: ServerInput, signal?: AbortSignal): Promise<Registry>;
    remove(id: string): Promise<Registry>;
    clear(): Promise<Registry>;
    enable(id: string, enabled: string[]): Promise<Registry>;
    preference(ref: ModelRef, input: {
        favorite?: boolean;
        override?: Override;
    }): Promise<Registry>;
    selectable(ref: ModelRef): Server;
}
