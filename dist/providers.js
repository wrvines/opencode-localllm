import { Model, Provider } from "@opencode/plugin";
import { effectiveModel, providerID } from "./types.js";
// Model.Info requires numeric limits and boolean capabilities. These are explicit,
// conservative execution budgets/policies; they never become discovered metadata.
export const FALLBACK_CONTEXT = 4096;
export const FALLBACK_OUTPUT = 1024;
export function providers(registry) {
    return registry.servers.map((server) => {
        const id = Provider.ID.make(providerID(server));
        return {
            info: {
                ...Provider.Info.empty(id),
                name: server.name,
                activation: "enabled",
                package: "@opencode/ai/providers/openai-compatible",
                settings: { baseURL: server.baseURL },
                compatibility: {
                    maxTokensField: "max_tokens",
                    supportsPromptCacheKey: false,
                },
            },
            models: server.models
                .filter((m) => server.enabledModelIDs.includes(m.id))
                .map((observed) => {
                const m = effectiveModel(server, observed);
                const context = m.contextWindow ?? FALLBACK_CONTEXT;
                return {
                    ...Model.Info.default(id, Model.ID.make(m.id)),
                    name: m.name,
                    capabilities: {
                        tools: m.tools === true,
                        input: m.vision === true ? ["text", "image"] : ["text"],
                        output: ["text"],
                    },
                    limit: {
                        context,
                        output: Math.min(m.maxOutputTokens ?? FALLBACK_OUTPUT, Math.max(1, context - 1)),
                    },
                };
            }),
        };
    });
}
