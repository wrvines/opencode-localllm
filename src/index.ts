import { Plugin } from "@opencode/plugin";
import { LocalLLMService } from "./service.js";
import { providers } from "./providers.js";
import { LocalLLM } from "./rpc.js";
import { providerID } from "./types.js";

async function guarded<T>(
  run: () => Promise<T>,
  error: (message: string) => unknown,
): Promise<T> {
  try {
    return await run();
  } catch (cause) {
    throw error(
      cause instanceof Error
        ? cause.message
        : "Local LLM operation failed. Try refreshing the endpoint.",
    );
  }
}

export default Plugin.define({
  id: "localllm",
  async setup(ctx) {
    if (!ctx.app.version.startsWith("2."))
      throw new Error("localllm requires OpenCode V2 (tested with 2.2.5).");
    const service = new LocalLLMService(ctx.storage, () =>
      ctx.provider.reload(),
    );
    await service.initialize();
    const source = await ctx.provider.transform((editor) => {
      for (const provider of providers(service.snapshot()))
        editor.add(provider);
    });
    // Resolve credentials only while issuing requests, never in persisted provider settings
    // or RPC responses. Native env references work for authenticated discovery too.
    const auth = await ctx.session.hook("model.request", async (input) => {
      if (!input.model.providerID.startsWith("localllm-")) return;
      const header = await service.authorization(input.model.providerID);
      if (header) input.headers.Authorization = header;
    });
    const rpc = await ctx.rpc.register(LocalLLM, {
      list: (_input, call) =>
        guarded(
          () => service.read(),
          (msg) => call.error("operation", msg, {}),
        ),
      probe: (input, call) =>
        guarded(
          () => service.probe(input, call.signal),
          (msg) => call.error("operation", msg, {}),
        ),
      add: (input, call) =>
        guarded(
          () => service.add(input.server, input.enabled, call.signal),
          (msg) => call.error("operation", msg, {}),
        ),
      refresh: (input, call) =>
        guarded(
          () => service.refresh(input.serverID, call.signal),
          (msg) => call.error("operation", msg, {}),
        ),
      edit: (input, call) =>
        guarded(
          () => service.edit(input.serverID, input.server, call.signal),
          (msg) => call.error("operation", msg, {}),
        ),
      remove: (input, call) =>
        guarded(
          () => service.remove(input.serverID),
          (msg) => call.error("operation", msg, {}),
        ),
      clear: (_input, call) =>
        guarded(
          () => service.clear(),
          (msg) => call.error("operation", msg, {}),
        ),
      enable: (input, call) =>
        guarded(
          () => service.enable(input.serverID, input.enabled),
          (msg) => call.error("operation", msg, {}),
        ),
      preference: (input, call) =>
        guarded(
          () => service.preference(input, input),
          (msg) => call.error("operation", msg, {}),
        ),
      resolve: (input, call) =>
        guarded(
          async () => {
            await service.read();
            const server = service.selectable(input);
            const id = providerID(server);
            const available = await ctx.model.list();
            if (
              !available.data.some(
                (m) =>
                  m.providerID === id && m.id === input.modelID && m.enabled,
              )
            )
              throw new Error(
                "OpenCode policy has disabled this model. Review model policies before switching.",
              );
            return { providerID: id, modelID: input.modelID };
          },
          (msg) => call.error("operation", msg, {}),
        ),
    });
    return async () => {
      await rpc.dispose();
      await auth.dispose();
      await source.dispose();
    };
  },
});
