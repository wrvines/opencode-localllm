import { z } from "zod";

export const Backend = z.enum([
  "llamacpp",
  "unsloth",
  "ollama",
  "lmstudio",
  "vllm",
  "sglang",
  "openai",
]);
export type Backend = z.infer<typeof Backend>;
const tokens = z.number().int().positive();
export const Metadata = z.object({
  name: z.string(),
  contextWindow: tokens.nullable(),
  maxOutputTokens: tokens.nullable(),
  tools: z.boolean().nullable(),
  reasoning: z.boolean().nullable(),
  vision: z.boolean().nullable(),
  loaded: z.boolean().nullable(),
});
export const Model = Metadata.extend({ id: z.string().min(1) });
export type Model = z.infer<typeof Model>;
export const Override = Metadata.omit({ loaded: true }).partial();
export type Override = z.infer<typeof Override>;
export const Server = z.object({
  id: z.string().uuid(),
  name: z
    .string()
    .trim()
    .min(1, "Friendly server name cannot be blank.")
    .max(120, "Friendly server name must be 120 characters or fewer."),
  baseURL: z.string().url(),
  apiKeyEnv: z
    .string()
    .regex(
      /^[A-Za-z_][A-Za-z0-9_]*$/,
      "Environment variable name must use letters, digits, and underscores (e.g. $LOCAL_LLM_API_KEY).",
    )
    .optional(),
  hasApiKey: z.boolean().optional(),
  backend: Backend,
  backendHint: Backend.optional(),
  models: z.array(Model),
  enabledModelIDs: z.array(z.string()),
  favorites: z.array(z.string()),
  overrides: z.record(z.string(), Override),
  runtime: z.object({
    state: z.enum(["online", "offline", "unknown"]),
    checkedAt: z.string().nullable(),
    lastSuccess: z.string().nullable(),
    error: z.string().nullable(),
  }),
});
export type Server = z.infer<typeof Server>;
export const Registry = z.object({
  version: z.literal(1),
  revision: z.number().int().nonnegative(),
  servers: z.array(Server),
});
export type Registry = z.infer<typeof Registry>;
export const ServerInput = Server.pick({
  name: true,
  apiKeyEnv: true,
  backendHint: true,
}).extend({
  address: z.string().min(1),
  apiKey: z.string().min(1).optional(),
  clearApiKey: z.boolean().optional(),
});
export type ServerInput = z.infer<typeof ServerInput>;
export const Discovery = z.object({ backend: Backend, models: z.array(Model) });
export type Discovery = z.infer<typeof Discovery>;
export const ModelRef = z.object({
  serverID: z.string().uuid(),
  modelID: z.string().min(1),
});
export type ModelRef = z.infer<typeof ModelRef>;
export const emptyRegistry = (): Registry => ({
  version: 1,
  revision: 0,
  servers: [],
});
export const providerID = (server: Pick<Server, "id">) =>
  `localllm-${server.id}`;
export const effectiveModel = (server: Server, model: Model): Model => ({
  ...model,
  ...server.overrides[model.id],
});
export const backendLabel = (b: Backend): string =>
  ({
    llamacpp: "llama.cpp",
    unsloth: "Unsloth Studio",
    ollama: "Ollama",
    lmstudio: "LM Studio",
    vllm: "vLLM",
    sglang: "SGLang",
    openai: "OpenAI-compatible",
  })[b];
